# 青芽齿间 · Web 版

> 同济大学附属口腔医院智能导诊与专家数字分身 Web 应用
>
> 参赛项目名：**青芽齿间：基于 AI 数字分身的全周期口腔健康导航平台**
>
> 小程序端（院内导航 / 个人档案）在主仓库的 `master` / `RAG` 分支；本分支只放 Web 版。

---

## 功能

| 模块 | 说明 |
|------|------|
| AI 智能分诊 | 自然语言描述症状，返回推荐科室、分析理由、严重程度、就医建议；支持本地关键词降级 |
| 专家数字分身 | 基于叶颖医生论文与门诊语料构建本地知识库，RAG 检索 + 同济 AI 生成，多轮对话，回答可溯源 |
| 院内导航 | 10 个科室图文路线，支持楼梯/电梯分叉、常用科室、AI 分诊结果一键带入 |
| 科普知识 | 口腔健康文章与视频，支持收藏 |
| 个人中心 | 问诊记录、病历管理、收藏、常用科室、数据导入/导出 |
| 分享二维码 | 生成可下载/打印的二维码，扫码即可打开网页版 |
| 数据后台 | 匿名记录每次分诊/专家问答（问题、完整回答、知识库引用、耗时），支持统计、筛选、导出 CSV 给医生复核 |

---

## 技术栈

- 前端：Vue 3 + Vue Router + Vite
- 后端：Node.js + Express
- 大模型：同济大学 AI 平台（OpenAI 兼容，`agi.tongji.edu.cn`）
- 向量：同济 `Qwen3-Embedding`（2560 维）
- 检索：BM25 + 向量余弦混合；无大模型时自动退化为知识库检索摘录
- 存储：浏览器 `localStorage`（用户数据）+ 本机 JSONL（匿名问答日志）

---

## 目录结构

```text
.
├── client/                  # Vue 3 前端
│   ├── src/
│   │   ├── views/           # 首页 / 科普 / AI / 院内导航 / 个人中心 / 二维码 / 数据后台
│   │   ├── config/          # 图片、科普、院内导航数据
│   │   ├── utils/           # 用户数据、Toast/Modal
│   │   └── api/             # AI 接口封装
│   └── dist/                # 构建产物（gitignore）
├── server/                  # Express 后端
│   ├── routes/ai.js         # 分诊 / 总结 / 专家分身
│   ├── routes/admin.js      # 数据后台 API（ADMIN_TOKEN）
│   ├── services/llm.js      # 同济 / OpenAI 兼容 / Ollama / mock
│   ├── services/rag.js      # BM25 + Qwen3-Embedding
│   ├── services/questionLog.js  # 匿名问答日志
│   ├── services/conversations.js
│   ├── knowledge/           # 论文 / 门诊笔记（去标识化）
│   ├── scripts/             # 语料导入、索引、问答报告/导出
│   └── data/                # 运行时索引 / 日志（gitignore）
├── deploy/                  # Nginx / Cloudflare Tunnel 说明
├── Dockerfile
├── docker-compose.yml
├── start-demo.ps1           # 本地启动
└── start-public-demo.ps1    # 校园电脑 + Cloudflare 临时隧道
```

---

## 快速开始

### 1. 安装与构建

```bash
cd client
npm install
npm run build

cd ../server
npm install
cp .env.example .env   # Windows: copy .env.example .env
npm start
```

打开 `http://localhost:3001`。

### 2. 配置模型

编辑 `server/.env`：

```env
PORT=3001

# 同济 AI（校园内网）
AI_PROVIDER=tongji
AI_BASE_URL=https://agi.tongji.edu.cn/v1
AI_API_KEY=你的Key
AI_MODEL=GLM-5.3-Flash
AI_TIMEOUT_MS=60000

# 向量检索
EMBEDDING_MODEL=Qwen3-Embedding
EMBEDDING_BATCH=16

# 专家分身
EXPERT_BACKEND=local
KB_TOP_K=6

# 数据后台
ADMIN_TOKEN=换成一串随机字符
```

> `agi.tongji.edu.cn` 是校园内网，公网云服务器无法直接访问。远程部署见 `deploy/cloudflare-tunnel.md`。

也可以接任意 OpenAI 兼容服务（硅基流动、DeepSeek、Ollama 等），改 `AI_BASE_URL` / `AI_API_KEY` / `AI_MODEL` 即可；没有模型时专家分身会退化为知识库检索摘录。

### 3. 构建知识库

```bash
cd server
node scripts/import-corpus.js      # 论文 + 门诊转写 → 去标识化笔记
node scripts/sanitize-knowledge.js # 去联系方式/个案数值/姓名
npm run ingest                     # 切块 + 向量 + BM25 索引
```

