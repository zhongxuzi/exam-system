"""数据库迁移脚本：为已存在的表添加缺失字段"""
import logging
from sqlalchemy import text
from .database import engine

logger = logging.getLogger(__name__)


MIGRATIONS = [
    # users 表
    "ALTER TABLE users ADD COLUMN avatar VARCHAR(500)",
    "ALTER TABLE users ADD COLUMN bio TEXT",
    # questions 表
    "ALTER TABLE questions ADD COLUMN subject VARCHAR(100)",
    "ALTER TABLE questions ADD COLUMN view_count INT DEFAULT 0",
    "ALTER TABLE questions ADD COLUMN correct_count INT DEFAULT 0",
    "ALTER TABLE questions ADD COLUMN total_attempts INT DEFAULT 0",
    # exam_records 表
    "ALTER TABLE exam_records ADD COLUMN correctness JSON",
    "ALTER TABLE exam_records ADD COLUMN duration INT",
    "ALTER TABLE exam_records ADD COLUMN grade_comment TEXT",
    # plans 表
    "ALTER TABLE plans ADD COLUMN description TEXT",
    "ALTER TABLE plans ADD COLUMN progress INT DEFAULT 0",
    "ALTER TABLE plans ADD COLUMN start_date DATETIME",
    "ALTER TABLE plans ADD COLUMN end_date DATETIME",
    "ALTER TABLE plans ADD COLUMN updated_at DATETIME",
    "ALTER TABLE plans MODIFY schedule ENUM('daily','weekly','monthly') DEFAULT 'daily'",
    # comments 表
    "ALTER TABLE comments ADD COLUMN type VARCHAR(50) DEFAULT 'general'",
    # dev_logs 表 - module 枚举扩展为字符串
    "ALTER TABLE dev_logs MODIFY module VARCHAR(50)",
]


def run_migrations():
    """执行迁移，忽略已存在的字段错误"""
    with engine.begin() as conn:
        for sql in MIGRATIONS:
            try:
                conn.execute(text(sql))
                logger.info(f"[migration ok] {sql[:60]}...")
            except Exception as e:
                # 字段已存在或其他小问题，忽略
                msg = str(e)
                if "Duplicate column" in msg or "already exists" in msg.lower():
                    continue
                logger.info(f"[migration skip] {sql[:60]}... -> {msg[:100]}")
