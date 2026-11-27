<template>
  <div class="auth-page">
    <!-- 品牌区（桌面端显示） -->
    <aside class="auth-brand">
      <div class="auth-brand__inner">
        <div class="auth-brand__logo">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M8.2 3.5c-2.4 0-4.2 2.1-4.2 4.8 0 3.4 1.8 5.6 2.7 9.4.3 1.3 1.8 1.5 2.3.3l1.4-3.7c.3-.8 1.3-.8 1.6 0l1.4 3.7c.5 1.2 2 1 2.3-.3.9-3.8 2.7-6 2.7-9.4 0-2.7-1.8-4.8-4.2-4.8-1.2 0-1.8.6-2.4.6s-1.2-.6-2.4-.6Z"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <h2 class="auth-brand__name">青芽齿间</h2>
        <p class="auth-brand__slogan">同济大学附属口腔医院<br />智能导诊助手</p>
        <ul class="auth-brand__features">
          <li>AI 智能分诊与科室推荐</li>
          <li>专家数字分身深度咨询</li>
          <li>口腔健康科普知识</li>
          <li>个人健康档案管理</li>
        </ul>
      </div>
    </aside>

    <!-- 表单区 -->
    <div class="auth-main">
    <!-- 进度指示 -->
    <div v-if="currentStep < 4" class="auth-steps">
      <div class="auth-step" :class="{ active: currentStep >= 1 }">
        <span class="auth-step__dot">1</span>
        <span class="auth-step__label">完善资料</span>
      </div>
      <div class="auth-step__line" :class="{ active: currentStep >= 3 }"></div>
      <div class="auth-step" :class="{ active: currentStep >= 3 }">
        <span class="auth-step__dot">2</span>
        <span class="auth-step__label">绑定手机</span>
      </div>
    </div>

    <!-- ===== Step 1：头像 + 用户名 ===== -->
    <div v-if="currentStep === 1" class="auth-body" :class="{ 'auth-body--in': animating }">
      <div class="auth-hero">
        <h2 class="auth-hero__title">欢迎使用青芽齿间</h2>
        <p class="auth-hero__desc">完善资料，开启您的口腔健康管理</p>
      </div>

      <div class="auth-card">
        <!-- 头像选择 -->
        <div class="avatar-picker">
          <div class="avatar-picker__preview">
            <span class="avatar-picker__emoji">{{ selectedAvatar }}</span>
          </div>
          <p class="avatar-picker__hint">选择一个头像</p>
          <div class="avatar-picker__options">
            <button
              v-for="emoji in avatarOptions"
              :key="emoji"
              class="avatar-option"
              :class="{ active: selectedAvatar === emoji }"
              @click="selectedAvatar = emoji"
            >
              {{ emoji }}
            </button>
          </div>
        </div>

        <!-- 用户名 -->
        <div class="field">
          <label class="field__label field__req">用户名</label>
          <input
            v-model="nickName"
            class="input"
            type="text"
            maxlength="16"
            placeholder="请输入用户名（最多16字）"
            @input="onNicknameInput"
          />
          <p class="field__tip">用于在个人中心展示</p>
        </div>

        <button class="btn btn--primary btn--block" :disabled="!canGoStep1" @click="goStep3">
          下一步
        </button>

        <button class="auth-skip" @click="skipAuth">跳过，使用匿名身份</button>
      </div>
    </div>

    <!-- ===== Step 3：手机号绑定 ===== -->
    <div v-if="currentStep === 3" class="auth-body auth-body--in">
      <div class="auth-hero">
        <h2 class="auth-hero__title">绑定手机号</h2>
        <p class="auth-hero__desc">用于找回账号和接收就诊提醒</p>
      </div>

      <div class="auth-card">
        <div class="field">
          <label class="field__label">手机号</label>
          <input
            :value="phone"
            class="input"
            type="tel"
            maxlength="11"
            inputmode="numeric"
            placeholder="请输入11位手机号"
            @input="onPhoneInput"
          />
        </div>

        <div class="field">
          <label class="field__label">验证码</label>
          <div class="code-row">
            <input
              :value="verifyCode"
              class="input"
              type="text"
              maxlength="6"
              inputmode="numeric"
              placeholder="6位验证码"
              @input="onCodeInput"
            />
            <button
              class="code-btn"
              :disabled="countdown > 0 || !isPhoneValid"
              @click="sendCode"
            >
              {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
            </button>
          </div>
          <p v-if="debugCode" class="field__tip">【演示】验证码：{{ debugCode }}</p>
        </div>

        <div class="auth-actions">
          <button class="btn btn--ghost" @click="currentStep = 1">上一步</button>
          <button class="btn btn--primary" :disabled="!phoneVerified || submitting" @click="submitAll(false)">
            {{ submitting ? '提交中...' : '完成设置' }}
          </button>
        </div>

        <button class="auth-skip" @click="skipPhone">跳过绑定</button>
      </div>
    </div>

    <!-- ===== Step 4：完成 ===== -->
    <div v-if="currentStep === 4" class="auth-done">
      <div class="auth-done__check">✓</div>
      <h2 class="auth-done__title">设置完成</h2>
      <p class="auth-done__desc">正在进入青芽齿间...</p>
    </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import UserDataManager from '@/utils/userDataManager';
import { showToast, showModal } from '@/utils/toast';

const router = useRouter();

const currentStep = ref(1);
const animating = ref(false);

// Step 1 数据
const avatarOptions = ['🦷', '😄', '🌸', '🐱', '🐶', '🧑‍⚕️', '👩', '👨'];
const selectedAvatar = ref('🦷');
const nickName = ref('');

// Step 3 数据
const phone = ref('');
const verifyCode = ref('');
const actualCode = ref('');
const debugCode = ref('');
const countdown = ref(0);
const phoneVerified = ref(false);
const submitting = ref(false);

let countdownTimer = null;

const canGoStep1 = computed(() => nickName.value.trim().length > 0);
const isPhoneValid = computed(() => /^1[3-9]\d{9}$/.test(phone.value));

onMounted(() => {
  animating.value = true;
  // 已填写过的昵称回填
  const userInfo = UserDataManager.getUserInfo();
  if (userInfo && userInfo.name) {
    nickName.value = userInfo.name;
  }
});

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer);
});