当前示例知识库：19 篇文档 / 226 个片段 / 226 段 2560 维向量。

> 原始录音和转写含真实患者信息，不要放进 `knowledge/` 或提交 git；只放去标识化后的笔记，并请医生复核。

---

## 数据后台

访问 `http://localhost:3001/#/admin`，输入 `server/.env` 里的 `ADMIN_TOKEN`。

- 统计：问答总数、今日、匿名用户、分诊数、专家数、知识库未命中、平均耗时；
- 筛选：今天/7 天/30 天/全部、只看分诊/只看专家、搜索；
- 每条记录可展开查看完整回答和知识库引用；
- 导出 CSV，最后两列「专家判定 / 专家备注」留给医生填写。

数据保存在**服务器电脑**：

```text
server/data/questions/YYYY-MM-DD.jsonl
server/data/questions/exports/
```

不记录姓名、手机号、IP；问题/回答中的手机号、身份证号、邮箱会自动打码。日志永久保留，可手动备份/清理。

命令行：

```bash
cd server
npm run questions:report -- --days 7
npm run questions:export -- --days 7 --format csv
```

---

## 本地转写进度

后台跑 large-v3 转写时，启动监控并打开进度页：

```bash
cd server
node scripts/watch-transcribe.js
```

浏览器访问 `http://localhost:3001/#/progress`，可以看到当前文件、单段进度、已用时间和预计剩余。  
监控脚本默认读取本机临时目录的转写日志，可用 `TRANSCRIBE_LOG` / `TRANSCRIBE_OUT` 覆盖。

---

## 分享二维码

打开 `http://localhost:3001/#/qr`，填写对外地址后下载/打印二维码。  
部署时在 `.env` 设置：

```env
PUBLIC_BASE_URL=https://你的域名/
```

二维码只包含该地址，不上传任何用户数据。

---

## 部署

### 单进程

构建 `client/dist` 后直接 `npm start`，后端会托管静态资源，一个端口同时提供网页和 API。

### Docker

```bash
cp server/.env.example server/.env
# 编辑 server/.env
docker compose up -d --build
```

### Nginx + PM2

见 `deploy/nginx.conf`。

### 远程演示（校园电脑 + Cloudflare Tunnel）

同济 AI 在校园内网，公网服务器调不到。推荐：

```powershell
powershell -ExecutionPolicy Bypass -File .\start-public-demo.ps1
```

脚本启动服务 + 临时公网隧道，打印 URL；详见 `deploy/cloudflare-tunnel.md`。  
答辩/演示期间电脑不能休眠、断网；临时隧道重启后地址会变。

---

## 隐私与安全

- API Key 只在服务端 `.env`，前端零硬编码；
- `.env`、`server/data`、`client/dist` 均已 gitignore；
- 问答日志只记录匿名 `web_...`，不记录姓名/手机号/IP；
- 问题/回答中的手机号、身份证号、邮箱自动脱敏；
- 数据后台需要 `ADMIN_TOKEN`，不在公开导航中；
- 医疗内容仅供参考，不能替代医生诊断；知识库请由医生审核。

---

## 已知限制

- 同济 AI 仅校园网可访问；公网部署需使用公网模型 API，或把服务放在校园电脑上通过隧道访问；
- 用户数据保存在浏览器本地，不支持多设备云同步；
- 门诊语料为真实录音转写，已去标识化，但仍建议医生逐条复核后再用于正式回答；
- 示例知识库不是正式医疗资料，参赛/上线前请替换为审核后的内容。

---

## 更新日志

详细版本记录见 [CHANGELOG.md](CHANGELOG.md)。

- **2026-11-28 v1.4.0**：补齐 #1/#3/#4/#7/School，门诊笔记 10 篇，知识库 19 篇 / 226 段。
- **2026-11-27 v1.3.0**：转写进度可视化、无效科室过滤、手机端官方渠道修复。
- **2026-11-27 v1.2.0**：会话式问诊记录、详情/继续提问、后台按会话聚合、编辑资料页、官网入口。
- **2026-11-27 v1.1.0**：large-v3 重转写 #5/#6/#9/#10，知识库 19 篇 / 226 段。
- **2026-11-27 v1.0.0**：青芽齿间 Web 版首发（同济 AI + 本地知识库 + 数据后台）。

---

## 相关

- 主仓库（小程序端）：<https://github.com/Submariner-Dong/Navigation>
- 小程序端保留院内导航、个人档案等能力；Web 版负责 AI 分诊、专家数字分身、科普与数据后台。

---

## 声明

本项目为同济大学附属口腔医院导诊助手项目的一部分，仅供学习交流与比赛演示使用。  
页面中的健康建议仅供参考，不能代替专业医疗诊断。
