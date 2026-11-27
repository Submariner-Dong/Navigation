<template>
  <div class="admin-page">
    <TopBar title="数据后台" back hide-on-desktop />

    <div class="admin-wrap">
      <header class="admin-hero">
        <p class="admin-hero__eyebrow">青芽齿间 · 内部数据</p>
        <h1 class="admin-hero__title">匿名问答记录</h1>
        <p class="admin-hero__desc">
          数据保存在这台电脑的 <code>server/data/questions/</code>，不会上传到用户手机；仅用于知识库改进。
        </p>
      </header>

      <section v-if="!token" class="admin-login">
        <label class="admin-login__label" for="admin-token">ADMIN_TOKEN</label>
        <input
          id="admin-token"
          v-model.trim="tokenInput"
          class="admin-login__input"
          type="password"
          placeholder="在 server/.env 中查看 ADMIN_TOKEN"
          @keyup.enter="login"
        />
        <button class="btn btn--primary" @click="login">进入后台</button>
        <p v-if="error" class="admin-error">{{ error }}</p>
      </section>

      <template v-else>
        <section class="admin-stats">
          <div class="admin-stat"><span class="admin-stat__num">{{ stats.sessions }}</span><span class="admin-stat__label">问诊会话</span></div>
          <div class="admin-stat"><span class="admin-stat__num">{{ stats.total }}</span><span class="admin-stat__label">问答条数</span></div>
          <div class="admin-stat"><span class="admin-stat__num">{{ stats.today }}</span><span class="admin-stat__label">今日</span></div>
          <div class="admin-stat"><span class="admin-stat__num">{{ stats.uniqueUsers }}</span><span class="admin-stat__label">匿名用户</span></div>
          <div class="admin-stat"><span class="admin-stat__num">{{ stats.diagnosis }}</span><span class="admin-stat__label">智能分诊</span></div>
          <div class="admin-stat"><span class="admin-stat__num">{{ stats.expert }}</span><span class="admin-stat__label">专家咨询</span></div>
          <div class="admin-stat"><span class="admin-stat__num">{{ stats.kbMiss }}</span><span class="admin-stat__label">知识库未命中</span></div>
          <div class="admin-stat"><span class="admin-stat__num">{{ stats.avgLatencyMs }}</span><span class="admin-stat__label">平均耗时 ms</span></div>
        </section>

        <section class="admin-toolbar">
          <div class="admin-filters">
            <select v-model.number="days" class="admin-select" @change="load">
              <option :value="1">今天</option>
              <option :value="7">最近 7 天</option>
              <option :value="30">最近 30 天</option>
              <option :value="0">全部</option>
            </select>
            <select v-model="mode" class="admin-select" @change="load">
              <option value="">全部分诊/专家</option>
              <option value="diagnosis">只看智能分诊</option>
              <option value="expert">只看专家咨询</option>
            </select>
            <input v-model.trim="q" class="admin-search" placeholder="搜索问题或回答" @keyup.enter="load" />
            <button class="admin-btn" @click="load">刷新</button>
          </div>
          <div class="admin-toolbar__right">
            <button class="admin-btn" @click="exportCsv">导出 CSV</button>
            <button class="admin-btn admin-btn--ghost" @click="logout">退出</button>
          </div>
        </section>

        <p v-if="error" class="admin-error">{{ error }}</p>

        <section v-if="topQuestions.length" class="admin-top">
          <div class="admin-section-head">
            <h2 class="admin-section-title">高频问题</h2>
            <span class="admin-section-hint">去标点后精确统计</span>
          </div>
          <div class="admin-top__chips">
            <span v-for="t in topQuestions" :key="t.query" class="admin-top__chip">
              {{ t.query }}<b>{{ t.count }}</b>
            </span>
          </div>
        </section>

        <section class="admin-list">
          <article v-for="session in sessions" :key="session.sessionId" class="admin-item">
            <header class="admin-item__head">
              <span class="admin-tag" :class="session.mode === 'expert' ? 'admin-tag--blue' : 'admin-tag--green'">
                {{ session.mode === 'expert' ? '专家咨询' : '智能分诊' }}
              </span>
              <span v-if="session.doctorName" class="admin-tag admin-tag--soft">{{ session.doctorName }}</span>
              <span v-if="session.department" class="admin-tag admin-tag--soft">{{ session.department }}</span>
              <span class="admin-item__time">{{ formatTime(session.startTs) }} · {{ session.count }} 轮</span>
            </header>

            <p class="admin-item__query">{{ firstQuery(session) }}</p>

            <div class="admin-item__meta">
              <span>匿名 {{ shortUser(session.userId) }}</span>
              <span>会话 {{ shortUser(session.sessionId) }}</span>
              <span>共 {{ session.count }} 轮问答</span>
            </div>

            <details class="admin-item__details">
              <summary>展开 {{ session.count }} 轮问答</summary>
              <div v-for="(msg, idx) in session.messages" :key="msg.id" class="admin-session__qa">
                <p class="admin-session__q"><b>问 {{ idx + 1 }}</b>{{ msg.query }}</p>
                <p class="admin-answer">{{ displayAnswer(msg) }}</p>
                <div class="admin-item__meta">
                  <span>{{ msg.answerMode || '-' }}</span>
                  <span>命中 {{ msg.referencesCount }} 段</span>
                  <span v-if="msg.topScore">最高 {{ (msg.topScore * 100).toFixed(0) }}%</span>
                  <span>{{ msg.latencyMs }}ms</span>
                  <span v-if="!msg.success" class="admin-bad">失败 {{ msg.code }}</span>
                </div>
                <div v-if="msg.references && msg.references.length" class="admin-refs">
                  <p v-for="(r, i) in msg.references" :key="i">《{{ r.documentName }}》 · {{ (r.score * 100).toFixed(0) }}%</p>
                </div>
              </div>
            </details>
          </article>

          <div v-if="!sessions.length" class="admin-empty">
            还没有记录。去 AI 问诊或专家咨询提几个问题，再回来刷新。
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import TopBar from '@/components/TopBar.vue';

