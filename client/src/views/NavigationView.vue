<template>
  <div class="nav-page">
    <TopBar title="院内导航" back hide-on-desktop />

    <div class="nav-wrap">
      <header class="nav-hero">
        <p class="nav-hero__eyebrow">同济大学附属口腔医院</p>
        <h1 class="nav-hero__title">到院不迷路</h1>
        <p class="nav-hero__desc">选择目标科室，按图文步骤前往；不确定时可到一楼导诊台询问。</p>
      </header>

      <section v-if="commonDepartments.length" class="common-block">
        <div class="common-block__head">
          <span class="common-block__title">常用科室</span>
          <span class="common-block__hint">按使用次数排序</span>
        </div>
        <div class="common-chips">
          <button
            v-for="dept in commonDepartments"
            :key="dept.id || dept.name"
            class="common-chip"
            @click="selectByName(dept.name)"
          >
            {{ dept.name }}
            <span class="common-chip__count">{{ dept.count || 1 }}</span>
          </button>
        </div>
      </section>

      <section class="dept-picker" aria-label="选择科室">
        <button
          v-for="dept in departments"
          :key="dept.id"
          class="dept-chip"
          :class="{ 'is-active': current && current.id === dept.id }"
          @click="selectDepartment(dept)"
        >
          <span class="dept-chip__name">{{ dept.name }}</span>
          <span class="dept-chip__floor">{{ dept.floor }}</span>
        </button>
      </section>

      <template v-if="current">
        <section class="dept-card">
          <div class="dept-card__head">
            <div>
              <h2 class="dept-card__name">{{ current.name }}</h2>
              <p class="dept-card__summary">{{ current.summary }}</p>
            </div>
            <span class="dept-card__floor">{{ current.floor }}</span>
          </div>
          <p class="dept-card__tips">💡 {{ current.tips }}</p>
          <div class="dept-card__actions">
            <button
              class="dept-card__star"
              :class="{ 'is-active': isCommon(current.name) }"
              @click="toggleCommon(current)"
            >
              {{ isCommon(current.name) ? '★ 已设为常用' : '☆ 设为常用' }}
            </button>
          </div>
        </section>

        <section class="steps">
          <article v-for="(step, index) in current.steps" :key="index" class="step">
            <div class="step__rail">
              <span class="step__index">{{ index + 1 }}</span>
              <span v-if="index < current.steps.length - 1" class="step__line"></span>
            </div>

            <div class="step__body">
              <template v-if="step.options">
                <p class="step__text">选择上行方式</p>
                <div class="step__options">
                  <button
                    v-for="opt in step.options"
                    :key="opt.type"
                    class="step__option"
                    :class="{ 'is-active': choices[index] === opt.type }"
                    @click="chooseOption(index, opt.type)"
                  >
                    {{ opt.type === 'stairs' ? '走楼梯' : '乘电梯' }}
                  </button>
                </div>

                <template v-if="chosenOption(step, index)">
                  <div class="step__media">
                    <img :src="chosenOption(step, index).image" :alt="chosenOption(step, index).text" @error="hideImage" />
                  </div>
                  <p class="step__text">{{ chosenOption(step, index).text }}</p>
                </template>
                <p v-else class="step__hint">请选择一种方式查看路线</p>
              </template>

              <template v-else>
                <div v-if="step.image" class="step__media">
                  <img :src="step.image" :alt="step.text" @error="hideImage" />
                </div>
                <p class="step__text">{{ step.text }}</p>
              </template>
            </div>
          </article>
        </section>

        <footer class="nav-foot">
          <p>到达科室后请在前台签到，按叫号顺序就诊。</p>
          <p class="nav-foot__note">如遇行动不便、推轮椅或语言沟通困难，可请一楼导诊台协助。</p>
        </footer>
      </template>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import TopBar from '@/components/TopBar.vue';
import navigationData from '@/config/navigationData';
import UserDataManager from '@/utils/userDataManager';
import { showToast } from '@/utils/toast';

const route = useRoute();
const departments = navigationData;
const current = ref(departments[0]);
const choices = ref({});
const commonDepartments = ref([]);

function loadCommon() {
  commonDepartments.value = UserDataManager.getCommonDepartments();
}

function isCommon(name) {
  return commonDepartments.value.some((d) => d.name === name || d.id === name);
}

function toggleCommon(dept) {
  if (isCommon(dept.name)) {
    UserDataManager.removeCommonDepartment(dept.name);
    showToast('已取消常用', { type: 'success' });
  } else {
    UserDataManager.addCommonDepartment({ id: dept.name, name: dept.name });
    showToast('已设为常用科室', { type: 'success' });
  }
  loadCommon();
}

function selectByName(name) {
  const matched = departments.find((d) => d.name === name || d.name.includes(name) || name.includes(d.name));
  if (matched) {
    selectDepartment(matched);
  } else {
    showToast('该科室暂无院内路线，请到一楼导诊台咨询', { type: 'info' });
  }
}

function selectDepartment(dept) {
  current.value = dept;
  choices.value = {};
}

function chooseOption(index, type) {
  choices.value = { ...choices.value, [index]: type };
}

function chosenOption(step, index) {
  const type = choices.value[index];
  if (!type) return null;
  return step.options.find((o) => o.type === type) || null;
}

function hideImage(event) {
  event.target.style.visibility = 'hidden';
}

