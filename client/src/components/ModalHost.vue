<template>
  <transition name="modal-fade">
    <div v-if="modalState.visible" class="modal-host" @click.self="onCancel">
      <div class="modal">
        <h3 class="modal__title">{{ modalState.title }}</h3>
        <p v-if="modalState.content" class="modal__content">{{ modalState.content }}</p>
        <div class="modal__actions">
          <button v-if="modalState.showCancel" class="modal__btn" @click="onCancel">
            {{ modalState.cancelText }}
          </button>
          <button class="modal__btn modal__btn--primary" @click="onConfirm">
            {{ modalState.confirmText }}
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { modalState, resolveModal } from '@/utils/toast';

function onConfirm() {
  resolveModal(true);
}

function onCancel() {
  resolveModal(false);
}
</script>

<style scoped>
.modal-host {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9998;
  padding: 32px;
}

.modal {
  background: #fff;
  border-radius: 16px;
  width: 100%;
  max-width: 320px;
  padding: 22px 20px 16px;
  box-shadow: var(--shadow-float);
}

.modal__title {
  font-size: 16px;
  font-weight: 600;
  text-align: center;
  margin-bottom: 8px;
}

.modal__content {
  font-size: 14px;
  color: var(--text-sub);
  text-align: center;
  line-height: 1.6;
  margin-bottom: 18px;
  white-space: pre-wrap;
}

.modal__actions {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.modal__btn {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 10px;
  background: var(--bg-page);
  color: var(--text-sub);
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  font-family: inherit;
  transition: opacity 0.15s;
}

.modal__btn:hover {
  opacity: 0.85;
}

.modal__btn--primary {
  background: var(--primary);
  color: #fff;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
