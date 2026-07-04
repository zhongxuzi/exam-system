from sqlalchemy import Column, String, Integer, Text, DateTime, Enum, JSON, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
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
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # 关系
    questions = relationship("Question", back_populates="creator")
    favorites = relationship("Favorite", back_populates="user")
    wrong_questions = relationship("WrongQuestion", back_populates="user")

class Question(Base):
    __tablename__ = "questions"

    question_id = Column(String(36), primary_key=True, default=generate_uuid)
    type = Column(Enum('single_choice', 'multiple_choice', 'text', 'code'), nullable=False)
    content = Column(Text, nullable=False)
    options = Column(JSON)
    answer = Column(Text, nullable=False)
    analysis = Column(Text)
    knowledge_points = Column(JSON)
    tags = Column(JSON)
    difficulty = Column(Enum('easy', 'medium', 'hard'), default='medium')
    created_by = Column(String(36), ForeignKey('users.user_id'))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # 关系
    creator = relationship("User", back_populates="questions")
    favorites = relationship("Favorite", back_populates="question")

class Favorite(Base):
    __tablename__ = "favorites"

    favorite_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    question_id = Column(String(36), ForeignKey('questions.question_id'), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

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
    created_at = Column(DateTime, default=datetime.utcnow)

    # 关系
    user = relationship("User", back_populates="wrong_questions")
    question = relationship("Question")

class Exam(Base):
    __tablename__ = "exams"

    exam_id = Column(String(36), primary_key=True, default=generate_uuid)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    duration = Column(Integer)  # 分钟
    total_score = Column(Integer)
    question_ids = Column(JSON)  # 题目ID列表
    question_scores = Column(JSON)  # 题目分值
    status = Column(Enum('draft', 'published', 'archived'), default='draft')
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    created_by = Column(String(36), ForeignKey('users.user_id'))
    created_at = Column(DateTime, default=datetime.utcnow)

class ExamRecord(Base):
    __tablename__ = "exam_records"

    record_id = Column(String(36), primary_key=True, default=generate_uuid)
    exam_id = Column(String(36), ForeignKey('exams.exam_id'), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    answers = Column(JSON)
    score = Column(Integer)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    status = Column(Enum('in_progress', 'submitted', 'graded'), default='in_progress')
    created_at = Column(DateTime, default=datetime.utcnow)

class StudyPlan(Base):
    __tablename__ = "plans"

    plan_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    tasks = Column(JSON)
    schedule = Column(Enum('daily', 'weekly'), default='daily')
    created_at = Column(DateTime, default=datetime.utcnow)

class Comment(Base):
    __tablename__ = "comments"

    comment_id = Column(String(36), primary_key=True, default=generate_uuid)
    exam_id = Column(String(36))
    question_id = Column(String(36))
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    teacher_id = Column(String(36), ForeignKey('users.user_id'))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class DevLog(Base):
    __tablename__ = "dev_logs"

    log_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    module = Column(Enum('question', 'exam', 'favorite', 'wrong_question', 'plan', 'social', 'comment', 'analysis'))
    commit_id = Column(String(40))
    files = Column(JSON)
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

class AIGeneration(Base):
    __tablename__ = "ai_generations"

    generation_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    type = Column(Enum('question', 'analysis', 'exam', 'chat'))
    prompt = Column(Text)
    result = Column(JSON)
    model = Column(String(50))
    tokens_used = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

class AIConversation(Base):
    __tablename__ = "ai_conversations"

    conversation_id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    messages = Column(JSON)
    context = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Discussion(Base):
    __tablename__ = "discussions"

    discussion_id = Column(String(36), primary_key=True, default=generate_uuid)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False, index=True)
    tags = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    author = relationship("User")
    replies = relationship("DiscussionReply", back_populates="discussion", cascade="all, delete-orphan")


class DiscussionReply(Base):
    __tablename__ = "discussion_replies"

    reply_id = Column(String(36), primary_key=True, default=generate_uuid)
    discussion_id = Column(String(36), ForeignKey('discussions.discussion_id'), nullable=False, index=True)
    content = Column(Text, nullable=False)
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    discussion = relationship("Discussion", back_populates="replies")
    author = relationship("User")


class ShareLink(Base):
    __tablename__ = "share_links"

    share_id = Column(String(8), primary_key=True, default=lambda: str(uuid.uuid4())[:8])
    type = Column(String(50), nullable=False)
    target_id = Column(String(36), nullable=False)
    message = Column(Text, default="")
    user_id = Column(String(36), ForeignKey('users.user_id'), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    author = relationship("User")