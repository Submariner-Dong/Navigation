<template>
  <div class="home-ab">
    <!-- Hero 双栏 -->
    <section class="hero">
      <div class="hero__text rise rise-1">
        <p class="hero__eyebrow">同济大学附属口腔医院</p>
        <h1 class="hero__title">让口腔健康管理<br />更简单一点。</h1>
        <p class="hero__desc">
          AI 智能分诊，30 秒获得科室推荐建议。<br />
          院内导航带你到科室，专家数字分身随时解答疑问。
        </p>
        <div class="hero__actions">
          <button class="btn btn--primary" @click="router.push('/ai')">
            开始 AI 问诊
            <svg viewBox="0 0 16 16" fill="none" class="arrow">
              <path d="M3 8h9m0 0L8.5 4.5M12 8l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button class="btn-link" @click="router.push('/science')">
            浏览科普知识
            <span class="arrow">→</span>
          </button>
        </div>

        <div class="hero__meta">
          <span>10 个口腔科室</span>
          <i></i>
          <span>13 篇科普内容</span>
          <i></i>
          <span>全天在线</span>
        </div>
      </div>

      <div class="hero__visual rise rise-2">
        <div class="hero__mockup">
          <div class="mockup__bar">
            <span class="mockup__dot"></span>
            <span class="mockup__title">青芽齿间 · 专家数字分身</span>
            <span class="mockup__badge">在线</span>
          </div>

          <div class="mockup__chat">
            <div class="mockup__msg mockup__msg--user">种植牙需要多长时间？</div>

            <div class="mockup__msg mockup__msg--ai">
              <span class="mockup__avatar">🦷</span>
              <div class="mockup__bubble">
                <p>单颗常规种植通常需要几个月，具体取决于骨量和是否需要植骨。</p>
                <span class="mockup__doctor">叶颖医生 · 口腔种植科</span>
              </div>
            </div>

            <div class="mockup__msg mockup__msg--user">我 60 岁了还能种吗？</div>
            <div class="mockup__typing"><span></span><span></span><span></span></div>
          </div>

          <div class="mockup__footer">
            <span>AI 分诊</span>
            <span>院内导航</span>
            <span>知识库</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 功能卡 -->
    <section class="features">
      <button class="feature rise rise-3" @click="router.push('/science')">
        <div class="feature__icon">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M4 5.5C4 4.7 4.7 4 5.5 4H10a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4V5.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
            <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H14a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6V5.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
          </svg>
        </div>
        <div class="feature__body">
          <h3 class="feature__title">科普知识</h3>
          <p class="feature__desc">口腔健康文章与视频，了解科学护牙知识</p>
        </div>
        <span class="feature__arrow">
          <svg viewBox="0 0 16 16" fill="none">
            <path d="M3 8h9m0 0L8.5 4.5M12 8l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </button>

      <button class="feature rise rise-4" @click="router.push('/navigation')">
        <div class="feature__icon">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M12 21s6.5-5.2 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.8 12 21 12 21Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
            <circle cx="12" cy="10.5" r="2.3" stroke="currentColor" stroke-width="1.5" />
          </svg>
        </div>
        <div class="feature__body">
          <h3 class="feature__title">院内导航</h3>
          <p class="feature__desc">10 个科室图文路线，到院不迷路</p>
        </div>
        <span class="feature__arrow">
          <svg viewBox="0 0 16 16" fill="none">
            <path d="M3 8h9m0 0L8.5 4.5M12 8l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </button>

      <button class="feature rise rise-4" @click="router.push('/profile')">
        <div class="feature__icon">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="8" r="3.6" stroke="currentColor" stroke-width="1.5" />
            <path d="M4.5 20.5c.6-3.8 3.8-6 7.5-6s6.9 2.2 7.5 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        </div>
        <div class="feature__body">
          <h3 class="feature__title">个人中心</h3>
          <p class="feature__desc">问诊记录 · 病历管理 · 收藏 · 健康档案</p>
        </div>
        <span class="feature__arrow">
          <svg viewBox="0 0 16 16" fill="none">
            <path d="M3 8h9m0 0L8.5 4.5M12 8l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </button>
    </section>

    <!-- 就诊信息 -->
    <section class="info-row rise rise-4">
      <div class="info-row__item">
        <span class="info-row__key">就诊医院</span>
        <span class="info-row__val">同济大学附属口腔医院</span>
      </div>
      <div class="info-row__item">
        <span class="info-row__key">门诊时间</span>
        <span class="info-row__val">周一至周日 8:00 - 17:00</span>
      </div>
      <div class="info-row__item">
        <span class="info-row__key">温馨提示</span>
        <span class="info-row__val">建议提前预约，减少候诊时间</span>
      </div>
    </section>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';

const router = useRouter();
</script>

<style scoped>
.home-ab {
  min-height: 100vh;
  background: var(--bg);
  padding: 0 max(var(--gutter), calc((100vw - var(--container)) / 2)) 72px;
}

/* ===== Hero ===== */
.hero {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  align-items: center;
  gap: 64px;
  padding: 88px 0 72px;
}

.hero__eyebrow {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--brand-deep);
  letter-spacing: 0.06em;
  margin-bottom: 20px;
}

.hero__title {
  font-size: 46px;
  font-weight: 700;
  line-height: 1.16;
  letter-spacing: -0.035em;
  color: var(--ink);
  margin-bottom: 22px;
}

.hero__desc {
  font-size: 16.5px;
  line-height: 1.75;
  color: var(--ink-3);
  margin-bottom: 34px;
  letter-spacing: -0.01em;
}

.hero__actions {
  display: flex;
  align-items: center;
  gap: 22px;
  margin-bottom: 40px;
}