onMounted(() => {
  loadCommon();
  const deptName = route.query.dept ? String(route.query.dept) : '';
  if (!deptName) return;
  const matched = departments.find((d) => d.name === deptName || deptName.includes(d.name) || d.name.includes(deptName));
  if (matched) current.value = matched;
});
</script>

<style scoped>
.nav-page {
  min-height: 100vh;
  background: var(--bg-soft);
  padding-bottom: calc(var(--nav-height) + 32px);
}

@media (min-width: 768px) {
  .nav-page {
    padding-bottom: 48px;
  }
}

.nav-wrap {
  max-width: 920px;
  margin: 0 auto;
  padding: 24px var(--gutter) 0;
}

.nav-hero {
  padding: 12px 0 24px;
}

.nav-hero__eyebrow {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand-deep);
  letter-spacing: 0.05em;
  margin-bottom: 10px;
}

.nav-hero__title {
  font-size: 32px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.03em;
  margin-bottom: 10px;
}

.nav-hero__desc {
  font-size: 14.5px;
  color: var(--ink-3);
  line-height: 1.7;
  max-width: 560px;
}

/* 常用科室 */
.common-block {
  margin-bottom: 16px;
}

.common-block__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.common-block__title {
  font-size: 13px;
  font-weight: 650;
  color: var(--ink);
  letter-spacing: 0.02em;
}

.common-block__hint {
  font-size: 11.5px;
  color: var(--ink-4);
}

.common-chips {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
}

.common-chips::-webkit-scrollbar {
  display: none;
}

.common-chip {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border-radius: var(--r-pill);
  border: 1px solid var(--brand-line);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-size: 12.5px;
  font-weight: 550;
}

.common-chip__count {
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: var(--r-pill);
  background: #fff;
  color: var(--brand-deep);
  font-size: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

/* 科室选择 */
.dept-picker {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 8px;
  margin-bottom: 16px;
  scrollbar-width: none;
}

.dept-picker::-webkit-scrollbar {
  display: none;
}

.dept-chip {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border-radius: var(--r-pill);
  border: 1px solid var(--line);
  background: #fff;
  font-size: 13.5px;
  color: var(--ink-3);
  transition: all var(--dur) var(--ease);
}

.dept-chip:hover {
  border-color: var(--brand-line);
  color: var(--ink);
}

.dept-chip.is-active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.dept-chip__floor {
  font-size: 11px;
  opacity: 0.7;
}

/* 科室卡片 */
.dept-card {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 22px 24px;
  margin-bottom: 18px;
}

.dept-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 10px;
}

.dept-card__name {
  font-size: 22px;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.02em;
  margin-bottom: 4px;
}

.dept-card__summary {
  font-size: 13.5px;
  color: var(--ink-3);
}

.dept-card__floor {
  flex-shrink: 0;
  padding: 5px 12px;
  border-radius: var(--r-pill);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-size: 12.5px;
  font-weight: 650;
}

.dept-card__tips {
  font-size: 13px;
  color: var(--ink-3);
  line-height: 1.7;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
}

.dept-card__actions {
  margin-top: 12px;
}

.dept-card__star {
  padding: 7px 14px;
  border-radius: var(--r-pill);
  border: 1px solid var(--line);
  background: var(--bg-soft);
  color: var(--ink-3);
  font-size: 12.5px;
  transition: all var(--dur) var(--ease);
}

.dept-card__star.is-active {
  border-color: var(--brand-line);
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-weight: 600;
}

/* 步骤 */
.steps {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 24px;
}

.step {
  display: flex;
  gap: 16px;
  padding-bottom: 26px;
}

.step:last-child {
  padding-bottom: 0;
}

.step__rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
}

.step__index {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--brand-tint);
  color: var(--brand-deep);
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.step__line {
  flex: 1;
  width: 2px;
  margin-top: 8px;
  background: var(--line);
  border-radius: 2px;
}

.step__body {
  flex: 1;
  min-width: 0;
  padding-top: 2px;
}

.step__text {
  font-size: 14.5px;
  font-weight: 550;
  color: var(--ink);
  line-height: 1.65;
  margin-bottom: 12px;
}

.step__hint {
  font-size: 13px;
  color: var(--ink-4);
}

.step__media {
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-md);
  overflow: hidden;
  background: var(--bg-mute);
  margin-bottom: 12px;
}

.step__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.step__options {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
}

.step__option {
  padding: 7px 16px;
  border-radius: var(--r-pill);
  border: 1px solid var(--line);
  background: var(--bg-soft);
  font-size: 13px;
  color: var(--ink-3);
  transition: all var(--dur) var(--ease);
}

.step__option.is-active {
  background: var(--brand-tint);
  border-color: var(--brand-line);
  color: var(--brand-deep);
  font-weight: 600;
}

/* 底部 */
.nav-foot {
  margin-top: 18px;
  padding: 18px 20px;
  border-radius: var(--r-md);
  background: var(--bg-soft);
  border: 1px solid var(--line);
  font-size: 13px;
  color: var(--ink-3);
  line-height: 1.7;
}

.nav-foot__note {
  color: var(--ink-4);
}

@media (max-width: 767px) {
  .nav-wrap {
    padding-top: 8px;
  }

  .nav-hero {
    padding: 8px 0 18px;
  }

  .nav-hero__title {
    font-size: 26px;
  }

  .steps {
    padding: 20px 16px;
  }

  .step {
    gap: 12px;
  }
}
</style>
