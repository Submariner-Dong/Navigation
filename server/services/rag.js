/**
 * 本地知识库 RAG（不依赖 Dify）
 *
 * 做法：
 *   1. 把 server/knowledge/ 下的 .md / .txt / .json 文档切块；
 *   2. 用「中文单字 + 二元组 + 英文单词」建 BM25 索引；
 *   3. 查询时召回 topK 片段，拼进专家数字分身的提示词；
 *   4. 没有配置大模型时，退化为「检索摘录」模式，仍然可以演示。
 *
 * 这样做的原因：
 *   - 比赛/演示环境不一定随时有可用的大模型 API；
 *   - 知识库是数字分身可信度的核心，放在本地可控、可审计；
 *   - 后续接入同济 HiAgent / 其他 OpenAI 兼容模型时，只换生成层，不动检索层。
 *
 * 环境变量：
 *   KB_DIR            知识库目录，默认 server/knowledge
 *   KB_INDEX          索引文件，默认 server/data/kb-index.json
 *   KB_TOP_K          召回条数，默认 4
 *   KB_AUTO_INGEST    启动时自动重建索引，默认 true
 */
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const KB_DIR = process.env.KB_DIR || path.join(__dirname, '..', 'knowledge');
const INDEX_FILE = process.env.KB_INDEX || path.join(__dirname, '..', 'data', 'kb-index.json');
const DEFAULT_TOP_K = Number(process.env.KB_TOP_K || 5) || 5;

const K1 = 1.5;
const B = 0.75;
const CHUNK_SIZE = 520;
const CHUNK_OVERLAP = 80;

// ===== 向量检索配置（同济 Qwen3-Embedding / 任意 OpenAI 兼容 embeddings）=====
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'Qwen3-Embedding';
const EMBEDDING_BATCH = Number(process.env.EMBEDDING_BATCH || 16) || 16;
const EMBEDDING_TIMEOUT = Number(process.env.EMBEDDING_TIMEOUT_MS || 60000) || 60000;

function embeddingEndpoint() {
  const explicit = process.env.EMBEDDING_API_URL;
  if (explicit) return explicit;
  let base = (process.env.EMBEDDING_BASE_URL || process.env.AI_BASE_URL || '').replace(/\/+$/, '');
  if (!base) return '';
  if (/\/embeddings$/i.test(base)) return base;
  return `${base}/embeddings`;
}

function embeddingKey() {
  return process.env.EMBEDDING_API_KEY || process.env.AI_API_KEY || '';
}

function embeddingsEnabled() {
  return Boolean(embeddingEndpoint() && embeddingKey());
}