const token = ref(sessionStorage.getItem('adminToken') || '');
const tokenInput = ref('');
const sessions = ref([]);
const stats = ref({});
const topQuestions = ref([]);
const days = ref(7);
const mode = ref('');
const q = ref('');
const error = ref('');

function authHeaders() {
  return { 'x-admin-token': token.value };
}

async function load() {
  if (!token.value) return;
  error.value = '';
  try {
    const params = new URLSearchParams({
      days: String(days.value),
      mode: mode.value,
      q: q.value,
      limit: '500'
    });
    const res = await fetch(`/api/admin/questions?${params}`, { headers: authHeaders() });
    const data = await res.json();
    if (!res.ok || !data.success) {
      if (res.status === 401) {
        token.value = '';
        sessionStorage.removeItem('adminToken');
      }
      throw new Error(data.error || `请求失败 (${res.status})`);
    }
    sessions.value = data.sessions || [];
    stats.value = data.stats || {};
    topQuestions.value = data.topQuestions || [];
  } catch (e) {
    error.value = e.message || '加载失败';
  }
}

function login() {
  if (!tokenInput.value) return;
  token.value = tokenInput.value;
  sessionStorage.setItem('adminToken', token.value);
  tokenInput.value = '';
  load();
}

function logout() {
  token.value = '';
  tokenInput.value = '';
  sessionStorage.removeItem('adminToken');
  sessions.value = [];
  stats.value = {};
  topQuestions.value = [];
}

async function exportCsv() {
  try {
    const params = new URLSearchParams({ days: String(days.value), mode: mode.value });
    const res = await fetch(`/api/admin/questions/export?${params}`, { headers: authHeaders() });
    if (!res.ok) throw new Error(`导出失败 (${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `questions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    error.value = e.message || '导出失败';
  }
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function shortUser(id) {
  return String(id || 'anonymous').slice(-4);
}

function firstQuery(session) {
  const first = (session.messages || [])[0];
  return first ? first.query : '';
}

function displayAnswer(item) {
  if (!item.answer) return '（无回答）';
  if (item.mode !== 'diagnosis') return item.answer;
  try {
    const j = JSON.parse(item.answer);
    const lines = [];
    if (j.department) lines.push(`科室：${j.department}`);
    if (j.severity) lines.push(`严重程度：${j.severity}`);
    if (j.reason) lines.push(`分析：${j.reason}`);
    if (Array.isArray(j.suggestions) && j.suggestions.length) {
      lines.push(`建议：\n- ${j.suggestions.join('\n- ')}`);
    }
    return lines.join('\n') || item.answer;
  } catch (e) {
    return item.answer;
  }
}

onMounted(() => {
  if (token.value) load();
});
</script>

<style scoped>
.admin-page {
  min-height: 100vh;
  background: var(--bg-soft);
  padding-bottom: calc(var(--nav-height) + 32px);
}

@media (min-width: 768px) {
  .admin-page {
    padding-bottom: 48px;
  }
}

.admin-wrap {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px var(--gutter) 0;
}

.admin-hero {
  padding: 8px 0 22px;
}

.admin-hero__eyebrow {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand-deep);
  letter-spacing: 0.05em;
  margin-bottom: 10px;
}

.admin-hero__title {
  font-size: 30px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.03em;
  margin-bottom: 8px;
}

.admin-hero__desc {
  font-size: 13.5px;
  color: var(--ink-3);
  line-height: 1.7;
}

.admin-hero__desc code {
  font-size: 12.5px;
  background: var(--bg-mute);
  padding: 1px 5px;
  border-radius: 4px;
}

.admin-login {
  max-width: 420px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 24px;
}

.admin-login__label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-4);
  margin-bottom: 8px;
}

