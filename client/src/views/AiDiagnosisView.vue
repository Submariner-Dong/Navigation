<template>
  <div class="ai-page">
    <!-- ===== 侧边栏（桌面端） ===== -->
    <aside class="ai-side">
      <div class="ai-side__head">
        <h2 class="ai-side__title">AI 智能问诊</h2>
        <p class="ai-side__sub">同济大学附属口腔医院</p>
        <span v-if="aiStatusText" class="ai-side__badge" :class="{ 'is-demo': aiStatus && aiStatus.demoMode }">
          {{ aiStatusText }}
        </span>
      </div>

      <div class="ai-side__group">
        <span class="ai-side__label">咨询模式</span>
        <div class="ai-side__modes">
          <button
            class="ai-side__mode"
            :class="{ 'is-active': chatMode === 'diagnosis' }"
            @click="switchMode('diagnosis')"
          >
            <span class="ai-side__mode-name">智能分诊</span>
            <span class="ai-side__mode-desc">描述症状，推荐科室</span>
          </button>
          <button
            class="ai-side__mode"
            :class="{ 'is-active': chatMode === 'expert' }"
            @click="switchMode('expert')"
          >
            <span class="ai-side__mode-name">专家咨询</span>
            <span class="ai-side__mode-desc">数字分身深度对话</span>
          </button>
        </div>
      </div>

      <div v-if="chatMode === 'expert' && selectedDoctor" class="ai-side__group">
        <span class="ai-side__label">当前专家</span>
        <div class="ai-side__doctor">
          <div class="ai-side__doctor-head">
            <span class="ai-side__doctor-name">{{ selectedDoctor.name }}</span>
            <span class="ai-side__doctor-title">{{ selectedDoctor.title }}</span>
          </div>
          <p class="ai-side__doctor-dept">{{ selectedDoctor.department }}</p>
          <p class="ai-side__doctor-desc">{{ selectedDoctor.description }}</p>
          <button class="ai-side__doctor-switch" @click="showDoctorList = true">切换专家</button>
        </div>
      </div>

      <div v-if="chatMode === 'diagnosis' && recommendedDepartment" class="ai-side__group">
        <span class="ai-side__label">推荐科室</span>
        <div class="ai-side__recommend">
          <span class="ai-side__recommend-name">{{ recommendedDepartment }}</span>
          <button class="ai-side__recommend-btn" @click="saveRecommendedDept">保存到常用</button>
          <button class="ai-side__recommend-btn ai-side__recommend-btn--go" @click="goNavigation">院内导航</button>
        </div>
      </div>

      <div class="ai-side__tips">
        <p>描述越详细，推荐越准确</p>
        <p>健康建议仅供参考，不能代替医生诊断</p>
        <p class="ai-side__privacy">匿名问答会用于改进知识库，请勿输入姓名/电话。</p>
      </div>
    </aside>

    <!-- ===== 主聊天区 ===== -->
    <div class="ai-main-body">
    <!-- 顶部模式切换（移动端） -->
    <header class="ai-header ai-header--mobile">
      <div class="ai-header__top">
        <button class="ai-header__back" @click="goBack">←</button>
        <h1 class="ai-header__title">AI 智能问诊</h1>
      </div>
      <div class="ai-modes">
        <button
          class="ai-modes__item"
          :class="{ active: chatMode === 'diagnosis' }"
          @click="switchMode('diagnosis')"
        >
          智能分诊
        </button>
        <button
          class="ai-modes__item"
          :class="{ active: chatMode === 'expert' }"
          @click="switchMode('expert')"
        >
          专家咨询
        </button>
      </div>
      <div v-if="chatMode === 'expert' && selectedDoctor" class="ai-header__doctor">
        <span>{{ selectedDoctor.department }} · {{ selectedDoctor.title }} {{ selectedDoctor.name }}</span>
        <button class="ai-header__switch" @click="showDoctorList = true">切换专家</button>
      </div>
    </header>

    <!-- 消息区域 -->
    <main ref="chatRef" class="chat-area">
      <template v-for="(msg, index) in messages" :key="index">
        <!-- AI 消息 -->
        <div v-if="msg.type === 'ai'" class="msg msg--ai">
          <div class="msg__avatar">
            <img :src="images.AI_AVATAR" alt="AI" />
          </div>
          <div class="msg__bubble msg__bubble--ai">
            <p class="msg__text">{{ msg.content }}</p>
          </div>
        </div>

        <!-- 用户消息 -->
        <div v-else class="msg msg--user">
          <div class="msg__bubble msg__bubble--user">
            <p class="msg__text">{{ msg.content }}</p>
          </div>
          <div class="msg__avatar msg__avatar--user">
            <span>{{ userAvatar }}</span>
          </div>
        </div>
      </template>

      <!-- 加载中 -->
      <div v-if="loading" class="msg msg--ai">
        <div class="msg__avatar">
          <img :src="images.AI_AVATAR" alt="AI" />
        </div>
        <div class="msg__bubble msg__bubble--ai">
          <div class="loading-dots"><span></span><span></span><span></span></div>
        </div>
      </div>
    </main>

    <!-- 推荐科室（分诊模式） -->
    <div v-if="showRecommendBar" class="recommend-bar">
      <div class="recommend-bar__info">
        <span class="recommend-bar__label">推荐科室</span>
        <span class="recommend-bar__dept">{{ recommendedDepartment }}</span>
      </div>
      <button class="recommend-bar__btn" @click="saveRecommendedDept">保存到常用</button>
      <button class="recommend-bar__btn recommend-bar__btn--go" @click="goNavigation">去这里</button>
    </div>

    <!-- 输入区域 -->
    <footer class="input-area">
      <input
        v-model="inputText"
        class="input-area__input"
        type="text"
        :placeholder="inputPlaceholder"
        @keyup.enter="sendMessage"
      />
      <button class="input-area__send" :disabled="loading || !inputText.trim()" @click="sendMessage">
        发送
      </button>
    </footer>
    </div>

    <!-- 医生选择面板 -->
    <transition name="fade">
      <div v-if="showDoctorList" class="doctor-overlay" @click.self="showDoctorList = false">
        <div class="doctor-panel">
          <h3 class="doctor-panel__title">选择咨询专家</h3>
          <button
            v-for="doc in doctors"
            :key="doc.id"
            class="doctor-card"
            @click="selectDoctor(doc)"
          >
            <div class="doctor-card__head">
              <span class="doctor-card__name">{{ doc.name }}</span>
              <span class="doctor-card__title">{{ doc.title }}</span>
            </div>
            <p class="doctor-card__dept">{{ doc.department }}</p>
            <p class="doctor-card__desc">{{ doc.description }}</p>
          </button>
          <button class="doctor-panel__cancel" @click="showDoctorList = false">取消</button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import imageConfig from '@/config/imageConfig';
