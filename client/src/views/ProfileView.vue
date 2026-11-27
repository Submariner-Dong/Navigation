<template>
  <div class="page profile">
    <!-- 用户信息卡 -->
    <section class="user-card rise rise-1">
      <div class="user-card__avatar">{{ avatarEmoji }}</div>
      <div class="user-card__info">
        <h2 class="user-card__name">{{ userInfo.name || '未设置昵称' }}</h2>
        <p class="user-card__meta">
          <span v-if="userInfo.phone">{{ maskPhone(userInfo.phone) }}</span>
          <span v-else class="user-card__meta--hint">未绑定手机号</span>
        </p>
      </div>
      <button class="user-card__edit" @click="editProfile">编辑资料</button>
    </section>

    <!-- 健康概览 -->
    <section class="health-card rise rise-2">
      <div class="health-card__main">
        <div class="health-card__head">
          <span class="health-card__label">口腔健康状态</span>
          <span class="tag" :class="healthStatus.cls">{{ healthStatus.text }}</span>
        </div>
        <p class="health-card__desc">{{ healthStatus.desc }}</p>
      </div>
      <div class="health-card__stats">
        <div class="stat">
          <span class="stat__num">{{ stats.aiDiagnosisCount }}</span>
          <span class="stat__label">问诊记录</span>
        </div>
        <div class="stat">
          <span class="stat__num">{{ stats.medicalRecordCount }}</span>
          <span class="stat__label">病历</span>
        </div>
        <div class="stat">
          <span class="stat__num">{{ stats.favoriteArticleCount }}</span>
          <span class="stat__label">收藏</span>
        </div>
        <div class="stat">
          <span class="stat__num">{{ stats.commonDepartmentCount }}</span>
          <span class="stat__label">常用科室</span>
        </div>
      </div>
    </section>

    <!-- 主体：侧边导航 + 内容 -->
    <section class="profile-body rise rise-4">
      <!-- 侧边导航（桌面端） -->
      <aside class="side-nav">
        <h3 class="side-nav__title">我的内容</h3>
        <button
          v-for="tab in tabs"
          :key="tab.value"
          class="side-nav__item"
          :class="{ 'is-active': activeTab === tab.value }"
          @click="activeTab = tab.value"
        >
          <span class="side-nav__label">{{ tab.label }}</span>
          <span class="side-nav__count">{{ tab.count }}</span>
        </button>

        <div class="side-nav__divider"></div>

        <button class="side-nav__action" @click="router.push('/qr')">分享给朋友</button>
        <button class="side-nav__action" @click="triggerImport">导入数据备份</button>
        <button class="side-nav__action" @click="exportData">导出数据备份</button>
        <button class="side-nav__action side-nav__action--danger" @click="logout">
          退出登录并清空数据
        </button>
      </aside>

      <div class="profile-main">
        <!-- 移动端横向标签 -->
        <div class="tabs">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            class="tabs__item"
            :class="{ active: activeTab === tab.value }"
            @click="activeTab = tab.value"
          >
            {{ tab.label }}
            <span v-if="tab.count > 0" class="tabs__badge">{{ tab.count }}</span>
          </button>
        </div>

        <!-- 问诊记录 -->
        <div v-if="activeTab === 'diagnosis'" class="tab-panel">
          <div v-if="diagnosisList.length === 0" class="empty">
            <div class="empty__icon">💬</div>
            <p class="empty__text">暂无问诊记录</p>
            <button class="btn btn--primary btn--sm" style="margin-top: 16px" @click="router.push('/ai')">
              去问诊
            </button>
          </div>
          <div v-else class="record-list">
            <div
              v-for="item in diagnosisList"
              :key="item.id"
              class="record-item record-item--clickable"
              @click="openSession(item)"
            >
              <div class="record-item__head">
                <span class="tag tag--blue">
                  {{ item.type === 'expert' ? `专家咨询 · ${item.doctorName || '专家'}` : displayDept(item.department) }}
                </span>
                <span class="record-item__time">{{ formatTime(item.updatedAt || item.timestamp) }}</span>
              </div>
              <p class="record-item__symptoms">{{ item.symptoms || '（无提问）' }}</p>
              <p class="record-item__reason">{{ item.result || '' }}</p>
              <div class="record-item__actions">
                <span class="record-item__count">{{ (item.messages || []).length }} 条消息</span>
                <button class="link-btn link-btn--danger" @click.stop="removeDiagnosis(item)">删除</button>
              </div>
            </div>
          </div>
        </div>

        <!-- 我的病历 -->
        <div v-if="activeTab === 'records'" class="tab-panel">
          <div v-if="medicalRecords.length === 0" class="empty">
            <div class="empty__icon">📋</div>
            <p class="empty__text">暂无病历记录</p>
            <button class="btn btn--primary btn--sm" style="margin-top: 16px" @click="addMedicalRecord">
              添加病历
            </button>
          </div>
          <div v-else class="record-list">
            <button
              v-for="item in medicalRecords"
              :key="item.id"
              class="record-item record-item--clickable"
              @click="router.push(`/profile/record/${item.id}`)"
            >
              <div class="record-item__head">
                <span class="tag">{{ item.department }}</span>
                <span class="record-item__time">{{ item.visitTime }}</span>
              </div>
              <p class="record-item__symptoms">{{ item.diagnosis }}</p>
              <p class="record-item__reason">医生：{{ item.doctor }}</p>
            </button>
          </div>
        </div>

        <!-- 我的收藏 -->
        <div v-if="activeTab === 'favorites'" class="tab-panel">
          <div v-if="favoriteArticles.length === 0" class="empty">
            <div class="empty__icon">⭐</div>
            <p class="empty__text">暂无收藏内容</p>
            <button class="btn btn--primary btn--sm" style="margin-top: 16px" @click="router.push('/science')">
              去逛逛
            </button>
          </div>
          <div v-else class="fav-grid">
            <button
              v-for="item in favoriteArticles"
              :key="item.id"
              class="fav-item"
              @click="router.push(`/science/${item.id}`)"
            >
              <img v-if="item.imageUrl" :src="item.imageUrl" class="fav-item__img" alt="" />
              <div v-else class="fav-item__video">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5L8 5.5Z" />
                </svg>
              </div>
              <div class="fav-item__body">
                <span class="tag tag--gray">{{ item.type }}</span>
                <p class="fav-item__title">{{ item.title }}</p>
              </div>
            </button>
          </div>
        </div>

        <!-- 常用科室 -->
        <div v-if="activeTab === 'departments'" class="tab-panel">
          <div v-if="commonDepartments.length === 0" class="empty">
            <div class="empty__icon">🏥</div>
            <p class="empty__text">暂无常用科室</p>
          </div>
          <div v-else class="dept-list">
            <button
              v-for="dept in commonDepartments"
              :key="dept.id || dept.name"
              class="dept-item dept-item--clickable"
              @click="goDept(dept)"
            >
              <div class="dept-item__info">
                <span class="dept-item__name">{{ dept.name }}</span>
                <span class="dept-item__count">使用 {{ dept.count || 1 }} 次</span>
              </div>
              <span class="dept-item__arrow">→</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- 移动端账户操作 -->
    <section class="account-actions">
      <button class="account-btn" @click="router.push('/qr')">分享给朋友</button>
      <button class="account-btn" @click="triggerImport">导入数据备份</button>
      <button class="account-btn" @click="exportData">导出数据备份</button>
      <button class="account-btn account-btn--danger" @click="logout">退出登录并清空数据</button>
    </section>

    <input ref="importInput" type="file" accept=".json,application/json" class="hidden-file" @change="handleImport" />

    <!-- 官方渠道 -->
    <section class="official-card">
      <div class="official-card__head">
        <h3 class="official-card__title">官方渠道</h3>
        <span class="official-card__tag">医院官方</span>
      </div>
      <a
        class="official-card__link"
        href="https://kouqiang.tongji.edu.cn/"
        target="_blank"
        rel="noopener noreferrer"
      >
        同济大学附属口腔医院官网
        <span class="official-card__arrow">↗</span>
      </a>
      <p class="official-card__note">
        预约、挂号、停诊等信息请以医院官方渠道为准；本平台为第三方导诊助手，不能替代医院官方服务。
      </p>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onActivated } from 'vue';
