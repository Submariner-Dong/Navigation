// utils/userDataManager.js
// 统一用户数据管理模块 — Web 版（localStorage 持久化）

const STORAGE_KEY = 'userData';
const CACHE_DURATION = 5000; // 5秒缓存

// 数据模型定义
const userDataSchema = {
  userInfo: {
    name: '',
    phone: '',
    gender: '',
    age: '',
    avatarUrl: ''
  },
  medicalData: {
    aiDiagnosisHistory: [],
    selfCheckRecords: [],
    medicalRecords: []
  },
  preferences: {
    favoriteArticles: [],
    favoriteHospitals: [],
    commonDepartments: [],
    watchedVideos: []
  },
  settings: {
    notificationEnabled: true,
    theme: 'light'
  }
};

// 缓存机制
let userDataCache = null;
let cacheTimestamp = 0;

// 创建默认数据
function createDefaultData() {
  return {
    userInfo: { ...userDataSchema.userInfo },
    medicalData: { ...userDataSchema.medicalData },
    preferences: { ...userDataSchema.preferences },
    settings: { ...userDataSchema.settings }
  };
}

// 加载用户数据
function loadUserData() {
  if (userDataCache && Date.now() - cacheTimestamp < CACHE_DURATION) {
    return userDataCache;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaultData = createDefaultData();
      saveUserData(defaultData);
      return defaultData;
    }

    const mergedData = mergeWithDefault(JSON.parse(raw));
    if (migrateConsultationSessions(mergedData)) {
      saveUserData(mergedData);
    }
    userDataCache = mergedData;
    cacheTimestamp = Date.now();
    return mergedData;
  } catch (error) {
    console.error('加载用户数据失败:', error);
    const defaultData = createDefaultData();
    userDataCache = defaultData;
    cacheTimestamp = Date.now();
    return defaultData;
  }
}

// 保存用户数据
function saveUserData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    userDataCache = data;
    cacheTimestamp = Date.now();
    return true;
  } catch (error) {
    console.error('保存用户数据失败:', error);
    return false;
  }
}

// 数据合并，确保完整性
function mergeWithDefault(storedData) {
  const result = createDefaultData();

  const mergeDeep = (target, source) => {
    for (const key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        const sourceValue = source[key];
        const targetValue = target[key];

        if (Array.isArray(sourceValue)) {
          target[key] = sourceValue.length > 0 ? [...sourceValue] : [];
        } else if (sourceValue && typeof sourceValue === 'object') {
          if (!targetValue || typeof targetValue !== 'object') {
            target[key] = {};
          }
          mergeDeep(target[key], sourceValue);
        } else if (sourceValue !== undefined) {
          target[key] = sourceValue;
        }
      }
    }
  };

  mergeDeep(result, storedData);
  return result;
}

// 把旧的“一问一记录”迁移成“一次会话一条记录”
function createSessionFromRecord(record) {
  const ts = record.timestamp || new Date().toISOString();
  const messages = [];
  if (record.symptoms) messages.push({ role: 'user', content: record.symptoms, timestamp: ts });
  if (record.result) messages.push({ role: 'ai', content: record.result, timestamp: ts });
  const id = record.id || `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return {
    ...record,
    id,
    sessionId: record.sessionId || id,
    type: record.type || 'diagnosis',
    messages,
    createdAt: record.createdAt || ts,
    updatedAt: record.updatedAt || ts
  };
}

function migrateConsultationSessions(data) {
  let changed = false;
  const list = data && data.medicalData && data.medicalData.aiDiagnosisHistory;
  if (!Array.isArray(list)) return false;

  for (let i = 0; i < list.length; i++) {
    const record = list[i];
    if (!record || typeof record !== 'object') continue;

    if (!Array.isArray(record.messages) || record.messages.length === 0) {
      list[i] = createSessionFromRecord(record);
      changed = true;
      continue;
    }

    if (!record.id || !record.sessionId) {
      const id = record.id || `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      record.id = id;
      record.sessionId = record.sessionId || id;
      changed = true;
    }
    if (!record.createdAt) {
      record.createdAt = record.timestamp || record.updatedAt || new Date().toISOString();
      changed = true;
    }
    if (!record.updatedAt) {
      record.updatedAt = record.createdAt;
      changed = true;
    }
  }
  return changed;
}

