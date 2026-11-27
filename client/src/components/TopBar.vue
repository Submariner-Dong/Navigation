<template>
  <header class="topbar" :class="{ 'topbar--desktop-hidden': hideOnDesktop }">
    <button v-if="back" class="topbar__back" @click="goBack" aria-label="返回">
      <svg viewBox="0 0 16 16" fill="none" width="16" height="16">
        <path d="M10 3 5 8l5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
    <h1 class="topbar__title">{{ title }}</h1>
    <slot />
  </header>
</template>

<script setup>
import { useRouter } from 'vue-router';

defineProps({
  title: { type: String, default: '' },
  back: { type: Boolean, default: false },
  // 桌面端隐藏（一级页面由 AppHeader 承担导航时使用）
  hideOnDesktop: { type: Boolean, default: false }
});

const router = useRouter();

function goBack() {
  if (window.history.length > 1) {
    router.back();
  } else {
    router.push('/');
  }
}
</script>
