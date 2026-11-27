<template>
  <header class="app-header">
    <div class="app-header__inner">
      <!-- 品牌 -->
      <router-link to="/" class="app-header__brand">
        <span class="app-header__logo">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M8.2 3.5c-2.4 0-4.2 2.1-4.2 4.8 0 3.4 1.8 5.6 2.7 9.4.3 1.3 1.8 1.5 2.3.3l1.4-3.7c.3-.8 1.3-.8 1.6 0l1.4 3.7c.5 1.2 2 1 2.3-.3.9-3.8 2.7-6 2.7-9.4 0-2.7-1.8-4.8-4.2-4.8-1.2 0-1.8.6-2.4.6s-1.2-.6-2.4-.6Z"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <span class="app-header__name">青芽齿间</span>
      </router-link>

      <!-- 导航 -->
      <nav class="app-header__nav">
        <router-link
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="app-header__link"
          :class="{ 'is-active': isActive(item.path) }"
        >
          {{ item.label }}
        </router-link>
      </nav>

      <!-- 用户 -->
      <div class="app-header__user">
        <router-link to="/qr" class="app-header__share" title="分享二维码" aria-label="分享二维码">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="18" cy="5" r="2.4" stroke="currentColor" stroke-width="1.5" />
            <circle cx="6" cy="12" r="2.4" stroke="currentColor" stroke-width="1.5" />
            <circle cx="18" cy="19" r="2.4" stroke="currentColor" stroke-width="1.5" />
            <path d="m8.2 10.8 7.6-4.3M8.2 13.2l7.6 4.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        </router-link>
        <router-link to="/profile" class="app-header__avatar" :title="userName">
          {{ avatarEmoji }}
        </router-link>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import UserDataManager from '@/utils/userDataManager';

const route = useRoute();

const navItems = [
  { label: '首页', path: '/' },
  { label: '科普知识', path: '/science' },
  { label: 'AI 问诊', path: '/ai' },
  { label: '院内导航', path: '/navigation' },
  { label: '我的', path: '/profile' }
];

const avatarEmoji = ref('🦷');
const userName = ref('');

function loadUser() {
  const info = UserDataManager.getUserInfo();
  userName.value = info.name || '未登录';
  const url = info.avatarUrl || '🦷';
  avatarEmoji.value = url.length <= 4 ? url : '🦷';
}

onMounted(loadUser);

function isActive(path) {
  if (path === '/') return route.path === '/';
  return route.path.startsWith(path);
}
</script>

<style scoped>
.app-header {
  display: none;
  position: sticky;
  top: 0;
  z-index: 90;
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: saturate(180%) blur(20px);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 1px solid rgba(15, 23, 42, 0.06);
}

@media (min-width: 768px) {
  .app-header {
    display: block;
  }
}

.app-header__inner {
  max-width: var(--container);
  margin: 0 auto;
  height: var(--header-h);
  padding: 0 var(--gutter);
  display: flex;
  align-items: center;
  gap: 40px;
}

/* 品牌 */
.app-header__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.app-header__logo {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--ink);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform var(--dur) var(--ease);
}

.app-header__brand:hover .app-header__logo {
  transform: rotate(-6deg) scale(1.04);
}

.app-header__logo svg {
  width: 20px;
  height: 20px;
}

.app-header__name {
  font-size: 16.5px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.02em;
}

/* 导航 */
.app-header__nav {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
}

.app-header__link {
  position: relative;
  padding: 8px 16px;
  font-size: 14.5px;
  font-weight: 500;
  color: var(--ink-3);
  border-radius: var(--r-pill);
  transition: all var(--dur) var(--ease);
}

.app-header__link:hover {
  color: var(--ink);
  background: rgba(15, 23, 42, 0.04);
}

.app-header__link.is-active {
  color: var(--ink);
  font-weight: 600;
}

.app-header__link.is-active::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 1px;
  transform: translateX(-50%);
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--brand);
}

/* 用户头像 */
.app-header__user {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.app-header__share {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--ink-3);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--dur) var(--ease);
}

.app-header__share svg {
  width: 17px;
  height: 17px;
}

.app-header__share:hover {
  border-color: var(--brand-line);
  background: var(--brand-tint);
  color: var(--brand-deep);
}

.app-header__avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--brand-tint);
  border: 1px solid var(--brand-line);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  transition: all var(--dur) var(--ease);
}

.app-header__avatar:hover {
  transform: scale(1.06);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
}
</style>
