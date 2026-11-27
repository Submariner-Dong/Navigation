<template>
  <div class="page page--no-nav">
    <TopBar title="病历详情" back hide-on-desktop />

    <!-- 桌面端页面标题 -->
    <div class="page-head rise rise-1">
      <h1 class="page-head__title">病历详情</h1>
      <p class="page-head__desc">完整记录您的每一次就诊信息</p>
    </div>

    <template v-if="record">
      <!-- 头部概要 -->
      <div class="summary-card">
        <div class="summary-card__row">
          <span class="tag">{{ record.department }}</span>
          <span class="summary-card__date">{{ record.visitTime }}</span>
        </div>
        <h2 class="summary-card__diagnosis">{{ record.diagnosis || '待补充' }}</h2>
        <p class="summary-card__doctor">主诊医生：{{ record.doctor }}</p>
      </div>

      <!-- 详细信息 -->
      <div class="detail-card">
        <h3 class="detail-card__title">病历详细信息</h3>
        <div v-for="(value, key) in detailedInfo" :key="key" class="detail-row">
          <span class="detail-row__label">{{ key }}</span>
          <span class="detail-row__value">{{ value }}</span>
        </div>
      </div>

      <!-- 医院信息 -->
      <div class="hospital-card">
        <p class="hospital-card__name">同济大学附属口腔医院</p>
        <p class="hospital-card__id">病历编号：{{ record.id }}</p>
      </div>

      <!-- 操作 -->
      <div class="action-bar">
        <button class="btn btn--ghost" @click="copyRecord">复制病历</button>
        <button v-if="record.isManual" class="btn btn--blue" @click="editRecord">编辑</button>
        <button class="btn btn--primary" @click="shareRecord">分享</button>
      </div>
    </template>

    <div v-else class="empty">
      <div class="empty__icon">🔍</div>
      <p class="empty__text">未找到该病历</p>
      <button class="btn btn--primary" style="margin-top: 16px" @click="router.push('/profile')">
        返回个人中心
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

const route = useRoute();
const router = useRouter();

const record = ref(null);

const detailedInfo = computed(() => {
  if (!record.value) return {};
  return generateDetailedInfo(record.value);
});

function findRecord() {
  const records = UserDataManager.getMedicalRecords();
  record.value = records.find((r) => String(r.id) === String(route.params.id)) || null;
}

onMounted(findRecord);

