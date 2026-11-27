/**
 * 重建本地知识库索引
 *
 * 用法：
 *   cd server
 *   npm run ingest
 *
 * 把 .md / .txt / .json 资料放进 server/knowledge/ 即可。
 * JSON 支持三种形态：
 *   [{ "title": "...", "content": "..." }]
 *   { "documents": [ ... ] }
 *   { "items": [ ... ] }
 */
require('dotenv').config();
const rag = require('../services/rag');

(async () => {
  try {
    const stats = await rag.ingest();
    console.log('===========================================');
    console.log('  知识库索引已重建');
    console.log(`  目录: ${stats.dir}`);
    console.log(`  文档: ${stats.documents} 篇`);
    console.log(`  片段: ${stats.chunks} 段`);
    console.log(`  向量: ${stats.embeddingModel ? `${stats.embeddedChunks} 段 / ${stats.embeddingDim} 维（${stats.embeddingModel}）` : '未启用'}`);
    console.log(`  时间: ${stats.updatedAt}`);
    console.log('===========================================');
    if (stats.embeddingError) {
      console.log('向量生成失败：', stats.embeddingError);
      console.log('检查 EMBEDDING_* / AI_* 配置与校园网连接。');
    }
    if (!stats.chunks) {
      console.log('提示：knowledge/ 目录为空。把 Dify 里的文档导出成 .md/.txt/.json 放进去，再跑一次。');
    }
  } catch (error) {
    console.error('索引重建失败:', error);
    process.exit(1);
  }
})();
