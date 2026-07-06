from sqlalchemy import Column, String, Integer, Text, DateTime, Enum, JSON, ForeignKey, Boolean, Float, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
import uuid

from .database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    user_id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum('student', 'teacher', 'admin', 'developer'), default='student')
    class_name = Column(String(100))
    grade = Column(String(50))
    avatar = Column(String(500))
    bio = Column(Text)
    is_active = Column(Boolean, default=True)
    token_version = Column(Integer, default=0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # 关系
    questions = relationship("Question", back_populates="creator")
    favorites = relationship("Favorite", back_populates="user")
    wrong_questions = relationship("WrongQuestion", back_populates="user")

class Question(Base):
    __tablename__ = "questions"

    question_id = Column(String(36), primary_key=True, default=generate_uuid)
    type = Column(Enum('single_choice', 'multiple_choice', 'fill_blank', 'text', 'code'), nullable=False, index=True)
    content = Column(Text, nullable=False)
    options = Column(JSON)
    answer = Column(Text, nullable=False)
    analysis = Column(Text)
    knowledge_points = Column(JSON)
    tags = Column(JSON)
    difficulty = Column(Enum('easy', 'medium', 'hard'), default='medium', index=True)
    subject = Column(String(100), index=True)
    view_count = Column(Integer, default=0)
    correct_count = Column(Integer, default=0)
    total_attempts = Column(Integer, default=0)
    created_by = Column(String(36), ForeignKey('users.user_id'), index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # 关系
    creator = relationship("User", back_populates="questions")
    favorites = relationship("Favorite", back_populates="question")

class Favorite(Base):
    __tablename__ = "favorites"
    __table_args__ = (UniqueConstraint('user_id', 'question_id', name='uq_user_question_favorite'),)

    favorite_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    question_id = Column(String(36), ForeignKey('questions.question_id'), nullable=False, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # 关系
    user = relationship("User", back_populates="favorites")
    question = relationship("Question", back_populates="favorites")

class WrongQuestion(Base):
    __tablename__ = "wrong_questions"

    wrong_question_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    question_id = Column(String(36), ForeignKey('questions.question_id'), nullable=False, index=True)
    exam_id = Column(String(36))
    user_answer = Column(Text)
    correct_answer = Column(Text)
    notes = Column(Text)
    retry_count = Column(Integer, default=0)
    last_retried_at = Column(DateTime)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    # 关系
    user = relationship("User", back_populates="wrong_questions")
    question = relationship("Question")

class Exam(Base):
    __tablename__ = "exams"

    exam_id = Column(String(36), primary_key=True, default=generate_uuid)
    title = Column(String(255), nullable=False)
    subject = Column(String(100), index=True)
    description = Column(Text)
    duration = Column(Integer)  # 分钟
    total_score = Column(Integer)
    question_ids = Column(JSON)
    question_scores = Column(JSON)
    status = Column(Enum('draft', 'published', 'archived'), default='draft', index=True)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    created_by = Column(String(36), ForeignKey('users.user_id'), index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class ExamRecord(Base):
    __tablename__ = "exam_records"

    record_id = Column(String(36), primary_key=True, default=generate_uuid)
    exam_id = Column(String(36), ForeignKey('exams.exam_id'), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    answers = Column(JSON)
    correctness = Column(JSON)  # 每题对错列表 {qid: bool}
    score = Column(Integer, default=0)
    duration = Column(Integer)  # 实际用时（秒）
    grade_comment = Column(Text)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    status = Column(Enum('in_progress', 'submitted', 'graded'), default='in_progress')
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class StudyPlan(Base):
    __tablename__ = "plans"

    plan_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    tasks = Column(JSON)
    schedule = Column(Enum('daily', 'weekly', 'monthly'), default='daily')
    progress = Column(Integer, default=0)
    start_date = Column(DateTime)
    end_date = Column(DateTime)
    reminder_time = Column(String(10))  # "09:00" 格式
    reminder_enabled = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

class Comment(Base):
    __tablename__ = "comments"

    comment_id = Column(String(36), primary_key=True, default=generate_uuid)
    exam_id = Column(String(36))
    question_id = Column(String(36))
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    teacher_id = Column(String(36), ForeignKey('users.user_id'))
    content = Column(Text, nullable=False)
    type = Column(String(50), default='general')
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class DevLog(Base):
    __tablename__ = "dev_logs"

    log_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    module = Column(String(50))  # 用字符串以扩展支持
    commit_id = Column(String(40))
    files = Column(JSON)
    description = Column(Text)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class AIGeneration(Base):
    __tablename__ = "ai_generations"

    generation_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    type = Column(Enum('question', 'analysis', 'exam', 'chat'))
    prompt = Column(Text)
    result = Column(JSON)
    model = Column(String(50))
    tokens_used = Column(Integer)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class AIConversation(Base):
    __tablename__ = "ai_conversations"

    conversation_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    messages = Column(JSON)
    context = Column(JSON)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class AIConfig(Base):
    """AI 服务配置（每个用户可以配置自己的 API Key）"""
    __tablename__ = "ai_configs"

    config_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    provider = Column(String(50), nullable=False)  # openai / deepseek / claude / custom
    name = Column(String(100), nullable=False)  # 配置名称（用户自定义）
    api_base = Column(String(500))  # API 基础 URL
    api_key = Column(String(500), nullable=False)  # API 密钥（加密存储）
    model = Column(String(100), nullable=False)  # 模型名称
    temperature = Column(String(10), default='0.7')
    max_tokens = Column(Integer, default=2000)
    is_default = Column(Integer, default=0)  # 是否为默认配置
    is_active = Column(Integer, default=1)  # 是否启用
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class Discussion(Base):
    __tablename__ = "discussions"

    discussion_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    tags = Column(JSON)
    likes = Column(Integer, default=0)
    liked_by = Column(JSON, default=list)
    replies = Column(Integer, default=0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class Share(Base):
    __tablename__ = "shares"

    share_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    type = Column(String(50))  # question / exam / note
    target_id = Column(String(36))
    share_link = Column(String(500))
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
