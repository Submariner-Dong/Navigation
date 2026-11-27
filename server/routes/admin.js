/**
 * 数据后台 API（第一期）
 *
 * 所有接口都需要 ADMIN_TOKEN：
 *   header: x-admin-token: <ADMIN_TOKEN>
 * 或 query: ?token=<ADMIN_TOKEN>（只建议本机临时调试用）
 *
 *   GET /api/admin/questions?days=7&mode=&q=&limit=200
 *   GET /api/admin/questions/export?days=7&mode=   → CSV
 *   GET /api/admin/stats?days=7
 */
const express = require('express');
const questionLog = require('../services/questionLog');

const router = express.Router();

function adminToken() {
  return (process.env.ADMIN_TOKEN || '').trim();
}

function requireAdmin(req, res, next) {
  const expected = adminToken();
  if (!expected) {
    return res.status(503).json({
      success: false,
      error: '未配置 ADMIN_TOKEN，请在 server/.env 中设置后再使用数据后台',
      code: 'ADMIN_NOT_CONFIGURED'
    });
  }

  const provided = String(req.get('x-admin-token') || req.query.token || '').trim();
  if (!provided || provided !== expected) {
    return res.status(401).json({
      success: false,
      error: '后台令牌不正确',
      code: 'ADMIN_UNAUTHORIZED'
    });
  }
  return next();
}

router.use(requireAdmin);

router.get('/questions', (req, res) => {
  const days = req.query.days === undefined ? 7 : Number(req.query.days);
  const mode = String(req.query.mode || '').trim();
  const q = String(req.query.q || '').trim();
  const limit = Number(req.query.limit) || 500;

  const entries = questionLog.readEntries({ days, mode, q, limit });
  return res.json({
    success: true,
    entries,
    sessions: questionLog.groupSessions(entries),
    stats: questionLog.getStats(entries),
    topQuestions: questionLog.getTopQuestions(entries, 10),
    filters: { days, mode, q, limit }
  });
});

router.get('/questions/export', (req, res) => {
  const days = req.query.days === undefined ? 7 : Number(req.query.days);
  const mode = String(req.query.mode || '').trim();
  const entries = questionLog.readEntries({ days, mode, limit: 5000 });
  const csv = questionLog.toCsv(entries);
  const stamp = new Date().toISOString().slice(0, 10);
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="questions-${stamp}.csv"`);
  return res.send(csv);
});

router.get('/stats', (req, res) => {
  const days = req.query.days === undefined ? 7 : Number(req.query.days);
  const entries = questionLog.readEntries({ days, limit: 5000 });
  return res.json({
    success: true,
    sessions: questionLog.groupSessions(entries),
    stats: questionLog.getStats(entries),
    topQuestions: questionLog.getTopQuestions(entries, 10)
  });
});

module.exports = router;