import UserDataManager from '@/utils/userDataManager';
import { showToast, showModal } from '@/utils/toast';
import { aiDiagnosis, aiExpert } from '@/api/ai';

const router = useRouter();
const route = useRoute();
const images = imageConfig;

// ===== 专家列表（可扩展）=====
const EXPERT_DOCTORS = [
  {
    id: 'implant_ye',
    name: '叶颖',
    title: '副主任医师',
    department: '口腔种植科',
    description: '擅长种植牙、复杂骨增量、全口/半口即刻负重'
  }
];

// ===== 状态 =====
const chatMode = ref('diagnosis');
const messages = ref([]);
const inputText = ref('');
const loading = ref(false);
const recommendedDepartment = ref('');
const showDoctorList = ref(false);
const selectedDoctor = ref(null);
const expertConversationId = ref('');
const chatRef = ref(null);
const userAvatar = ref('🦷');
const aiStatus = ref(null);
const currentSessionId = ref('');
const sessionCreatedAt = ref('');

const aiStatusText = computed(() => {
  if (!aiStatus.value) return '';
  if (aiStatus.value.demoMode) return '知识库检索模式';
  return aiStatus.value.ai && aiStatus.value.ai.label ? aiStatus.value.ai.label : 'AI 已连接';
});

const doctors = EXPERT_DOCTORS;

