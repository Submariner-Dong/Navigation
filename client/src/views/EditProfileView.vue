<template>
  <div class="edit-page">
    <TopBar title="编辑资料" back hide-on-desktop />

    <div class="edit-wrap">
      <header class="edit-hero">
        <p class="edit-hero__eyebrow">个人资料</p>
        <h1 class="edit-hero__title">编辑资料</h1>
        <p class="edit-hero__desc">修改后会保存在本机，仅用于个人中心展示。</p>
      </header>

      <section class="edit-card">
        <div class="edit-avatar">
          <div class="edit-avatar__preview">{{ form.avatarUrl }}</div>
          <p class="edit-avatar__label">选择头像</p>
          <div class="edit-avatar__options">
            <button
              v-for="emoji in avatarOptions"
              :key="emoji"
              class="edit-avatar__option"
              :class="{ 'is-active': form.avatarUrl === emoji }"
              @click="form.avatarUrl = emoji"
            >
              {{ emoji }}
            </button>
          </div>
        </div>

        <div class="edit-field">
          <label class="edit-field__label">昵称</label>
          <input v-model.trim="form.name" class="edit-input" maxlength="16" placeholder="请输入昵称（最多 16 字）" />
        </div>

        <div class="edit-field">
          <label class="edit-field__label">性别</label>
          <div class="edit-gender">
            <button
              v-for="g in ['男', '女', '不填']"
              :key="g"
              class="edit-gender__item"
              :class="{ 'is-active': form.gender === (g === '不填' ? '' : g) }"
              @click="form.gender = g === '不填' ? '' : g"
            >
              {{ g }}
            </button>
          </div>
        </div>

        <div class="edit-row">
          <div class="edit-field">
            <label class="edit-field__label">年龄</label>
            <input v-model.trim="form.age" class="edit-input" type="number" min="0" max="120" placeholder="选填" />
          </div>
          <div class="edit-field">
            <label class="edit-field__label">手机号</label>
            <input v-model.trim="form.phone" class="edit-input" type="tel" maxlength="11" placeholder="选填" />
          </div>
        </div>

        <p v-if="error" class="edit-error">{{ error }}</p>

        <div class="edit-actions">
          <button class="edit-btn edit-btn--ghost" @click="goBack">取消</button>
          <button class="edit-btn edit-btn--primary" @click="save">保存</button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/TopBar.vue';
import UserDataManager from '@/utils/userDataManager';
import { showToast } from '@/utils/toast';

const router = useRouter();
const avatarOptions = ['🦷', '😄', '🌸', '🐱', '🐶', '🧑‍⚕️', '👩', '👨'];
const error = ref('');

const form = reactive({
  name: '',
  phone: '',
  gender: '',
  age: '',
  avatarUrl: '🦷'
});

onMounted(() => {
  const info = UserDataManager.getUserInfo();
  form.name = info.name || '';
  form.phone = info.phone || '';
  form.gender = info.gender || '';
  form.age = info.age || '';
  form.avatarUrl = info.avatarUrl || '🦷';
});

function goBack() {
  router.back();
}

function save() {
  error.value = '';
  const name = form.name.trim();
  if (!name) {
    error.value = '请填写昵称';
    return;
  }
  if (name.length > 16) {
    error.value = '昵称最多 16 个字';
    return;
  }
  if (form.phone && !/^1[3-9]\d{9}$/.test(form.phone)) {
    error.value = '手机号格式不正确';
    return;
  }
  if (form.age !== '' && (Number.isNaN(Number(form.age)) || Number(form.age) < 0 || Number(form.age) > 120)) {
    error.value = '年龄请填写 0–120';
    return;
  }

  const ok = UserDataManager.updateUserInfo({
    name,
    phone: form.phone,
    gender: form.gender,
    age: form.age === '' ? '' : String(form.age),
    avatarUrl: form.avatarUrl || '🦷'
  });

  if (ok) {
    showToast('资料已保存', { type: 'success' });
    setTimeout(() => router.push('/profile'), 400);
  } else {
    error.value = '保存失败，请重试';
  }
}
</script>

<style scoped>
.edit-page {
  min-height: 100vh;
  background: var(--bg-soft);
  padding-bottom: calc(var(--nav-height) + 32px);
}

@media (min-width: 768px) {
  .edit-page {
    padding-bottom: 48px;
  }
}

.edit-wrap {
  max-width: 620px;
  margin: 0 auto;
  padding: 24px var(--gutter) 0;
}

.edit-hero {
  padding: 8px 0 20px;
}

.edit-hero__eyebrow {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand-deep);
  letter-spacing: 0.05em;
  margin-bottom: 8px;
}

.edit-hero__title {
  font-size: 28px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.03em;
  margin-bottom: 6px;
}

.edit-hero__desc {
  font-size: 13px;
  color: var(--ink-3);
  line-height: 1.7;
}

.edit-card {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 24px;
}

.edit-avatar {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--line-soft);
  margin-bottom: 20px;
}

.edit-avatar__preview {
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: var(--brand-tint);
  border: 1px solid var(--brand-line);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  margin-bottom: 8px;
}

.edit-avatar__label {
  font-size: 12px;
  color: var(--ink-4);
  margin-bottom: 10px;
}

.edit-avatar__options {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
}

.edit-avatar__option {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid var(--line);
  background: var(--bg-soft);
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--dur) var(--ease);
}

.edit-avatar__option.is-active {
  border-color: var(--brand);
  background: var(--brand-tint);
  transform: scale(1.06);
}

.edit-field {
  margin-bottom: 16px;
  flex: 1;
  min-width: 0;
}

.edit-field__label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-4);
  margin-bottom: 6px;
}

.edit-input {
  width: 100%;
  padding: 11px 14px;
  border: 1px solid var(--line);
  border-radius: var(--r-sm);
  background: var(--bg-soft);
  color: var(--ink);
  font-size: 14px;
  outline: none;
}

.edit-input:focus {
  border-color: var(--brand);
  background: #fff;
}

.edit-row {
  display: flex;
  gap: 12px;
}

.edit-gender {
  display: flex;
  gap: 8px;
}

.edit-gender__item {
  padding: 8px 18px;
  border-radius: var(--r-pill);
  border: 1px solid var(--line);
  background: var(--bg-soft);
  color: var(--ink-3);
  font-size: 13px;
}

.edit-gender__item.is-active {
  border-color: var(--brand-line);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-weight: 600;
}

.edit-error {
  font-size: 12.5px;
  color: var(--danger);
  margin-bottom: 12px;
}

.edit-actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}

.edit-btn {
  flex: 1;
  padding: 12px;
  border-radius: var(--r-sm);
  font-size: 14px;
  font-weight: 600;
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-3);
}

.edit-btn--primary {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.edit-btn--primary:hover {
  background: var(--brand-deep);
  border-color: var(--brand-deep);
}

@media (max-width: 767px) {
  .edit-wrap {
    padding-top: 8px;
  }

  .edit-card {
    padding: 20px 16px;
  }

  .edit-row {
    flex-direction: column;
    gap: 0;
  }
}
</style>
