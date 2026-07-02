from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import engine, Base
from .api import auth, questions, favorites, wrong_questions, exams, plans, ai, stats, comments, knowledge_points, social, dev_logs

# 创建数据库表
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="在线考试题库系统 API",
    description="一个支持多端同步的智能在线考试平台",
    version="1.0.0"
)

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth.router)
app.include_router(questions.router)
app.include_router(favorites.router)
app.include_router(wrong_questions.router)
app.include_router(exams.router)
app.include_router(plans.router)
app.include_router(ai.router)
app.include_router(stats.router)
app.include_router(comments.router)
app.include_router(knowledge_points.router)
app.include_router(social.router)
app.include_router(dev_logs.router)

@app.get("/")
async def root():
    return {
        "message": "在线考试题库系统 API",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy"}