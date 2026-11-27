<template>
  <div class="progress-page">
    <TopBar title="转写进度" back hide-on-desktop />

    <div class="progress-wrap">
      <header class="progress-hero">
        <p class="progress-hero__eyebrow">本地 large-v3 · 后台任务</p>
        <h1 class="progress-hero__title">对比转写进度</h1>
        <p class="progress-hero__desc">
          #1 / #3 / #4 / #7 / School 依次转写；本页每 5 秒刷新一次。
        </p>
      </header>

      <section v-if="!data" class="progress-card progress-empty">
        {{ error || '正在读取进度…' }}
      </section>

      <template v-else>
        <section class="progress-card">
          <div class="progress-summary">
            <div>
              <span class="progress-summary__num">{{ data.overallPercent }}%</span>
              <span class="progress-summary__label">总进度</span>
            </div>
            <div>
              <span class="progress-summary__num">{{ data.doneCount }}/{{ data.totalCount }}</span>
              <span class="progress-summary__label">已完成</span>
            </div>
            <div>
              <span class="progress-summary__num">{{ data.running ? '进行中' : '已完成' }}</span>
              <span class="progress-summary__label">状态</span>
            </div>
            <div>
              <span class="progress-summary__num">{{ formatTime(data.updatedAt) }}</span>
              <span class="progress-summary__label">更新时间</span>
            </div>
          </div>

          <div class="progress-bar progress-bar--lg">
            <div class="progress-bar__fill" :style="{ width: data.overallPercent + '%' }"></div>
          </div>

          <p v-if="data.current" class="progress-current">
            当前：<b>{{ data.current.label }}</b>
            · {{ data.current.percent }}%
            · 已用 {{ formatDuration(data.current.elapsed) }}
            · 预计剩余 {{ formatDuration(data.current.remaining) }}
          </p>
        </section>

        <section class="progress-list">
          <article v-for="file in data.files" :key="file.key" class="progress-item" :class="'is-' + file.status">
            <div class="progress-item__head">
              <span class="progress-item__label">{{ file.label }}</span>
              <span class="progress-item__duration">{{ file.duration }} 分钟</span>
              <span class="progress-item__status">{{ statusText(file.status) }}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar__fill" :style="{ width: file.percent + '%' }"></div>
            </div>
            <div class="progress-item__meta">
              <span>{{ file.percent }}%</span>
              <span v-if="file.status === 'running'">已用 {{ formatDuration(file.elapsed) }} · 剩余 {{ formatDuration(file.remaining) }}</span>
              <span v-else-if="file.status === 'done'">已生成 {{ file.output }}</span>
              <span v-else>等待前一段完成</span>
            </div>
          </article>
        </section>

        <p v-if="data.error" class="progress-error">{{ data.error }}</p>
      </template>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import TopBar from '@/components/TopBar.vue';

const data = ref(null);
const error = ref('');
let timer = null;

async function load() {
  try {
    const res = await fetch('/api/transcribe-progress');
    const json = await res.json();
    if (!json.success) {
      error.value = json.error || '读取进度失败';
      return;
    }
    data.value = json;
    error.value = '';
  } catch (e) {
    error.value = e.message || '读取进度失败';
  }
}

function statusText(status) {
  if (status === 'done') return '已完成';
  if (status === 'running') return '转写中';
  return '等待中';
}

function formatDuration(seconds) {
  const s = Number(seconds) || 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} 小时 ${m} 分`;
  return `${m} 分钟`;
}

function formatTime(ts) {
  if (!ts) return '-';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '-';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

onMounted(() => {
  load();
  timer = setInterval(load, 5000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>

<style scoped>
.progress-page {
  min-height: 100vh;
  background: var(--bg-soft);
  padding-bottom: calc(var(--nav-height) + 32px);
}

@media (min-width: 768px) {
  .progress-page {
    padding-bottom: 48px;
  }
}

.progress-wrap {
  max-width: 860px;
  margin: 0 auto;
  padding: 24px var(--gutter) 0;
}

.progress-hero {
  padding: 8px 0 18px;
}

.progress-hero__eyebrow {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand-deep);
  letter-spacing: 0.05em;
  margin-bottom: 8px;
}

.progress-hero__title {
  font-size: 28px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.03em;
  margin-bottom: 6px;
}

.progress-hero__desc {
  font-size: 13px;
  color: var(--ink-3);
  line-height: 1.7;
}

.progress-card {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 22px;
  margin-bottom: 14px;
}

.progress-empty {
  color: var(--ink-4);
  font-size: 13.5px;
}

.progress-summary {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 18px;
}

.progress-summary > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.progress-summary__num {
  font-size: 20px;
  font-weight: 700;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.progress-summary__label {
  font-size: 11.5px;
  color: var(--ink-4);
}

.progress-bar {
  height: 8px;
  background: var(--bg-mute);
  border-radius: var(--r-pill);
  overflow: hidden;
}

.progress-bar--lg {
  height: 12px;
}

.progress-bar__fill {
  height: 100%;
  border-radius: var(--r-pill);
  background: linear-gradient(90deg, var(--brand), var(--brand-deep));
  transition: width 0.6s var(--ease);
}

.progress-current {
  margin-top: 12px;
  font-size: 12.5px;
  color: var(--ink-3);
}

.progress-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.progress-item {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  padding: 14px 16px;
}

.progress-item.is-running {
  border-color: var(--brand-line);
}

.progress-item.is-done {
  opacity: 0.8;
}

.progress-item__head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.progress-item__label {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.progress-item__duration {
  font-size: 11.5px;
  color: var(--ink-4);
}

.progress-item__status {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--brand-deep);
}

.progress-item__meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 6px;
  font-size: 11.5px;
  color: var(--ink-4);
}

.progress-error {
  color: var(--danger);
  font-size: 12.5px;
}

@media (max-width: 767px) {
  .progress-wrap {
    padding-top: 8px;
  }

  .progress-hero__title {
    font-size: 24px;
  }

  .progress-summary {
    grid-template-columns: repeat(2, 1fr);
  }

  .progress-card {
    padding: 16px;
  }
}
</style>
