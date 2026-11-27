/**
 * 大模型统一调用层
 *
 * 设计目标：不再把项目绑死在某一家云厂商上。
 * 只要对方提供 OpenAI 兼容的 /chat/completions 接口（同济 HiAgent 应用 API、
 * DeepSeek、Ollama、vLLM、OneAPI 等都可以），改 .env 即可切换。
 *
 * 相关环境变量（详见 server/.env.example）：
 *   AI_PROVIDER      auto | openai | tongji | ollama | deepseek | mock | none
 *   AI_BASE_URL      服务根地址，例如 https://agent.tongji.edu.cn/api/v1
 *   AI_CHAT_URL      完整对话地址（可选，填了就不再拼接）
 *   AI_CHAT_PATH     追加到 AI_BASE_URL 后的路径，默认 /chat/completions
 *   AI_API_KEY       密钥（Ollama 等本地服务可留空）
 *   AI_MODEL         模型名（同济平台填智能体/应用对应的模型标识）
 *   AI_AUTH_HEADER   鉴权头，默认 Authorization
 *   AI_AUTH_PREFIX   鉴权前缀，默认 "Bearer "
 *   AI_TIMEOUT_MS    超时，默认 60000
 *
 * 兼容旧配置：DEEPSEEK_API_KEY / DEEPSEEK_API_URL / DEEPSEEK_MODEL
 */
const axios = require('axios');

class LlmError extends Error {
  constructor(message, code = 'LLM_ERROR', raw = null) {
    super(message);
    this.name = 'LlmError';
    this.code = code;
    this.raw = raw;
  }
}

function env(name, fallback = '') {
  const v = process.env[name];
  return (v === undefined || v === null ? fallback : String(v)).trim();
}

function boolEnv(name, fallback = false) {
  const v = env(name);
  if (!v) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
}

/**
 * 拼接 OpenAI 兼容的对话地址。
 * 支持三种写法：
 *   1. AI_CHAT_URL 直接给出完整地址
 *   2. AI_BASE_URL 以 /chat/completions 结尾
 *   3. AI_BASE_URL + AI_CHAT_PATH（默认 /chat/completions）
 */
function resolveChatUrl(baseUrl) {
  const explicit = env('AI_CHAT_URL');
  if (explicit) return explicit;

  let base = (baseUrl || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (/\/chat\/completions$/i.test(base)) return base;

  const chatPath = env('AI_CHAT_PATH', '/chat/completions');
  const path = chatPath.startsWith('/') ? chatPath : `/${chatPath}`;
  return `${base}${path}`;
}

function resolveProvider() {
  const provider = env('AI_PROVIDER', 'auto').toLowerCase() || 'auto';
  const timeout = Number(env('AI_TIMEOUT_MS', '60000')) || 60000;
  const authHeader = env('AI_AUTH_HEADER', 'Authorization');
  // 注意：前缀不能 trim，默认的 "Bearer " 末尾空格是必需的
  const authPrefix = process.env.AI_AUTH_PREFIX === undefined ? 'Bearer ' : process.env.AI_AUTH_PREFIX;
  const baseUrl = env('AI_BASE_URL');
  const apiKey = env('AI_API_KEY');
  const model = env('AI_MODEL');

  // 显式 mock / none
  if (provider === 'mock') {
    return { kind: 'mock', label: '演示模式（本地模拟）', model: model || 'mock', timeout, authHeader, authPrefix };
  }
  if (provider === 'none' || provider === 'off' || provider === 'disabled') {
    return { kind: 'none', label: '未配置', model: '', timeout, authHeader, authPrefix };
  }

  // 显式 DeepSeek，或旧配置兜底
  const deepseekKey = env('DEEPSEEK_API_KEY');
  if (provider === 'deepseek' || (!baseUrl && deepseekKey)) {
    const url = resolveChatUrl(env('DEEPSEEK_API_URL', 'https://api.deepseek.com/chat/completions'));
    if (deepseekKey) {
      return {
        kind: 'openai',
        label: 'DeepSeek',
        chatUrl: url || 'https://api.deepseek.com/chat/completions',
        apiKey: deepseekKey,
        model: model || env('DEEPSEEK_MODEL', 'deepseek-chat'),
        timeout,
        authHeader,
        authPrefix
      };
    }
  }

  // 同济大学 AI 平台（agi.tongji.edu.cn，OpenAI 兼容）
  if (provider === 'tongji' && !baseUrl) {
    const tongjiBase = env('TONGJI_BASE_URL', 'https://agi.tongji.edu.cn/v1');
    const chatUrl = resolveChatUrl(tongjiBase);
    if (!apiKey) {
      return { kind: 'openai-missing-key', label: '同济 AI（缺 Key）', chatUrl, model, timeout, authHeader, authPrefix };
    }
    return {
      kind: 'openai',
      label: '同济 AI',
      chatUrl,
      apiKey,
      model: model || env('TONGJI_MODEL', 'GLM-5.3-Flash'),
      timeout,
      authHeader,
      authPrefix
    };
  }

  // OpenAI 兼容（同济 HiAgent / Ollama / vLLM / OneAPI ...）
  if (baseUrl) {
    const chatUrl = resolveChatUrl(baseUrl);
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])/i.test(baseUrl);
    if (!apiKey && !isLocal && provider !== 'ollama' && provider !== 'local') {
      return {
        kind: 'openai-missing-key',
        label: '待配置密钥',
        chatUrl,
        model,
        timeout,
        authHeader,
        authPrefix
      };
    }
    return {
      kind: 'openai',
      label: provider === 'tongji' ? '同济 AI' : provider === 'ollama' ? '本地 Ollama' : 'OpenAI 兼容服务',
      chatUrl,
      apiKey,
      model: model || 'default',
      timeout,
      authHeader,
      authPrefix
    };
  }

  return { kind: 'none', label: '未配置', model: '', timeout, authHeader, authPrefix };
}

