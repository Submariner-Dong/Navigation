<template>
  <nav class="bottom-nav">
    <button
      class="bottom-nav__item"
      :class="{ active: active === 'home' }"
      @click="go('/')"
    >
      <svg class="bottom-nav__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M3 10.5 12 3l9 7.5" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M5 9.5V21h14V9.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span class="bottom-nav__text">首页</span>
    </button>

    <button
      class="bottom-nav__item"
      :class="{ active: active === 'profile' }"
      @click="go('/profile')"
    >
      <svg class="bottom-nav__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" stroke-linecap="round" />
      </svg>
      <span class="bottom-nav__text">我的</span>
    </button>
  </nav>
</template>

<script setup>
import { useRouter } from 'vue-router';

defineProps({
  active: { type: String, default: 'home' }
});

const router = useRouter();

function go(path) {
  if (router.currentRoute.value.path !== path) {
    router.push(path);
  }
}
</script>

<style scoped>
.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: var(--nav-height);
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: saturate(180%) blur(16px);
  -webkit-backdrop-filter: saturate(180%) blur(16px);
  border-top: 1px solid var(--border);
  display: flex;
  z-index: 100;
}

.bottom-nav__item {
  flex: 1;
  border: none;
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  cursor: pointer;
  color: var(--text-light);
  transition: color 0.15s;
  font-family: inherit;
}

.bottom-nav__item.active {
  color: var(--primary);
}

.bottom-nav__icon {
  width: 22px;
  height: 22px;
}

.bottom-nav__text {
  font-size: 11px;
  font-weight: 500;
}
</style>
