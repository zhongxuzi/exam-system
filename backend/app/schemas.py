from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any, Literal
from datetime import datetime

# ==================== 通用响应 ====================
class MessageResponse(BaseModel):
    message: str

class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    size: int

# ==================== 用户 ====================
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=6)
    role: Optional[Literal["student", "teacher"]] = "student"
    class_name: Optional[str] = None
    grade: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=50)
    email: Optional[EmailStr] = None
    class_name: Optional[str] = None
    grade: Optional[str] = None
    avatar: Optional[str] = Field(None, max_length=500)
    bio: Optional[str] = Field(None, max_length=500)
    current_password: Optional[str] = None
    new_password: Optional[str] = None

class UserResponse(BaseModel):
    user_id: str
    name: str
    email: str
    role: str
    class_name: Optional[str] = None
    grade: Optional[str] = None
    avatar: Optional[str] = None
    bio: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# ==================== 题目 ====================
class QuestionCreate(BaseModel):
    type: Literal["single_choice", "multiple_choice", "fill_blank", "text", "code"]
    content: str
    options: Optional[List[str]] = None
    answer: str
    analysis: Optional[str] = None
    knowledge_points: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    subject: Optional[str] = None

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
    subject: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== 考试 ====================
class ExamCreate(BaseModel):
    title: str
    subject: Optional[str] = None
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
    subject: Optional[str] = None
    description: Optional[str] = None
    duration: int
    total_score: int
    question_count: int = 0
    status: str
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ExamSubmit(BaseModel):
    answers: Dict[str, Any]
    duration: Optional[int] = None  # 实际用时（秒）

class ExamRecordResponse(BaseModel):
    record_id: str
    exam_id: str
    user_id: str
    score: Optional[int] = None
    status: str
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ExamSubmitResponse(BaseModel):
    record_id: str
    score: int
    total_score: int
    correct_count: int
    wrong_count: int
    message: str

# ==================== 收藏 ====================
class FavoriteCreate(BaseModel):
    question_id: str

class FavoriteResponse(BaseModel):
    favorite_id: str
    question_id: str
    created_at: datetime
    question: Optional[QuestionResponse] = None

    class Config:
        from_attributes = True

# ==================== 错题 ====================
class WrongQuestionCreate(BaseModel):
    question_id: str
    exam_id: Optional[str] = None
    user_answer: Optional[str] = None
    correct_answer: Optional[str] = None

class WrongQuestionNoteUpdate(BaseModel):
    notes: str

class WrongQuestionResponse(BaseModel):
    wrong_question_id: str
    question_id: str
    exam_id: Optional[str] = None
    user_answer: Optional[str] = None
    correct_answer: Optional[str] = None
    notes: Optional[str] = None
    retry_count: int = 0
    created_at: datetime
    question: Optional[QuestionResponse] = None

    class Config:
        from_attributes = True

# ==================== 学习计划 ====================
class PlanCreate(BaseModel):
    title: str
    description: Optional[str] = None
    tasks: List[Dict[str, Any]] = []
    schedule: str = "daily"
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

class PlanUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    tasks: Optional[List[Dict[str, Any]]] = None
    schedule: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

class PlanResponse(BaseModel):
    plan_id: str
    title: str
    description: Optional[str] = None
    tasks: List[Dict[str, Any]] = []
    schedule: str
    progress: int = 0
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== 教师批注 ====================
class CommentCreate(BaseModel):
    exam_id: Optional[str] = None
    question_id: Optional[str] = None
    user_id: str
    content: str = Field(..., min_length=1, max_length=5000)
    type: Optional[str] = "general"

class CommentResponse(BaseModel):
    comment_id: str
    exam_id: Optional[str] = None
    question_id: Optional[str] = None
    user_id: str
    teacher_id: Optional[str] = None
    content: str
    type: Optional[str] = "general"
    is_read: Optional[bool] = False
    teacher_name: Optional[str] = None
    student_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== AI ====================
class AIGenerateQuestionsRequest(BaseModel):
    knowledge_point: Optional[str] = None
    topic: Optional[str] = None
    type: str = "single_choice"
    difficulty: str = "medium"
    count: int = Field(default=10, ge=1, le=50)
    save_to_bank: bool = False

class AIChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str

class AIChatResponse(BaseModel):
    conversation_id: str
    reply: str
    created_at: datetime

class AIAnalysisRequest(BaseModel):
    user_id: Optional[str] = None

class AIGenerateExamRequest(BaseModel):
    title: str
    knowledge_points: List[str]
    difficulty_distribution: Optional[Dict[str, float]] = None
    total_score: int = 100
    question_count: int = 20
    duration: int = 60

class AIGenerateAnalysisRequest(BaseModel):
    question_id: str

# ==================== 开发记录 ====================
class DevLogCreate(BaseModel):
    module: str
    commit_id: Optional[str] = None
    files: Optional[List[str]] = None
    description: Optional[str] = None
    title: Optional[str] = None
    content: Optional[str] = None
    type: Optional[str] = None

class DevLogResponse(BaseModel):
    log_id: str
    module: str
    commit_id: Optional[str] = None
    files: Optional[List[str]] = None
    description: str
    author: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== 讨论/社交 ====================
class DiscussionCreate(BaseModel):
    title: str
    content: str
    tags: Optional[List[str]] = None

class DiscussionResponse(BaseModel):
    discussion_id: str
    user_id: str
    author: Optional[str] = None
    title: str
    content: str
    tags: Optional[List[str]] = None
    likes: int = 0
    replies: int = 0
    created_at: datetime

    class Config:
        from_attributes = True

class ShareCreate(BaseModel):
    type: Optional[str] = "link"
    target_id: Optional[str] = None
    title: Optional[str] = None
    content: Optional[str] = None
    platform: Optional[str] = None

class ShareResponse(BaseModel):
    share_id: str
    share_link: str
    type: str
    target_id: str
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== 知识点 ====================
class KnowledgePointResponse(BaseModel):
    name: str
    subject: Optional[str] = None
    question_count: int = 0
    mastered: int = 0
    wrong: int = 0
    mastery_rate: float = 0.0
