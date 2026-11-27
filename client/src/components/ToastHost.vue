<template>
  <transition name="toast-fade">
    <div v-if="toastState.visible" class="toast-host">
      <div class="toast" :class="`toast--${toastState.type}`">
        <span v-if="toastState.type === 'success'" class="toast__icon">✓</span>
        <span v-else-if="toastState.type === 'error'" class="toast__icon">✕</span>
        <span class="toast__text">{{ toastState.message }}</span>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { toastState } from '@/utils/toast';
</script>

<style scoped>
.toast-host {
  position: fixed;
  top: 30%;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  z-index: 9999;
  pointer-events: none;
  padding: 0 32px;
}

.toast {
  background: rgba(17, 24, 39, 0.88);
  color: #fff;
  padding: 12px 22px;
  border-radius: 12px;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 340px;
  box-shadow: var(--shadow-float);
  backdrop-filter: blur(8px);
  white-space: pre-wrap;
  text-align: center;
}

.toast--success {
  background: rgba(5, 150, 105, 0.94);
}

.toast--error {
  background: rgba(220, 38, 38, 0.94);
}

.toast__icon {
  font-weight: 700;
  font-size: 15px;
}

.toast__text {
  line-height: 1.5;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
