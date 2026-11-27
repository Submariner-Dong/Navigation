<template>
  <div class="page page--no-nav">
    <TopBar :title="article ? article.title : '科普详情'" back hide-on-desktop>
      <button class="fav-btn" :class="{ 'fav-btn--active': isFavorite }" @click="toggleFavorite">
        {{ isFavorite ? '★ 已收藏' : '☆ 收藏' }}
      </button>
    </TopBar>

    <div v-if="article" class="detail">
      <!-- 标题区 -->
      <header class="detail__head rise rise-1">
        <div class="detail__head-main">
          <div class="detail__meta">
            <span class="tag" :class="article.type === 'video' ? 'tag--blue' : ''">
              {{ article.type === 'video' ? '视频' : '文章' }}
            </span>
            <span v-if="article.category" class="detail__category">{{ article.category }}</span>
          </div>
          <h1 class="detail__title">{{ article.title }}</h1>
        </div>

        <button
          class="detail__fav"
          :class="{ 'is-active': isFavorite }"
          @click="toggleFavorite"
        >
          {{ isFavorite ? '★ 已收藏' : '☆ 收藏' }}
        </button>
      </header>

      <!-- 内容区 -->
      <div class="detail__content rise rise-2">
        <!-- 视频类型 -->
        <div v-if="article.type === 'video'" class="detail__video-wrapper">
          <video
            v-if="article.videoUrl"
            class="detail__video"
            :src="article.videoUrl"
            controls
            autoplay
            playsinline
          ></video>
          <div v-else class="detail__video-missing">视频资源加载失败</div>
        </div>

        <!-- 文章类型：长图 -->
        <div v-else class="detail__article">
          <img
            :src="getArticleImage(article.id)"
            class="detail__image"
            alt=""
            @error="imgError = true"
          />
          <p v-if="imgError" class="detail__fallback">
            <span class="tag">{{ article.category }}</span>
            <br />文章配图加载失败，请检查网络连接。
          </p>
        </div>
      </div>

      <!-- 底部操作 -->
      <div class="detail__actions rise rise-3">
        <button class="btn btn--outline" @click="goBack">返回列表</button>
        <button
          class="btn"
          :class="isFavorite ? 'btn--outline' : 'btn--primary'"
          @click="toggleFavorite"
        >
          {{ isFavorite ? '已收藏' : '收藏本文' }}
        </button>
      </div>
    </div>

    <div v-else class="empty">
      <div class="empty__icon">🔍</div>
      <p class="empty__text">未找到该科普内容</p>
      <button class="btn btn--primary btn--sm" style="margin-top: 18px" @click="router.push('/science')">
        返回列表
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/TopBar.vue';
import UserDataManager from '@/utils/userDataManager';
import { showToast } from '@/utils/toast';
import { findArticle, getArticleImage } from '@/config/scienceData';

const route = useRoute();
const router = useRouter();

const article = ref(null);
const isFavorite = ref(false);
const imgError = ref(false);

const articleId = computed(() => parseInt(route.params.id, 10));

onMounted(() => {
  article.value = findArticle(articleId.value);
  checkFavoriteStatus();
});

function checkFavoriteStatus() {
  const favorites = UserDataManager.getFavoriteArticles();
  isFavorite.value = favorites.some((item) => item.id === articleId.value);
}

function toggleFavorite() {
  if (!article.value) return;

  const a = article.value;
  if (isFavorite.value) {
    UserDataManager.removeFavoriteArticle(a.id);
    isFavorite.value = false;
    showToast('已取消收藏', { type: 'success' });
  } else {
    UserDataManager.addFavoriteArticle({
      id: a.id,
      title: a.title,
      imageUrl: a.type === 'article' ? getArticleImage(a.id) : '',
      videoUrl: a.videoUrl || '',
      type: a.type === 'video' ? '科普视频' : '科普文章'
    });
    isFavorite.value = true;
    showToast('收藏成功', { type: 'success' });
  }
}

function goBack() {
  router.back();
}
</script>

<style scoped>
/* 移动端 TopBar 内的收藏按钮 */
.fav-btn {
  padding: 7px 15px;
  border-radius: var(--r-pill);
  background: var(--bg-mute);
  font-size: 13px;
  font-weight: 550;
  color: var(--ink-3);
  transition: all var(--dur) var(--ease);
  flex-shrink: 0;
}

.fav-btn--active {
  background: #fef3c7;
  color: #b45309;
}

/* ===== 标题区 ===== */
.detail__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding: 20px 0 28px;
}

.detail__meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.detail__category {
  font-size: 13px;
  color: var(--ink-4);
}

.detail__title {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--ink);
  letter-spacing: -0.02em;
}

/* 桌面端收藏按钮 */
.detail__fav {
  display: none;
  padding: 10px 20px;
  border: 1px solid var(--line);
  border-radius: var(--r-pill);
  background: var(--bg);
  font-size: 14px;
  font-weight: 550;
  color: var(--ink-2);
  flex-shrink: 0;
  transition: all var(--dur) var(--ease);
}

.detail__fav:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.detail__fav.is-active {
  background: #fffbeb;
  border-color: #fde68a;
  color: #b45309;
}

/* ===== 内容 ===== */
.detail__content {
  border-radius: var(--r-xl);
  overflow: hidden;
  background: var(--bg);
}

.detail__video-wrapper {
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--r-xl);
  overflow: hidden;
}

.detail__video {
  width: 100%;
  max-height: 62vh;
}

.detail__video-missing {
  color: var(--ink-4);
  padding: 80px 0;
  font-size: 14px;
}

.detail__article {
  background: var(--bg);
}

.detail__image {
  width: 100%;
  display: block;
}

.detail__fallback {
  padding: 48px 20px;
  text-align: center;
  color: var(--ink-3);
  font-size: 14px;
  line-height: 2;
}

/* ===== 底部操作 ===== */
.detail__actions {
  display: flex;
  gap: 12px;
  padding: 28px 0 12px;
}

.detail__actions .btn {
  flex: 1;
}

/* ===== 桌面端 ===== */
@media (min-width: 768px) {
  .detail {
    max-width: 880px;
    margin: 0 auto;
  }

  .detail__head {
    padding: 28px 0 32px;
    align-items: flex-start;
  }

  .detail__title {
    font-size: 32px;
    line-height: 1.3;
  }

  .detail__fav {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .detail__content {
    box-shadow: var(--shadow-lg);
  }

  .detail__actions {
    justify-content: center;
    padding: 36px 0 20px;
  }

  .detail__actions .btn {
    flex: 0 0 auto;
    min-width: 180px;
  }
}

/* ===== 移动端 ===== */
@media (max-width: 767px) {
  .detail__head {
    padding: 18px 16px 20px;
    align-items: flex-start;
  }

  .detail__title {
    font-size: 19px;
  }

  .detail__content {
    border-radius: 0;
  }

  .detail__actions {
    padding: 24px 16px 16px;
  }
}
</style>
