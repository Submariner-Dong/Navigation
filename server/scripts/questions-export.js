/**
 * 问答数据导出（第一期）
 *
 * 用法：
 *   cd server
 *   npm run questions:export -- --days 7 --format csv
 *   npm run questions:export -- --days 0 --format md
 *
 * 输出目录：server/data/questions/exports/
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const ql = require('../services/questionLog');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1] !== undefined) return process.argv[i + 1];
  const pref = process.argv.find((a) => a.startsWith(`--${name}=`));
  return pref ? pref.split('=').slice(1).join('=') : fallback;
}

const days = Number(arg('days', '7'));
const mode = arg('mode', '');
const format = String(arg('format', 'csv')).toLowerCase();
const entries = ql.readEntries({ days, mode, limit: 5000 });

const stamp = new Date().toISOString().slice(0, 10);
const outDir = path.join(ql.LOG_DIR, 'exports');
fs.mkdirSync(outDir, { recursive: true });

const ext = format === 'md' ? 'md' : 'csv';
const outFile = path.join(outDir, `questions-${stamp}.${ext}`);
const content = format === 'md' ? ql.toMarkdown(entries) : ql.toCsv(entries);
fs.writeFileSync(outFile, content, 'utf8');

console.log('===========================================');
console.log('  问答数据已导出');
console.log(`  记录数: ${entries.length}`);
console.log(`  文件: ${outFile}`);
console.log('===========================================');
console.log('CSV 最后两列「专家判定 / 专家备注」留空，交给医生填写。');
