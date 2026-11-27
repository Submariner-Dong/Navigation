// 轻提示工具 — 替代小程序的 wx.showToast / wx.showModal
import { reactive } from 'vue';

export const toastState = reactive({
  visible: false,
  message: '',
  type: 'none', // 'none' | 'success' | 'error'
  duration: 2000
});

let timer = null;

export function showToast(message, options = {}) {
  const { type = 'none', duration = 2000 } = typeof options === 'string' ? { type: options } : options;

  if (timer) {
    clearTimeout(timer);
    timer = null;
  }

  toastState.message = message;
  toastState.type = type;
  toastState.duration = duration;
  toastState.visible = true;

  timer = setTimeout(() => {
    toastState.visible = false;
    timer = null;
  }, duration);
}

export function hideToast() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  toastState.visible = false;
}

// ===== 确认对话框（替代 wx.showModal）=====
export const modalState = reactive({
  visible: false,
  title: '',
  content: '',
  confirmText: '确定',
  cancelText: '取消',
  showCancel: true,
  _resolve: null
});

export function showModal(options = {}) {
  return new Promise((resolve) => {
    modalState.title = options.title || '提示';
    modalState.content = options.content || '';
    modalState.confirmText = options.confirmText || '确定';
    modalState.cancelText = options.cancelText || '取消';
    modalState.showCancel = options.showCancel !== false;
    modalState._resolve = resolve;
    modalState.visible = true;
  });
}

export function resolveModal(confirmed) {
  modalState.visible = false;
  if (modalState._resolve) {
    modalState._resolve({ confirm: confirmed, cancel: !confirmed });
    modalState._resolve = null;
  }
}
