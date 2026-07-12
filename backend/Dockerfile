FROM python:3.11-slim

WORKDIR /app

# 保持 Python 输出实时刷新（不缓冲）
ENV PYTHONUNBUFFERED=1

# 安装系统依赖：curl 用于健康检查
RUN apt-get update && \
    apt-get install -y --no-install-recommends curl && \
    rm -rf /var/lib/apt/lists/*

# 复制并安装 Python 依赖
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn

# 复制应用代码
COPY . .

EXPOSE 8100

# 健康检查：每 30s 检查一次，超时 5s，失败 3 次后标记不健康
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD curl -f http://localhost:8100/docs || exit 1

# 使用 gunicorn + UvicornWorker 启动 FastAPI（4 个 worker）
CMD ["gunicorn", "app.main:app", "--worker-class", "uvicorn.workers.UvicornWorker", "--workers", "4", "--bind", "0.0.0.0:8100"]