// 系统提示词（AI 分诊）
const SYSTEM_PROMPT = `你是一个专业的口腔医疗AI分诊助手。请根据用户描述的症状和对话历史，分析可能的口腔问题，并推荐合适的口腔科室。

重要提醒：如果患者年龄在18岁以下，请优先推荐儿童口腔科，因为儿童的口腔问题需要专门的儿童牙医处理。

请按照以下格式返回JSON：
{
  "department": "科室名称",
  "reason": "详细的分析和建议",
  "severity": "严重程度（mild/moderate/severe）",
  "suggestions": ["建议1", "建议2"]
}

可选的科室包括：
- 牙体牙髓病科（蛀牙、牙痛、根管治疗）
- 牙周科（牙龈出血、牙周炎）
- 口腔颌面外科（拔牙、智齿、手术）
- 正畸科（牙齿矫正、牙列不齐）
- 儿童口腔科（儿童牙齿问题，18岁以下患者优先推荐）
- 口腔修复科（假牙、牙冠修复）
- 口腔种植科（种植牙）
- 口腔黏膜科（口腔溃疡、白斑）

注意：请基于整个对话历史进行分析，确保回答的连贯性。特别关注患者的年龄信息，18岁以下必须推荐儿童口腔科。`;

const inputPlaceholder = computed(() =>
  chatMode.value === 'expert' ? '向专家提问（请勿输入姓名/电话）' : '请描述症状（请勿输入姓名/电话）'
);

const INVALID_DEPARTMENTS = new Set(['', '待定', '未知', '暂无', '未确定', '未明确']);

function normalizeDepartment(name) {
  const s = String(name || '').trim();
  return INVALID_DEPARTMENTS.has(s) ? '' : s;
}

const showRecommendBar = computed(
  () => chatMode.value === 'diagnosis' && Boolean(normalizeDepartment(recommendedDepartment.value))
);

// ===== 生命周期 =====
const WELCOME_DIAGNOSIS = '您好，我是智能分诊助手，请描述您的症状，我将为您推荐合适的科室。';

function newSession(mode = chatMode.value) {
  currentSessionId.value = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  sessionCreatedAt.value = new Date().toISOString();
  messages.value = [];
  expertConversationId.value = '';
  recommendedDepartment.value = '';
}

function syncSession(extra = {}) {
  if (!currentSessionId.value) newSession(chatMode.value);
  const msgs = messages.value.map((m) => ({
    role: m.type === 'user' ? 'user' : 'ai',
    content: m.content,
    timestamp: m.timestamp || new Date().toISOString()
  }));
  const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
  const lastAi = [...msgs].reverse().find((m) => m.role === 'ai');

  const session = {
    id: currentSessionId.value,
    sessionId: currentSessionId.value,
    type: chatMode.value,
    doctorName: chatMode.value === 'expert' ? (selectedDoctor.value && selectedDoctor.value.name) || '' : '',
    department:
      chatMode.value === 'expert'
        ? (selectedDoctor.value && selectedDoctor.value.department) || ''
        : recommendedDepartment.value || '',
    conversationId: expertConversationId.value || '',
    messages: msgs,
    symptoms: lastUser ? lastUser.content : '',
    result: lastAi ? lastAi.content : '',
    severity: '',
    suggestions: [],
    createdAt: sessionCreatedAt.value || new Date().toISOString(),
    ...extra
  };
  UserDataManager.saveConsultationSession(session);
}

