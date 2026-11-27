// AI 接口客户端 — 统一通过后端代理调用
const BASE = '/api/ai';

async function post(path, body) {
  const response = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`请求失败 (${response.status})`);
  }

  return response.json();
}

/**
 * AI 智能分诊（DeepSeek）
 * @param {Object} payload { systemPrompt, messages, userMessage }
 */
export function aiDiagnosis(payload) {
  return post('/diagnosis', payload);
}

/**
 * 症状总结（DeepSeek）
 */
export function aiSummary(payload) {
  return post('/summary', payload);
}

/**
 * 专家数字分身咨询（Dify RAG）
 * @param {Object} payload { query, conversationId, userId, doctorName }
 */
export function aiExpert(payload) {
  return post('/expert', payload);
}

// 健康检查：确认后端与密钥状态
export async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    return res.json();
  } catch (e) {
    return { success: false, aiConfigured: { deepseek: false, dify: false } };
  }
}
