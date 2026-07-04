from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Favorite, Question, User
from ..schemas import FavoriteCreate, FavoriteResponse
from ..auth import get_current_user

router = APIRouter(prefix="/favorites", tags=["收藏"])

@router.get("", response_model=List[FavoriteResponse])
async def get_favorites(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    favorites = db.query(Favorite).filter(Favorite.user_id == current_user.user_id).all()
    return favorites

@router.post("", response_model=FavoriteResponse)
async def add_favorite(
    favorite_data: FavoriteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 检查题目是否存在
    question = db.query(Question).filter(Question.question_id == favorite_data.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    # 检查是否已收藏
    existing = db.query(Favorite).filter(
        Favorite.user_id == current_user.user_id,
        Favorite.question_id == favorite_data.question_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="已收藏该题目")

    favorite = Favorite(
        user_id=current_user.user_id,
        question_id=favorite_data.question_id
    )
    db.add(favorite)
    db.commit()
    db.refresh(favorite)
    return favorite

@router.delete("/{favorite_id}")
async def remove_favorite(
    favorite_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    favorite = db.query(Favorite).filter(
        Favorite.favorite_id == favorite_id,
        Favorite.user_id == current_user.user_id
    ).first()
    if not favorite:
        raise HTTPException(status_code=404, detail="收藏不存在")

    db.delete(favorite)
    db.commit()
    return {"message": "取消收藏成功"}


@router.delete("/by-question/{question_id}")
async def remove_favorite_by_question(
    question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    favorite = db.query(Favorite).filter(
        Favorite.question_id == question_id,
        Favorite.user_id == current_user.user_id
    ).first()
    if not favorite:
        raise HTTPException(status_code=404, detail="收藏不存在")

    db.delete(favorite)
    db.commit()
    return {"message": "取消收藏成功"}