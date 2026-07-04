from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

# 用户相关
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "student"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    user_id: str
    name: str
    email: str
    role: str
    class_name: Optional[str] = None
    grade: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    current_password: Optional[str] = None
    new_password: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# 题目相关
class QuestionCreate(BaseModel):
    type: str
    content: str
    options: Optional[List[str]] = None
    answer: str
    analysis: Optional[str] = None
    knowledge_points: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    difficulty: str = "medium"

class QuestionResponse(BaseModel):
    question_id: str
    type: str
    content: str
    options: Optional[List[str]] = None
    answer: str
    analysis: Optional[str] = None
    knowledge_points: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    difficulty: str
    created_by: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# 考试相关
class ExamCreate(BaseModel):
    title: str
    description: Optional[str] = None
    duration: int
    total_score: int
    question_ids: List[str]
    question_scores: Dict[str, int]
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None

class ExamResponse(BaseModel):
    exam_id: str
    title: str
    description: Optional[str] = None
    duration: int
    total_score: int
    status: str
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ExamSubmit(BaseModel):
    answers: Dict[str, Any]

# 收藏相关
class FavoriteCreate(BaseModel):
    question_id: str

class FavoriteResponse(BaseModel):
    favorite_id: str
    question_id: str
    created_at: datetime

    class Config:
        from_attributes = True

# 错题相关
class WrongQuestionResponse(BaseModel):
    wrong_question_id: str
    question_id: str
    exam_id: Optional[str] = None
    user_answer: Optional[str] = None
    correct_answer: Optional[str] = None
    notes: Optional[str] = None
    retry_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True

# 学习计划相关
class PlanCreate(BaseModel):
    title: str
    tasks: List[Dict[str, Any]]
    schedule: str = "daily"

class PlanResponse(BaseModel):
    plan_id: str
    title: str
    tasks: List[Dict[str, Any]]
    schedule: str
    created_at: datetime

    class Config:
        from_attributes = True

# 批注相关
class CommentCreate(BaseModel):
    exam_id: Optional[str] = None
    question_id: Optional[str] = None
    user_id: str
    content: str

class CommentResponse(BaseModel):
    comment_id: str
    exam_id: Optional[str] = None
    question_id: Optional[str] = None
    user_id: str
    teacher_id: Optional[str] = None
    content: str
    created_at: datetime

    class Config:
        from_attributes = True

# AI 相关
class AIGenerateQuestionsRequest(BaseModel):
    knowledge_point: str
    type: str = "single_choice"
    difficulty: str = "medium"
    count: int = 10

class AIChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str

class AIAnalysisRequest(BaseModel):
    user_id: Optional[str] = None

class AIGenerateExamRequest(BaseModel):
    knowledge_points: List[str]
    difficulty_distribution: Optional[Dict[str, float]] = None
    total_score: int = 100
    question_count: int = 20

# 开发记录
class DevLogCreate(BaseModel):
    module: str
    commit_id: Optional[str] = None
    files: Optional[List[str]] = None
    description: str

class DevLogResponse(BaseModel):
    log_id: str
    module: str
    commit_id: Optional[str] = None
    files: Optional[List[str]] = None
    description: str
    created_at: datetime

    class Config:
        from_attributes = True


# 社交讨论相关
class DiscussionCreate(BaseModel):
    title: str
    content: str
    tags: List[str] = []

class ReplyCreate(BaseModel):
    content: str

class DiscussionReplyResponse(BaseModel):
    reply_id: str
    content: str
    author_name: str
    author_id: str
    created_at: datetime

    class Config:
        from_attributes = True

class DiscussionResponse(BaseModel):
    discussion_id: str
    title: str
    content: str
    author_name: str
    author_id: str
    tags: Optional[List[str]] = None
    reply_count: int = 0
    replies: Optional[List[DiscussionReplyResponse]] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ShareLinkCreate(BaseModel):
    type: str
    target_id: str
    message: Optional[str] = ""

class ShareLinkResponse(BaseModel):
    share_id: str
    type: str
    target_id: str
    message: Optional[str] = ""
    shared_by: str
    created_at: datetime

    class Config:
        from_attributes = True