import { useRouter } from 'vue-router';
import UserDataManager from '@/utils/userDataManager';
import { showToast, showModal } from '@/utils/toast';

const router = useRouter();

const userInfo = ref({});
const stats = ref({});
const diagnosisList = ref([]);
const medicalRecords = ref([]);
const favoriteArticles = ref([]);
const commonDepartments = ref([]);
const activeTab = ref('diagnosis');
const importInput = ref(null);

const avatarEmoji = computed(() => {
  const url = userInfo.value.avatarUrl || '🦷';
  return url.length <= 4 ? url : '🦷';
});

const healthStatus = computed(() => {
  const count = stats.value.aiDiagnosisCount || 0;
  if (count === 0) {
    return { text: '待评估', cls: 'tag--gray', desc: '尚未进行 AI 问诊，建议先了解自身口腔状况' };
  }
  if (count < 3) {
    return { text: '关注中', cls: 'tag--orange', desc: '已有问诊记录，请注意日常口腔护理' };
  }
  return { text: '保持良好', cls: '', desc: '您已建立口腔健康档案，继续保持定期检查' };
});

const tabs = computed(() => [
  { label: '问诊记录', value: 'diagnosis', count: diagnosisList.value.length },
  { label: '我的病历', value: 'records', count: medicalRecords.value.length },
  { label: '我的收藏', value: 'favorites', count: favoriteArticles.value.length },
  { label: '常用科室', value: 'departments', count: commonDepartments.value.length }
]);