.admin-login__input {
  width: 100%;
  padding: 11px 14px;
  border: 1px solid var(--line);
  border-radius: var(--r-sm);
  background: var(--bg-soft);
  margin-bottom: 14px;
  outline: none;
}

.admin-login__input:focus {
  border-color: var(--brand);
  background: #fff;
}

.admin-error {
  margin-top: 12px;
  font-size: 12.5px;
  color: var(--danger);
}

.admin-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}

.admin-stat {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.admin-stat__num {
  font-size: 22px;
  font-weight: 700;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.admin-stat__label {
  font-size: 11px;
  color: var(--ink-4);
}

.admin-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.admin-filters,
.admin-toolbar__right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.admin-select,
.admin-search,
.admin-btn {
  height: 36px;
  border: 1px solid var(--line);
  border-radius: var(--r-sm);
  background: #fff;
  font-size: 12.5px;
  color: var(--ink-3);
  padding: 0 12px;
  outline: none;
}

.admin-search {
  width: 200px;
}

.admin-btn {
  cursor: pointer;
  transition: all var(--dur) var(--ease);
}

.admin-btn:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.admin-btn--ghost {
  background: transparent;
}

.admin-top {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 18px 20px;
  margin-bottom: 14px;
}

.admin-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.admin-section-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.admin-section-hint {
  font-size: 11.5px;
  color: var(--ink-4);
}

.admin-top__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.admin-top__chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border-radius: var(--r-pill);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-size: 12px;
}

.admin-top__chip b {
  background: #fff;
  border-radius: var(--r-pill);
  padding: 0 6px;
  font-size: 10.5px;
}

.admin-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.admin-item {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  padding: 16px 18px;
}

.admin-item__head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.admin-tag {
  padding: 3px 9px;
  border-radius: var(--r-pill);
  font-size: 11px;
  font-weight: 600;
}

.admin-tag--blue {
  background: #eff6ff;
  color: #2563eb;
}

.admin-tag--green {
  background: var(--brand-tint);
  color: var(--brand-deep);
}

.admin-tag--soft {
  background: var(--bg-mute);
  color: var(--ink-3);
}

.admin-item__time {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--ink-4);
  font-variant-numeric: tabular-nums;
}

.admin-item__query {
  font-size: 14.5px;
  font-weight: 550;
  color: var(--ink);
  line-height: 1.6;
  margin-bottom: 8px;
}

.admin-item__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11.5px;
  color: var(--ink-4);
  margin-bottom: 8px;
}

.admin-bad {
  color: var(--danger);
}

.admin-item__details summary {
  cursor: pointer;
  font-size: 12px;
  color: var(--brand-deep);
}

.admin-answer {
  margin-top: 10px;
  padding: 12px 14px;
  border-radius: var(--r-sm);
  background: var(--bg-soft);
  font-size: 13px;
  color: var(--ink-2);
  line-height: 1.75;
  white-space: pre-wrap;
}

.admin-refs {
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--ink-4);
  line-height: 1.8;
}

.admin-session__qa {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
}

.admin-session__qa:first-child {
  margin-top: 10px;
  padding-top: 0;
  border-top: none;
}

.admin-session__q {
  font-size: 13.5px;
  font-weight: 550;
  color: var(--ink);
  line-height: 1.7;
}

.admin-session__q b {
  display: inline-block;
  margin-right: 8px;
  padding: 1px 6px;
  border-radius: var(--r-pill);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-size: 10.5px;
}

.admin-empty {
  text-align: center;
  padding: 40px 20px;
  color: var(--ink-4);
  font-size: 13.5px;
  background: #fff;
  border: 1px dashed var(--line);
  border-radius: var(--r-lg);
}

@media (max-width: 900px) {
  .admin-stats {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (max-width: 767px) {
  .admin-wrap {
    padding-top: 8px;
  }

  .admin-hero__title {
    font-size: 24px;
  }

  .admin-stats {
    grid-template-columns: repeat(2, 1fr);
  }

  .admin-search {
    width: 100%;
  }

  .admin-toolbar {
    align-items: stretch;
  }
}
</style>
