<template>
  <footer class="app-footer">
    <div class="app-footer__inner">
      <div class="app-footer__grid">
        <!-- 品牌 -->
        <div class="app-footer__brand">
          <div class="app-footer__logo-row">
            <span class="app-footer__logo">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M8.2 3.5c-2.4 0-4.2 2.1-4.2 4.8 0 3.4 1.8 5.6 2.7 9.4.3 1.3 1.8 1.5 2.3.3l1.4-3.7c.3-.8 1.3-.8 1.6 0l1.4 3.7c.5 1.2 2 1 2.3-.3.9-3.8 2.7-6 2.7-9.4 0-2.7-1.8-4.8-4.2-4.8-1.2 0-1.8.6-2.4.6s-1.2-.6-2.4-.6Z"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
            <span class="app-footer__name">青芽齿间</span>
          </div>
          <p class="app-footer__slogan">同济大学附属口腔医院智能导诊助手</p>
        </div>

        <!-- 快捷导航 -->
        <div class="app-footer__col">
          <h4 class="app-footer__col-title">功能导航</h4>
          <router-link to="/" class="app-footer__link">首页</router-link>
          <router-link to="/science" class="app-footer__link">科普知识</router-link>
          <router-link to="/ai" class="app-footer__link">AI 智能问诊</router-link>
          <router-link to="/navigation" class="app-footer__link">院内导航</router-link>
          <router-link to="/qr" class="app-footer__link">分享二维码</router-link>
          <router-link to="/profile" class="app-footer__link">个人中心</router-link>
        </div>

        <!-- 就诊信息 -->
        <div class="app-footer__col">
          <h4 class="app-footer__col-title">就诊信息</h4>
          <p class="app-footer__text">同济大学附属口腔医院</p>
          <p class="app-footer__text">门诊时间：周一至周日 8:00 - 17:00</p>
          <p class="app-footer__text">建议提前预约，减少候诊时间</p>
        </div>
      </div>

      <div class="app-footer__bottom">
        <p>© 2026 青芽齿间 · 仅供学习交流使用</p>
        <p class="app-footer__note">本应用提供的健康建议仅供参考，不能代替专业医疗诊断</p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  display: none;
  background: var(--bg-soft);
  border-top: 1px solid var(--line);
}

@media (min-width: 768px) {
  .app-footer {
    display: block;
  }
}

.app-footer__inner {
  max-width: var(--container);
  margin: 0 auto;
  padding: 56px var(--gutter) 32px;
}

.app-footer__grid {
  display: grid;
  grid-template-columns: 1.6fr 1fr 1.4fr;
  gap: 48px;
  margin-bottom: 48px;
}

.app-footer__logo-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.app-footer__logo {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: var(--ink);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.app-footer__logo svg {
  width: 18px;
  height: 18px;
}

.app-footer__name {
  font-size: 15.5px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.02em;
}

.app-footer__slogan {
  font-size: 13.5px;
  color: var(--ink-3);
  line-height: 1.7;
}

.app-footer__col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.app-footer__col-title {
  font-size: 13px;
  font-weight: 650;
  color: var(--ink);
  letter-spacing: 0.02em;
  margin-bottom: 6px;
}

.app-footer__link {
  font-size: 13.5px;
  color: var(--ink-3);
  transition: color var(--dur) var(--ease);
  width: fit-content;
}

.app-footer__link:hover {
  color: var(--brand-deep);
}

.app-footer__text {
  font-size: 13.5px;
  color: var(--ink-3);
  line-height: 1.7;
}

.app-footer__bottom {
  padding-top: 28px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  font-size: 12.5px;
  color: var(--ink-4);
}

.app-footer__note {
  text-align: right;
}
</style>