function loadAll() {
  const data = UserDataManager.loadUserData();
  userInfo.value = data.userInfo;
  stats.value = UserDataManager.getStatistics();
  diagnosisList.value = data.medicalData.aiDiagnosisHistory.slice(0, 30);
  medicalRecords.value = data.medicalData.medicalRecords;
  favoriteArticles.value = data.preferences.favoriteArticles;
  commonDepartments.value = (data.preferences.commonDepartments || []).filter(
    (d) => d && d.name && !['待定', '未知', '暂无', '未确定', '未明确'].includes(String(d.name).trim())
  );
}

onMounted(loadAll);
onActivated(loadAll);

function maskPhone(phone) {
  if (!phone || phone.length < 11) return phone;
  return `${phone.slice(0, 3)}****${phone.slice(7)}`;
}

function formatTime(timestamp) {
  if (!timestamp) return '';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function editProfile() {
  router.push('/profile/edit');
}

function openSession(item) {
  router.push(`/profile/consultation/${item.id}`);
}

function goDept(dept) {
  router.push({ path: '/navigation', query: { dept: dept.name } });
}

function displayDept(name) {
  const s = String(name || '').trim();
  return ['', '待定', '未知', '暂无', '未确定', '未明确'].includes(s) ? '待分诊' : s;
}

function addMedicalRecord() {
  router.push('/profile/record/new');
}

async function removeDiagnosis(item) {
  const res = await showModal({
    title: '删除记录',
    content: '确定删除这条问诊记录吗？',
    confirmText: '删除'
  });
  if (res.confirm) {
    UserDataManager.deleteAiDiagnosisRecord(item.id);
    showToast('已删除', { type: 'success' });
    loadAll();
  }
}

function exportData() {
  const json = UserDataManager.exportUserData();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `qingya-chijian-backup-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('数据已导出', { type: 'success' });
}

function triggerImport() {
  importInput.value?.click();
}

async function handleImport(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;

  let text = '';
  try {
    text = await file.text();
  } catch (e) {
    showToast('读取文件失败', { type: 'error' });
    return;
  }

  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    showToast('文件不是有效的 JSON 备份', { type: 'error' });
    return;
  }

  if (!parsed || typeof parsed !== 'object' || (!parsed.userInfo && !parsed.medicalData && !parsed.preferences)) {
    showToast('备份文件结构不正确', { type: 'error' });
    return;
  }

  const res = await showModal({
    title: '导入数据备份',
    content: '导入会用备份文件覆盖当前本机数据（问诊记录、病历、收藏等）。确定继续吗？',
    confirmText: '导入'
  });
  if (!res.confirm) return;

  if (UserDataManager.importUserData(text)) {
    showToast('数据已导入', { type: 'success' });
    loadAll();
  } else {
    showToast('导入失败，请检查备份文件', { type: 'error' });
  }
}

async function logout() {
  const res = await showModal({
    title: '退出登录',
    content: '将清空本机所有用户数据（问诊记录、病历、收藏等），且无法恢复。确定继续吗？',
    confirmText: '确认退出'
  });
  if (res.confirm) {
    UserDataManager.clearUserData();
    localStorage.removeItem('hasCompletedAuth');
    localStorage.removeItem('isGuestMode');
    showToast('已退出', { type: 'success' });
    setTimeout(() => router.replace('/auth'), 600);
  }
}
</script>

<style scoped>
/* ===== 用户卡 ===== */
.user-card {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 26px 28px;
  background: linear-gradient(140deg, #0a1f18 0%, #0f2b21 55%, #123a2c 100%);
  border-radius: var(--r-xl);
  color: #fff;
  position: relative;
  overflow: hidden;
}

.user-card::after {
  content: '';
  position: absolute;
  top: -60%;
  right: -10%;
  width: 55%;
  padding-bottom: 55%;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(16, 185, 129, 0.25) 0%, transparent 65%);
  pointer-events: none;
}

.user-card__avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  flex-shrink: 0;
}

.user-card__info {
  flex: 1;
  min-width: 0;
  position: relative;
  z-index: 1;
}

.user-card__name {
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 4px;
}

.user-card__meta {
  font-size: 13.5px;
  color: rgba(255, 255, 255, 0.72);
}

.user-card__meta--hint {
  color: rgba(255, 255, 255, 0.5);
}

.user-card__edit {
  padding: 9px 18px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  border-radius: var(--r-pill);
  font-size: 13.5px;
  font-weight: 550;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
  transition: all var(--dur) var(--ease);
}

.user-card__edit:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

/* ===== 健康概览 ===== */
.health-card {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 32px;
  padding: 24px 28px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  margin-top: 16px;
}

.health-card__head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.health-card__label {
  font-size: 15px;
  font-weight: 650;
  color: var(--ink);
  letter-spacing: -0.01em;
}

.health-card__desc {
  font-size: 13.5px;
  color: var(--ink-3);
  line-height: 1.6;
}

.health-card__stats {
  display: flex;
  gap: 36px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}

.stat__num {
  font-size: 26px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.stat__label {
  font-size: 12px;
  color: var(--ink-4);
  white-space: nowrap;
}

/* ===== 主体布局 ===== */
.profile-body {
  margin-top: 16px;
}

/* 侧边导航（桌面端显示） */
.side-nav {
  display: none;
}

/* 横向标签（移动端显示） */
.tabs {
  display: flex;
  gap: 6px;
  background: var(--bg);
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  margin-bottom: 12px;
  overflow-x: auto;
}

.tabs__item {
  flex: 1;
  min-width: fit-content;
  padding: 9px 24px;
  border-radius: 9px;
  font-size: 13.5px;
  color: var(--ink-3);
  font-weight: 550;
  white-space: nowrap;
  transition: all var(--dur) var(--ease);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.tabs__item.active {
  background: var(--ink);
  color: #fff;
}

.tabs__badge {
  font-size: 11px;
  background: rgba(15, 23, 42, 0.08);
  padding: 0 6px;
  border-radius: var(--r-pill);
  min-width: 18px;
  text-align: center;
  line-height: 1.6;
}

.tabs__item.active .tabs__badge {
  background: rgba(255, 255, 255, 0.24);
}

/* 桌面端：双栏 */
@media (min-width: 768px) {
  .profile-body {
    display: grid;
    grid-template-columns: 248px 1fr;
    gap: 24px;
    align-items: start;
  }

  .side-nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    background: var(--bg);
    border: 1px solid var(--line);
    border-radius: var(--r-lg);
    padding: 18px 14px;
    position: sticky;
    top: calc(var(--header-h) + 24px);
  }

  .side-nav__title {
    font-size: 12px;
    font-weight: 650;
    color: var(--ink-4);
    letter-spacing: 0.06em;
    padding: 0 12px 10px;
  }

  .side-nav__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 11px 14px;
    border-radius: var(--r-sm);
    font-size: 14.5px;
    font-weight: 500;
    color: var(--ink-2);
    transition: all var(--dur) var(--ease);
    text-align: left;
  }

  .side-nav__item:hover {
    background: var(--bg-soft);
  }

  .side-nav__item.is-active {
    background: var(--brand-tint);
    color: var(--brand-ink);
    font-weight: 650;
  }

  .side-nav__count {
    font-size: 12px;
    color: var(--ink-4);
    font-variant-numeric: tabular-nums;
  }

  .side-nav__item.is-active .side-nav__count {
    color: var(--brand-deep);
  }

  .side-nav__divider {
    height: 1px;
    background: var(--line);
    margin: 12px 6px;
  }

  .side-nav__action {
    padding: 10px 14px;
    border-radius: var(--r-sm);
    font-size: 13.5px;
    color: var(--ink-3);
    text-align: left;
    transition: all var(--dur) var(--ease);
  }

  .side-nav__action:hover {
    background: var(--bg-soft);
    color: var(--ink);
  }

  .side-nav__action--danger {
    color: var(--danger);
  }

  .side-nav__action--danger:hover {
    background: var(--danger-bg);
    color: var(--danger);
  }

  .tabs {
    display: none;
  }

  .account-actions {
    display: none;
  }
}

/* ===== 内容列表 ===== */
.record-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (min-width: 768px) {
  .record-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
  }
}

.record-item {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  padding: 18px;
  text-align: left;
  width: 100%;
  transition: all var(--dur) var(--ease);
}

.record-item--clickable {
  cursor: pointer;
}

.record-item--clickable:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: transparent;
}

.record-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.record-item__time {
  font-size: 12px;
  color: var(--ink-4);
  font-variant-numeric: tabular-nums;
}

.record-item__symptoms {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 6px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  letter-spacing: -0.01em;
}

.record-item__reason {
  font-size: 13px;
  color: var(--ink-3);
  line-height: 1.65;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.record-item__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--line-soft);
}

.record-item__count {
  font-size: 12px;
  color: var(--ink-4);
}

.link-btn {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--brand-deep);
  transition: color var(--dur) var(--ease);
}

.link-btn:hover {
  color: var(--brand-ink);
}

.link-btn--danger {
  color: var(--danger);
}

/* ===== 收藏 ===== */
.fav-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (min-width: 768px) {
  .fav-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
  }
}

.fav-item {
  display: flex;
  gap: 14px;
  padding: 12px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  text-align: left;
  width: 100%;
  transition: all var(--dur) var(--ease);
}

.fav-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: transparent;
}

.fav-item__img {
  width: 68px;
  height: 68px;
  border-radius: var(--r-sm);
  object-fit: cover;
  flex-shrink: 0;
}

.fav-item__video {
  width: 68px;
  height: 68px;
  border-radius: var(--r-sm);
  background: linear-gradient(150deg, #1e293b 0%, #0f172a 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.fav-item__video svg {
  width: 22px;
  height: 22px;
  margin-left: 2px;
  opacity: 0.9;
}

.fav-item__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 7px;
}

.fav-item__title {
  font-size: 13.5px;
  font-weight: 550;
  color: var(--ink);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* ===== 科室 ===== */
.dept-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (min-width: 768px) {
  .dept-list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
  }
}

.dept-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--bg);
  border: 1px solid var(--line);
  padding: 18px 20px;
  border-radius: var(--r-md);
  transition: all var(--dur) var(--ease);
}

.dept-item--clickable {
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.dept-item__arrow {
  color: var(--ink-4);
  font-size: 16px;
}

.dept-item:hover {
  border-color: var(--brand-line);
  background: var(--brand-tint);
}

.dept-item__info {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.dept-item__name {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--ink);
}

.dept-item__count {
  font-size: 12px;
  color: var(--ink-4);
}

/* ===== 移动端账户操作 ===== */
.account-actions {
  margin-top: 20px;
  display: none;
  flex-direction: column;
  gap: 10px;
}

@media (max-width: 767px) {
  .account-actions {
    display: flex;
  }
}

.hidden-file {
  display: none;
}

/* 移动端底部导航会盖住官方渠道，额外留出安全距离 */
.page.profile {
  padding-bottom: calc(var(--nav-height) + 150px + env(safe-area-inset-bottom, 0px));
}

@media (min-width: 768px) {
  .page.profile {
    padding-bottom: 56px;
  }
}

@media (max-width: 767px) {
  .official-card {
    margin-bottom: 96px;
  }
}

.official-card {
  margin-top: 18px;
  margin-bottom: 8px;
  background: #fff;  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 18px 20px;
}

.official-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.official-card__title {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.official-card__tag {
  padding: 2px 8px;
  border-radius: var(--r-pill);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-size: 10.5px;
  font-weight: 600;
}

.official-card__link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--brand-deep);
}

.official-card__link:hover {
  text-decoration: underline;
}

.official-card__arrow {
  font-size: 13px;
}

.official-card__note {
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--ink-4);
  line-height: 1.7;
}

.account-btn {
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  background: var(--bg);
  color: var(--ink-2);
  font-size: 14.5px;
  font-weight: 550;
  transition: all var(--dur) var(--ease);
}

.account-btn:hover {
  border-color: var(--ink-5);
}

.account-btn--danger {
  color: var(--danger);
  border-color: #fecaca;
  background: var(--danger-bg);
}

/* ===== 移动端 ===== */
@media (max-width: 767px) {
  .page {
    padding: 16px;
  }

  .health-card {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .health-card__stats {
    justify-content: space-between;
    gap: 0;
  }

  .stat__num {
    font-size: 22px;
  }

  .user-card {
    padding: 20px;
  }

  .user-card__avatar {
    width: 54px;
    height: 54px;
    font-size: 26px;
  }

  .user-card__name {
    font-size: 18px;
  }
}
</style>
