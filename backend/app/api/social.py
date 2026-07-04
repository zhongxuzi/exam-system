from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional

from ..database import get_db
from ..models import Discussion, DiscussionReply, ShareLink, User
from ..schemas import DiscussionCreate, DiscussionResponse, DiscussionReplyResponse, ShareLinkCreate, ShareLinkResponse, ReplyCreate
from ..auth import get_current_user

router = APIRouter(prefix="/social", tags=["社交分享"])


@router.get("/discussions", response_model=List[DiscussionResponse])
async def get_discussions(
    tag: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Discussion)
    if tag:
        from sqlalchemy import cast, String
        query = query.filter(cast(Discussion.tags, String).like(f'%"{tag}"%'))
    discussions = query.order_by(Discussion.created_at.desc()).offset(skip).limit(limit).all()

    result = []
    for d in discussions:
        reply_count = db.query(DiscussionReply).filter(DiscussionReply.discussion_id == d.discussion_id).count()
        result.append(DiscussionResponse(
            discussion_id=d.discussion_id,
            title=d.title,
            content=d.content,
            author_name=d.author.name,
            author_id=d.user_id,
            tags=d.tags or [],
            reply_count=reply_count,
            created_at=d.created_at
        ))
    return result


@router.post("/discussions", response_model=DiscussionResponse)
async def create_discussion(
    data: DiscussionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    discussion = Discussion(
        title=data.title,
        content=data.content,
        user_id=current_user.user_id,
        tags=data.tags
    )
    db.add(discussion)
    db.commit()
    db.refresh(discussion)

    return DiscussionResponse(
        discussion_id=discussion.discussion_id,
        title=discussion.title,
        content=discussion.content,
        author_name=current_user.name,
        author_id=current_user.user_id,
        tags=discussion.tags or [],
        reply_count=0,
        created_at=discussion.created_at
    )


@router.get("/discussions/{discussion_id}", response_model=DiscussionResponse)
async def get_discussion_detail(
    discussion_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    discussion = db.query(Discussion).filter(Discussion.discussion_id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="讨论不存在")

    replies = db.query(DiscussionReply).filter(
        DiscussionReply.discussion_id == discussion_id
    ).order_by(DiscussionReply.created_at.asc()).all()

    reply_responses = [
        DiscussionReplyResponse(
            reply_id=r.reply_id,
            content=r.content,
            author_name=r.author.name,
            author_id=r.user_id,
            created_at=r.created_at
        )
        for r in replies
    ]

    return DiscussionResponse(
        discussion_id=discussion.discussion_id,
        title=discussion.title,
        content=discussion.content,
        author_name=discussion.author.name,
        author_id=discussion.user_id,
        tags=discussion.tags or [],
        reply_count=len(replies),
        replies=reply_responses,
        created_at=discussion.created_at
    )


@router.post("/discussions/{discussion_id}/reply", response_model=DiscussionReplyResponse)
async def reply_discussion(
    discussion_id: str,
    data: ReplyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    discussion = db.query(Discussion).filter(Discussion.discussion_id == discussion_id).first()
    if not discussion:
        raise HTTPException(status_code=404, detail="讨论不存在")

    reply = DiscussionReply(
        discussion_id=discussion_id,
        content=data.content,
        user_id=current_user.user_id
    )
    db.add(reply)
    db.commit()
    db.refresh(reply)

    return DiscussionReplyResponse(
        reply_id=reply.reply_id,
        content=reply.content,
        author_name=current_user.name,
        author_id=current_user.user_id,
        created_at=reply.created_at
    )


@router.post("/share")
async def create_share_link(
    data: ShareLinkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    link = ShareLink(
        type=data.type,
        target_id=data.target_id,
        message=data.message or "",
        user_id=current_user.user_id
    )
    db.add(link)
    db.commit()
    db.refresh(link)

    return {"share_link": f"/share/{link.share_id}", "message": "分享链接已生成"}


@router.get("/share/{share_id}", response_model=ShareLinkResponse)
async def get_share(
    share_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    link = db.query(ShareLink).filter(ShareLink.share_id == share_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="分享链接不存在或已失效")

    return ShareLinkResponse(
        share_id=link.share_id,
        type=link.type,
        target_id=link.target_id,
        message=link.message,
        shared_by=link.author.name,
        created_at=link.created_at
    )
