/**
 * 专家数字分身的会话管理（替代 Dify 的 conversation_id）
 *
 * - 浏览器只保存 conversationId，服务端保存多轮消息；
 * - 默认 2 小时过期，单个会话最多 20 条消息；
 * - 落盘到 server/data/conversations.json，重启后仍能继续上下文。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = process.env.CONVERSATION_FILE || path.join(__dirname, '..', 'data', 'conversations.json');
const TTL_MS = Number(process.env.CONVERSATION_TTL_MS || 2 * 60 * 60 * 1000) || 2 * 60 * 60 * 1000;
const MAX_MESSAGES = 20;

let store = load();

function load() {
  try {
    if (fs.existsSync(FILE)) {
      const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
      if (data && typeof data === 'object') return data;
    }
  } catch (e) {
    console.warn('[conversation] 读取失败:', e.message);
  }
  return {};
}

let persistTimer = null;
function persist() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      const now = Date.now();
      for (const id of Object.keys(store)) {
        if (now - (store[id].updatedAt || 0) > TTL_MS) delete store[id];
      }
      fs.writeFileSync(FILE, JSON.stringify(store));
    } catch (e) {
      console.warn('[conversation] 写入失败:', e.message);
    }
  }, 200);
  if (persistTimer.unref) persistTimer.unref();
}

function create() {
  const id = `c_${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
  store[id] = { messages: [], updatedAt: Date.now() };
  persist();
  return id;
}

function get(id) {
  if (!id || !store[id]) return [];
  const c = store[id];
  if (Date.now() - (c.updatedAt || 0) > TTL_MS) {
    delete store[id];
    persist();
    return [];
  }
  return Array.isArray(c.messages) ? c.messages : [];
}

function append(id, role, content) {
  if (!id) return;
  if (!store[id]) store[id] = { messages: [], updatedAt: Date.now() };
  const c = store[id];
  c.messages.push({ role, content: String(content || '') });
  if (c.messages.length > MAX_MESSAGES) c.messages = c.messages.slice(-MAX_MESSAGES);
  c.updatedAt = Date.now();
  persist();
}

function reset(id) {
  if (id && store[id]) {
    store[id].messages = [];
    store[id].updatedAt = Date.now();
    persist();
  }
}

module.exports = { create, get, append, reset };
