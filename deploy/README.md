# 部署与演示方案

## 方案 A：单进程（最快）

```bash
cd client && npm install && npm run build
cd ../server && npm install
cp .env.example .env    # Windows: copy .env.example .env
npm start
```

打开 `http://localhost:3001`，前端和 API 在同一个端口。

适合：答辩现场用自己电脑 + 投影；或部署到一台校内服务器。

## 方案 B：Docker（推荐给服务器）

```bash
cp server/.env.example server/.env
# 编辑 server/.env，填 AI_BASE_URL / AI_API_KEY / AI_MODEL
docker compose up -d --build
```

访问 `http://服务器IP:3001`。

## 方案 C：Nginx + PM2（已有域名/证书）

见 `deploy/nginx.conf`。前端 `client/dist` 放到 Nginx，后端 3001 由 PM2 守护。

## 让评委扫码能打开：三种公网入口

### 1. 校内服务器 / 云服务器 + 域名（最稳）

- 需要：一台有公网 IP 的服务器、一个域名、HTTPS 证书（Let's Encrypt 即可）。
- 把 `PUBLIC_BASE_URL=https://your-domain.com` 写进 `server/.env`，二维码页面会自动使用该地址。
- 注意：如果服务器在国内，域名通常需要 ICP 备案；用学校已备案域名最省事。

### 2. 腾讯云 CloudBase 静态托管 + 云函数/容器（无域名也能用默认域名）

- 前端 `dist` 上传到静态托管，后端部署为云托管/容器。
- 默认域名形如 `https://xxx.tcloudbaseapp.com`，可直接扫码；自定义域名才涉及备案。
- 适合：不想买服务器，想快速拿到一个 HTTPS 地址。

### 3. 临时隧道（仅答辩当天）

- Cloudflare Tunnel / ngrok / frp 把本机 3001 端口映射到公网 HTTPS。
- 优点：不用域名、不用备案；缺点：依赖现场网络，地址可能变化。
- 建议提前一天测试，并把二维码下载成图片，避免现场再生成。

## 微信内打开注意事项

- H5 在微信内置浏览器可以直接打开，不需要小程序审核。
- 不要用 `web-view` 套小程序（个人主体小程序不支持 `web-view`）。
- 视频/图片来自腾讯云 COS，若现场网络慢，提前把关键视频缓存到本地或换 Wi-Fi。
- iOS 微信可能限制自动播放，视频页已使用用户点击播放，属于正常行为。

## 上线前检查

- [ ] `GET /api/health` 返回 `ai.configured=true`（或明确接受知识库检索模式）
- [ ] `GET /api/health` 的 `expert.kb.chunks > 0`
- [ ] 手机微信扫码能打开，且 `/api/qr` 图片正常
- [ ] 智能分诊、专家咨询、院内导航、科普、个人中心各点一遍
- [ ] 专家咨询问一个知识库里有的问题，确认有「知识库引用」
- [ ] 断网/接口超时情况下，专家咨询能降级为知识库摘录，不白屏