onMounted(() => {
  const userInfo = UserDataManager.getUserInfo();
  userAvatar.value = userInfo.avatarUrl && userInfo.avatarUrl.length <= 4 ? userInfo.avatarUrl : '🦷';

  const sid = route.query.session ? String(route.query.session) : '';
  const saved = sid ? UserDataManager.getConsultationSession(sid) : null;

  if (saved) {
    currentSessionId.value = saved.id;
    sessionCreatedAt.value = saved.createdAt || saved.updatedAt || new Date().toISOString();
    chatMode.value = saved.type === 'expert' ? 'expert' : 'diagnosis';
    messages.value = (saved.messages || []).map((m) => ({
      type: m.role === 'user' ? 'user' : 'ai',
      content: m.content,
      timestamp: m.timestamp
    }));
    expertConversationId.value = saved.conversationId || '';
    recommendedDepartment.value = saved.department || '';
    if (saved.type === 'expert') {
      selectedDoctor.value = doctors.find((d) => d.name === saved.doctorName) || doctors[0] || null;
      if (!selectedDoctor.value) showDoctorList.value = true;
    }
  } else {
    newSession('diagnosis');
    addMessage(WELCOME_DIAGNOSIS, 'ai');
  }

  fetch('/api/config')
    .then((res) => res.json())
    .then((data) => {
      if (data && data.success) aiStatus.value = data;
    })
    .catch(() => {
      /* 后端未启动时忽略 */
    });
});

watch(messages, () => {
  scrollToBottom();
}, { deep: true });

function scrollToBottom() {
  nextTick(() => {
    if (chatRef.value) {
      chatRef.value.scrollTop = chatRef.value.scrollHeight;
    }
  });
}

function addMessage(content, type, extra = {}) {
  messages.value.push({ content, type, timestamp: new Date().toISOString(), ...extra });
}

// ===== 模式切换 =====
function switchMode(mode) {
  if (mode === chatMode.value) return;

  chatMode.value = mode;
  if (mode === 'expert') {
    newSession('expert');
    if (!selectedDoctor.value) {
      showDoctorList.value = true;
    } else {
      resetExpertWelcome();
    }
  } else {
    selectedDoctor.value = null;
    newSession('diagnosis');
    addMessage(WELCOME_DIAGNOSIS, 'ai');
  }
}

function resetExpertWelcome() {
  const doc = selectedDoctor.value;
  newSession('expert');
  if (!doc) {
    showDoctorList.value = true;
    return;
  }
  const welcome = `您好！我是${doc.department}的${doc.title}${doc.name}。\n\n${doc.description}\n\n请问有什么我可以帮您的？`;
  addMessage(welcome, 'ai');
}

function selectDoctor(doc) {
  selectedDoctor.value = doc;
  showDoctorList.value = false;
  resetExpertWelcome();
}

// ===== 发送消息 =====
function sendMessage() {
  if (loading.value || !inputText.value.trim()) return;
  if (chatMode.value === 'expert') {
    sendExpertMessage();
  } else {
    sendDiagnosisMessage();
  }
}

// ===== 分诊模式：调用 DeepSeek =====
async function sendDiagnosisMessage() {
  const text = inputText.value.trim();
  addMessage(text, 'user');
  inputText.value = '';
  loading.value = true;

  try {
    const history = buildMessageHistory();

    const res = await aiDiagnosis({
      systemPrompt: SYSTEM_PROMPT,
      messages: history,
      userMessage: `当前患者症状描述：${text}`,
      userId: getWebUserId(),
      sessionId: currentSessionId.value
    });

    if (!res.success) {
      throw new Error(res.error || 'AI 服务调用失败');
    }

    const parsed = parseAIResponse(res.content || '');
    let fullResponse = `${parsed.reason}\n\n`;
    if (parsed.suggestions && parsed.suggestions.length > 0) {
      fullResponse += '建议：\n';
      parsed.suggestions.forEach((s, i) => {
        fullResponse += `${i + 1}. ${s}\n`;
      });
    }

    addMessage(fullResponse.trim(), 'ai');

    recommendedDepartment.value = normalizeDepartment(parsed.department);

    // 保存到当前会话（同一会话多轮问答只保留一条记录）
    syncSession({
      department: recommendedDepartment.value,
      severity: parsed.severity,
      suggestions: parsed.suggestions || []
    });

    if (recommendedDepartment.value) {
      UserDataManager.addCommonDepartment({
        id: recommendedDepartment.value,
        name: recommendedDepartment.value,
        timestamp: new Date().toISOString()
      });
    }

    // 严重程度提醒
    if (parsed.severity === 'severe') {
      await showModal({
        title: '重要提醒',
        content: '您的症状可能较为严重，建议尽快就医检查！',
        confirmText: '我知道了',
        showCancel: false
      });
    }
  } catch (error) {
    console.error('AI分析失败:', error);
    // 降级：本地关键词匹配
    const fallback = localFallback(text);
    addMessage(fallback.reason, 'ai');
    recommendedDepartment.value = normalizeDepartment(fallback.department);
    syncSession({ department: recommendedDepartment.value });
  } finally {
    loading.value = false;
  }
}

