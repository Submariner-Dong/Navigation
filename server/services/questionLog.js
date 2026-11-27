/**
 * 匿名问答日志（第一期）
 *
 * 保存位置：server/data/questions/YYYY-MM-DD.jsonl（你的电脑上，不在用户手机）
 * 每条记录包含：问题、完整回答、知识库引用、回答方式、耗时、匿名 userId 等。
 * 不记录姓名/手机号/IP；问题和回答里的手机号、身份证号、邮箱会打码。
 *
 * 设计原则：
 *   - 写日志失败不影响 AI 回答（fire-and-forget）；
 *   - 永久保留（按用户要求），不自动删除；
 *   - 只有 /api/admin/* 带 ADMIN_TOKEN 才能读取。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const LOG_DIR = process.env.QUESTION_LOG_DIR || path.join(__dirname, '..', 'data', 'questions');

function ensureDir() {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

function dateKey(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fileFor(key) {
  return path.join(LOG_DIR, `${key}.jsonl`);
}

function redact(text) {
  return String(text == null ? '' : text)
    .replace(/1[3-9]\d{9}/g, '[已隐去]')
    .replace(/\b\d{17}[\dXx]\b/g, '[已隐去]')
    .replace(/[\w.+-]+@[\w.-]+\.\w+/g, '[已隐去]')
    .replace(/\b\d{16,19}\b/g, '[已隐去]');
}

function sanitizeUserId(value) {
  const s = String(value || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
  return s || 'anonymous';
}

function sanitizeReferences(refs) {
  if (!Array.isArray(refs)) return [];
  return refs.slice(0, 6).map((r) => ({
    documentName: String(r.documentName || r.source || ''),
    score: Number(r.score) || 0,
    content: redact(String(r.content || '').slice(0, 200))
  }));
}

/**
 * 写入一条问答记录。
 * @param {Object} record
 */
function log(record = {}) {
  const now = new Date();
  const entry = {
    id: `q_${now.getTime()}_${crypto.randomBytes(3).toString('hex')}`,
    ts: now.toISOString(),
    userId: sanitizeUserId(record.userId),
    sessionId: String(record.sessionId || record.conversationId || '').slice(0, 80),
    mode: record.mode === 'expert' ? 'expert' : 'diagnosis',
    doctorName: record.doctorName || '',
    department: record.department || '',
    query: redact(record.query),
    answer: redact(record.answer),
    answerMode: record.answerMode || '',
    provider: record.provider || '',
    references: sanitizeReferences(record.references),
    referencesCount: Number(record.referencesCount) || 0,
    topScore: Number(record.topScore) || 0,
    success: record.success !== false,
    code: record.code || null,
    latencyMs: Number(record.latencyMs) || 0,
    severity: record.severity || '',
    suggestions: Array.isArray(record.suggestions) ? record.suggestions.slice(0, 6).map((s) => redact(s)) : [],
    reviewStatus: '',
    reviewComment: '',
    reviewedBy: '',
    reviewedAt: ''
  };

  try {
    ensureDir();
    fs.appendFile(fileFor(dateKey(now)), `${JSON.stringify(entry)}\n`, () => {});
  } catch (e) {
    console.warn('[questionLog] 写入失败（不影响回答）:', e.message);
  }
  return entry;
}

function listFiles() {
  try {
    ensureDir();
    return fs
      .readdirSync(LOG_DIR)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f))
      .sort()
      .reverse();
  } catch (e) {
    return [];
  }
}

function readFileEntries(file) {
  try {
    const raw = fs.readFileSync(path.join(LOG_DIR, file), 'utf8');
    return raw
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        try {
          return JSON.parse(line);
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);
  } catch (e) {
    return [];
  }
}

/**
 * 读取问答记录
 * @param {Object} options { days=7, mode='', q='', limit=500, all=false }
 */
function readEntries(options = {}) {
  const days = options.days === undefined ? 7 : Number(options.days);
  const mode = options.mode || '';
  const keyword = (options.q || '').trim().toLowerCase();
  const limit = Math.min(Math.max(Number(options.limit) || 500, 1), 5000);

  const files = listFiles();
  let selected = files;
  if (days > 0) {
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - (days - 1));
    const cutoffKey = dateKey(cutoff);
    selected = files.filter((f) => f.slice(0, 10) >= cutoffKey);
  }

  let entries = [];
  for (const file of selected) entries = entries.concat(readFileEntries(file));

  if (mode) entries = entries.filter((e) => e.mode === mode);
  if (keyword) {
    entries = entries.filter(
      (e) =>
        String(e.query || '').toLowerCase().includes(keyword) ||
        String(e.answer || '').toLowerCase().includes(keyword)
    );
  }

  entries.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
  return entries.slice(0, limit);
}