// === 用户信息操作 ===

function updateUserInfo(userInfo) {
  const data = loadUserData();
  data.userInfo = { ...data.userInfo, ...userInfo };
  return saveUserData(data);
}

function getUserInfo() {
  return loadUserData().userInfo;
}

// === 医疗数据操作 ===

function addAiDiagnosisRecord(record) {
  const data = loadUserData();
  record.id = record.id || Date.now();
  record.timestamp = record.timestamp || new Date().toISOString();

  data.medicalData.aiDiagnosisHistory.unshift(record);

  if (data.medicalData.aiDiagnosisHistory.length > 100) {
    data.medicalData.aiDiagnosisHistory = data.medicalData.aiDiagnosisHistory.slice(0, 100);
  }

  return saveUserData(data);
}

function getAiDiagnosisHistory() {
  return loadUserData().medicalData.aiDiagnosisHistory;
}

// === 会话式问诊记录 ===

function saveConsultationSession(session) {
  if (!session || !session.id) return false;
  const data = loadUserData();
  const list = data.medicalData.aiDiagnosisHistory;
  const idx = list.findIndex((s) => String(s.id) === String(session.id) || String(s.sessionId) === String(session.id));
  const normalized = {
    ...session,
    sessionId: session.sessionId || session.id,
    updatedAt: new Date().toISOString()
  };
  if (!normalized.createdAt) normalized.createdAt = normalized.updatedAt;

  if (idx >= 0) list[idx] = normalized;
  else list.unshift(normalized);
  if (list.length > 100) list.length = 100;
  return saveUserData(data);
}

function getConsultationSession(id) {
  if (!id) return null;
  return (
    loadUserData().medicalData.aiDiagnosisHistory.find(
      (s) => String(s.id) === String(id) || String(s.sessionId) === String(id)
    ) || null
  );
}

function deleteAiDiagnosisRecord(id) {
  const data = loadUserData();
  data.medicalData.aiDiagnosisHistory = data.medicalData.aiDiagnosisHistory.filter(
    (r) => String(r.id) !== String(id)
  );
  return saveUserData(data);
}

function addSelfCheckRecord(record) {
  const data = loadUserData();
  record.id = record.id || Date.now();
  record.timestamp = record.timestamp || new Date().toISOString();

  data.medicalData.selfCheckRecords.unshift(record);
  return saveUserData(data);
}

function getSelfCheckRecords() {
  return loadUserData().medicalData.selfCheckRecords;
}

function addMedicalRecord(record) {
  const data = loadUserData();
  record.id = record.id || Date.now();
  record.timestamp = record.timestamp || new Date().toISOString();

  data.medicalData.medicalRecords.unshift(record);
  return saveUserData(data);
}

function getMedicalRecords() {
  return loadUserData().medicalData.medicalRecords;
}

function deleteMedicalRecord(id) {
  const data = loadUserData();
  data.medicalData.medicalRecords = data.medicalData.medicalRecords.filter(
    (r) => String(r.id) !== String(id)
  );
  return saveUserData(data);
}

// === 偏好设置操作 ===

function addFavoriteArticle(article) {
  const data = loadUserData();

  const exists = data.preferences.favoriteArticles.some((item) => item.id === article.id);
  if (!exists) {
    article.timestamp = article.timestamp || new Date().toISOString();
    data.preferences.favoriteArticles.unshift(article);
    return saveUserData(data);
  }
  return false;
}

function removeFavoriteArticle(articleId) {
  const data = loadUserData();
  data.preferences.favoriteArticles = data.preferences.favoriteArticles.filter(
    (item) => item.id !== articleId
  );
  return saveUserData(data);
}