function onNicknameInput() {
  // 触发响应式更新
}

function goStep3() {
  if (!nickName.value.trim()) {
    showToast('请先设置用户名');
    return;
  }
  currentStep.value = 3;
}

function skipAuth() {
  const num = String(Math.floor(1000000 + Math.random() * 9000000));
  nickName.value = `匿名${num}`;
  showToast(`已生成：${nickName.value}`);
  setTimeout(() => {
    goStep3();
  }, 400);
}

function onPhoneInput(e) {
  phone.value = e.target.value.replace(/\D/g, '').slice(0, 11);
  phoneVerified.value = false;
}

function onCodeInput(e) {
  verifyCode.value = e.target.value.replace(/\D/g, '').slice(0, 6);
  if (verifyCode.value.length === 6) {
    if (verifyCode.value === actualCode.value) {
      phoneVerified.value = true;
      showToast('验证成功', { type: 'success' });
    } else {
      phoneVerified.value = false;
      showToast('验证码错误', { type: 'error' });
    }
  } else {
    phoneVerified.value = false;
  }
}

function sendCode() {
  if (countdown.value > 0) return;
  if (!isPhoneValid.value) {
    showToast('请输入正确的11位手机号');
    return;
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  actualCode.value = code;
  debugCode.value = code;
  showToast('验证码已发送', { type: 'success' });

  countdown.value = 60;
  countdownTimer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }, 1000);

  // 演示环境自动填入
  setTimeout(() => {
    verifyCode.value = code;
    phoneVerified.value = true;
  }, 1200);
}

async function skipPhone() {
  const res = await showModal({
    title: '跳过绑定',
    content: '手机号绑定可用于找回账号和接收就诊提醒，确定要跳过吗？',
    confirmText: '仍要跳过'
  });
  if (res.confirm) {
    submitAll(true);
  }
}

function submitAll(skipped = false) {
  if (submitting.value) return;
  submitting.value = true;

  try {
    const userData = UserDataManager.loadUserData();
    userData.userInfo.name = nickName.value.trim();
    userData.userInfo.avatarUrl = selectedAvatar.value;

    if (!skipped && phone.value && phoneVerified.value) {
      userData.userInfo.phone = phone.value;
    }
    UserDataManager.saveUserData(userData);

    localStorage.setItem('hasCompletedAuth', 'true');
    localStorage.removeItem('isGuestMode');

    currentStep.value = 4;
    setTimeout(() => {
      router.replace('/');
    }, 1500);
  } catch (error) {
    console.error('提交数据失败:', error);
    submitting.value = false;
    showToast('设置失败，请重试', { type: 'error' });
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  background: linear-gradient(165deg, #ecfdf5 0%, #f4f6f8 45%);
  padding: 28px 20px 40px;
}

/* 品牌区（桌面端显示） */
.auth-brand {
  display: none;
}

.auth-main {
  width: 100%;
  max-width: 460px;
  margin: 0 auto;
}

/* 步骤指示 */
.auth-steps {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 32px;
}

.auth-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.auth-step__dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #e5e7eb;
  color: var(--text-light);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  transition: all 0.25s;
}

.auth-step.active .auth-step__dot {
  background: var(--primary);
  color: #fff;
}

.auth-step__label {
  font-size: 12px;
  color: var(--text-light);
}

.auth-step.active .auth-step__label {
  color: var(--primary-dark);
  font-weight: 500;
}

.auth-step__line {
  width: 60px;
  height: 2px;
  background: #e5e7eb;
  margin-bottom: 20px;
  transition: background 0.25s;
}

.auth-step__line.active {
  background: var(--primary);
}

/* 主体 */
.auth-body {
  opacity: 0;
  transform: translateY(10px);
  transition: all 0.4s ease;
}

.auth-body--in {
  opacity: 1;
  transform: translateY(0);
}

.auth-hero {
  text-align: center;
  margin-bottom: 24px;
}

.auth-hero__title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-main);
  margin-bottom: 6px;
}

