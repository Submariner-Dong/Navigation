/**
 * AI 接口路由
 *
 *   GET  /api/ai/status     查看当前 AI / 知识库配置状态
 *   POST /api/ai/diagnosis  智能分诊（任意 OpenAI 兼容模型 / mock）
 *   POST /api/ai/summary    症状总结
 *   POST /api/ai/expert     专家数字分身（默认：本地知识库 RAG + 大模型）
 *
 * 专家分身有两种后端，用 EXPERT_BACKEND 切换：
 *   local  （默认）本地知识库检索 + AI_BASE_URL 指向的模型
 *   dify   （兼容旧配置）继续走 Dify /chat-messages
 *
 * 设计原则：
 *   - 大模型不可用时，专家分身退化为「知识库检索摘录」，演示不中断；
 *   - 密钥只在服务端，前端拿不到；
 *   - 所有返回结构保持 { success, content, error, code, references }。
 */
const express = require('express');
const axios = require('axios');

const llm = require('../services/llm');
const rag = require('../services/rag');
const conversations = require('../services/conversations');
const questionLog = require('../services/questionLog');

const router = express.Router();

const EXPERT_BACKEND = (process.env.EXPERT_BACKEND || 'local').toLowerCase();
const DIFY_API_KEY = process.env.DIFY_API_KEY || '';
const DIFY_API_BASE_URL = (process.env.DIFY_API_BASE_URL || 'https://api.dify.ai/v1').replace(/\/+$/, '');
const KB_TOP_K = Number(process.env.KB_TOP_K || 5) || 5;

// ==================== 状态 ====================
router.get('/status', (req, res) => {
  res.json({
    success: true,
    ai: llm.getStatus(),
    expert: {
      backend: EXPERT_BACKEND,
      difyConfigured: Boolean(DIFY_API_KEY),
      kb: rag.getStats()
    }
  });
});

// ==================== 智能分诊 ====================
router.post('/diagnosis', async (req, res) => {
  const { systemPrompt, messages, userMessage, temperature, maxTokens, userId, sessionId } = req.body || {};
  const startedAt = Date.now();
  const rawQuery =
    userMessage ||
    (Array.isArray(messages) ? [...messages].reverse().find((m) => m && m.role === 'user')?.content : '') ||
    '';
  const queryText = String(rawQuery).replace(/^当前患者症状描述：/, '').trim();

  const requestMessages = [];
  if (systemPrompt) requestMessages.push({ role: 'system', content: clamp(systemPrompt, 4000) });
  if (Array.isArray(messages)) {
    for (const m of messages.slice(-10)) {
      if (!m || !m.role || !m.content) continue;
      requestMessages.push({ role: m.role, content: clamp(m.content, 2000) });
    }
  }
  if (userMessage) requestMessages.push({ role: 'user', content: clamp(userMessage, 2000) });

  if (!requestMessages.length) {
    return res.json({ success: false, error: '缺少对话内容', code: 'EMPTY_MESSAGES' });
  }

  try {
    const r = await llm.chat({
      messages: requestMessages,
      temperature: typeof temperature === 'number' ? temperature : 0.3,
      maxTokens: Math.min(Number(maxTokens) || 800, 1200)
    });

    const answerMode = r.provider === '演示模式（本地模拟）' ? 'mock' : 'llm';
    let parsed = {};
    try {
      const m = String(r.content || '').match(/\{[\s\S]*\}/);
      parsed = JSON.parse(m ? m[0] : r.content);
    } catch (e) {
      parsed = {};
    }

    questionLog.log({
      userId,
      sessionId,
      mode: 'diagnosis',
      query: queryText,
      answer: r.content,
      answerMode,
      provider: r.provider,
      department: parsed.department || '',
      severity: parsed.severity || '',
      suggestions: parsed.suggestions || [],
      referencesCount: 0,
      topScore: 0,
      success: true,
      code: null,
      latencyMs: Date.now() - startedAt
    });

    return res.json({
      success: true,
      content: r.content,
      usage: r.usage,
      provider: r.provider,
      mode: answerMode
    });
  } catch (error) {
    questionLog.log({
      userId,
      sessionId,
      mode: 'diagnosis',
      query: queryText,
      answer: '',
      answerMode: 'error',
      provider: '',
      success: false,
      code: error.code || 'UNKNOWN',
      latencyMs: Date.now() - startedAt
    });
    return res.json(toErrorBody(error));
  }
});

// ==================== 症状总结 ====================
router.post('/summary', async (req, res) => {
  const { systemPrompt, userMessage } = req.body || {};
  if (!userMessage) {
    return res.json({ success: false, error: '缺少症状描述', code: 'EMPTY_MESSAGE' });
  }

  try {
    const r = await llm.chat({
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: clamp(systemPrompt, 2000) }] : []),
        { role: 'user', content: clamp(userMessage, 2000) }
      ],
      temperature: 0.1,
      maxTokens: 60
    });
    return res.json({ success: true, content: r.content, usage: r.usage, provider: r.provider });
  } catch (error) {
    return res.json(toErrorBody(error));
  }
});

