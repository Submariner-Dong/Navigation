/**
 * 本地对比转写进度监控（后台运行）
 *
 * 读取 large-v3 串行转写日志，写 server/data/transcribe-progress.json，
 * 供 /#/progress 页面轮询显示。
 */
const fs = require('fs');
const path = require('path');

const LOG_PATH =
  process.env.TRANSCRIBE_LOG ||
  'C:\\Users\\26290\\AppData\\Local\\Temp\\dsh-nxg3wA\\whisper_compare\\local_run.log';
const OUT_DIR =
  process.env.TRANSCRIBE_OUT ||
  'C:\\Users\\26290\\AppData\\Local\\Temp\\dsh-nxg3wA\\whisper_compare';
const PROGRESS_FILE = path.join(__dirname, '..', 'data', 'transcribe-progress.json');

const FILES = [
  { key: '1', label: '#1', name: 'No.309 Yanchang Middle Road 1.mp3', output: 'local_1.md', duration: 176.8 },
  { key: '3', label: '#3', name: 'No.309 Yanchang Middle Road 3.mp3', output: 'local_3.md', duration: 122.9 },
  { key: '4', label: '#4', name: 'No.309 Yanchang Middle Road 4.mp3', output: 'local_4.md', duration: 109.3 },
  { key: '7', label: '#7', name: 'No.309 Yanchang Middle Road 7.m4a', output: 'local_7.md', duration: 219.6 },
  { key: 'school', label: 'School', name: 'School of Stomatology, Tongji University Building 1.m4a', output: 'local_school.md', duration: 168.3 }
];

function readLog() {
  try {
    return fs.readFileSync(LOG_PATH, 'utf8');
  } catch (e) {
    return '';
  }
}

function toSeconds(text) {
  if (!text) return 0;
  const parts = text.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(text) || 0;
}

function buildProgress() {
  const text = readLog();
  const now = new Date().toISOString();

  if (!text) {
    return {
      updatedAt: now,
      running: false,
      error: '未找到转写日志，监控可能还没启动',
      overallPercent: 0,
      doneCount: 0,
      totalCount: FILES.length,
      current: null,
      files: FILES.map((f) => ({ ...f, status: 'waiting', percent: 0 }))
    };
  }

  const sections = [...text.matchAll(/===\s*([0-9T:-]+)\s+(.+?)\s*===/g)];
  const currentSection = sections.length ? sections[sections.length - 1] : null;
  const currentPath = currentSection ? currentSection[2] : '';
  const currentFile = FILES.find((f) => currentPath.includes(f.name));

  const flat = text.replace(/[\s\u0000]+/g, '');
  const percents = [...flat.matchAll(/(\d+)%\|/g)].map((m) => Number(m[1]));
  const currentPercent = percents.length ? percents[percents.length - 1] : 0;
  const times = [...flat.matchAll(/\[(\d+:\d+(?::\d+)?)<(\d+:\d+(?::\d+)?)/g)];
  const lastTime = times.length ? times[times.length - 1] : null;
  const elapsed = lastTime ? toSeconds(lastTime[1]) : 0;
  const remaining = lastTime ? toSeconds(lastTime[2]) : 0;

  let doneCount = 0;
  let completedDuration = 0;
  let totalDuration = 0;

  const files = FILES.map((f) => {
    totalDuration += f.duration;
    const outPath = path.join(OUT_DIR, f.output);
    let done = false;
    let mtime = '';
    try {
      if (fs.existsSync(outPath)) {
        done = true;
        mtime = fs.statSync(outPath).mtime.toISOString();
      }
    } catch (e) {
      /* ignore */
    }

    if (done) {
      doneCount++;
      completedDuration += f.duration;
      return { ...f, status: 'done', percent: 100, finishedAt: mtime };
    }

    if (currentFile && currentFile.key === f.key) {
      let pct = currentPercent;
      if (!pct && elapsed) pct = Math.min(99, Math.round((elapsed / (f.duration * 60)) * 100));
      pct = Math.max(0, Math.min(99, pct));
      completedDuration += (f.duration * pct) / 100;
      return {
        ...f,
        status: 'running',
        percent: pct,
        elapsed,
        remaining,
        startedAt: currentSection ? currentSection[1] : ''
      };
    }

    return { ...f, status: 'waiting', percent: 0 };
  });

  const overallPercent = totalDuration ? Math.round((completedDuration / totalDuration) * 1000) / 10 : 0;
  const allDone = doneCount === FILES.length || /DONE/.test(text);

  return {
    updatedAt: now,
    running: !allDone,
    startedAt: sections.length ? sections[0][1] : '',
    current: currentFile
      ? {
          key: currentFile.key,
          label: currentFile.label,
          percent: currentPercent,
          elapsed,
          remaining,
          startedAt: currentSection ? currentSection[1] : ''
        }
      : null,
    overallPercent,
    doneCount,
    totalCount: FILES.length,
    files,
    logTail: text.slice(-500)
  };
}

function tick() {
  const data = buildProgress();
  try {
    fs.mkdirSync(path.dirname(PROGRESS_FILE), { recursive: true });
    fs.writeFileSync(PROGRESS_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.warn('写入进度失败:', e.message);
  }
  if (!data.running) {
    console.log('转写已完成');
    setTimeout(() => process.exit(0), 3000);
    return;
  }
  setTimeout(tick, 10000);
}

tick();