function getFavoriteArticles() {
  return loadUserData().preferences.favoriteArticles;
}

const INVALID_DEPARTMENTS = new Set(['', '待定', '未知', '暂无', '未确定', '未明确']);

function isValidDepartmentName(name) {
  const s = String(name || '').trim();
  return Boolean(s) && !INVALID_DEPARTMENTS.has(s);
}

function addCommonDepartment(department) {
  if (!department || !isValidDepartmentName(department.name)) return false;
  const data = loadUserData();
  department.name = String(department.name).trim();
  department.id = department.id || department.name;

  const exists = data.preferences.commonDepartments.some(
    (item) => item.id === department.id || item.name === department.name
  );

  if (!exists) {
    department.timestamp = department.timestamp || new Date().toISOString();
    department.count = department.count || 1;
    data.preferences.commonDepartments.unshift(department);
  } else {
    const existingDept = data.preferences.commonDepartments.find(
      (item) => item.id === department.id || item.name === department.name
    );
    if (existingDept) {
      existingDept.count = (existingDept.count || 0) + 1;
      existingDept.timestamp = new Date().toISOString();
    }
  }

  data.preferences.commonDepartments.sort((a, b) => (b.count || 0) - (a.count || 0));
  return saveUserData(data);
}

function getCommonDepartments() {
  return loadUserData().preferences.commonDepartments.filter((d) => isValidDepartmentName(d && d.name));
}

function removeCommonDepartment(departmentId) {
  const data = loadUserData();
  data.preferences.commonDepartments = data.preferences.commonDepartments.filter(
    (d) => d.id !== departmentId && d.name !== departmentId
  );
  return saveUserData(data);
}

// === 设置操作 ===

function updateNotificationSetting(enabled) {
  const data = loadUserData();
  data.settings.notificationEnabled = enabled;
  return saveUserData(data);
}

function getNotificationSetting() {
  return loadUserData().settings.notificationEnabled;
}

// === 工具方法 ===

function exportUserData() {
  return JSON.stringify(loadUserData(), null, 2);
}

function importUserData(jsonData) {
  try {
    const importedData = JSON.parse(jsonData);
    const mergedData = mergeWithDefault(importedData);
    return saveUserData(mergedData);
  } catch (error) {
    console.error('导入用户数据失败:', error);
    return false;
  }
}

function clearUserData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    userDataCache = null;
    cacheTimestamp = 0;
    return true;
  } catch (error) {
    console.error('清空用户数据失败:', error);
    return false;
  }
}

function getStatistics() {
  const data = loadUserData();
  return {
    aiDiagnosisCount: data.medicalData.aiDiagnosisHistory.length,
    selfCheckCount: data.medicalData.selfCheckRecords.length,
    medicalRecordCount: data.medicalData.medicalRecords.length,
    favoriteArticleCount: data.preferences.favoriteArticles.length,
    favoriteHospitalCount: data.preferences.favoriteHospitals.length,
    commonDepartmentCount: data.preferences.commonDepartments.filter((d) => isValidDepartmentName(d && d.name)).length,
    watchedVideoCount: data.preferences.watchedVideos.length
  };
}

export default {
  loadUserData,
  saveUserData,
  mergeWithDefault,
  updateUserInfo,
  getUserInfo,
  addAiDiagnosisRecord,
  getAiDiagnosisHistory,
  saveConsultationSession,
  getConsultationSession,
  deleteAiDiagnosisRecord,
  addSelfCheckRecord,
  getSelfCheckRecords,
  addMedicalRecord,
  getMedicalRecords,
  deleteMedicalRecord,
  addFavoriteArticle,
  removeFavoriteArticle,
  getFavoriteArticles,
  addCommonDepartment,
  getCommonDepartments,
  removeCommonDepartment,
  updateNotificationSetting,
  getNotificationSetting,
  exportUserData,
  importUserData,
  clearUserData,
  getStatistics
};