// ==================== 专家数字分身 ====================
router.post('/expert', async (req, res) => {
  const { query, conversationId, userId, doctorName } = req.body || {};

  if (!query || !String(query).trim()) {
    return res.json({ success: false, error: '请输入咨询内容', code: 'EMPTY_QUERY' });
  }

  if (EXPERT_BACKEND === 'dify') {
    return handleDify(req, res);
  }
  return handleLocalExpert(req, res);
});

async function handleLocalExpert(req, res) {
  const { query, conversationId, userId, doctorName, department, sessionId } = req.body || {};
  const startedAt = Date.now();
  const doctor = sanitizeName(doctorName) || '专家';
  const cid = conversationId || conversations.create();
  const history = conversations.get(cid);

  // 1) 检索本地知识库
  const refs = await rag.retrieve(String(query), KB_TOP_K);
  const references = dedupeReferences(refs).map((r) => ({
    documentName: r.documentName,
    score: Number(r.score.toFixed(4)),
    content: r.content.slice(0, 200)
  }));

  // 2) 生成回答
  let content = '';
  let mode = 'retrieval';
  let provider = '本地知识库';
  let warning = '';

  const aiStatus = llm.getStatus();
  // mock 只用于分诊演示，不能拿来生成专家回答（否则会把分诊 JSON 当成医生回答）
  const canGenerate = aiStatus.configured && !aiStatus.mock;

  if (canGenerate) {
    try {
      const systemPrompt = buildExpertPrompt(doctor, refs);
      const messages = [
        { role: 'system', content: systemPrompt },
        ...history.slice(-10),
        { role: 'user', content: clamp(String(query), 2000) }
      ];
      const r = await llm.chat({ messages, temperature: 0.4, maxTokens: 900 });
      content = r.content;
      mode = 'llm';
      provider = r.provider;
    } catch (error) {
      // 大模型超时/欠费/未配置时，不让演示中断
      content = buildExtractiveAnswer(String(query), pickExtractiveRefs(refs, String(query)));
      mode = 'retrieval-fallback';
      provider = '本地知识库';
      warning = `大模型暂不可用（${error.code || 'ERROR'}），已降级为知识库检索结果`;
      console.warn('[expert] LLM 调用失败，降级为检索:', error.code, error.message);
    }
  } else {
    content = buildExtractiveAnswer(String(query), pickExtractiveRefs(refs, String(query)));
    mode = 'retrieval';
    provider = '本地知识库';
    warning = aiStatus.mock
      ? '演示模式：专家回答为知识库检索摘录（未调用大模型）'
      : '当前未配置大模型，展示的是知识库检索摘录';
  }

  // 3) 记录多轮上下文
  conversations.append(cid, 'user', String(query));
  conversations.append(cid, 'assistant', content);

  const payload = {
    success: true,
    content,
    conversationId: cid,
    references,
    mode,
    provider,
    warning,
    userId: userId || null
  };

  questionLog.log({
    userId,
    sessionId: sessionId || cid,
    mode: 'expert',
    doctorName: doctor,
    department: department || '',
    query,
    answer: content,
    answerMode: mode,
    provider,
    references,
    referencesCount: references.length,
    topScore: references[0] ? references[0].score : 0,
    success: true,
    code: null,
    latencyMs: Date.now() - startedAt
  });

  return res.json(payload);
}

function buildExpertPrompt(doctor, refs) {
  const kb = refs.length
    ? refs
        .map((r, i) => `[${i + 1}] 来源：《${r.documentName}》\n${r.content}`)
        .join('\n\n')
    : '（本次没有检索到知识库片段）';

  return `你是同济大学附属口腔医院「${doctor}」医生的数字分身，面向患者提供口腔健康咨询。

请遵守以下规则：
1. 只依据下方【知识库片段】回答；片段里没有的信息，明确说“知识库暂未收录”，不要编造。
2. 不给出确定诊断、处方或用药剂量；涉及治疗选择时，说明需要医生面诊结合检查判断。
3. 如果患者描述出现大出血、呼吸困难、面部明显肿胀、高热、剧烈疼痛等紧急情况，第一句提醒立即线下就医/急诊。
4. 语气专业、耐心、简洁；回答控制在 400 字以内，分点说明时用短句。
5. 不要输出任何来源标注、文档名、引用编号或参考文献列表，直接用自然语言回答。

【知识库片段】
${kb}`;
}