async function embedTexts(texts) {
  if (!embeddingsEnabled()) return null;
  const url = embeddingEndpoint();
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${embeddingKey()}`
  };
  const httpsAgent = String(process.env.AI_TLS_INSECURE || '').toLowerCase() === 'true'
    ? new (require('https').Agent)({ rejectUnauthorized: false })
    : undefined;

  const out = [];
  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH);
    const res = await axios.post(
      url,
      { model: EMBEDDING_MODEL, input: batch },
      { headers, timeout: EMBEDDING_TIMEOUT, httpsAgent }
    );
    const data = res.data && res.data.data;
    if (!Array.isArray(data) || data.length !== batch.length) {
      throw new Error(`embedding 返回数量异常：${data ? data.length : 'null'} != ${batch.length}`);
    }
    for (const item of data) out.push(item.embedding);
  }
  return out;
}

function cosine(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) return 0;
  const n = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

// 患者口语和知识库书面语之间的简单同义扩展。
// 不做复杂 NLP，目的是让「多长时间」能召回「周期」这类词。
const SYNONYMS = {
  时间: ['周期', '多久', '几次', '复诊'],
  多久: ['时间', '周期', '几次'],
  周期: ['时间', '多久'],
  费用: ['价格', '多少钱', '贵'],
  价格: ['费用', '多少钱'],
  多少钱: ['费用', '价格'],
  疼: ['疼痛', '痛'],
  痛: ['疼痛', '疼'],
  术后: ['手术后', '恢复', '注意事项'],
  手术: ['术后', '治疗'],
  注意: ['注意事项', '护理', '维护'],
  适合: ['适应症', '能不能', '可以吗'],
  风险: ['禁忌', '并发症', '注意'],
  种植牙: ['种植', '种牙', '种植体'],
  种牙: ['种植牙', '种植'],
  拔牙: ['拔除', '智齿'],
  矫正: ['正畸', '牙列不齐'],
  洗牙: ['洁牙', '牙周'],
  牙龈出血: ['牙龈', '牙周', '出血']
};

const STOPWORDS = new Set(
  '的 了 是 在 有 和 与 及 或 请 问 我 你 他 她 它 们 这 那 什么 怎么 如何 可以 需要 吗 呢 啊 吧 就 都 也 还 很 更 最 一个 一些 以及 对于 关于 如果 因为 所以 但是 而且 然后 进行 可能 应该 是否 这个 那个 哪些 哪个 多久 多少'.split(/\s+/)
);

let index = null;
let lastError = null;

function ensureDir(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (e) {
    /* ignore */
  }
}

function readText(file) {
  let text = fs.readFileSync(file, 'utf8');
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return text.replace(/\r\n?/g, '\n');
}

function titleFromMarkdown(text, fallback) {
  const m = text.match(/^\s*#\s+(.+)$/m);
  if (m && m[1].trim()) return m[1].trim();
  return fallback;
}

function stripMarkdown(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~`>]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 把长文本切成 400~600 字左右的块，块间留一点重叠 */
function chunkText(text) {
  const paras = text
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks = [];
  let buf = '';

  const push = () => {
    const t = buf.trim();
    if (t) chunks.push(t);
    buf = '';
  };

  for (const para of paras) {
    if (para.length <= CHUNK_SIZE) {
      if (!buf) {
        buf = para;
      } else if ((buf + '\n\n' + para).length <= CHUNK_SIZE) {
        buf += '\n\n' + para;
      } else {
        push();
        buf = para;
      }
      continue;
    }

    // 超长段落：按句号/问号/分号切
    push();
    const sentences = para.split(/(?<=[。！？；.!?;])\s*/).filter(Boolean);
    for (const s of sentences) {
      if (!buf) {
        buf = s;
      } else if ((buf + s).length <= CHUNK_SIZE) {
        buf += s;
      } else {
        const tail = buf.slice(-CHUNK_OVERLAP);
        push();
        buf = tail + s;
      }
    }
  }
  push();
  return chunks.filter((c) => c.length >= 20);
}

function tokenize(text) {
  const s = String(text || '').toLowerCase();
  const tokens = [];

  // 英文/数字
  const latin = s.match(/[a-z0-9]+/g);
  if (latin) tokens.push(...latin);

  // 中文：单字 + 二元组（不用分词器也能有不错的中文召回）
  const cjk = s.replace(/[^\u4e00-\u9fff]+/g, ' ');
  for (const seg of cjk.split(/\s+/)) {
    if (!seg) continue;
    for (let i = 0; i < seg.length; i++) {
      const ch = seg[i];
      if (!STOPWORDS.has(ch)) tokens.push(ch);
      if (i + 1 < seg.length) {
        const bi = seg.slice(i, i + 2);
        if (!STOPWORDS.has(bi)) tokens.push(bi);
      }
    }
  }
  return tokens;
}

function buildTf(text) {
  const tf = Object.create(null);
  for (const t of tokenize(text)) tf[t] = (tf[t] || 0) + 1;
  return tf;
}

function walkFiles(dir, out = []) {
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return out;
  }
  for (const ent of entries) {
    if (ent.name.startsWith('.') || ent.name.startsWith('_') || ent.name === 'node_modules') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkFiles(full, out);
    } else if (/\.(md|txt|json)$/i.test(ent.name)) {
      if (/^readme\.md$/i.test(ent.name)) continue;
      if (ent.name.startsWith('_')) continue;
      out.push(full);
    }
  }
  return out;
}

