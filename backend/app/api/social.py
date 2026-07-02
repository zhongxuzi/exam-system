from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime

from ..database import get_db
from ..models import User
from ..auth import get_current_user

router = APIRouter(prefix="/social", tags=["社交分享"])

# 使用内存存储讨论数据（生产环境应使用数据库）
discussions_db = []
share_links_db = []

class DiscussionCreate(BaseModel):
    title: str
    content: str
    tags: List[str] = []

class DiscussionResponse(BaseModel):
    id: str
    title: str
    content: str
    author: str
    author_id: str
    tags: List[str]
    replies: int
    created_at: str

class ShareLinkCreate(BaseModel):
    type: str  # exam, question, wrong_questions
    target_id: str
    message: Optional[str] = ""

class ReplyCreate(BaseModel):
    content: str

@router.get("/discussions", response_model=List[DiscussionResponse])
async def get_discussions(
    tag: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user)
):
    result = discussions_db
    if tag:
        result = [d for d in result if tag in d.get("tags", [])]
    return result[skip:skip+limit]

@router.post("/discussions", response_model=DiscussionResponse)
async def create_discussion(
    data: DiscussionCreate,
    current_user: User = Depends(get_current_user)
):
    import uuid
    discussion = {
        "id": str(uuid.uuid4()),
        "title": data.title,
        "content": data.content,
        "author": current_user.name,
        "author_id": current_user.user_id,
        "tags": data.tags,
        "replies": 0,
        "reply_list": [],
        "created_at": datetime.utcnow().isoformat()
    }
    discussions_db.append(discussion)
    return discussion

@router.get("/discussions/{discussion_id}")
async def get_discussion(
    discussion_id: str,
    current_user: User = Depends(get_current_user)
):
    for d in discussions_db:
        if d["id"] == discussion_id:
            return d
    raise HTTPException(status_code=404, detail="讨论不存在")

@router.post("/discussions/{discussion_id}/reply")
async def reply_discussion(
    discussion_id: str,
    data: ReplyCreate,
    current_user: User = Depends(get_current_user)
):
    for d in discussions_db:
        if d["id"] == discussion_id:
            reply = {
                "author": current_user.name,
                "author_id": current_user.user_id,
                "content": data.content,
                "created_at": datetime.utcnow().isoformat()
            }
            d.setdefault("reply_list", []).append(reply)
            d["replies"] += 1
            return reply
    raise HTTPException(status_code=404, detail="讨论不存在")

@router.post("/share")
async def create_share_link(
    data: ShareLinkCreate,
    current_user: User = Depends(get_current_user)
):
    import uuid
    share_id = str(uuid.uuid4())[:8]
    link = {
        "share_id": share_id,
        "type": data.type,
        "target_id": data.target_id,
        "message": data.message,
        "shared_by": current_user.name,
        "created_at": datetime.utcnow().isoformat()
    }
    share_links_db.append(link)
    return {"share_link": f"/share/{share_id}", "message": "分享链接已生成"}

@router.get("/share/{share_id}")
async def get_share(
    share_id: str,
    current_user: User = Depends(get_current_user)
):
    for link in share_links_db:
        if link["share_id"] == share_id:
            return link
    raise HTTPException(status_code=404, detail="分享链接不存在或已失效")