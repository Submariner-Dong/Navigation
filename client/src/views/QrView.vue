<template>
  <div class="qr-page">
    <TopBar title="分享二维码" back hide-on-desktop />

    <div class="qr-wrap">
      <header class="qr-hero">
        <p class="qr-hero__eyebrow">青芽齿间</p>
        <h1 class="qr-hero__title">分享给朋友</h1>
        <p class="qr-hero__desc">
          朋友扫码即可打开青芽齿间，体验智能分诊、院内导航和专家咨询。
        </p>
      </header>

      <section class="qr-card">
        <div class="qr-card__img-wrap">
          <img :src="qrSrc" alt="青芽齿间二维码" class="qr-card__img" />
        </div>

        <label class="qr-field">
          <span class="qr-field__label">分享地址</span>
          <input v-model.trim="shareUrl" class="qr-field__input" type="url" placeholder="https://your-domain.com/" />
        </label>

        <p v-if="isLocal" class="qr-warn">
          当前是本地地址，手机无法访问。请填写可公开访问的地址，或同一 Wi-Fi 下的电脑局域网 IP。
        </p>

        <div class="qr-actions">
          <button class="qr-btn qr-btn--primary" @click="downloadQr">下载二维码</button>
          <button class="qr-btn" @click="copyLink">复制链接</button>
          <button class="qr-btn" @click="printPage">打印</button>
        </div>

        <p class="qr-tip">
          二维码只包含这个地址，不会上传任何个人数据；朋友扫码后可直接在浏览器中使用。
        </p>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import TopBar from '@/components/TopBar.vue';

const shareUrl = ref('');
const publicBaseUrl = ref('');

const qrSrc = computed(() => {
  const target = shareUrl.value || window.location.href;
  return `/api/qr?size=420&url=${encodeURIComponent(target)}`;
});

const isLocal = computed(() => /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(window.location.hostname));

function downloadQr() {
  const a = document.createElement('a');
  a.href = qrSrc.value;
  a.download = 'qingya-chijian-qr.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function copyLink() {
  const text = shareUrl.value || window.location.href;
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const input = document.createElement('textarea');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
  }
}

function printPage() {
  window.print();
}

onMounted(async () => {
  shareUrl.value = window.location.origin + window.location.pathname;
  try {
    const res = await fetch('/api/config');
    const data = await res.json();
    if (data && data.publicBaseUrl) {
      publicBaseUrl.value = data.publicBaseUrl;
      shareUrl.value = data.publicBaseUrl;
    }
  } catch (e) {
    /* 后端未启动时保持当前地址 */
  }
});
</script>

<style scoped>
.qr-page {
  min-height: 100vh;
  background: var(--bg-soft);
  padding-bottom: calc(var(--nav-height) + 32px);
}

@media (min-width: 768px) {
  .qr-page {
    padding-bottom: 48px;
  }
}

.qr-wrap {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px var(--gutter) 0;
}

.qr-hero {
  padding: 12px 0 24px;
}

.qr-hero__eyebrow {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand-deep);
  letter-spacing: 0.05em;
  margin-bottom: 10px;
}

.qr-hero__title {
  font-size: 32px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.03em;
  margin-bottom: 10px;
}

.qr-hero__desc {
  font-size: 14.5px;
  color: var(--ink-3);
  line-height: 1.7;
}

.qr-card {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 26px;
  text-align: center;
}

.qr-card__img-wrap {
  display: inline-flex;
  padding: 14px;
  border-radius: var(--r-md);
  background: #fff;
  border: 1px solid var(--line);
  margin-bottom: 20px;
}

.qr-card__img {
  width: 260px;
  height: 260px;
}

.qr-field {
  display: block;
  text-align: left;
  margin-bottom: 12px;
}

.qr-field__label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-4);
  margin-bottom: 6px;
}

.qr-field__input {
  width: 100%;
  padding: 11px 14px;
  border: 1px solid var(--line);
  border-radius: var(--r-sm);
  background: var(--bg-soft);
  color: var(--ink);
  font-size: 14px;
  outline: none;
}

.qr-field__input:focus {
  border-color: var(--brand);
  background: #fff;
}

.qr-warn {
  text-align: left;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--warning);
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: var(--r-sm);
  padding: 10px 12px;
  margin-bottom: 14px;
}

.qr-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
  margin: 16px 0 12px;
}

.qr-btn {
  padding: 9px 18px;
  border-radius: var(--r-pill);
  border: 1px solid var(--line);
  background: #fff;
  font-size: 13.5px;
  color: var(--ink-3);
  transition: all var(--dur) var(--ease);
}

.qr-btn:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.qr-btn--primary {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.qr-btn--primary:hover {
  background: var(--brand-deep);
  border-color: var(--brand-deep);
  color: #fff;
}

.qr-tip {
  font-size: 12.5px;
  color: var(--ink-4);
  line-height: 1.7;
  text-align: left;
  margin-top: 8px;
}

@media (max-width: 767px) {
  .qr-wrap {
    padding-top: 8px;
  }

  .qr-hero__title {
    font-size: 26px;
  }

  .qr-card {
    padding: 18px;
  }

  .qr-card__img {
    width: 220px;
    height: 220px;
  }
}

@media print {
  .qr-page {
    background: #fff;
  }

  .qr-hero,
  .qr-actions,
  .qr-tip,
  .qr-warn {
    display: none;
  }

  .qr-card {
    border: none;
  }
}
</style>
