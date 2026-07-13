FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine

# 复制构建产物
COPY --from=build /app/dist /usr/share/nginx/html

# 复制生产 nginx 配置（含 SSL/CSP/HSTS）
COPY nginx.conf /etc/nginx/conf.d/default.conf.template

# 启动时根据是否存在证书选择配置
COPY docker-entrypoint.sh /docker-entrypoint.d/40-select-config.sh
RUN chmod +x /docker-entrypoint.d/40-select-config.sh

EXPOSE 80 443
