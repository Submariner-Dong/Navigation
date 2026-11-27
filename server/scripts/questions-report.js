/**
 * 问答数据报告（第一期）
 *
 * 用法：
 *   cd server
 *   npm run questions:report -- --days 7
 *   npm run questions:report -- --days 0 --mode expert
 */
require('dotenv').config();
const ql = require('../services/questionLog');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1] !== undefined) return process.argv[i + 1];
  const pref = process.argv.find((a) => a.startsWith(`--${name}=`));
  return pref ? pref.split('=').slice(1).join('=') : fallback;
}

const days = Number(arg('days', '7'));
const mode = arg('mode', '');
const entries = ql.readEntries({ days, mode, limit: 5000 });
const stats = ql.getStats(entries);
const top = ql.getTopQuestions(entries, 20);

console.log('===========================================');
console.log('  青芽齿间 · 匿名问答报告');
console.log(`  范围：${days > 0 ? `最近 ${days} 天` : '全部'}${mode ? ` / ${mode}` : ''}`);
console.log('===========================================');
console.log(`  问答总数: ${stats.total}`);
console.log(`  今日: ${stats.today}`);
console.log(`  匿名用户: ${stats.uniqueUsers}`);
console.log(`  智能分诊: ${stats.diagnosis}  |  专家咨询: ${stats.expert}`);
console.log(`  成功: ${stats.success}  |  失败: ${stats.failed}`);
console.log(`  知识库未命中/降级: ${stats.kbMiss}`);
console.log(`  平均耗时: ${stats.avgLatencyMs} ms`);
console.log('');

if (top.length) {
  console.log('--- 高频问题 ---');
  top.forEach((t, i) => console.log(`${String(i + 1).padStart(2, '0')}. [${t.count}] ${t.query}`));
  console.log('');
}

const gaps = entries.filter(
  (e) => e.mode === 'expert' && e.success && (e.referencesCount === 0 || e.answerMode === 'retrieval-fallback')
);
if (gaps.length) {
  console.log('--- 知识库未命中/降级问题 ---');
  gaps.slice(0, 30).forEach((e, i) => {
    console.log(`${String(i + 1).padStart(2, '0')}. [${e.mode}] ${e.query}`);
  });
  console.log('');
}

console.log('提示：导出给医生复核用 npm run questions:export -- --days 7 --format csv');