function parseJsonDoc(file) {
  const raw = readText(file);
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return [];
  }

  const items = Array.isArray(data)
    ? data
    : Array.isArray(data.documents)
      ? data.documents
      : Array.isArray(data.items)
        ? data.items
        : [data];

  const docs = [];
  for (const item of items) {
    if (typeof item === 'string') {
      docs.push({ title: path.basename(file, path.extname(file)), content: item });
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const title = item.title || item.name || item.document_name || item.documentName || path.basename(file, path.extname(file));
    const content = item.content || item.text || item.answer || item.markdown || '';
    if (String(content).trim()) docs.push({ title: String(title), content: String(content) });
  }
  return docs;
}

function loadDocuments() {
  const files = walkFiles(KB_DIR);
  const docs = [];

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const fallbackTitle = path.basename(file, ext);
    try {
      if (ext === '.json') {
        for (const d of parseJsonDoc(file)) {
          docs.push({
            title: d.title,
            content: stripMarkdown(d.content),
            source: path.relative(KB_DIR, file)
          });
        }
      } else {
        const text = readText(file);
        docs.push({
          title: titleFromMarkdown(text, fallbackTitle),
          content: stripMarkdown(text),
          source: path.relative(KB_DIR, file)
        });
      }
    } catch (e) {
      console.warn('[kb] 读取失败:', file, e.message);
    }
  }
  return docs;
}

async function ingest() {
  ensureDir(path.dirname(INDEX_FILE));
  const docs = loadDocuments();
  const chunks = [];
  const df = Object.create(null);
  let totalLen = 0;

  for (const doc of docs) {
    const pieces = chunkText(doc.content);
    pieces.forEach((content, i) => {
      const tf = buildTf(`${doc.title}\n${content}`);
      const len = Object.values(tf).reduce((a, b) => a + b, 0);
      totalLen += len;
      for (const t of Object.keys(tf)) df[t] = (df[t] || 0) + 1;
      chunks.push({
        id: `${doc.source}#${i}`,
        documentName: doc.title,
        source: doc.source,
        chunkIndex: i,
        content,
        len,
        tf
      });
    });
  }

  // ===== 向量化（可选；失败时保留 BM25）=====
  let embeddingModel = null;
  let embeddingError = null;
  if (chunks.length && embeddingsEnabled()) {
    try {
      const vectors = await embedTexts(chunks.map((c) => c.content));
      if (vectors) {
        chunks.forEach((c, i) => {
          c.embedding = vectors[i].map((v) => Math.round(v * 1e5) / 1e5);
        });
        embeddingModel = EMBEDDING_MODEL;
        console.log(`[kb] 已生成向量：${chunks.length} 段（${EMBEDDING_MODEL}，${vectors[0].length} 维）`);
      }
    } catch (e) {
      embeddingError = e.message;
      console.warn('[kb] 向量生成失败，回退纯 BM25：', e.message);
    }
  }

  const next = {
    version: 2,
    updatedAt: new Date().toISOString(),
    kbDir: KB_DIR,
    embeddingModel,
    embeddingDim: chunks[0] && chunks[0].embedding ? chunks[0].embedding.length : 0,
    embeddingError,
    documents: docs.map((d) => ({ title: d.title, source: d.source, chunks: chunks.filter((c) => c.source === d.source).length })),
    chunks,
    df,
    avgdl: chunks.length ? totalLen / chunks.length : 0,
    N: chunks.length
  };

  try {
    fs.writeFileSync(INDEX_FILE, JSON.stringify(next));
  } catch (e) {
    console.warn('[kb] 索引写入失败（不影响本次运行）:', e.message);
  }

  index = next;
  lastError = null;
  return getStats();
}

async function loadIndex() {
  if (index) return index;
  try {
    if (fs.existsSync(INDEX_FILE)) {
      index = JSON.parse(readText(INDEX_FILE));
      if (!index || !Array.isArray(index.chunks)) index = null;
    }
  } catch (e) {
    lastError = e.message;
    index = null;
  }

  if (!index) {
    await ingest();
  }
  return index;
}

function needsRebuild() {
  try {
    if (!fs.existsSync(INDEX_FILE)) return true;
    const indexTime = fs.statSync(INDEX_FILE).mtimeMs;
    for (const file of walkFiles(KB_DIR)) {
      if (fs.statSync(file).mtimeMs > indexTime) return true;
    }
    if (embeddingsEnabled()) {
      const idx = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
      if (idx.embeddingModel !== EMBEDDING_MODEL) return true;
    }
  } catch (e) {
    return true;
  }
  return false;
}