.hero__actions .arrow {
  width: 16px;
  height: 16px;
  transition: transform var(--dur) var(--ease);
}

.hero__actions .btn:hover .arrow {
  transform: translateX(4px);
}

.hero__meta {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 13.5px;
  color: var(--ink-4);
}

.hero__meta i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--ink-5);
}

/* 视觉区：产品对话 mockup */
.hero__visual {
  display: flex;
  justify-content: flex-end;
}

.hero__mockup {
  width: 100%;
  max-width: 460px;
  padding: 20px;
  border-radius: var(--r-xl);
  background:
    radial-gradient(circle at 80% 0%, rgba(16, 185, 129, 0.22), transparent 55%),
    linear-gradient(145deg, #ecfdf5 0%, #d1fae5 55%, #a7f3d0 100%);
  box-shadow: var(--shadow-xl);
}

.mockup__bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 14px 14px 0 0;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(15, 23, 42, 0.06);
  border-bottom: none;
}

.mockup__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brand);
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.16);
}

.mockup__title {
  flex: 1;
  font-size: 12.5px;
  font-weight: 650;
  color: var(--ink);
  letter-spacing: -0.01em;
}

.mockup__badge {
  padding: 2px 8px;
  border-radius: var(--r-pill);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-size: 10.5px;
  font-weight: 600;
}

.mockup__chat {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 14px;
  background: rgba(255, 255, 255, 0.92);
  border-left: 1px solid rgba(15, 23, 42, 0.06);
  border-right: 1px solid rgba(15, 23, 42, 0.06);
}

.mockup__msg {
  display: flex;
  gap: 8px;
  max-width: 92%;
  font-size: 12.5px;
  line-height: 1.6;
}

.mockup__msg--user {
  align-self: flex-end;
  padding: 9px 13px;
  border-radius: 14px 14px 4px 14px;
  background: var(--brand);
  color: #fff;
}

.mockup__msg--ai {
  align-self: flex-start;
}

.mockup__avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--brand-tint);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
}

.mockup__bubble {
  padding: 10px 13px;
  border-radius: 14px 14px 14px 4px;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  color: var(--ink-2);
}

.mockup__bubble p {
  margin-bottom: 6px;
}

.mockup__doctor {
  font-size: 10.5px;
  color: var(--ink-4);
}

.mockup__typing {
  display: inline-flex;
  gap: 4px;
  align-self: flex-start;
  padding: 10px 14px;
  border-radius: 14px 14px 14px 4px;
  background: var(--bg-soft);
  border: 1px solid var(--line);
}

.mockup__typing span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--ink-5);
  animation: mockup-blink 1.2s infinite ease-in-out;
}

.mockup__typing span:nth-child(2) {
  animation-delay: 0.15s;
}

.mockup__typing span:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes mockup-blink {
  0%, 80%, 100% { opacity: 0.35; transform: translateY(0); }
  40% { opacity: 1; transform: translateY(-2px); }
}

.mockup__footer {
  display: flex;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 0 0 14px 14px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(15, 23, 42, 0.06);
  border-top: none;
}

.mockup__footer span {
  padding: 4px 10px;
  border-radius: var(--r-pill);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-size: 10.5px;
  font-weight: 600;
}

/* ===== 功能卡 ===== */
.features {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.feature {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 28px 30px;
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  text-align: left;
  transition: all var(--dur) var(--ease);
}

.feature:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-lg);
  border-color: transparent;
}

.feature__icon {
  width: 52px;
  height: 52px;
  border-radius: var(--r-sm);
  background: var(--bg-mute);
  color: var(--ink-2);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all var(--dur) var(--ease);
}

.feature__icon svg {
  width: 24px;
  height: 24px;
}

.feature:hover .feature__icon {
  background: var(--ink);
  color: #fff;
}

.feature__body {
  flex: 1;
  min-width: 0;
}

.feature__title {
  font-size: 17px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.02em;
  margin-bottom: 5px;
}

.feature__desc {
  font-size: 13.5px;
  color: var(--ink-3);
  line-height: 1.6;
}

.feature__arrow {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--bg-mute);
  color: var(--ink-3);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all var(--dur) var(--ease);
}

.feature__arrow svg {
  width: 15px;
  height: 15px;
}

.feature:hover .feature__arrow {
  background: var(--brand-deep);
  color: #fff;
  transform: translateX(3px);
}

/* ===== 就诊信息 ===== */
.info-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.info-row__item {
  padding: 20px 24px;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  border-radius: var(--r-md);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.info-row__key {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-4);
  letter-spacing: 0.03em;
}

.info-row__val {
  font-size: 14.5px;
  font-weight: 550;
  color: var(--ink);
  letter-spacing: -0.01em;
}

/* ===== 响应式 ===== */
@media (max-width: 1023px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 40px;
    padding: 64px 0 56px;
  }

  .hero__visual {
    justify-content: stretch;
    order: -1;
  }

  .hero__mockup {
    max-width: 100%;
  }

  .hero__title {
    font-size: 40px;
  }

  .features {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 767px) {
  .home-ab {
    padding: 0 20px calc(var(--nav-height) + 24px);
  }

  .hero {
    padding: 28px 0 32px;
    gap: 28px;
  }

  .hero__mockup {
    padding: 14px;
  }

  .hero__title {
    font-size: 30px;
  }

  .hero__desc {
    font-size: 15px;
    margin-bottom: 26px;
  }

  .hero__actions {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    margin-bottom: 28px;
  }

  .hero__actions .btn-link {
    justify-content: center;
  }

  .hero__meta {
    flex-wrap: wrap;
    gap: 10px;
  }

  .features {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .feature {
    padding: 22px;
    gap: 16px;
  }

  .info-row {
    grid-template-columns: 1fr;
    gap: 10px;
  }
}
</style>
