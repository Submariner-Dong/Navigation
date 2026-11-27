# 青芽智医 Web 版 · 单容器部署
# 构建：docker build -t qingya-web .
# 运行：docker run -p 3001:3001 --env-file server/.env qingya-web

# ---------- 1. 构建前端 ----------
FROM node:20-alpine AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---------- 2. 安装后端生产依赖 ----------
FROM node:20-alpine AS server-deps
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev

# ---------- 3. 运行 ----------
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001

COPY --from=server-deps /app/server/node_modules ./server/node_modules
COPY server/ ./server/
COPY --from=client-build /app/client/dist ./client/dist

# 知识库和会话数据建议挂载卷
VOLUME ["/app/server/data"]

EXPOSE 3001
CMD ["node", "server/index.js"]
