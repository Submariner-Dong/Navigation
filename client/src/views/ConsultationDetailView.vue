<template>
  <div class="detail-page">
    <TopBar title="问诊详情" back hide-on-desktop />

    <div class="detail-wrap">
      <template v-if="session">
        <header class="detail-hero">
          <p class="detail-hero__eyebrow">{{ session.type === 'expert' ? '专家咨询' : '智能分诊' }}</p>
          <h1 class="detail-hero__title">{{ session.type === 'expert' ? session.doctorName || '专家' : session.department || '问诊记录' }}</h1>
          <p class="detail-hero__meta">
            {{ session.department || '未记录科室' }} · {{ formatTime(session.createdAt || session.updatedAt) }}
          </p>
        </header>

        <section class="detail-card">
          <div class="detail-chat">
            <div
              v-for="(msg, index) in session.messages"
              :key="index"
              class="detail-msg"
              :class="msg.role === 'user' ? 'detail-msg--user' : 'detail-msg--ai'"
            >
              <div v-if="msg.role !== 'user'" class="detail-msg__avatar">🦷</div>
              <div class="detail-msg__bubble">{{ msg.content }}</div>
            </div>
          </div>

          <div class="detail-actions">
            <button class="detail-btn detail-btn--primary" @click="continueSession">继续提问</button>
            <button class="detail-btn" @click="goBack">返回</button>
          </div>
        </section>
      </template>

      <div v-else class="detail-empty">
        <p>没有找到这条问诊记录，可能已被删除。</p>
        <button class="detail-btn" @click="router.push('/profile')">回到我的</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/TopBar.vue';
import UserDataManager from '@/utils/userDataManager';

const route = useRoute();
const router = useRouter();
const session = ref(null);

const sessionId = computed(() => String(route.params.id || ''));

onMounted(() => {
  session.value = UserDataManager.getConsultationSession(sessionId.value);
});

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function continueSession() {
  router.push({ path: '/ai', query: { session: session.value.id } });
}

function goBack() {
  router.back();
}
</script>

<style scoped>
.detail-page {
  min-height: 100vh;
  background: var(--bg-soft);
  padding-bottom: calc(var(--nav-height) + 32px);
}

@media (min-width: 768px) {
  .detail-page {
    padding-bottom: 48px;
  }
}

.detail-wrap {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px var(--gutter) 0;
}

.detail-hero {
  padding: 8px 0 18px;
}

.detail-hero__eyebrow {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand-deep);
  letter-spacing: 0.05em;
  margin-bottom: 8px;
}

.detail-hero__title {
  font-size: 28px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.03em;
  margin-bottom: 6px;
}

.detail-hero__meta {
  font-size: 13px;
  color: var(--ink-4);
}

.detail-card {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 22px;
}

.detail-chat {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 4px;
}

.detail-msg {
  display: flex;
  gap: 8px;
  max-width: 88%;
  font-size: 14px;
  line-height: 1.75;
}

.detail-msg--user {
  align-self: flex-end;
  justify-content: flex-end;
}

.detail-msg--ai {
  align-self: flex-start;
}

.detail-msg__avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--brand-tint);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.detail-msg__bubble {
  padding: 10px 14px;
  border-radius: 14px;
  white-space: pre-wrap;
  word-break: break-word;
}

.detail-msg--user .detail-msg__bubble {
  background: var(--brand);
  color: #fff;
  border-bottom-right-radius: 4px;
}

.detail-msg--ai .detail-msg__bubble {
  background: var(--bg-soft);
  border: 1px solid var(--line);
  color: var(--ink-2);
  border-bottom-left-radius: 4px;
}

.detail-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--line-soft);
}

.detail-btn {
  padding: 11px 18px;
  border-radius: var(--r-sm);
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-3);
  font-size: 13.5px;
  font-weight: 600;
}

.detail-btn--primary {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.detail-empty {
  background: #fff;
  border: 1px dashed var(--line);
  border-radius: var(--r-lg);
  padding: 40px 20px;
  text-align: center;
  color: var(--ink-4);
  font-size: 13.5px;
}

.detail-empty .detail-btn {
  margin-top: 14px;
}

@media (max-width: 767px) {
  .detail-wrap {
    padding-top: 8px;
  }

  .detail-hero__title {
    font-size: 24px;
  }

  .detail-card {
    padding: 16px;
  }

  .detail-chat {
    max-height: none;
  }
}
</style>
