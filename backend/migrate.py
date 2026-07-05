"""数据库迁移脚本 - 添加缺失的表和字段"""
from sqlalchemy import text
from app.database import engine


def migrate():
    with engine.connect() as conn:
        # 1. 创建 study_plans 表
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS study_plans (
                plan_id VARCHAR(36) PRIMARY KEY,
                user_id VARCHAR(36) NOT NULL,
                title VARCHAR(200) NOT NULL,
                description TEXT,
                subject VARCHAR(100),
                tasks JSON,
                start_date DATE,
                end_date DATE,
                reminder_time VARCHAR(10),
                reminder_enabled BOOLEAN DEFAULT TRUE,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        """))
        print("study_plans table: OK")

        # 2. comments 表添加 is_read 字段
        try:
            conn.execute(text("ALTER TABLE comments ADD COLUMN is_read BOOLEAN DEFAULT FALSE"))
            print("comments.is_read: OK")
        except Exception as e:
            if "Duplicate column" in str(e):
                print("comments.is_read: already exists")
            else:
                print(f"comments.is_read: {e}")

        # 3. questions 表添加缺失字段
        for col, defn in [
            ("subject", "VARCHAR(100)"),
            ("knowledge_points", "JSON"),
            ("created_by", "VARCHAR(36)"),
            ("options", "JSON"),
        ]:
            try:
                conn.execute(text(f"ALTER TABLE questions ADD COLUMN {col} {defn}"))
                print(f"questions.{col}: OK")
            except Exception as e:
                if "Duplicate column" in str(e):
                    print(f"questions.{col}: already exists")
                else:
                    print(f"questions.{col}: {e}")

        # 4. users 表添加缺失字段
        for col, defn in [
            ("avatar", "VARCHAR(500)"),
            ("bio", "TEXT"),
            ("class_name", "VARCHAR(100)"),
        ]:
            try:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {col} {defn}"))
                print(f"users.{col}: OK")
            except Exception as e:
                if "Duplicate column" in str(e):
                    print(f"users.{col}: already exists")
                else:
                    print(f"users.{col}: {e}")

        # 5. exams 表添加缺失字段
        for col, defn in [
            ("exam_type", "VARCHAR(50) DEFAULT 'formal'"),
            ("tags", "JSON"),
        ]:
            try:
                conn.execute(text(f"ALTER TABLE exams ADD COLUMN {col} {defn}"))
                print(f"exams.{col}: OK")
            except Exception as e:
                if "Duplicate column" in str(e):
                    print(f"exams.{col}: already exists")
                else:
                    print(f"exams.{col}: {e}")

        # 6. exam_records 表添加缺失字段
        for col, defn in [
            ("started_at", "DATETIME"),
            ("submitted_at", "DATETIME"),
        ]:
            try:
                conn.execute(text(f"ALTER TABLE exam_records ADD COLUMN {col} {defn}"))
                print(f"exam_records.{col}: OK")
            except Exception as e:
                if "Duplicate column" in str(e):
                    print(f"exam_records.{col}: already exists")
                else:
                    print(f"exam_records.{col}: {e}")

        # 7. wrong_questions 表添加缺失字段
        for col, defn in [
            ("notes", "TEXT"),
            ("retry_count", "INT DEFAULT 0"),
            ("last_retry_at", "DATETIME"),
        ]:
            try:
                conn.execute(text(f"ALTER TABLE wrong_questions ADD COLUMN {col} {defn}"))
                print(f"wrong_questions.{col}: OK")
            except Exception as e:
                if "Duplicate column" in str(e):
                    print(f"wrong_questions.{col}: already exists")
                else:
                    print(f"wrong_questions.{col}: {e}")

        # 8. 创建 knowledge_points 表
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS knowledge_points (
                id VARCHAR(36) PRIMARY KEY,
                name VARCHAR(200) NOT NULL,
                subject VARCHAR(100),
                parent_id VARCHAR(36),
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """))
        print("knowledge_points table: OK")

        # 9. 创建 social_discussions 表
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS social_discussions (
                discussion_id VARCHAR(36) PRIMARY KEY,
                user_id VARCHAR(36) NOT NULL,
                title VARCHAR(300),
                content TEXT,
                tags JSON,
                likes INT DEFAULT 0,
                share_token VARCHAR(100),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        """))
        print("social_discussions table: OK")

        # 10. 创建 discussion_replies 表
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS discussion_replies (
                reply_id VARCHAR(36) PRIMARY KEY,
                discussion_id VARCHAR(36) NOT NULL,
                user_id VARCHAR(36) NOT NULL,
                content TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """))
        print("discussion_replies table: OK")

        # 11. 创建 dev_logs 表
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS dev_logs (
                log_id VARCHAR(36) PRIMARY KEY,
                user_id VARCHAR(36) NOT NULL,
                module VARCHAR(100),
                title VARCHAR(300),
                content TEXT,
                log_type VARCHAR(50),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """))
        print("dev_logs table: OK")

        conn.commit()
        print("\n=== Migration complete ===")


if __name__ == "__main__":
    migrate()
