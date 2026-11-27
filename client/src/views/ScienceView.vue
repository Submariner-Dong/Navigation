<template>
  <div class="page page--no-nav">
    <TopBar title="口腔健康科普" back hide-on-desktop />

    <!-- 桌面端页面标题 -->
    <div class="page-head rise rise-1">
      <h1 class="page-head__title">口腔健康科普</h1>
      <p class="page-head__desc">了解科学护牙知识，让每颗牙齿都被好好对待</p>
    </div>

    <!-- 顶部图组（移动端） -->
    <div class="banner-strip">
      <img
        v-for="(img, index) in bannerGroups"
        :key="index"
        :src="img"
        class="banner-strip__img"
        alt=""
      />
    </div>

    <!-- 分类筛选 -->
    <div class="filters">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        class="filters__item"
        :class="{ active: activeTab === tab.value }"
        @click="activeTab = tab.value"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- 内容列表 -->
    <div class="list">
      <button
        v-for="item in filteredList"
        :key="item.id"
        class="science-item rise"
        @click="openDetail(item)"
      >
        <div class="science-item__thumb">
          <img
            v-if="item.type === 'article'"
            :src="getArticleImage(item.id)"
            alt=""
            class="science-item__img"
          />
          <div v-else class="science-item__video-thumb">
            <span class="science-item__play">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5.5v13l11-6.5L8 5.5Z" />
              </svg>
            </span>
          </div>
        </div>
        <div class="science-item__body">
          <div class="science-item__meta">
            <span class="tag" :class="item.type === 'video' ? 'tag--blue' : ''">
              {{ item.type === 'video' ? '视频' : '文章' }}
            </span>
            <span v-if="item.category" class="science-item__category">{{ item.category }}</span>
          </div>
          <h3 class="science-item__title">{{ item.title }}</h3>
        </div>
      </button>

      <div v-if="filteredList.length === 0" class="empty">
        <div class="empty__icon">📚</div>
        <p class="empty__text">暂无内容</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/TopBar.vue';
import { articles, getArticleImage, bannerGroups } from '@/config/scienceData';

const router = useRouter();

const tabs = [
  { label: '全部', value: 'all' },
  { label: '文章', value: 'article' },
  { label: '视频', value: 'video' }
];
const activeTab = ref('all');

const filteredList = computed(() => {
  if (activeTab.value === 'all') return articles;
  return articles.filter((a) => a.type === activeTab.value);
});

function openDetail(item) {
  router.push(`/science/${item.id}`);
}
</script>

<style scoped>
/* 桌面端页面标题 */
.page-head {
  display: none;
  padding: 44px 0 28px;
}

@media (min-width: 768px) {
  .page-head {
    display: block;
  }
}

.page-head__title {
  font-size: 34px;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: var(--ink);
  margin-bottom: 10px;
}

.page-head__desc {
  font-size: 15.5px;
  color: var(--ink-3);
}

/* 图组：移动端显示，桌面端隐藏 */
.banner-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 2px;
  margin: 0 -16px;
  background: #fff;
}

@media (min-width: 768px) {
  .banner-strip {
    display: none;
  }
}

.banner-strip__img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
}

/* 筛选 */
.filters {
  display: flex;
  gap: 8px;
  padding: 14px 0;
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--bg-soft);
  margin-bottom: 4px;
}

@media (max-width: 767px) {
  .filters {
    padding: 12px 16px;
    margin: 0;
    background: #fff;
    border-bottom: 1px solid var(--line);
    top: 61px;
  }
}

.filters__item {
  padding: 8px 20px;
  border-radius: var(--r-pill);
  background: var(--bg);
  border: 1px solid var(--line);
  color: var(--ink-3);
  font-size: 13.5px;
  font-weight: 550;
  transition: all var(--dur) var(--ease);
}

.filters__item:hover {
  border-color: var(--ink-5);
  color: var(--ink);
}

.filters__item.active {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

/* 列表 */
.list {
  padding: 12px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (min-width: 768px) {
  .list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 18px;
    padding: 16px 0 40px;
  }
}

@media (min-width: 1200px) {
  .list {
    grid-template-columns: repeat(4, 1fr);
  }
}

/* 卡片 */
.science-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: var(--r-md);
  background: var(--bg);
  border: 1px solid var(--line);
  text-align: left;
  transition: all var(--dur) var(--ease);
}

.science-item:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-lg);
  border-color: transparent;
}

.science-item:active {
  transform: translateY(-1px);
}

.science-item__thumb {
  width: 88px;
  height: 88px;
  border-radius: var(--r-sm);
  overflow: hidden;
  flex-shrink: 0;
  background: var(--bg-mute);
}

.science-item__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s var(--ease);
}

.science-item:hover .science-item__img {
  transform: scale(1.05);
}

.science-item__video-thumb {
  width: 100%;
  height: 100%;
  background: linear-gradient(150deg, #1e293b 0%, #0f172a 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.science-item__play {
  color: #fff;
  display: flex;
  opacity: 0.9;
}

.science-item__play svg {
  width: 24px;
  height: 24px;
  margin-left: 2px;
}

.science-item__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
}

.science-item__meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.science-item__category {
  font-size: 12px;
  color: var(--ink-4);
}

.science-item__title {
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--ink);
  letter-spacing: -0.01em;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 桌面端：改为竖向卡片 */
@media (min-width: 768px) {
  .science-item {
    flex-direction: column;
    gap: 14px;
    padding: 0 0 18px;
    overflow: hidden;
  }

  .science-item__thumb {
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 10;
    border-radius: 0;
  }

  .science-item__body {
    padding: 0 18px;
    gap: 10px;
  }

  .science-item__title {
    font-size: 15.5px;
    -webkit-line-clamp: 2;
  }
}

/* 移动端卡片间距修正 */
@media (max-width: 767px) {
  .list {
    padding: 12px 16px;
  }
}
</style>
