FROM node:20-slim

WORKDIR /app

# 先复制依赖清单，利用 Docker 层缓存
COPY package*.json ./
RUN npm install

# 复制后端源码
COPY . .

# 声明对外端口（代码内监听 process.env.PORT，Railway 会注入）
EXPOSE 8080

CMD ["node", "server.js"]