// 构建对话历史（截断最近 10 条，防止 token 无限累积）
function buildMessageHistory() {
  const recent = messages.value.slice(-10);
  const history = [];
  for (const msg of recent) {
    if (msg.type === 'user') {
      history.push({ role: 'user', content: `患者症状描述：${msg.content}` });
    } else if (msg.type === 'ai') {
      history.push({ role: 'assistant', content: msg.content });
    }
  }
  return history;
}

// 解析 AI 返回的 JSON
function parseAIResponse(content) {
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return {
        department: normalizeDepartment(result.department),
        reason: result.reason || '建议您前往口腔科进行详细检查',
        severity: result.severity || 'mild',
        suggestions: result.suggestions || []
      };
    }
  } catch (e) {
    console.warn('解析 AI 响应失败:', e);
  }

  // 模型没有返回 JSON 时，不根据普通文本里的“儿童”“种植”等词强行推荐科室，
  // 否则“你好”这类话也会因为提示语里出现“儿童口腔科”而被误推荐。
  return { department: '', reason: content, severity: 'mild', suggestions: [] };
}

// 本地关键词降级分析
function localFallback(symptoms) {
  const keywordMap = {
    牙痛: '牙体牙髓病科',
    蛀牙: '牙体牙髓病科',
    拔牙: '口腔颌面外科',
    智齿: '口腔颌面外科',
    矫正: '正畸科',
    儿童: '儿童口腔科',
    小孩: '儿童口腔科',
    牙周: '牙周科',
    牙龈: '牙周科',
    修复: '口腔修复科',
    种植: '口腔种植科',
    溃疡: '口腔黏膜科'
  };

  for (const keyword in keywordMap) {
    if (symptoms.includes(keyword)) {
      let reason = `根据您的症状"${keyword}"，建议您前往${keywordMap[keyword]}就诊。`;

      if (['儿童', '小孩'].includes(keyword)) {
        reason += '\n\n重要提醒：18岁以下患者应优先选择儿童口腔科，儿童口腔问题需要专门的儿童牙医处理。';
      }
      reason += '\n\n（AI 分析服务暂时不可用，已使用本地备用分析）';
      return { department: keywordMap[keyword], reason };
    }
  }

  return {
    department: '口腔颌面外科',
    reason: '根据您的描述，建议您先前往口腔颌面外科进行初步检查。\n\n（AI 分析服务暂时不可用，已使用本地备用分析）'
  };
}

// 保存问诊记录
function saveRecommendedDept() {
  if (!normalizeDepartment(recommendedDepartment.value)) return;
  UserDataManager.addCommonDepartment({
    id: recommendedDepartment.value,
    name: recommendedDepartment.value,
    timestamp: new Date().toISOString()
  });
  showToast('已保存到常用科室', { type: 'success' });
}

function goNavigation() {
  if (!normalizeDepartment(recommendedDepartment.value)) return;
  router.push({ path: '/navigation', query: { dept: recommendedDepartment.value } });
}

