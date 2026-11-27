/**
 * 本地转写进度（只读，本地可视化用）
 *
 *   GET /api/transcribe-progress
 */
const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const PROGRESS_FILE = path.join(__dirname, '..', 'data', 'transcribe-progress.json');

router.get('/transcribe-progress', (req, res) => {
  try {
    if (!fs.existsSync(PROGRESS_FILE)) {
      return res.json({ success: false, error: '进度监控尚未启动' });
    }
    const data = JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf8'));
    return res.json({ success: true, ...data });
  } catch (e) {
    return res.json({ success: false, error: e.message });
  }
});

module.exports = router;
