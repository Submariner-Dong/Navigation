/**
 * 从叶颖医生语料目录导入知识库
 *
 * 用法（在 server 目录）：
 *   node scripts/import-corpus.js
 *   FORCE=1 node scripts/import-corpus.js   # 覆盖已生成的会诊笔记
 *
 * 做两件事：
 *   1. 把语料根目录的论文 .txt 复制到 knowledge/papers/（去掉联系方式）；
 *   2. 把选定的门诊录音转写交给同济模型，提炼成「去标识化的通用咨询要点」，
 *      写到 knowledge/consultations/。
 *
 * 注意：
 *   - 原始录音/转写包含真实患者信息，不要直接放进 knowledge/ 或提交 git；
 *   - 生成的笔记仍需人工复核，确认没有姓名、日期、费用个案等可识别信息。
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const llm = require('../services/llm');

const KB_DIR = process.env.KB_DIR || path.join(__dirname, '..', 'knowledge');
const CORPUS_DIR = process.env.CORPUS_DIR || 'E:\\Users\\ASUS\\Documents\\BaiduSyncdisk\\program\\叶颖语料';
const FORCE = String(process.env.FORCE || '').toLowerCase() === '1' || process.env.FORCE === 'true';

const PAPERS = [
  '上颌窦底提升术后成骨效果的影响因素.txt',
  '上颌第一磨牙缺失合并口腔上颌窦瘘种植修复一例.txt',
  '个别正常牙尖交错位的最大力绝对值及其牙位分布的横断面研究.txt',
  '外胚叶发育不全的研究进展_叶颖.txt',
  '拔牙后别“躺平”.txt',
  '美学区引导骨再生对种植体周软组织美学影响的研究进展_李泽远.txt',
  '美学区牙槽骨解剖特征对引导骨再生效果的影响.txt',
  '遗传性牙龈纤维瘤病的研究进展_叶颖.txt'
];

const TRANSCRIPTS = [
  {
    file: 'No.309 Yanchang Middle Road 2_转写.txt',
    title: '门诊咨询：缺牙种植、植骨与费用沟通'
  },
  {
    file: 'Audio_to_Text-main/transcripts/No.309 Yanchang Middle Road 6.md',
    title: '门诊咨询：种植方案、牙周治疗与就诊次数'
  },
  {
    file: 'Audio_to_Text-main/transcripts/No.309 Yanchang Middle Road 9.txt',
    title: '门诊咨询：拔牙后修复与种植时机'
  },
  {
    file: 'Audio_to_Text-main/transcripts/No.309 Yanchang Middle Road 10.txt',
    title: '门诊咨询：多颗缺牙与全口修复选择'
  }
];

const SYSTEM_PROMPT = `你是口腔种植科的医学编辑。下面是一段门诊录音的 ASR 转写，可能有错别字、重复、口语和无关闲聊。

请提取对患者有普遍参考价值的内容，输出 Markdown，结构如下：
## 患者可能关心的问题
- 问题：……
  回答：……
## 叶颖医生的建议 / 注意事项
- ……
## 费用与时间（只做概括）
- ……

要求：
1. 只写转写中明确出现的内容，不要补充转写中没有的医学知识，不要编造研究数据或数字。
2. 删除所有患者姓名、年龄、联系方式、住址、单位、具体就诊日期、具体费用个案；用“部分患者”“因人而异”概括。
3. 不要把某一位患者的具体病情写成通用结论；用“部分患者可能……”表述。
4. 如果本段没有可用内容，只输出“（本段无可用内容）”。
5. 不要输出“医生说”“患者说”这类对话流水账，直接提炼成知识条目。`;

function sanitize(text) {
  return String(text)
    .replace(/[\w.+-]+@[\w.-]+\.\w+/g, '[邮箱已隐去]')
    .replace(/电话[:：]\s*[\d\-+() ]{6,}/g, '电话：[已隐去]')
    .replace(/1[3-9]\d{9}/g, '[手机号已隐去]')
    .replace(/\b\d{17}[\dXx]\b/g, '[证件号已隐去]')
    .replace(/(付士杰|付世杰|齐小丽|许卫星|许卫清|罗晓|张宇|王一新|朱老师|刘啸天|孙明|曾明)/g, '[已隐去]');
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyPapers() {
  const outDir = path.join(KB_DIR, 'papers');
  ensureDir(outDir);
  let count = 0;
  for (const name of PAPERS) {
    const src = path.join(CORPUS_DIR, name);
    if (!fs.existsSync(src)) {
      console.warn('[paper] 不存在，跳过:', src);
      continue;
    }
    let text = fs.readFileSync(src, 'utf8').replace(/\r\n?/g, '\n');
    text = sanitize(text);
    const title = name.replace(/\.txt$/i, '');
    const out = path.join(outDir, `${title}.md`);
    const header = `# ${title}\n\n> 来源：叶颖医生提供的论文原文（已去除联系方式）。\n> 说明：论文用于专业知识检索；面向患者回答时应转化为通俗语言，不直接引用统计数字。\n\n`;
    fs.writeFileSync(out, header + text, 'utf8');
    count++;
    console.log('[paper] 写入', path.relative(KB_DIR, out));
  }
  return count;
}

function splitChunks(text, size = 10000, overlap = 500) {
  const clean = String(text).replace(/\r\n?/g, '\n').replace(/^\s*#.*\n/, '');
  const chunks = [];
  for (let i = 0; i < clean.length; i += size - overlap) {
    chunks.push(clean.slice(i, i + size));
    if (i + size >= clean.length) break;
  }
  return chunks.filter((c) => c.trim().length > 200);
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function summarizeTranscript(item) {
  const src = path.join(CORPUS_DIR, item.file);
  if (!fs.existsSync(src)) {
    console.warn('[transcript] 不存在，跳过:', src);
    return false;
  }

  const slug = item.title.replace(/[\\/:*?"<>|]/g, '-');
  const out = path.join(KB_DIR, 'consultations', `${slug}.md`);
  if (!FORCE && fs.existsSync(out)) {
    console.log('[transcript] 已存在，跳过（FORCE=1 覆盖）:', path.relative(KB_DIR, out));
    return false;
  }

  const raw = fs.readFileSync(src, 'utf8');
  const chunks = splitChunks(raw);
  console.log(`[transcript] ${item.title}：${raw.length} 字，${chunks.length} 段`);

  const summaries = [];
  for (let i = 0; i < chunks.length; i++) {
    const prompt = `这是第 ${i + 1}/${chunks.length} 段转写：\n\n${chunks[i]}`;
    let content = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await llm.chat({
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: prompt }
          ],
          temperature: 0.1,
          maxTokens: 2200
        });
        content = r.content || '';
        break;
      } catch (e) {
        console.warn(`[transcript] 第 ${i + 1} 段失败（${attempt + 1}/2）：`, e.message);
        await sleep(1500);
      }
    }
    if (content && !content.includes('（本段无可用内容）')) summaries.push(content.trim());
    await sleep(400);
  }

  if (!summaries.length) {
    console.warn('[transcript] 没有可用内容:', item.title);
    return false;
  }

  const body = summaries.join('\n\n---\n\n');
  const doc = `# ${item.title}\n\n> 来源：叶颖医生门诊录音转写（已做去标识化处理，仅保留通用咨询要点）。\n> 注意：具体诊疗方案、费用、时间以医生面诊为准；本资料不能替代诊断。\n\n${sanitize(body)}\n`;
  ensureDir(path.dirname(out));
  fs.writeFileSync(out, doc, 'utf8');
  console.log('[transcript] 写入', path.relative(KB_DIR, out), `${doc.length} 字`);
  return true;
}

(async () => {
  console.log('===========================================');
  console.log('  叶颖语料 → 本地知识库');
  console.log('  语料目录:', CORPUS_DIR);
  console.log('  知识库:', KB_DIR);
  console.log('  模型:', llm.getStatus().label, llm.getStatus().model);
  console.log('===========================================');

  const papers = copyPapers();
  let transcripts = 0;
  for (const item of TRANSCRIPTS) {
    if (await summarizeTranscript(item)) transcripts++;
  }

  console.log('-------------------------------------------');
  console.log(`论文: ${papers} 篇；会诊笔记: ${transcripts} 篇`);
  console.log('下一步：cd server && npm run ingest');
  console.log('然后检查 knowledge/ 里有没有残留姓名/日期/费用个案。');
})();
