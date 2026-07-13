"""班级/年级分组管理"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..models import User
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/groups", tags=["班级分组"])

class GroupResponse(BaseModel):
    class_name: str
    grade: Optional[str] = None
    student_count: int

@router.get("/classes")
async def get_classes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取所有班级列表及人数"""
    from sqlalchemy import func
    classes = db.query(
        User.class_name,
        User.grade,
        func.count(User.user_id).label('student_count')
    ).filter(
        User.class_name.isnot(None),
        User.class_name != ''
    ).group_by(User.class_name, User.grade).all()
    
    return [
        {
            "class_name": c.class_name,
            "grade": c.grade,
            "student_count": c.student_count
        }
        for c in classes
    ]

class ClassUpdateRequest(BaseModel):
    user_id: str
    class_name: str
    grade: Optional[str] = None

@router.put("/assign")
async def assign_class(
    req: ClassUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """分配学生到班级（教师/管理员）"""
    require_role(current_user, "admin", "teacher")
    
    student = db.query(User).filter(User.user_id == req.user_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="用户不存在")
    
    student.class_name = req.class_name
    student.grade = req.grade
    db.commit()
    return {"message": f"已将 {student.name or student.email} 分配到 {req.class_name}"}

@router.get("/students")
async def get_students_by_class(
    class_name: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """按班级获取学生列表"""
    query = db.query(User).filter(User.role == "student")
    if class_name:
        query = query.filter(User.class_name == class_name)
    students = query.order_by(User.class_name, User.name).all()
    return [
        {
            "user_id": s.user_id,
            "name": s.name,
            "email": s.email,
            "class_name": s.class_name,
            "grade": s.grade,
        }
        for s in students
    ]