function isConfigured() {
  const p = resolveProvider();
  return p.kind === 'openai' || p.kind === 'mock';
}

function getStatus() {
  const p = resolveProvider();
  return {
    configured: p.kind === 'openai' || p.kind === 'mock',
    kind: p.kind,
    label: p.label,
    model: p.model || '',
    chatUrl: p.chatUrl || '',
    mock: p.kind === 'mock'
  };
}

/** 从各家略有差异的返回体里提取文本 */
function extractContent(data) {
  if (!data) return '';
  if (typeof data === 'string') return cleanContent(data);
  if (Array.isArray(data.choices) && data.choices.length) {
    const c = data.choices[0];
    if (c && c.message) {
      if (typeof c.message.content === 'string' && c.message.content.trim()) return cleanContent(c.message.content);
      // 部分推理模型把最终回答放在 reasoning / reasoning_content
      if (typeof c.message.reasoning_content === 'string' && c.message.reasoning_content.trim()) {
        return cleanContent(c.message.reasoning_content);
      }
      if (typeof c.message.reasoning === 'string' && c.message.reasoning.trim()) {
        return cleanContent(c.message.reasoning);
      }
    }
    if (c && typeof c.text === 'string') return cleanContent(c.text);
    if (c && c.delta && typeof c.delta.content === 'string') return cleanContent(c.delta.content);
  }
  if (typeof data.answer === 'string') return cleanContent(data.answer); // Dify / 部分智能体平台
  if (typeof data.content === 'string') return cleanContent(data.content);
  if (data.message && typeof data.message.content === 'string') return cleanContent(data.message.content);
  if (data.data) {
    if (typeof data.data.answer === 'string') return cleanContent(data.data.answer);
    if (typeof data.data.content === 'string') return cleanContent(data.data.content);
    if (typeof data.data.text === 'string') return cleanContent(data.data.text);
    if (Array.isArray(data.data.choices) && data.data.choices.length) {
      const c = data.data.choices[0];
      if (c && c.message && typeof c.message.content === 'string') return cleanContent(c.message.content);
    }
  }
  if (data.output) {
    if (typeof data.output.text === 'string') return cleanContent(data.output.text);
    if (typeof data.output.content === 'string') return cleanContent(data.output.content);
  }
  return '';
}

function cleanContent(text) {
  return String(text)
    .replace(/<\|[^|]*\|>/g, '')
    .replace(/\*\*/g, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    // 去掉模型自作主张加的来源标注
    .replace(/（来源[:：][^）]*）/g, '')
    .replace(/\(来源[:：][^)]*\)/g, '')
    .replace(/（[^）]{0,20}来源[^）]{0,80}）/g, '')
    .replace(/^\s+/, '')
    .trim();
}

/** 演示模式：不联网，按关键词返回一个可展示的分诊 JSON */
function mockDiagnosis(messages) {
  const last = [...messages].reverse().find((m) => m.role === 'user');
  const text = (last && last.content) || '';
  const rules = [
    [/(种植|缺牙|假牙|义齿)/, '口腔种植科'],
    [/(矫正|正畸|牙列|地包天|天包地)/, '正畸科'],
    [/(儿童|小孩|宝宝|换牙)/, '儿童口腔科'],
    [/(牙龈|牙周|出血|松动)/, '牙周科'],
    [/(溃疡|白斑|黏膜)/, '口腔黏膜科'],
    [/(智齿|拔牙|颌面|肿|外伤)/, '口腔颌面外科'],
    [/(牙冠|烤瓷|嵌体|修复)/, '口腔修复科'],
    [/(蛀牙|龋齿|牙疼|牙痛|根管|冷热)/, '牙体牙髓病科']
  ];
  let department = '口腔颌面外科';
  for (const [re, dept] of rules) {
    if (re.test(text)) {
      department = dept;
      break;
    }
  }
  return JSON.stringify({
    department,
    reason: `根据您描述的「${text.slice(0, 60)}」，建议先到${department}就诊，由医生结合临床检查判断。演示模式下该结果为本地规则生成，不构成诊断意见。`,
    severity: /(大出血|呼吸困难|高热|剧痛|肿胀明显)/.test(text) ? 'severe' : 'mild',
    suggestions: ['提前预约挂号，携带既往病历', '如症状加重或出现发热，请及时就医']
  });
}

