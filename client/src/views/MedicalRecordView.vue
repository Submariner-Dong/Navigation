<template>
  <div class="page page--no-nav">
    <TopBar :title="isEditMode ? '编辑病历' : '添加病历'" back hide-on-desktop />

    <!-- 桌面端页面标题 -->
    <div class="page-head rise rise-1">
      <h1 class="page-head__title">{{ isEditMode ? '编辑病历' : '添加病历' }}</h1>
      <p class="page-head__desc">记录就诊信息，建立完整的个人口腔健康档案</p>
    </div>

    <div class="form-wrap rise rise-2">
      <div class="form-card">
        <!-- 基础信息 -->
        <h3 class="section-title">基础信息</h3>
        <div class="grid grid--3">
          <div class="field">
            <label class="field__label field__req">就诊时间</label>
            <input v-model="form.visitTime" class="input" type="date" :max="maxDate" />
          </div>

          <div class="field">
            <label class="field__label field__req">就诊科室</label>
            <select v-model="form.department" class="select">
              <option value="" disabled>请选择科室</option>
              <option v-for="dept in departmentOptions" :key="dept" :value="dept">{{ dept }}</option>
            </select>
          </div>

          <div class="field">
            <label class="field__label field__req">医生姓名</label>
            <input v-model="form.doctor" class="input" type="text" maxlength="20" placeholder="请输入医生姓名" />
          </div>
        </div>

        <!-- 诊疗详情 -->
        <h3 class="section-title">诊疗详情</h3>
        <div class="grid grid--2">
          <div class="field">
            <label class="field__label">主诉</label>
            <textarea v-model="form.mainComplaint" class="textarea" rows="2" placeholder="描述就诊时的主要症状"></textarea>
          </div>

          <div class="field">
            <label class="field__label">诊断结果</label>
            <input v-model="form.diagnosis" class="input" type="text" maxlength="50" placeholder="如：中度龋齿" />
          </div>

          <div class="field field--span">
            <label class="field__label">治疗经过</label>
            <textarea v-model="form.treatmentProcess" class="textarea" rows="3" placeholder="描述治疗过程与方案"></textarea>
          </div>

          <div class="field">
            <label class="field__label">检查结果</label>
            <textarea v-model="form.examination" class="textarea" rows="2" placeholder="如：X光片显示..."></textarea>
          </div>

          <div class="field">
            <label class="field__label">用药信息</label>
            <textarea v-model="form.medication" class="textarea" rows="2" placeholder="术后用药与注意事项"></textarea>
          </div>

          <div class="field">
            <label class="field__label">复诊信息</label>
            <textarea v-model="form.followUp" class="textarea" rows="2" placeholder="如：建议6个月后复查"></textarea>
          </div>

          <div class="field">
            <label class="field__label">医嘱</label>
            <textarea v-model="form.advice" class="textarea" rows="2" placeholder="医生的健康建议"></textarea>
          </div>
        </div>
      </div>

      <!-- 操作栏 -->
      <div class="form-actions">
        <button class="btn btn--outline" @click="resetForm">重置</button>
        <button class="btn btn--primary" :disabled="submitting" @click="saveRecord">
          {{ submitting ? '保存中...' : isEditMode ? '保存修改' : '保存病历' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/TopBar.vue';
import UserDataManager from '@/utils/userDataManager';
import { showToast, showModal } from '@/utils/toast';

const route = useRoute();
const router = useRouter();

const departmentOptions = [
  '牙体牙髓病科',
  '牙周科',
  '口腔修复科',
  '口腔正畸科',
  '口腔颌面外科',
  '儿童口腔科',
  '口腔预防科'
];

const form = reactive({
  visitTime: '',
  department: '',
  doctor: '',
  mainComplaint: '',
  diagnosis: '',
  treatmentProcess: '',
  medication: '',
  followUp: '',
  examination: '',
  advice: ''
});

const maxDate = ref('');
const isEditMode = ref(false);
const editingRecordId = ref(null);

// 防重复提交：loading 锁 + 3 秒冷却
const submitting = ref(false);
let submitTimer = null;

const recordIdFromRoute = computed(() => route.params.id || null);

onMounted(() => {
  const today = formatDate(new Date());
  form.visitTime = today;
  maxDate.value = today;

  // 编辑模式：从本地存储回填
  if (recordIdFromRoute.value) {
    const records = UserDataManager.getMedicalRecords();
    const record = records.find((r) => String(r.id) === String(recordIdFromRoute.value));
    if (record && record.isManual) {
      isEditMode.value = true;
      editingRecordId.value = record.id;
      Object.assign(form, {
        visitTime: record.visitTime || today,
        department: record.department || '',
        doctor: record.doctor || '',
        mainComplaint: record.mainComplaint || '',
        diagnosis: record.diagnosis || '',
        treatmentProcess: record.treatmentProcess || '',
        medication: record.medication || '',
        followUp: record.followUp || '',
        examination: record.examination || '',
        advice: record.advice || ''
      });
    }
  }
});

onUnmounted(() => {
  if (submitTimer) clearTimeout(submitTimer);
});

function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function saveRecord() {
  // ========== 第一层防护：loading 锁 ==========
  if (submitting.value) {
    console.log('[防重复] 提交中，忽略重复点击');
    return;
  }

  // 必填校验
  if (!form.visitTime) {
    showToast('请填写就诊时间');
    return;
  }
  if (form.visitTime > formatDate(new Date())) {
    showToast('就诊时间不能是未来日期');
    return;
  }
  if (!form.department) {
    showToast('请选择科室');
    return;
  }
  if (!form.doctor.trim()) {
    showToast('请填写医生姓名');
    return;
  }

  // ========== 第二层防护：3 秒冷却定时器 ==========
  submitting.value = true;
  submitTimer = setTimeout(() => {
    if (submitting.value) {
      console.log('[防重复] 冷却期结束，自动解锁');
      submitting.value = false;
    }
  }, 3000);

  // 构建完整病历对象
  const record = {
    id: editingRecordId.value || `manual_${Date.now()}`,
    visitTime: form.visitTime,
    department: form.department,
    doctor: form.doctor.trim(),
    diagnosis: form.diagnosis || '待补充',
    description: `${form.department}就诊记录，${form.diagnosis || '手动录入'}`,
    treatment: form.treatmentProcess || '常规治疗完成',
    nextVisit: form.followUp || '暂无复诊需求',
    mainComplaint: form.mainComplaint,
    treatmentProcess: form.treatmentProcess,
    medication: form.medication,
    followUp: form.followUp,
    examination: form.examination,
    advice: form.advice,
    isManual: true
  };

  // ========== 第三层防护：内容指纹查重 ==========
  if (!isEditMode.value) {
    const existingRecords = UserDataManager.getMedicalRecords();
    const hasDuplicate = existingRecords.some(
      (r) =>
        r.visitTime === record.visitTime &&
        r.department === record.department &&
        r.doctor === record.doctor &&
        r.diagnosis === record.diagnosis &&
        r.mainComplaint === record.mainComplaint &&
        r.treatmentProcess === record.treatmentProcess &&
        r.medication === record.medication
    );

    if (hasDuplicate) {
      console.log('[防重复] 发现相同病历，已拦截');
      submitting.value = false;
      if (submitTimer) {
        clearTimeout(submitTimer);
        submitTimer = null;
      }
      showToast('请勿重复保存相同病历');
      return;
    }
  }

  // 写入存储
  try {
    const userData = UserDataManager.loadUserData();
    userData.medicalData.medicalRecords = userData.medicalData.medicalRecords || [];

    if (isEditMode.value) {
      const index = userData.medicalData.medicalRecords.findIndex(
        (r) => String(r.id) === String(editingRecordId.value)
      );
      if (index !== -1) {
        userData.medicalData.medicalRecords[index] = record;
      }
      UserDataManager.saveUserData(userData);
      showToast('病历更新成功', { type: 'success' });
    } else {
      userData.medicalData.medicalRecords.unshift(record);
      UserDataManager.saveUserData(userData);
      showToast('病历保存成功', { type: 'success' });
    }

    if (submitTimer) {
      clearTimeout(submitTimer);
      submitTimer = null;
    }

    setTimeout(() => {
      router.back();
    }, 1200);
  } catch (error) {
    console.error('保存病历失败:', error);
    submitting.value = false;
    if (submitTimer) {
      clearTimeout(submitTimer);
      submitTimer = null;
    }
    showToast('保存失败，请重试', { type: 'error' });
  }
}

async function resetForm() {
  const res = await showModal({
    title: '提示',
    content: '确定要清空所有已填写的内容吗？',
    confirmText: '清空'
  });
  if (!res.confirm) return;

  const today = formatDate(new Date());
  Object.assign(form, {
    visitTime: today,
    department: '',
    doctor: '',
    mainComplaint: '',
    diagnosis: '',
    treatmentProcess: '',
    medication: '',
    followUp: '',
    examination: '',
    advice: ''
  });
  showToast('已重置', { type: 'success' });
}
</script>

<style scoped>
/* 桌面端页面标题 */
.page-head {
  display: none;
}

@media (min-width: 768px) {
  .page-head {
    display: block;
    padding: 44px 0 28px;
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

/* 表单容器 */
.form-wrap {
  max-width: 100%;
}

.form-card {
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: 24px 22px;
}

.section-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--brand-deep);
  letter-spacing: 0.04em;
  margin-bottom: 18px;
}

.section-title:not(:first-child) {
  margin-top: 30px;
  padding-top: 24px;
  border-top: 1px solid var(--line-soft);
}

/* 栅格（移动端单列） */
.grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0;
}

.field--span {
  grid-column: 1 / -1;
}

/* 操作栏 */
.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.form-actions .btn {
  flex: 1;
}

/* ===== 桌面端 ===== */
@media (min-width: 768px) {
  .form-wrap {
    max-width: 920px;
  }

  .form-card {
    padding: 32px 36px;
  }

  .grid {
    gap: 0 20px;
  }

  .grid--3 {
    grid-template-columns: repeat(3, 1fr);
  }

  .grid--2 {
    grid-template-columns: repeat(2, 1fr);
  }

  .form-actions {
    justify-content: flex-end;
    margin-top: 24px;
  }

  .form-actions .btn {
    flex: 0 0 auto;
    min-width: 150px;
  }
}
</style>
