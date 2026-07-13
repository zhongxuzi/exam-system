from fastapi import FastAPI, Request, status, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy import text
import logging
import os
import jwt

from .config import settings
from .database import engine, Base, SessionLocal
from .rate_limit import rate_limit_middleware, init_rate_limiter
from .cache import redis_client, REDIS_AVAILABLE
from .auth import get_current_user
from .api import (
    auth, questions, favorites, wrong_questions, exams, plans,
    ai, ai_config, stats, comments, knowledge_points, social, dev_logs, export, groups
)

# Sentry 错误监控
SENTRY_DSN = os.environ.get("SENTRY_DSN", "")
if SENTRY_DSN:
    import sentry_sdk
    sentry_sdk.init(
        dsn=SENTRY_DSN,
        traces_sample_rate=0.1,
        profiles_sample_rate=0.1,
    )

# 配置日志
logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# 创建数据库表
Base.metadata.create_all(bind=engine)

# 执行数据库迁移（为已有表添加新字段）
try:
    from .migrations import run_migrations
    run_migrations()
except Exception as e:
    logger.warning(f"迁移执行失败：{e}")

# 初始化 Redis 限流
if REDIS_AVAILABLE and redis_client:
    init_rate_limiter(redis_client)
    logger.info("Redis 限流器已初始化")
else:
    logger.warning("Redis 不可用，限流器使用内存模式（仅限开发环境）")

app = FastAPI(
    title="在线考试题库系统 API",
    description="智能在线考试平台，支持题库管理、AI 助学、错题分析等功能",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


# 限流中间件
@app.middleware("http")
async def rate_limit(request: Request, call_next):
    return await rate_limit_middleware(request, call_next)


# 安全 headers 中间件
@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# 全局异常处理
@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    logger.error(f"Database error: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "数据库操作失败，请稍后重试"}
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error: {exc}", exc_info=True)
    import traceback
    logger.error(f"Unhandled exception: {traceback.format_exc()}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "服务器内部错误，请稍后重试"}
    )


# 注册路由
routers = [
    auth.router, questions.router, favorites.router, wrong_questions.router,
    exams.router, plans.router, ai.router, ai_config.router, stats.router, comments.router,
    knowledge_points.router, social.router, dev_logs.router,
    export.router, groups.router,
]
for r in routers:
    app.include_router(r)


@app.on_event("startup")
async def startup_event():
    """启动时初始化种子数据"""
    logger.info("应用启动中...")
    settings.validate()
    try:
        from .seed import init_seed_data
        db = SessionLocal()
        try:
            init_seed_data(db)
        finally:
            db.close()
        logger.info("种子数据初始化完成")
    except Exception as e:
        logger.warning(f"种子数据初始化失败：{e}")


@app.get("/")
async def root():
    return {
        "name": "在线考试题库系统 API",
        "version": "1.0.0",
        "docs": "/docs",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    """健康检查（含数据库探活）"""
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        return {"status": "healthy", "database": "connected"}
    except Exception as e:
        return JSONResponse(
            status_code=503,
            content={"status": "unhealthy", "error": "数据库连接异常"}
        )


from fastapi import WebSocket, WebSocketDisconnect
import json

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, list[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id] = [
                ws for ws in self.active_connections[user_id] if ws != websocket
            ]

    async def send_to_user(self, user_id: str, message: dict):
        if user_id in self.active_connections:
            for ws in self.active_connections[user_id]:
                try:
                    await ws.send_json(message)
                except:
                    pass

manager = ConnectionManager()

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    # 验证 token
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4001)
        return
    try:
        from .auth import verify_token
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        token_user_id = payload.get("sub")
        if token_user_id != user_id:
            await websocket.close(code=4003)
            return
    except Exception:
        await websocket.close(code=4001)
        return
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            # 处理心跳等消息
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)

@app.post("/notify/{user_id}")
async def send_notification(user_id: str, body: dict, current_user = Depends(get_current_user)):
    if current_user.role not in ["admin", "teacher"] and current_user.user_id != user_id:
        raise HTTPException(status_code=403, detail="无权发送通知")
    """发送实时通知（供内部调用）"""
    await manager.send_to_user(user_id, {
        "type": body.get("type", "info"),
        "message": body.get("message", ""),
        "data": body.get("data")
    })
    return {"message": "通知已发送"}