function buildExtractiveAnswer(query, refs) {
  if (!refs.length) {
    return `我在知识库里暂时没有找到与「${query}」直接相关的内容。

建议您：
1. 换一种说法描述症状（例如部位、持续时间、冷热刺激是否加重）；
2. 或直接到同济大学附属口腔医院相关科室面诊；
3. 如出现大出血、呼吸困难、面部明显肿胀或高热，请立即就医。

（当前为知识库检索模式，内容仅供参考，不能替代医生诊断。）`;
  }

  // 同一篇文档只取一段，最多展示 3 篇，避免把整篇文档贴出来
  const seen = new Set();
  const picked = [];
  for (const r of refs) {
    if (seen.has(r.documentName)) continue;
    seen.add(r.documentName);
    picked.push(r);
    if (picked.length >= 3) break;
  }

  const body = picked
    .map((r, i) => {
      const text = r.content.trim();
      const short = text.length > 280 ? `${text.slice(0, 280)}……` : text;
      return `【${i + 1}】${short}\n（来源：《${r.documentName}》）`;
    })
    .join('\n\n');

  return `我从知识库中找到了与「${query}」相关的内容：\n\n${body}\n\n以上为知识库摘录，仅供参考；具体诊疗方案请以医生面诊为准。`;
}

// ==================== Dify 兼容（旧配置） ====================
async function handleDify(req, res) {
  if (!DIFY_API_KEY) {
    return res.json({
      success: false,
      error: '服务配置错误：未设置 Dify API 密钥（当前 EXPERT_BACKEND=dify）',
      code: 'ENV_MISSING_DIFY_KEY'
    });
  }

  const { query, conversationId, userId } = req.body || {};

  try {
    const difyResponse = await axios.post(
      `${DIFY_API_BASE_URL}/chat-messages`,
      {
        inputs: {},
        query: String(query),
        response_mode: 'blocking',
        conversation_id: conversationId || '',
        user: userId || 'web_user_anonymous',
        auto_generate_name: true
      },
      {
        headers: {
          Authorization: `Bearer ${DIFY_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 60000
      }
    );

    const resultData = difyResponse.data || {};
    if (resultData.answer !== undefined) {
      const references =
        resultData.metadata && Array.isArray(resultData.metadata.retriever_resources)
          ? resultData.metadata.retriever_resources.map((r) => ({
              documentName: r.document_name,
              score: r.score,
              content: r.content ? String(r.content).slice(0, 200) : ''
            }))
          : [];

      return res.json({
        success: true,
        content: resultData.answer,
        conversationId: resultData.conversation_id || '',
        messageId: resultData.message_id || '',
        taskId: resultData.task_id || '',
        usage: resultData.usage || null,
        references,
        mode: 'dify',
        provider: 'Dify'
      });
    }

    return res.json({
      success: false,
      error: 'Dify 服务返回数据异常',
      code: 'DIFY_INVALID_RESPONSE',
      raw: resultData
    });
  } catch (error) {
    if (error.response) {
      const status = error.response.status;
      const errorData = error.response.data || {};
      const difyCode = errorData.code || '';
      const difyMsgMap = {
        app_unavailable: 'Dify 应用配置不可用',
        provider_not_initialize: '模型凭据未配置',
        provider_quota_exceeded: '模型调用额度不足',
        model_currently_not_support: '当前模型不可用',
        completion_request_error: '文本生成失败'
      };
      return res.json({
        success: false,
        error: difyMsgMap[difyCode] || `Dify 服务错误 (${status}: ${difyCode})`,
        code: `HTTP_${status}`,
        raw: { status, difyCode, difyMessage: errorData.message || '', body: errorData }
      });
    }
    return res.json(toErrorBody(error));
  }
}

// ==================== 工具 ====================
function dedupeReferences(refs) {
  const seen = new Map();
  for (const r of refs) {
    const key = r.documentName || r.source || '未知文档';
    if (!seen.has(key) || seen.get(key).score < r.score) seen.set(key, r);
  }
  return [...seen.values()].sort((a, b) => b.score - a.score).slice(0, 4);
}

/**
 * 检索摘录模式下，医生简介/科室介绍通常不是临床问题的答案。
 * 用户没有问医生本人时，把它排到后面，避免回答被简介占满。
 */
function pickExtractiveRefs(refs, query) {
  const asksAboutDoctor = /(叶颖|医生|专家|简介|擅长|履历)/.test(query);
  const isProfile = (r) => /(医生简介|副主任医师|主任医师|专家简介)/.test(r.documentName || '');
  const useful = refs.filter((r) => asksAboutDoctor || !isProfile(r));
  return useful.length ? useful : refs;
}

function toErrorBody(error) {
  return {
    success: false,
    error: error.message || 'AI 服务异常',
    code: error.code || 'UNKNOWN',
    provider: llm.getStatus().label
  };
}

function clamp(value, max) {
  const s = String(value == null ? '' : value);
  return s.length > max ? s.slice(0, max) : s;
}

function sanitizeName(name) {
  if (!name) return '';
  return String(name).replace(/[<>\r\n]/g, '').trim().slice(0, 40);
}

module.exports = router;
