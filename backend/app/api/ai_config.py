"""AI 配置管理 API"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import Optional, Literal

from ..database import get_db
from ..models import AIConfig, User
from ..auth import get_current_user
from ..crypto import encrypt_key, decrypt_key, is_encrypted
from ..ai_service import AIClient

router = APIRouter(prefix="/ai-config", tags=["AI配置"])


class AIConfigCreate(BaseModel):
    provider: Literal['openai', 'deepseek', 'moonshot', 'zhipu', 'qwen', 'custom']
    name: str = Field(..., min_length=1, max_length=100)
    api_key: str = Field(..., min_length=1)
    api_base: Optional[str] = None
    model: str = Field(..., min_length=1, max_length=100)
    temperature: Optional[str] = '0.7'
    max_tokens: Optional[int] = 2000
    is_default: Optional[bool] = False


class AIConfigUpdate(BaseModel):
    name: Optional[str] = None
    api_key: Optional[str] = None
    api_base: Optional[str] = None
    model: Optional[str] = None
    temperature: Optional[str] = None
    max_tokens: Optional[int] = None
    is_default: Optional[bool] = None
    is_active: Optional[bool] = None


def _mask_key(key: str) -> str:
    """脱敏 API Key"""
    if not key or len(key) < 8:
        return "***"
    return key[:6] + "***" + key[-4:]


def _get_plain_key(stored: str) -> str:
    """从数据库取出明文 API Key"""
    if is_encrypted(stored):
        return decrypt_key(stored)
    return stored


def _serialize(c: AIConfig):
    """序列化配置（始终脱敏）"""
    return {
        "config_id": c.config_id,
        "provider": c.provider,
        "name": c.name,
        "api_base": c.api_base,
        "api_key": _mask_key(_get_plain_key(c.api_key)),
        "model": c.model,
        "temperature": c.temperature,
        "max_tokens": c.max_tokens,
        "is_default": bool(c.is_default),
        "is_active": bool(c.is_active),
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


def _store_key(plaintext: str) -> str:
    """将 API Key 加密后存入数据库"""
    return encrypt_key(plaintext)


@router.get("/")
async def list_configs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """列出当前用户的所有 AI 配置"""
    configs = db.query(AIConfig).filter(
        AIConfig.user_id == current_user.user_id
    ).order_by(AIConfig.is_default.desc(), AIConfig.created_at.desc()).all()
    return [_serialize(c) for c in configs]


@router.post("/")
async def create_config(
    data: AIConfigCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """创建 AI 配置"""
    # 若设为默认，先取消其他默认
    if data.is_default:
        db.query(AIConfig).filter(
            AIConfig.user_id == current_user.user_id
        ).update({"is_default": 0})

    # 如果是第一个配置，自动设为默认
    existing_count = db.query(AIConfig).filter(
        AIConfig.user_id == current_user.user_id
    ).count()

    config = AIConfig(
        user_id=current_user.user_id,
        provider=data.provider,
        name=data.name,
        api_key=_store_key(data.api_key),  # 加密存储
        api_base=data.api_base,
        model=data.model,
        temperature=data.temperature,
        max_tokens=data.max_tokens,
        is_default=1 if (data.is_default or existing_count == 0) else 0,
        is_active=1
    )
    db.add(config)
    db.commit()
    db.refresh(config)
    return _serialize(config)


@router.put("/{config_id}")
async def update_config(
    config_id: str,
    data: AIConfigUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """更新 AI 配置"""
    config = db.query(AIConfig).filter(
        AIConfig.config_id == config_id,
        AIConfig.user_id == current_user.user_id
    ).first()
    if not config:
        raise HTTPException(status_code=404, detail="配置不存在")

    if data.is_default:
        db.query(AIConfig).filter(
            AIConfig.user_id == current_user.user_id,
            AIConfig.config_id != config_id
        ).update({"is_default": 0})

    for field, value in data.dict(exclude_unset=True).items():
        if field in ('is_default', 'is_active'):
            setattr(config, field, 1 if value else 0)
        elif field == 'api_key':
            setattr(config, field, _store_key(value))  # 加密存储
        else:
            setattr(config, field, value)

    db.commit()
    db.refresh(config)
    return _serialize(config)


@router.delete("/{config_id}")
async def delete_config(
    config_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """删除 AI 配置"""
    config = db.query(AIConfig).filter(
        AIConfig.config_id == config_id,
        AIConfig.user_id == current_user.user_id
    ).first()
    if not config:
        raise HTTPException(status_code=404, detail="配置不存在")
    db.delete(config)
    db.commit()
    return {"message": "删除成功"}


@router.post("/{config_id}/test")
async def test_config(
    config_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """测试 AI 配置连通性"""
    config = db.query(AIConfig).filter(
        AIConfig.config_id == config_id,
        AIConfig.user_id == current_user.user_id
    ).first()
    if not config:
        raise HTTPException(status_code=404, detail="配置不存在")

    # 解密后使用
    client = AIClient(
        provider=config.provider,
        api_key=_get_plain_key(config.api_key),
        api_base=config.api_base,
        model=config.model
    )
    result = await client.test_connection()
    return result


@router.get("/providers")
async def list_providers():
    """获取支持的 AI 服务商列表"""
    return [
        {"id": "openai", "name": "OpenAI", "api_base": "https://api.openai.com/v1", "models": ["gpt-4o", "gpt-4o-mini", "gpt-3.5-turbo"]},
        {"id": "deepseek", "name": "DeepSeek", "api_base": "https://api.deepseek.com/v1", "models": ["deepseek-chat", "deepseek-coder"]},
        {"id": "moonshot", "name": "月之暗面 Kimi", "api_base": "https://api.moonshot.cn/v1", "models": ["moonshot-v1-8k", "moonshot-v1-32k", "moonshot-v1-128k"]},
        {"id": "zhipu", "name": "智谱 GLM", "api_base": "https://open.bigmodel.cn/api/paas/v4", "models": ["glm-4-flash", "glm-4-plus", "glm-4-air"]},
        {"id": "qwen", "name": "阿里通义千问", "api_base": "https://dashscope.aliyuncs.com/compatible-mode/v1", "models": ["qwen-turbo", "qwen-plus", "qwen-max"]},
        {"id": "custom", "name": "自定义（OpenAI兼容）", "api_base": "", "models": []},
    ]
