import { createRouter, createWebHashHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: { title: '首页', tab: 'home' }
  },
  {
    path: '/science',
    name: 'science',
    component: () => import('@/views/ScienceView.vue'),
    meta: { title: '科普知识' }
  },
  {
    path: '/science/:id',
    name: 'science-detail',
    component: () => import('@/views/ScienceDetailView.vue'),
    meta: { title: '科普详情' }
  },
  {
    path: '/auth',
    name: 'auth',
    component: () => import('@/views/AuthView.vue'),
    meta: { title: '完善资料', auth: true }
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('@/views/ProfileView.vue'),
    meta: { title: '我的', tab: 'profile' }
  },
  {
    path: '/profile/edit',
    name: 'profile-edit',
    component: () => import('@/views/EditProfileView.vue'),
    meta: { title: '编辑资料' }
  },
  {
    path: '/profile/consultation/:id',
    name: 'consultation-detail',
    component: () => import('@/views/ConsultationDetailView.vue'),
    meta: { title: '问诊详情' }
  },
  {
    path: '/ai',
    name: 'ai',
    component: () => import('@/views/AiDiagnosisView.vue'),
    meta: { title: 'AI 智能问诊' }
  },
  {
    path: '/navigation',
    name: 'navigation',
    component: () => import('@/views/NavigationView.vue'),
    meta: { title: '院内导航' }
  },
  {
    path: '/qr',
    name: 'qr',
    component: () => import('@/views/QrView.vue'),
    meta: { title: '分享二维码' }
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/views/AdminQuestionsView.vue'),
    meta: { title: '数据后台', admin: true }
  },
  {
    path: '/progress',
    name: 'progress',
    component: () => import('@/views/TranscribeProgressView.vue'),
    meta: { title: '转写进度', admin: true }
  },
  {
    path: '/profile/record/new',
    name: 'medical-record-new',
    component: () => import('@/views/MedicalRecordView.vue'),
    meta: { title: '添加病历' }
  },
  {
    path: '/profile/record/:id/edit',
    name: 'medical-record-edit',
    component: () => import('@/views/MedicalRecordView.vue'),
    meta: { title: '编辑病历' }
  },
  {
    path: '/profile/record/:id',
    name: 'medical-record-detail',
    component: () => import('@/views/MedicalRecordDetailView.vue'),
    meta: { title: '病历详情' }
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  }
});

// 首次使用引导：未完成认证且非游客模式 → 跳转资料完善
router.beforeEach((to) => {
  // 数据后台自己用 ADMIN_TOKEN 鉴权，不走首次认证引导
  if (to.meta.admin) return true;

  const hasCompletedAuth = localStorage.getItem('hasCompletedAuth');
  const isGuestMode = localStorage.getItem('isGuestMode') === 'true';

  if (!hasCompletedAuth && !isGuestMode && to.name !== 'auth') {
    return { name: 'auth' };
  }
  return true;
});

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} - 青芽齿间` : '青芽齿间';
});

export default router;