// ===== 专家模式：调用 Dify RAG =====
async function sendExpertMessage() {
  if (!selectedDoctor.value) {
    showDoctorList.value = true;
    return;
  }

  const text = inputText.value.trim();
  addMessage(text, 'user');
  inputText.value = '';
  loading.value = true;

  const isNewSession = !expertConversationId.value;

  try {
    const res = await aiExpert({
      query: text,
      conversationId: expertConversationId.value || '',
      userId: getWebUserId(),
      doctorName: selectedDoctor.value.name,
      department: selectedDoctor.value.department,
      sessionId: currentSessionId.value
    });

    if (!res.success) {
      throw new Error(res.error || '专家服务调用失败');
    }

    addMessage(res.content, 'ai');

    if (res.conversationId) {
      expertConversationId.value = res.conversationId;
    }

    // 同一会话的多轮问答只保留一条问诊记录
    syncSession({
      conversationId: res.conversationId || expertConversationId.value,
      department: selectedDoctor.value.department,
      doctorName: selectedDoctor.value.name
    });

    if (isNewSession) {
      UserDataManager.addCommonDepartment({
        id: selectedDoctor.value.department,
        name: selectedDoctor.value.department,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error('专家咨询失败:', error);
    addMessage(
      `抱歉，${selectedDoctor.value.name}医生暂时无法回答，请稍后重试。\n错误：${error.message || '服务异常'}`,
      'ai'
    );
  } finally {
    loading.value = false;
  }
}

// 生成稳定的浏览器用户标识（用于 Dify 会话隔离）
function getWebUserId() {
  let uid = localStorage.getItem('webUserId');
  if (!uid) {
    uid = `web_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('webUserId', uid);
  }
  return uid;
}

function goBack() {
  router.back();
}
</script>

<style scoped>
.ai-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--bg-soft);
}

/* 桌面端：页面高度扣除顶部导航 */
@media (min-width: 768px) {
  .ai-page {
    height: calc(100vh - var(--header-h));
  }
}

/* 顶部 */
.ai-header {
  background: #fff;
  border-bottom: 1px solid var(--border);
  padding: 12px 16px 0;
  flex-shrink: 0;
  z-index: 20;
}

.ai-header__top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

/* 桌面端：隐藏重复的标题行（AppHeader 已提供导航） */
@media (min-width: 768px) {
  .ai-header__top {
    display: none;
  }

  .ai-header {
    padding-top: 16px;
  }
}

.ai-header__back {
  width: 32px;
  height: 32px;
  border: none;
  background: var(--bg-page);
  border-radius: 50%;
  font-size: 16px;
  cursor: pointer;
  color: var(--text-main);
  display: flex;
  align-items: center;
  justify-content: center;
}

.ai-header__title {
  font-size: 16px;
  font-weight: 600;
}

.ai-modes {
  display: flex;
  gap: 8px;
  padding-bottom: 12px;
}

.ai-modes__item {
  flex: 1;
  padding: 8px;
  border: none;
  border-radius: 9px;
  background: var(--bg-page);
  color: var(--text-sub);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}

.ai-modes__item.active {
  background: var(--primary);
  color: #fff;
}

.ai-header__doctor {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  margin-bottom: 10px;
  background: var(--primary-bg);
  border-radius: 9px;
  font-size: 12.5px;
  color: var(--primary-dark);
}

.ai-header__switch {
  border: none;
  background: transparent;
  color: var(--primary-dark);
  font-size: 12.5px;
  text-decoration: underline;
  cursor: pointer;
  font-family: inherit;
  flex-shrink: 0;
}

/* 消息区域 */
.chat-area {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  scroll-behavior: smooth;
}

.msg {
  display: flex;
  gap: 10px;
  max-width: 88%;
}

.msg--ai {
  align-self: flex-start;
}

.msg--user {
  align-self: flex-end;
  flex-direction: row;
}

.msg__avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-card);
}

.msg__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.msg__avatar--user {
  font-size: 19px;
  background: var(--primary-bg);
}

.msg__bubble {
  padding: 11px 14px;
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.65;
  word-break: break-word;
}

.msg__bubble--ai {
  background: #fff;
  border-top-left-radius: 4px;
  box-shadow: var(--shadow-card);
}

.msg__bubble--user {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #fff;
  border-top-right-radius: 4px;
}

.msg__text {
  white-space: pre-wrap;
}

.msg__refs {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--border);
}

.msg__refs-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-sub);
  margin-bottom: 4px;
}

.msg__refs-item {
  font-size: 11.5px;
  color: var(--text-light);
  line-height: 1.6;
}

/* 推荐科室 */
.recommend-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0 16px 10px;
  padding: 12px 14px;
  background: var(--primary-bg);
  border: 1px solid var(--primary-light);
  border-radius: var(--radius);
  flex-shrink: 0;
}

.recommend-bar__info {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.recommend-bar__label {
  font-size: 11.5px;
  color: var(--text-sub);
}

.recommend-bar__dept {
  font-size: 15px;
  font-weight: 700;
  color: var(--primary-dark);
}

.recommend-bar__btn {
  padding: 8px 14px;
  border: none;
  border-radius: 999px;
  background: var(--primary);
  color: #fff;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  flex-shrink: 0;
}

.recommend-bar__btn--go {
  background: #fff;
  color: var(--primary-dark);
  border: 1px solid var(--primary-light);
}

/* 输入区 */
.input-area {
  display: flex;
  gap: 10px;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  background: #fff;
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

.input-area__input {
  flex: 1;
  padding: 11px 16px;
  border: 1.5px solid var(--border);
  border-radius: 999px;
  font-size: 14.5px;
  font-family: inherit;
  background: var(--bg-page);
  transition: border-color 0.15s;
}

.input-area__input:focus {
  outline: none;
  border-color: var(--primary);
  background: #fff;
}

.input-area__send {
  padding: 0 22px;
  border: none;
  border-radius: 999px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #fff;
  font-size: 14.5px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: opacity 0.15s;
}

.input-area__send:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* 医生选择面板 */
.doctor-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: 200;
}

.doctor-panel {
  width: 100%;
  max-width: 520px;
  background: #fff;
  border-radius: 20px 20px 0 0;
  padding: 22px 20px calc(20px + env(safe-area-inset-bottom, 0px));
  animation: slide-up 0.25s ease;
  max-height: 80vh;
  overflow-y: auto;
}

@keyframes slide-up {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}

.doctor-panel__title {
  font-size: 16px;
  font-weight: 700;
  text-align: center;
  margin-bottom: 16px;
}

.doctor-card {
  width: 100%;
  text-align: left;
  border: 1.5px solid var(--border);
  background: #fff;
  border-radius: var(--radius);
  padding: 14px 16px;
  margin-bottom: 10px;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}

.doctor-card:hover {
  border-color: var(--primary);
  background: var(--primary-bg);
}

.doctor-card__head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 4px;
}

.doctor-card__name {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-main);
}

.doctor-card__title {
  font-size: 12.5px;
  color: var(--primary-dark);
  background: var(--primary-bg);
  padding: 1px 8px;
  border-radius: 999px;
}

.doctor-card__dept {
  font-size: 13px;
  color: var(--text-sub);
  margin-bottom: 4px;
}

.doctor-card__desc {
  font-size: 12.5px;
  color: var(--text-light);
  line-height: 1.6;
}

.doctor-panel__cancel {
  width: 100%;
  padding: 12px;
  border: none;
  border-radius: var(--radius);
  background: var(--bg-page);
  color: var(--text-sub);
  font-size: 14.5px;
  cursor: pointer;
  font-family: inherit;
  margin-top: 4px;
}

/* ============================================================
   桌面端双栏布局
   ============================================================ */

/* 侧栏（移动端隐藏） */
.ai-side {
  display: none;
}

.ai-main-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

@media (min-width: 768px) {
  .ai-page {
    flex-direction: row;
    height: calc(100vh - var(--header-h));
  }

  /* 侧栏显示 */
  .ai-side {
    display: flex;
    flex-direction: column;
    width: 300px;
    flex-shrink: 0;
    background: var(--bg);
    border-right: 1px solid var(--line);
    padding: 28px 22px;
    gap: 26px;
    overflow-y: auto;
  }

  .ai-side__head {
    padding-bottom: 20px;
    border-bottom: 1px solid var(--line);
  }

  .ai-side__title {
    font-size: 19px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -0.02em;
    margin-bottom: 4px;
  }

  .ai-side__sub {
    font-size: 12.5px;
    color: var(--ink-4);
  }

  .ai-side__badge {
    display: inline-block;
    margin-top: 10px;
    padding: 3px 10px;
    border-radius: var(--r-pill);
    background: var(--brand-tint);
    border: 1px solid var(--brand-line);
    color: var(--brand-deep);
    font-size: 11px;
    font-weight: 600;
  }

  .ai-side__badge.is-demo {
    background: #fffbeb;
    border-color: #fde68a;
    color: var(--warning);
  }

  .ai-side__group {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .ai-side__label {
    font-size: 11.5px;
    font-weight: 650;
    color: var(--ink-4);
    letter-spacing: 0.06em;
  }

  /* 模式按钮 */
  .ai-side__modes {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ai-side__mode {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 13px 16px;
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: var(--bg);
    text-align: left;
    transition: all var(--dur) var(--ease);
  }

  .ai-side__mode:hover {
    border-color: var(--ink-5);
  }

  .ai-side__mode.is-active {
    background: var(--brand-tint);
    border-color: var(--brand-line);
  }

  .ai-side__mode-name {
    font-size: 14.5px;
    font-weight: 650;
    color: var(--ink);
    letter-spacing: -0.01em;
  }

  .ai-side__mode.is-active .ai-side__mode-name {
    color: var(--brand-ink);
  }

  .ai-side__mode-desc {
    font-size: 12px;
    color: var(--ink-4);
  }

  /* 专家卡 */
  .ai-side__doctor {
    padding: 16px;
    background: var(--bg-soft);
    border: 1px solid var(--line);
    border-radius: var(--r-sm);
  }

  .ai-side__doctor-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 4px;
  }

  .ai-side__doctor-name {
    font-size: 16px;
    font-weight: 700;
    color: var(--ink);
  }

  .ai-side__doctor-title {
    font-size: 11.5px;
    color: var(--brand-deep);
    background: var(--brand-tint);
    padding: 1px 8px;
    border-radius: var(--r-pill);
  }

  .ai-side__doctor-dept {
    font-size: 12.5px;
    color: var(--ink-3);
    margin-bottom: 8px;
  }

  .ai-side__doctor-desc {
    font-size: 12.5px;
    color: var(--ink-4);
    line-height: 1.6;
    margin-bottom: 12px;
  }

  .ai-side__doctor-switch {
    font-size: 12.5px;
    font-weight: 550;
    color: var(--brand-deep);
    padding: 0;
  }

  .ai-side__doctor-switch:hover {
    text-decoration: underline;
  }

  /* 推荐科室 */
  .ai-side__recommend {
    padding: 16px;
    background: var(--brand-tint);
    border: 1px solid var(--brand-line);
    border-radius: var(--r-sm);
    display: flex;
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }

  .ai-side__recommend-name {
    font-size: 17px;
    font-weight: 700;
    color: var(--brand-ink);
    letter-spacing: -0.02em;
  }

  .ai-side__recommend-btn {
    padding: 8px 16px;
    border-radius: var(--r-pill);
    background: var(--ink);
    color: #fff;
    font-size: 12.5px;
    font-weight: 600;
    transition: all var(--dur) var(--ease);
  }

  .ai-side__recommend-btn:hover {
    background: #1e293b;
  }

  .ai-side__recommend-btn--go {
    background: var(--brand-deep);
  }

  .ai-side__recommend-btn--go:hover {
    background: var(--brand-ink);
  }

  /* 底部提示 */
  .ai-side__tips {
    margin-top: auto;
    padding-top: 18px;
    border-top: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .ai-side__tips p {
    font-size: 11.5px;
    color: var(--ink-5);
    line-height: 1.6;
  }

  .ai-side__tips p.ai-side__privacy {
    color: var(--ink-4);
    font-size: 11px;
    margin-top: 4px;
  }

  /* 隐藏移动端专属元素 */
  .ai-header--mobile {
    display: none;
  }

  .recommend-bar {
    display: none;
  }

  /* 主区微调 */
  .chat-area {
    padding: 28px 32px 20px;
  }

  .chat-area .msg {
    max-width: 72%;
  }

  .input-area {
    padding: 16px 32px 20px;
  }
}
</style>