// 生成详细病历信息（复刻小程序逻辑）
function generateDetailedInfo(r) {
  // 手动添加的病历：直接展示用户填写内容
  if (r.isManual) {
    return {
      就诊时间: r.visitTime,
      科室: r.department,
      医生: r.doctor,
      主诉: r.mainComplaint || '未填写',
      诊断结果: r.diagnosis || '未填写',
      治疗经过: r.treatmentProcess || '未填写',
      用药信息: r.medication || '未填写',
      复诊信息: r.followUp || '未填写',
      检查结果: r.examination || '未填写',
      医嘱: r.advice || '未填写'
    };
  }

  // 演示病历：按诊断匹配模板
  const departments = {
    牙体牙髓病科: '专注于牙齿硬组织和牙髓疾病的诊断与治疗',
    牙周科: '专注于牙龈和牙周组织的疾病治疗',
    口腔修复科: '专注于牙齿缺失和缺损的修复治疗',
    口腔正畸科: '专注于牙齿排列不齐的矫正治疗',
    口腔颌面外科: '专注于口腔颌面部的手术治疗',
    儿童口腔科: '专注于儿童口腔疾病的预防和治疗',
    口腔预防科: '专注于口腔疾病的预防和保健'
  };

  const treatments = {
    龋齿修复: {
      mainComplaint: '牙齿出现蛀洞，伴有冷热刺激敏感',
      diagnosis: '中度龋齿',
      treatmentProcess:
        '局部麻醉后，使用高速手机去除腐质，备洞，酸蚀，冲洗吹干，涂布粘接剂，光固化树脂充填，调整咬合，抛光',
      medication: '术后无需特殊用药，注意口腔卫生',
      followUp: '建议6个月后复查，注意观察充填体情况',
      examination: 'X光片显示牙体硬组织缺损，未累及牙髓',
      advice: '注意口腔卫生，定期复查，减少甜食摄入'
    },
    牙龈炎治疗: {
      mainComplaint: '牙龈出血，刷牙时明显，伴有轻微牙龈肿胀',
      diagnosis: '慢性牙龈炎',
      treatmentProcess: '牙周洁治，去除牙菌斑和牙结石，牙龈冲洗，口腔卫生指导',
      medication: '术后使用氯己定漱口水，每日两次，连续一周',
      followUp: '建议1个月后复查牙龈状况',
      examination: '牙周探诊深度2-3mm，牙龈轻度红肿，探诊出血',
      advice: '改善刷牙方法，使用牙线，定期洁牙'
    },
    牙齿矫正: {
      mainComplaint: '牙齿排列不齐，影响美观和功能',
      diagnosis: '牙列拥挤，前牙反颌',
      treatmentProcess: '取模，拍片分析，制定矫正方案，粘接托槽，定期调整',
      medication: '无特殊用药，矫正期间注意饮食',
      followUp: '每月复诊调整一次，预计矫正周期2年',
      examination: '全景片显示牙列拥挤，头影测量分析显示骨性II类关系',
      advice: '保持口腔卫生，避免硬食，按时复诊'
    },
    智齿拔除: {
      mainComplaint: '智齿反复发炎，影响正常咀嚼',
      diagnosis: '阻生智齿，冠周炎',
      treatmentProcess: '局部麻醉，切开牙龈，去除骨阻力，拔除智齿，缝合伤口',
      medication: '术后口服抗生素3天，止痛药按需服用',
      followUp: '术后7天拆线，观察伤口愈合情况',
      examination: '全景片显示智齿水平阻生，压迫邻牙',
      advice: '术后24小时冷敷，避免剧烈运动，软食为主'
    },
    牙周炎治疗: {
      mainComplaint: '牙龈萎缩，牙齿松动，咀嚼无力',
      diagnosis: '慢性牙周炎',
      treatmentProcess: '牙周基础治疗，包括洁治、刮治、根面平整，必要时牙周手术',
      medication: '术后使用抗生素和消炎药，配合牙周维护',
      followUp: '每3个月复查一次，定期维护治疗',
      examination: '牙周探诊深度4-6mm，附着丧失，牙槽骨吸收',
      advice: '加强口腔卫生，定期牙周维护，戒烟限酒'
    },
    根管治疗: {
      mainComplaint: '牙齿剧烈疼痛，夜间加重，无法正常咀嚼',
      diagnosis: '急性牙髓炎',
      treatmentProcess: '开髓，拔髓，根管预备，消毒，根管充填，冠部修复',
      medication: '术后按需服用止痛药，必要时抗生素治疗',
      followUp: '治疗后1周复查，观察症状缓解情况',
      examination: '冷热测试剧烈疼痛，叩诊阳性，X光片显示根尖周阴影',
      advice: '避免用患牙咀嚼硬物，按时完成治疗'
    }
  };

  const info = treatments[r.diagnosis] || {
    mainComplaint: '患者因口腔不适就诊',
    diagnosis: r.diagnosis,
    treatmentProcess: '常规口腔治疗完成',
    medication: '按医嘱用药，注意口腔卫生',
    followUp: '建议定期复查',
    examination: '常规口腔检查未见明显异常',
    advice: '保持良好的口腔卫生习惯'
  };

  return {
    就诊时间: r.visitTime,
    科室: `${r.department}（${departments[r.department] || '口腔专科'}）`,
    医生: `${r.doctor} 主治医师`,
    主诉: info.mainComplaint,
    诊断结果: info.diagnosis,
    治疗经过: info.treatmentProcess,
    用药信息: info.medication,
    复诊信息: info.followUp,
    检查结果: info.examination,
    医嘱: info.advice
  };
}

function formatRecordText() {
  let text = '病历详情\n';
  text += '====================\n';
  for (const [key, value] of Object.entries(detailedInfo.value)) {
    text += `${key}：${value}\n`;
  }
  text += '====================\n';
  text += '就诊医院：同济大学附属口腔医院\n';
  text += `病历编号：${record.value.id}\n`;
  return text;
}

async function copyRecord() {
  const text = formatRecordText();
  try {
    await navigator.clipboard.writeText(text);
    showToast('病历信息已复制', { type: 'success' });
  } catch (e) {
    // 降级方案
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('病历信息已复制', { type: 'success' });
  }
}

async function shareRecord() {
  const text = formatRecordText();
  if (navigator.share) {
    try {
      await navigator.share({ title: `我的口腔病历 - ${record.value.department}`, text });
      return;
    } catch (e) {
      // 用户取消分享
      if (e.name === 'AbortError') return;
    }
  }
  // 降级：复制到剪贴板
  await copyRecord();
}