async function chat({ messages, temperature = 0.3, maxTokens = 800, model } = {}) {
  const p = resolveProvider();
  if (p.kind === 'none') {
    throw new LlmError('AI 服务未配置：请在 server/.env 中设置 AI_BASE_URL / AI_API_KEY', 'ENV_MISSING_AI_KEY');
  }
  if (p.kind === 'openai-missing-key') {
    throw new LlmError('AI 服务缺少密钥：请设置 AI_API_KEY，或把 AI_PROVIDER 设为 ollama', 'ENV_MISSING_AI_KEY');
  }
  if (p.kind === 'mock') {
    const content = mockDiagnosis(messages || []);
    return { content, usage: null, provider: p.label, raw: null };
  }

  const body = {
    model: model || p.model,
    messages: messages || [],
    stream: false,
    temperature,
    max_tokens: maxTokens
  };

  const headers = { 'Content-Type': 'application/json' };
  if (p.apiKey) {
    const prefix = p.authPrefix ? (/\s$/.test(p.authPrefix) ? p.authPrefix : `${p.authPrefix} `) : '';
    headers[p.authHeader] = `${prefix}${p.apiKey}`;
  }

  try {
    const res = await axios.post(p.chatUrl, body, {
      headers,
      timeout: p.timeout,
      // 部分校内平台使用自签证书；默认校验，可用 AI_TLS_INSECURE=true 关闭
      httpsAgent: boolEnv('AI_TLS_INSECURE')
        ? new (require('https').Agent)({ rejectUnauthorized: false })
        : undefined
    });

    const content = extractContent(res.data);
    if (!content) {
      throw new LlmError('AI 服务返回数据异常（未找到文本内容）', 'INVALID_RESPONSE', res.data);
    }
    return {
      content,
      usage: (res.data && res.data.usage) || null,
      provider: p.label,
      raw: res.data
    };
  } catch (error) {
    if (error instanceof LlmError) throw error;
    throw normalizeError(error);
  }
}

function normalizeError(error) {
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data || {};
    const providerCode = data.code || data.error?.code || '';
    const providerMessage = data.message || data.error?.message || data.msg || '';

    let code = `HTTP_${status}`;
    let message = providerMessage || `AI 服务请求失败 (${status})`;

    if (status === 401 || status === 403) {
      code = 'AUTH_FAILED';
      message = 'AI 服务认证失败，请检查 AI_API_KEY 与鉴权头配置';
    } else if (status === 402) {
      code = 'INSUFFICIENT_BALANCE';
      message = 'AI 服务账户余额不足';
    } else if (status === 404) {
      code = 'NOT_FOUND';
      message = 'AI 接口地址不存在，请检查 AI_BASE_URL / AI_CHAT_PATH';
    } else if (status === 429) {
      code = 'RATE_LIMITED';
      message = 'AI 服务调用频率超限，请稍后重试';
    } else if (status >= 500) {
      code = 'SERVER_ERROR';
      message = 'AI 服务暂时不可用，请稍后重试';
    }

    return new LlmError(message, code, {
      status,
      providerCode,
      providerMessage,
      body: data
    });
  }

  if (error.code === 'ECONNABORTED' || /timeout/i.test(error.message || '')) {
    return new LlmError('AI 服务响应超时', 'TIMEOUT');
  }
  if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED' || error.code === 'EHOSTUNREACH') {
    return new LlmError('无法连接 AI 服务，请检查网络与 AI_BASE_URL', 'NETWORK_ERROR');
  }
  if (error.code === 'DEPTH_ZERO_SELF_SIGNED_CERT' || /certificate/i.test(error.message || '')) {
    return new LlmError('AI 服务 HTTPS 证书校验失败，可设置 AI_TLS_INSECURE=true 临时跳过', 'TLS_ERROR');
  }
  return new LlmError(error.message || 'AI 服务异常', 'UNKNOWN');
}

module.exports = {
  chat,
  getStatus,
  isConfigured,
  resolveProvider,
  LlmError
};
