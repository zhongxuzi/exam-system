from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel, Field
from uuid import uuid4
from datetime import datetime

from ..database import get_db
from ..models import User, Discussion, Share
from ..schemas import DiscussionCreate, DiscussionResponse, ShareCreate, ShareResponse
from ..auth import get_current_user

router = APIRouter(prefix="/social", tags=["社交分享"])


class ReplyCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


def _to_discussion_response(d: Discussion, users: dict):
    author = users.get(d.user_id)
    return {
        "discussion_id": d.discussion_id,
        "user_id": d.user_id,
        "author": author.name if author else "匿名",
        "title": d.title,
        "content": d.content,
        "tags": d.tags or [],
        "likes": d.likes or 0,
        "replies": d.replies or 0,
        "created_at": d.created_at,
    }


@router.get("/discussions", response_model=List[DiscussionResponse])
async def get_discussions(
    tag: Optional[str] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Discussion)
    if keyword:
        query = query.filter(Discussion.title.contains(keyword))
    discussions = query.order_by(Discussion.created_at.desc()).offset(skip).limit(limit).all()

    if tag:
        discussions = [d for d in discussions if d.tags and tag in d.tags]

    uids = list({d.user_id for d in discussions})
    users = {u.user_id: u for u in db.query(User).filter(User.user_id.in_(uids)).all()} if uids else {}
    return [_to_discussion_response(d, users) for d in discussions]


@router.post("/discussions", response_model=DiscussionResponse)
async def create_discussion(
    data: DiscussionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    d = Discussion(
        user_id=current_user.user_id,
        title=data.title,
        content=data.content,
        tags=data.tags or [],
    )
    db.add(d)
    db.commit()
    db.refresh(d)
    try:
        from ..websocket_manager import manager
        await manager.send_to_user(current_user.user_id, {
            "type": "post_created",
            "data": {"post_id": d.discussion_id, "title": d.title[:50]}
        })
    except Exception:
        pass
    return _to_discussion_response(d, {current_user.user_id: current_user})


@router.get("/discussions/{discussion_id}", response_model=DiscussionResponse)
async def get_discussion(
    discussion_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    d = db.query(Discussion).filter(Discussion.discussion_id == discussion_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="讨论不存在")
    author = db.query(User).filter(User.user_id == d.user_id).first()
    return _to_discussion_response(d, {d.user_id: author} if author else {})


@router.post("/discussions/{discussion_id}/like")
async def like_discussion(
    discussion_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    discussion = db.query(Discussion).filter(Discussion.discussion_id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="讨论不存在")
    if not discussion.liked_by:
        discussion.liked_by = []
    if current_user.user_id in discussion.liked_by:
        raise HTTPException(status_code=400, detail="已经点过赞了")
    discussion.liked_by.append(current_user.user_id)
    discussion.likes = len(discussion.liked_by)
    db.commit()
    return {"likes": discussion.likes}


@router.delete("/discussions/{discussion_id}")
async def delete_discussion(
    discussion_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    d = db.query(Discussion).filter(Discussion.discussion_id == discussion_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="讨论不存在")
    if d.user_id != current_user.user_id and current_user.role not in ("admin",):
        raise HTTPException(status_code=403, detail="无权限删除")
    db.delete(d)
    db.commit()
    return {"message": "删除成功"}


@router.post("/share", response_model=ShareResponse)
async def create_share(
    data: ShareCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    share = Share(
        user_id=current_user.user_id,
        type=data.type,
        target_id=data.target_id,
    )
    db.add(share)
    db.commit()
    db.refresh(share)
    share.share_link = f"/share/{share.share_id}"
    db.commit()
    return share


@router.get("/share/{share_id}/qr")
async def get_share_qrcode(
    share_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """生成分享链接的二维码"""
    share = db.query(Share).filter(Share.share_id == share_id).first()
    if not share:
        raise HTTPException(status_code=404, detail="分享不存在")

    import qrcode
    from io import BytesIO
    from fastapi.responses import Response

    share_url = f"{settings.FRONTEND_URL}{share.share_link}"
    qr = qrcode.QRCode(box_size=10, border=2)
    qr.add_data(share_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#667eea", back_color="white")

    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    return Response(
        content=buf.getvalue(),
        media_type="image/png",
        headers={"Content-Disposition": f"inline; filename=qr_{share_id}.png"}
    )


@router.get("/share/{share_id}")
async def get_share(
    share_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    share = db.query(Share).filter(Share.share_id == share_id).first()
    if not share:
        raise HTTPException(status_code=404, detail="分享链接不存在或已失效")
    return share


@router.get("/discussions/{discussion_id}/replies")
async def get_replies(
    discussion_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取讨论回复列表"""
    discussion = db.query(Discussion).filter(Discussion.discussion_id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="讨论不存在")
    replies = discussion.replies if isinstance(discussion.replies, list) else []
    return replies


@router.post("/discussions/{discussion_id}/replies")
async def add_reply(
    discussion_id: str,
    body: ReplyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """添加讨论回复"""
    from ..models import Discussion
    discussion = db.query(Discussion).filter(Discussion.discussion_id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="讨论不存在")
    replies = discussion.replies or []
    reply = {
        "reply_id": str(uuid4()),
        "user_id": current_user.user_id,
        "author": current_user.name,
        "content": body.content,
        "created_at": datetime.now().isoformat()
    }
    replies.append(reply)
    discussion.replies = replies
    db.commit()
    try:
        from ..websocket_manager import manager
        # 通知帖子作者
        post_author_id = discussion.user_id
        if post_author_id and post_author_id != current_user.user_id:
            await manager.send_to_user(post_author_id, {
                "type": "new_reply",
                "data": {"post_id": discussion_id, "reply_id": reply["reply_id"], "author_name": current_user.name or "匿名"}
            })
        # 通知当前用户（同步更新）
        await manager.send_to_user(current_user.user_id, {
            "type": "reply_created",
            "data": {"post_id": discussion_id}
        })
    except Exception:
        pass
    return reply


@router.get("/discussions/{discussion_id}/detail")
async def get_discussion_detail(
    discussion_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取讨论详情（含回复）"""
    from ..models import Discussion
    discussion = db.query(Discussion).filter(Discussion.discussion_id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="讨论不存在")
    return {
        "discussion_id": discussion.discussion_id,
        "title": discussion.title,
        "content": discussion.content,
        "author": discussion.author,
        "tags": discussion.tags,
        "likes": discussion.likes,
        "replies": discussion.replies or [],
        "created_at": str(discussion.created_at)
    }


@router.post("/share/generate")
async def generate_share_link(
    body: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """生成分享链接"""
    share_type = body.get("type", "question")
    target_id = body.get("target_id", "")
    share_id = str(uuid4())[:8]
    return {
        "share_id": share_id,
        "type": share_type,
        "target_id": target_id,
        "url": f"/share/{share_id}",
        "created_by": current_user.user_id
    }