function getStats(entries) {
  const today = dateKey(new Date());
  const users = new Set();
  const sessions = new Set();
  let diagnosis = 0;
  let expert = 0;
  let kbMiss = 0;
  let success = 0;
  let failed = 0;
  let latencySum = 0;
  let latencyCount = 0;

  for (const e of entries) {
    users.add(e.userId || 'anonymous');
    sessions.add(e.sessionId || e.conversationId || e.id);
    if (e.mode === 'expert') expert++;
    else diagnosis++;
    if (e.success) success++;
    else failed++;
    if (e.mode === 'expert' && e.success && (e.referencesCount === 0 || e.answerMode === 'retrieval-fallback')) {
      kbMiss++;
    }
    if (e.latencyMs > 0) {
      latencySum += e.latencyMs;
      latencyCount++;
    }
  }

  return {
    total: entries.length,
    today: entries.filter((e) => String(e.ts).slice(0, 10) === today).length,
    uniqueUsers: users.size,
    sessions: sessions.size,
    diagnosis,
    expert,
    kbMiss,
    success,
    failed,
    avgLatencyMs: latencyCount ? Math.round(latencySum / latencyCount) : 0
  };
}

function normalizeQuestion(q) {
  return String(q || '')
    .replace(/[\s，。！？、,.!?;；:：""''（）()【】\[\]]/g, '')
    .toLowerCase();
}

function getTopQuestions(entries, limit = 10) {
  const map = new Map();
  for (const e of entries) {
    const key = normalizeQuestion(e.query);
    if (!key) continue;
    if (!map.has(key)) map.set(key, { query: e.query, count: 0 });
    map.get(key).count++;
  }
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

function groupSessions(entries) {
  const map = new Map();
  for (const e of entries) {
    const sid = e.sessionId || e.conversationId || e.id;
    if (!map.has(sid)) {
      map.set(sid, {
        sessionId: sid,
        userId: e.userId,
        mode: e.mode,
        doctorName: e.doctorName || '',
        department: e.department || '',
        startTs: e.ts,
        endTs: e.ts,
        messages: []
      });
    }
    const s = map.get(sid);
    s.messages.push(e);
    if (String(e.ts) < String(s.startTs)) s.startTs = e.ts;
    if (String(e.ts) > String(s.endTs)) s.endTs = e.ts;
    if (e.mode === 'expert' && e.doctorName) s.doctorName = e.doctorName;
    if (e.department) s.department = e.department;
  }

  return [...map.values()]
    .map((s) => ({
      ...s,
      count: s.messages.length,
      messages: s.messages.sort((a, b) => String(a.ts).localeCompare(String(b.ts)))
    }))
    .sort((a, b) => String(b.endTs).localeCompare(String(a.endTs)));
}

function csvEscape(value) {
  const s = String(value == null ? '' : value).replace(/"/g, '""');
  return `"${s}"`;
}

function toCsv(entries) {
  const headers = [
    '时间',
    '匿名用户',
    '会话ID',
    '模式',
    '医生',
    '科室',
    '问题',
    'AI回答',
    '回答方式',
    '知识库命中数',
    '最高匹配度',
    '引用文档',
    '是否成功',
    '错误码',
    '耗时ms',
    '专家判定',
    '专家备注'
  ];

  const rows = entries.map((e) => {
    const refs = (e.references || []).map((r) => r.documentName).join('；');
    return [
      e.ts,
      e.userId,
      e.sessionId || '',
      e.mode === 'expert' ? '专家咨询' : '智能分诊',
      e.doctorName,
      e.department,
      e.query,
      e.answer,
      e.answerMode,
      e.referencesCount,
      e.topScore,
      refs,
      e.success ? '是' : '否',
      e.code || '',
      e.latencyMs,
      e.reviewStatus || '',
      e.reviewComment || ''
    ]
      .map(csvEscape)
      .join(',');
  });

  return `\uFEFF${headers.map(csvEscape).join(',')}\n${rows.join('\n')}\n`;
}

function toMarkdown(entries) {
  const lines = [];
  for (const e of entries) {
    lines.push(`## ${e.ts} · ${e.mode === 'expert' ? '专家咨询' : '智能分诊'}`);
    lines.push('');
    lines.push(`- 匿名用户：${e.userId}`);
    if (e.doctorName) lines.push(`- 医生：${e.doctorName}`);
    if (e.department) lines.push(`- 科室：${e.department}`);
    lines.push(`- 回答方式：${e.answerMode || '-'} / 命中 ${e.referencesCount} 段 / 最高 ${e.topScore}`);
    lines.push('');
    lines.push(`**问题**：${e.query}`);
    lines.push('');
    lines.push(`**回答**：${e.answer}`);
    if (e.references && e.references.length) {
      lines.push('');
      lines.push('**引用**：');
      for (const r of e.references) lines.push(`- ${r.documentName}（${r.score}）`);
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  }
  return lines.join('\n');
}

module.exports = {
  LOG_DIR,
  log,
  readEntries,
  getStats,
  getTopQuestions,
  groupSessions,
  toCsv,
  toMarkdown,
  redact,
  dateKey
};
