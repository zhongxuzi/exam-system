from fastapi import APIRouter, Depends, HTTPException, status, Response, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Literal

from ..database import get_db
from ..models import User
from ..schemas import UserCreate, UserLogin, UserResponse, TokenResponse, UserUpdate, MessageResponse
from .. import schemas
from ..auth import verify_password, get_password_hash, create_access_token, create_refresh_token, get_current_user


class RoleUpdate(BaseModel):
    role: Literal["student", "teacher", "admin"]

router = APIRouter(prefix="/auth", tags=["认证"])

# 允许注册的角色白名单（教师账号由管理员创建，禁止自注册）
ALLOWED_REGISTER_ROLES = {"student"}


def _set_refresh_cookie(response: Response, refresh_token: str):
    """设置 HttpOnly Refresh Token Cookie"""
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=7 * 24 * 3600,  # 7 天
        path="/auth/refresh",
    )


@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """用户注册（注册后自动登录返回 token）"""
    # 检查邮箱是否已存在
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="该邮箱已被注册"
        )

    # 角色校验
    role = user_data.role or "student"
    if role not in ALLOWED_REGISTER_ROLES:
        role = "student"

    # 创建用户
    user = User(
        name=user_data.name,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        role=role,
        class_name=user_data.class_name,
        grade=user_data.grade,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # 自动登录
    access_token = create_access_token(data={"sub": user.user_id})
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@router.post("/login", response_model=TokenResponse)
async def login(login_data: UserLogin, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="邮箱或密码错误"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="用户已被禁用"
        )

    access_token = create_access_token(data={"sub": user.user_id})
    refresh_token = create_refresh_token(data={"sub": user.user_id})
    _set_refresh_cookie(response, refresh_token)
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@router.post("/refresh")
async def refresh_token(request: Request, response: Response, db: Session = Depends(get_db)):
    """通过 HttpOnly Cookie 刷新 token"""
    from jose import JWTError, jwt
    from ..config import settings

    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="未提供刷新令牌"
        )

    try:
        payload = jwt.decode(refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="无效的刷新令牌")
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="无效的刷新令牌")
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="刷新令牌已过期或无效"
        )

    user = db.query(User).filter(User.user_id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="用户不存在或已被禁用")

    new_access_token = create_access_token(data={"sub": user.user_id})
    new_refresh_token = create_refresh_token(data={"sub": user.user_id})
    _set_refresh_cookie(response, new_refresh_token)
    return {"access_token": new_access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/profile", response_model=UserResponse)
async def update_profile(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """更新个人资料（支持修改基础信息和密码）"""
    if payload.name is not None:
        current_user.name = payload.name
    if payload.class_name is not None:
        current_user.class_name = payload.class_name
    if payload.grade is not None:
        current_user.grade = payload.grade
    if payload.avatar is not None:
        current_user.avatar = payload.avatar
    if payload.bio is not None:
        current_user.bio = payload.bio
    if payload.email and payload.email != current_user.email:
        existing = db.query(User).filter(
            User.email == payload.email,
            User.user_id != current_user.user_id
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该邮箱已被使用"
            )
        current_user.email = payload.email

    if payload.new_password:
        if not payload.current_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="请输入当前密码"
            )
        if not verify_password(payload.current_password, current_user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="当前密码错误"
            )
        if len(payload.new_password) < 6:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="新密码长度不能少于 6 位"
            )
        current_user.password_hash = get_password_hash(payload.new_password)

    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/users")
async def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """管理员获取用户列表"""
    if current_user.role not in ['admin', 'developer']:
        raise HTTPException(status_code=403, detail="权限不足")
    users = db.query(User).all()
    return [schemas.UserResponse(
        user_id=u.user_id, name=u.name, email=u.email, role=u.role,
        class_name=u.class_name, grade=u.grade, avatar=u.avatar, bio=u.bio,
        is_active=u.is_active, created_at=u.created_at
    ) for u in users]


@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    body: RoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """管理员修改用户角色"""
    if current_user.role != 'admin':
        raise HTTPException(status_code=403, detail="仅管理员可操作")
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    new_role = body.role
    if new_role not in ["student", "teacher", "admin", "developer"]:
        raise HTTPException(status_code=400, detail="无效角色")
    user.role = new_role
    db.commit()
    return {"message": "角色已更新", "role": new_role}


@router.put("/users/{user_id}/status")
async def toggle_user_status(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """管理员启用/禁用用户"""
    if current_user.role != 'admin':
        raise HTTPException(status_code=403, detail="仅管理员可操作")
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    user.is_active = not user.is_active
    db.commit()
    return {"message": "状态已更新", "is_active": user.is_active}


@router.get("/students")
async def list_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """教师/管理员获取学生列表"""
    if current_user.role not in ['teacher', 'admin', 'developer']:
        raise HTTPException(status_code=403, detail="权限不足")
    students = db.query(User).filter(User.role == 'student').all()
    return [{"user_id": s.user_id, "name": s.name, "email": s.email,
             "class_name": s.class_name, "grade": s.grade} for s in students]
