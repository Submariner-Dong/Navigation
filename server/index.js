/**
 * 青芽智医网站后端服务
 *
 * 一个进程同时提供：
 *   - /api/*  AI 代理（密钥只在服务端）
 *   - /api/qr 二维码生成（比赛/答辩现场可直接扫码）
 *   - /       前端静态资源（client/dist，构建后即可单进程部署）
 *
 * 启动：npm start
 */
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const QRCode = require('qrcode');

const aiRouter = require('./routes/ai');
const adminRouter = require('./routes/admin');
const progressRouter = require('./routes/progress');
const llm = require('./services/llm');
const rag = require('./services/rag');

const app = express();
const PORT = Number(process.env.PORT || 3001) || 3001;
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// ===== 轻量限流：防止演示环境被刷爆 API =====
const rateBuckets = new Map();
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX = Number(process.env.RATE_LIMIT_PER_MIN || 40) || 40;

app.use('/api/ai', (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const hits = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (hits.length >= RATE_MAX) {
    return res.status(429).json({
      success: false,
      error: '请求过于频繁，请稍后再试',
      code: 'RATE_LIMITED'
    });
  }
  hits.push(now);
  rateBuckets.set(ip, hits);
  next();
});

// ===== 健康检查 =====
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'qingya-web-server',
    time: new Date().toISOString(),
    // 兼容旧前端字段
    aiConfigured: {
      deepseek: Boolean(process.env.DEEPSEEK_API_KEY),
      dify: Boolean(process.env.DIFY_API_KEY)
    },
    ai: llm.getStatus(),
    expert: {
      backend: (process.env.EXPERT_BACKEND || 'local').toLowerCase(),
      kb: rag.getStats()
    },
    staticReady: fs.existsSync(path.join(CLIENT_DIST, 'index.html'))
  });
});

// ===== 前端可读取的公开配置（不含密钥） =====
app.get('/api/config', (req, res) => {
  const ai = llm.getStatus();
  res.json({
    success: true,
    ai: { label: ai.label, configured: ai.configured, mock: ai.mock, model: ai.model },
    expert: {
      backend: (process.env.EXPERT_BACKEND || 'local').toLowerCase(),
      kb: rag.getStats()
    },
    demoMode: !ai.configured,
    publicBaseUrl: process.env.PUBLIC_BASE_URL || ''
  });
});

// ===== 二维码（比赛现场分享用） =====
app.get('/api/qr', async (req, res) => {
  let target = String(req.query.url || process.env.PUBLIC_BASE_URL || '').trim();
  if (!target) {
    const proto = req.get('x-forwarded-proto') || req.protocol;
    target = `${proto}://${req.get('host')}/`;
  }
  if (!/^https?:\/\//i.test(target)) target = `https://${target}`;
  if (target.length > 1200) {
    return res.status(400).json({ success: false, error: 'URL 过长' });
  }

  const width = Math.min(Math.max(Number(req.query.size) || 360, 120), 1024);
  try {
    const buf = await QRCode.toBuffer(target, {
      type: 'png',
      width,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#111827', light: '#ffffff' }
    });
    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=300');
    res.send(buf);
  } catch (error) {
    res.status(500).json({ success: false, error: '二维码生成失败', detail: error.message });
  }
});

// ===== AI 路由 =====
app.use('/api/ai', aiRouter);

// ===== 数据后台（需要 ADMIN_TOKEN）=====
app.use('/api/admin', adminRouter);

// ===== 本地转写进度 =====
app.use('/api', progressRouter);

// ===== 前端静态资源（构建后单进程部署） =====
const hasClient = fs.existsSync(path.join(CLIENT_DIST, 'index.html'));
if (hasClient) {
  app.use(
    express.static(CLIENT_DIST, {
      index: false,
      maxAge: '1h',
      setHeaders(res, filePath) {
        if (/index\.html$/.test(filePath)) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      }
    })
  );

  // Hash 路由本身不需要 fallback，但保留以兼容直接访问 /qr 等路径
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.type('text/plain').send(
      '后端已启动，但前端尚未构建。\n请在 client 目录执行 npm run build，然后重启本服务。'
    );
  });
}

// ===== 全局错误处理 =====
app.use((err, req, res, next) => {
  console.error('[Server] 未捕获错误:', err);
  res.status(500).json({ success: false, error: '服务器内部错误', code: 'INTERNAL_ERROR' });
});

// ===== 启动 =====
(async () => {
  try {
    await rag.init();
  } catch (error) {
    console.warn('[kb] 初始化失败（专家分身将退化为无知识库模式）:', error.message);
  }

  app.listen(PORT, () => {
    const ai = llm.getStatus();
    const kb = rag.getStats();
    console.log('===========================================');
    console.log('  青芽智医网站服务已启动');
    console.log(`  地址: http://localhost:${PORT}`);
    console.log(`  AI 提供方: ${ai.label}${ai.model ? ` (${ai.model})` : ''}`);
    console.log(`  专家分身: ${(process.env.EXPERT_BACKEND || 'local').toLowerCase()} · 知识库 ${kb.documents} 篇 / ${kb.chunks} 段`);
    if (kb.embeddingModel) {
      console.log(`  向量检索: ${kb.embeddingModel} · ${kb.embeddedChunks}/${kb.chunks} 段 · ${kb.embeddingDim} 维`);
    } else {
      console.log('  向量检索: 未启用（仅 BM25）');
    }
    console.log(`  前端静态资源: ${hasClient ? '已加载' : '未构建'}`);
    console.log('===========================================');
  });
})();