.auth-hero__desc {
  font-size: 13.5px;
  color: var(--text-sub);
}

.auth-card {
  background: #fff;
  border-radius: 18px;
  padding: 22px 20px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.06);
}

/* 头像选择 */
.avatar-picker {
  text-align: center;
  margin-bottom: 24px;
}

.avatar-picker__preview {
  width: 76px;
  height: 76px;
  margin: 0 auto 8px;
  border-radius: 50%;
  background: var(--primary-bg);
  border: 2px solid var(--primary-light);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-picker__emoji {
  font-size: 38px;
}

.avatar-picker__hint {
  font-size: 12px;
  color: var(--text-light);
  margin-bottom: 12px;
}

.avatar-picker__options {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}

.avatar-option {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid transparent;
  background: var(--bg-page);
  font-size: 20px;
  cursor: pointer;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-option.active {
  border-color: var(--primary);
  background: var(--primary-bg);
  transform: scale(1.08);
}

/* 字段 */
.field {
  margin-bottom: 18px;
}

.field__tip {
  font-size: 12px;
  color: var(--text-light);
  margin-top: 6px;
}

/* 验证码 */
.code-row {
  display: flex;
  gap: 10px;
}

.code-row .input {
  flex: 1;
}

.code-btn {
  padding: 0 16px;
  border: 1.5px solid var(--primary);
  background: #fff;
  color: var(--primary-dark);
  border-radius: var(--radius-sm);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  transition: all 0.15s;
}

.code-btn:disabled {
  border-color: var(--border);
  color: var(--text-light);
  cursor: not-allowed;
}

/* 操作 */
.auth-actions {
  display: flex;
  gap: 12px;
  margin-top: 4px;
}

.auth-actions .btn {
  flex: 1;
}

.auth-skip {
  display: block;
  margin: 16px auto 0;
  border: none;
  background: transparent;
  color: var(--text-light);
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
  text-decoration: underline;
}

/* 完成页 */
.auth-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 70vh;
  text-align: center;
}

.auth-done__check {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: var(--primary);
  color: #fff;
  font-size: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
  animation: pop 0.5s ease;
}

@keyframes pop {
  0% {
    transform: scale(0.4);
    opacity: 0;
  }
  70% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.auth-done__title {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 6px;
}

.auth-done__desc {
  font-size: 14px;
  color: var(--text-sub);
}

/* ===== 桌面端：左右分栏 ===== */
@media (min-width: 768px) {
  .auth-page {
    display: grid;
    grid-template-columns: minmax(360px, 46%) 1fr;
    padding: 0;
    background: var(--bg);
  }

  .auth-brand {
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(150deg, #0a1f18 0%, #0f2b21 55%, #123a2c 100%);
    color: #fff;
    padding: 64px 52px;
    position: relative;
    overflow: hidden;
    min-height: 100vh;
  }

  .auth-brand::after {
    content: '';
    position: absolute;
    top: -30%;
    right: -30%;
    width: 70%;
    padding-bottom: 70%;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(16, 185, 129, 0.22) 0%, transparent 65%);
    pointer-events: none;
  }

  .auth-brand__inner {
    position: relative;
    z-index: 1;
    max-width: 360px;
  }

  .auth-brand__logo {
    width: 56px;
    height: 56px;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.16);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 28px;
  }

  .auth-brand__logo svg {
    width: 30px;
    height: 30px;
  }

  .auth-brand__name {
    font-size: 30px;
    font-weight: 700;
    letter-spacing: -0.02em;
    margin-bottom: 12px;
  }

  .auth-brand__slogan {
    font-size: 15.5px;
    line-height: 1.7;
    color: rgba(255, 255, 255, 0.68);
    margin-bottom: 36px;
  }

  .auth-brand__features {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .auth-brand__features li {
    font-size: 14.5px;
    color: rgba(255, 255, 255, 0.82);
    padding-left: 26px;
    position: relative;
  }

  .auth-brand__features li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 7px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2px solid var(--brand);
  }

  .auth-main {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 48px;
    max-width: 100%;
  }

  .auth-steps {
    justify-content: flex-start;
    margin-bottom: 28px;
  }

  .auth-step__line {
    width: 48px;
  }

  .auth-hero {
    text-align: left;
    margin-bottom: 26px;
  }

  .auth-hero__title {
    font-size: 26px;
    letter-spacing: -0.02em;
  }

  .auth-card {
    border: 1px solid var(--line);
    border-radius: var(--r-xl);
    box-shadow: var(--shadow-sm);
    padding: 28px;
  }

  .auth-done {
    min-height: 50vh;
  }
}
</style>