async function init() {
  await loadIndex();
  if (String(process.env.KB_AUTO_INGEST || 'true').toLowerCase() !== 'false' && needsRebuild()) {
    await ingest();
  }
  const s = getStats();
  console.log(`[kb] 知识库已加载：${s.documents} 篇文档 / ${s.chunks} 个片段${s.embeddingModel ? ` / 向量 ${s.embeddedChunks} 段` : ' / 仅 BM25'}`);
  if (!s.chunks) {
    console.warn('[kb] 知识库为空：请把资料放进 server/knowledge/ 后运行 npm run ingest');
  }
  return s;
}

function scoreChunk(queryTokens, chunk) {
  const tf = chunk.tf || {};
  let score = 0;
  for (const t of queryTokens) {
    const f = tf[t];
    if (!f) continue;
    const df = (index.df && index.df[t]) || 0;
    const idf = Math.log(1 + (index.N - df + 0.5) / (df + 0.5));
    const denom = f + K1 * (1 - B + (B * chunk.len) / (index.avgdl || 1));
    score += idf * ((f * (K1 + 1)) / denom);
  }
  return score;
}

function expandQueryTokens(query) {
  const tokens = new Set(tokenize(query));
  const text = String(query || '');
  for (const [key, values] of Object.entries(SYNONYMS)) {
    if (!text.includes(key)) continue;
    for (const v of values) {
      for (const t of tokenize(v)) tokens.add(t);
    }
  }
  return [...tokens];
}

/**
 * 检索知识库（BM25 + 向量混合；没有向量时纯 BM25）
 * @returns {Promise<Array<{documentName, score, content, source, chunkIndex}>>}
 */
async function retrieve(query, topK = DEFAULT_TOP_K) {
  const idx = await loadIndex();
  if (!idx || !idx.chunks || !idx.chunks.length) return [];

  const qTokens = expandQueryTokens(query);
  if (!qTokens.length) return [];

  // 1) BM25
  const bm25 = idx.chunks.map((chunk) => ({ chunk, bm: scoreChunk(qTokens, chunk) }));
  const maxBm = bm25.reduce((m, x) => Math.max(m, x.bm), 0);

  // 2) 向量（可选）
  let queryVec = null;
  if (idx.embeddingModel && embeddingsEnabled()) {
    try {
      const vecs = await embedTexts([query]);
      queryVec = vecs && vecs[0];
    } catch (e) {
      console.warn('[kb] 查询向量化失败，本次回退 BM25：', e.message);
    }
  }

  const scored = [];
  for (const { chunk, bm } of bm25) {
    const bmNorm = maxBm > 0 ? bm / maxBm : 0;
    let score = bmNorm;
    if (queryVec && Array.isArray(chunk.embedding)) {
      const cos = Math.max(0, cosine(queryVec, chunk.embedding));
      // 关键词与语义各占一部分：精确术语靠 BM25，口语化问法靠向量
      score = 0.45 * bmNorm + 0.55 * cos;
    }
    if (score > 0.001) scored.push({ chunk, score });
  }
  if (!scored.length) return [];

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, Math.max(1, topK));

  return top.map(({ chunk, score }) => ({
    documentName: chunk.documentName,
    score: Math.max(0.01, Math.min(0.99, score)),
    content: chunk.content,
    source: chunk.source,
    chunkIndex: chunk.chunkIndex
  }));
}

function getStats() {
  const idx = index;
  return {
    dir: KB_DIR,
    documents: idx && idx.documents ? idx.documents.length : 0,
    chunks: idx && idx.chunks ? idx.chunks.length : 0,
    embeddingModel: (idx && idx.embeddingModel) || null,
    embeddingDim: (idx && idx.embeddingDim) || 0,
    embeddedChunks: idx && idx.chunks ? idx.chunks.filter((c) => Array.isArray(c.embedding)).length : 0,
    embeddingError: (idx && idx.embeddingError) || null,
    updatedAt: idx ? idx.updatedAt : null,
    error: lastError
  };
}

module.exports = {
  init,
  ingest,
  retrieve,
  getStats,
  embeddingsEnabled,
  embedTexts,
  chunkText,
  tokenize
};
