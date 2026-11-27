<template>
  <AppHeader />

  <main class="app-main">
    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </main>

  <AppFooter v-if="showFooter" />

  <!-- 移动端底部导航 -->
  <BottomNav v-if="showTabBar" :active="activeTab" />

  <!-- 全局提示 -->
  <ToastHost />
  <ModalHost />
</template>

<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from '@/components/AppHeader.vue';
import AppFooter from '@/components/AppFooter.vue';
import BottomNav from '@/components/BottomNav.vue';
import ToastHost from '@/components/ToastHost.vue';
import ModalHost from '@/components/ModalHost.vue';

const route = useRoute();

const showTabBar = computed(() => Boolean(route.meta.tab));
const activeTab = computed(() => route.meta.tab || 'home');

// AI 问诊页为全屏聊天布局，不显示页脚
const showFooter = computed(() => route.name !== 'ai');
</script>
