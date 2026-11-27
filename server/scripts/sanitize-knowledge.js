/**
 * 知识库文本清洗（可重复运行）
 *
 * 目的：
 *   - 去掉论文里的通信作者联系方式；
 *   - 把门诊笔记里的具体个案数值/具体报价改成概括表述；
 *   - 兜底删除已知患者姓名。
 *
 * 用法：cd server && node scripts/sanitize-knowledge.js
 */
const fs = require('fs');
const path = require('path');

const KB_DIR = process.env.KB_DIR || path.join(__dirname, '..', 'knowledge');

const REPLACEMENTS = [
  [/如本例骨高度约\s*\d+\s*毫米，而种植体需要\s*\d+\s*毫米/g, '骨高度不足时'],
  [/本例/g, '部分患者'],
  [/费用：总费用不超过\s*[\d.]+\s*万元，其中种植体部分约\s*[\d.]+\s*万元、植骨部分约\s*[\d.]+\s*余元；具体因人而异，以实际为准。/g,
    '费用与种植数量、是否需要植骨相关，单颗通常在万元级别；具体以面诊报价为准。'],
  [/单颗种植修复（含种植体、牙冠材料）全程费用在一万元以内。/g,
    '单颗种植修复（含种植体、牙冠材料）通常在万元级别，具体以面诊报价为准。'],
  [/需要种两颗并配合植骨的病例，总费用大致在两万元以内（植骨部分另需数千元）。/g,
    '需要种两颗并配合植骨的病例，费用会相应增加（植骨部分另需数千元），具体以面诊报价为准。'],
  [/欧洲进口的知名品牌/g, '临床上常用的知名品牌'],
  [/欧洲进口/g, '临床上常用'],
  [/电话：\[已隐去\]/g, ''],
  [/Email[：:]\s*\[邮箱已隐去\]/g, ''],
  [/(付士杰|付世杰|齐小丽|许卫星|许卫清|罗晓|张宇|王一新|朱老师|刘啸天|孙明|曾明)/g, '[已隐去]']
];

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (/\.(md|txt)$/i.test(ent.name)) out.push(full);
  }
  return out;
}

let changed = 0;
for (const file of walk(KB_DIR)) {
  if (path.basename(file).toLowerCase() === 'readme.md') continue;
  let text = fs.readFileSync(file, 'utf8');
  const before = text;
  for (const [re, rep] of REPLACEMENTS) text = text.replace(re, rep);
  // 去掉整行的通信作者/联系方式
  text = text
    .split('\n')
    .filter((line) => !/^\s*通信作者[:：]/.test(line))
    .filter((line) => !/^\s*(Email|邮箱)[:：]\s*$/.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
  if (text !== before) {
    fs.writeFileSync(file, text, 'utf8');
    changed++;
    console.log('清洗:', path.relative(KB_DIR, file));
  }
}
console.log(`完成，修改 ${changed} 个文件。`);