function editRecord() {
  if (!record.value || !record.value.isManual) {
    showToast('仅支持编辑手动添加的病历');
    return;
  }
  router.push(`/profile/record/${record.value.id}/edit`);
}
</script>

<style scoped>
.summary-card {
  margin: 16px;
  padding: 18px 16px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  border-radius: var(--radius);
  color: #fff;
  box-shadow: 0 8px 24px rgba(16, 185, 129, 0.25);
}

.summary-card__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.summary-card__row .tag {
  background: rgba(255, 255, 255, 0.24);
  color: #fff;
}

.summary-card__date {
  font-size: 12.5px;
  opacity: 0.9;
}

.summary-card__diagnosis {
  font-size: 19px;
  font-weight: 700;
  margin-bottom: 4px;
}

.summary-card__doctor {
  font-size: 13px;
  opacity: 0.92;
}

.detail-card {
  background: #fff;
  border-radius: var(--radius);
  margin: 0 16px 12px;
  padding: 16px;
  box-shadow: var(--shadow-card);
}

.detail-card__title {
  font-size: 14.5px;
  font-weight: 600;
  margin-bottom: 8px;
}

.detail-row {
  display: flex;
  gap: 14px;
  padding: 10px 0;
  border-bottom: 1px dashed #f3f4f6;
  font-size: 13.5px;
}

.detail-row:last-child {
  border-bottom: none;
}

.detail-row__label {
  color: var(--text-light);
  width: 68px;
  flex-shrink: 0;
}

.detail-row__value {
  flex: 1;
  line-height: 1.7;
  color: var(--text-main);
}

.hospital-card {
  margin: 0 16px 12px;
  padding: 14px 16px;
  background: var(--primary-bg);
  border-radius: var(--radius);
  border: 1px solid var(--primary-light);
}

.hospital-card__name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--primary-dark);
}

.hospital-card__id {
  font-size: 12px;
  color: var(--text-sub);
  margin-top: 2px;
}

.action-bar {
  display: flex;
  gap: 10px;
  margin: 16px;
}

.action-bar .btn {
  flex: 1;
  padding: 11px 8px;
  font-size: 14px;
}

/* ===== 桌面端页面标题 ===== */
.page-head {
  display: none;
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

/* ===== 桌面端适配 ===== */
@media (min-width: 768px) {
  .page-head {
    display: block;
    padding: 44px 0 28px;
  }

  /* 内容统一约束居中 */
  .page--no-nav > * {
    max-width: 880px;
    margin-left: auto;
    margin-right: auto;
  }

  .summary-card {
    margin: 0 0 16px;
    padding: 28px 32px;
    background: linear-gradient(140deg, #0a1f18 0%, #0f2b21 55%, #123a2c 100%);
    border-radius: var(--r-xl);
    box-shadow: var(--shadow-lg);
    position: relative;
    overflow: hidden;
  }

  .summary-card::after {
    content: '';
    position: absolute;
    top: -60%;
    right: -8%;
    width: 52%;
    padding-bottom: 52%;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(16, 185, 129, 0.24) 0%, transparent 65%);
    pointer-events: none;
  }

  .summary-card__diagnosis {
    font-size: 26px;
    letter-spacing: -0.02em;
    position: relative;
    z-index: 1;
  }

  .summary-card__doctor {
    position: relative;
    z-index: 1;
    font-size: 14px;
  }

  .summary-card__row {
    position: relative;
    z-index: 1;
  }

  .detail-card {
    margin: 0 0 16px;
    padding: 28px 32px;
    border: 1px solid var(--line);
    border-radius: var(--r-lg);
    box-shadow: none;
  }

  .detail-card__title {
    font-size: 15px;
    font-weight: 650;
    letter-spacing: -0.01em;
    margin-bottom: 14px;
    color: var(--ink);
  }

  .detail-row {
    padding: 14px 0;
    font-size: 14.5px;
    border-bottom: 1px solid var(--line-soft);
  }

  .detail-row__label {
    width: 84px;
    color: var(--ink-4);
  }

  .detail-row__value {
    color: var(--ink-2);
  }

  .hospital-card {
    margin: 0 0 16px;
    padding: 18px 24px;
    border-radius: var(--r-md);
  }

  .action-bar {
    margin: 28px 0 12px;
    justify-content: center;
    gap: 12px;
  }

  .action-bar .btn {
    flex: 0 0 auto;
    min-width: 160px;
    padding: 12px 24px;
  }
}
</style>
