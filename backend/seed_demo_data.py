#!/usr/bin/env python3
"""Exam-System 演示数据种子脚本

功能:
  创建一套完整的演示数据（用户/题目/考试），用于产品演示和功能测试。
  所有演示数据通过邮箱前缀 "demo_" 标记，可通过 clean_demo_data.py 一键清除。

用法:
  python seed_demo_data.py           # 创建演示数据
  python seed_demo_data.py --force   # 强制重建（先清理旧演示数据再创建）

演示账号:
  demo_admin@demoapp.com   / Demo@12345  (管理员)
  demo_teacher@demoapp.com / Demo@12345  (教师)
  demo_student@demoapp.com / Demo@12345  (学生)

清理方式:
  python clean_demo_data.py --execute
"""
import sys
import os
import uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine, Base
from app.models import User, Question, Exam
from app.auth import get_password_hash

DEMO_EMAILS = {
    "demo_admin@demoapp.com": ("演示管理员", "admin"),
    "demo_teacher@demoapp.com": ("演示教师", "teacher"),
    "demo_student@demoapp.com": ("演示学生", "student"),
}
DEMO_PASSWORD = "Demo@12345"

DEMO_QUESTIONS = [
    {"content": "以下哪个不是 Python 的数据类型？", "options": ["list", "tuple", "array", "dict"], "answer": "C", "subject": "Python基础", "difficulty": "easy", "analysis": "Python 没有内置 array 类型，列表用 list 表示。"},
    {"content": "HTTP 状态码 404 表示什么？", "options": ["服务器错误", "页面未找到", "请求成功", "重定向"], "answer": "B", "subject": "计算机网络", "difficulty": "easy", "analysis": "404 Not Found 表示请求的资源不存在。"},
    {"content": "SQL 中用于查询数据的关键字是？", "options": ["GET", "SELECT", "QUERY", "FIND"], "answer": "B", "subject": "数据库", "difficulty": "easy", "analysis": "SELECT 是 SQL 中最基础的查询语句。"},
    {"content": "以下哪种排序算法的平均时间复杂度为 O(n log n)？", "options": ["冒泡排序", "选择排序", "快速排序", "插入排序"], "answer": "C", "subject": "数据结构", "difficulty": "medium", "analysis": "快速排序平均时间复杂度为 O(n log n)，冒泡/选择/插入均为 O(n²)。"},
    {"content": "TCP 三次握手的正确顺序是？", "options": ["SYN→ACK→SYN", "SYN→SYN-ACK→ACK", "ACK→SYN→ACK", "SYN→ACK→FIN"], "answer": "B", "subject": "计算机网络", "difficulty": "medium", "analysis": "TCP 三次握手: 客户端 SYN → 服务端 SYN-ACK → 客户端 ACK。"},
    {"content": "Git 中用于创建分支的命令是？", "options": ["git branch <name>", "git create <name>", "git new <name>", "git checkout -b <name>"], "answer": "A", "subject": "开发工具", "difficulty": "easy", "analysis": "git branch 创建分支，git checkout -b 创建并切换。"},
    {"content": "以下哪个不是 JavaScript 的原始数据类型？", "options": ["string", "boolean", "object", "symbol"], "answer": "C", "subject": "前端开发", "difficulty": "medium", "analysis": "object 是引用类型，不是原始数据类型。"},
    {"content": "Docker 镜像的分层存储机制称为？", "options": ["UnionFS", "OverlayFS", "AUFS", "以上都是"], "answer": "D", "subject": "DevOps", "difficulty": "hard", "analysis": "Docker 支持多种联合文件系统实现分层存储。"},
    {"content": "RESTful API 中，PUT 方法通常用于？", "options": ["创建资源", "更新整个资源", "部分更新", "删除资源"], "answer": "B", "subject": "API设计", "difficulty": "medium", "analysis": "PUT 用于整体替换/更新资源，PATCH 用于部分更新。"},
    {"content": "以下哪种设计模式属于创建型模式？", "options": ["观察者模式", "工厂模式", "策略模式", "适配器模式"], "answer": "B", "subject": "设计模式", "difficulty": "medium", "analysis": "工厂模式是创建型模式，其余为结构型/行为型模式。"},
]

DEMO_EXAMS = [
    {"title": "演示考试 - 基础综合", "description": "包含 Python、网络、数据库等基础知识的演示考试", "duration": 30, "total_score": 100, "question_count": 5},
    {"title": "演示考试 - 进阶挑战", "description": "涵盖算法、设计模式、DevOps 等进阶内容", "duration": 45, "total_score": 100, "question_count": 5},
]


def main():
    force = "--force" in sys.argv

    # 确保表存在
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    # 检查是否已有演示数据
    existing = db.query(User).filter(User.email.like("demo_%@demoapp.com")).count()
    if existing > 0:
        if not force:
            print(f"已存在 {existing} 个演示用户。使用 --force 重建。")
            db.close()
            return
        else:
            print("清理旧演示数据...")
            from clean_demo_data import is_test_user
            all_users = db.query(User).all()
            demo_ids = {u.user_id for u in all_users if u.email.endswith("@demoapp.com")}
            for model in [Exam, Question]:
                db.query(model).delete(synchronize_session=False)
            db.query(User).filter(User.user_id.in_(demo_ids)).delete(synchronize_session=False)
            db.commit()
            print("旧演示数据已清理。")

    print("创建演示数据...")
    created = {}

    # 创建演示用户
    users = {}
    for email, (name, role) in DEMO_EMAILS.items():
        user = User(
            user_id=str(uuid.uuid4()),
            email=email,
            name=name,
            password_hash=get_password_hash(DEMO_PASSWORD),
            role=role,
            is_active=True,
        )
        db.add(user)
        users[email] = user
        created[email] = f"用户({role})"
    db.flush()

    # 创建演示题目
    questions = []
    for q_data in DEMO_QUESTIONS:
        q = Question(
            question_id=str(uuid.uuid4()),
            type="single_choice",
            content=q_data["content"],
            options=q_data["options"],
            answer=q_data["answer"],
            subject=q_data["subject"],
            difficulty=q_data["difficulty"],
            analysis=q_data["analysis"],
            created_by=users["demo_teacher@demoapp.com"].user_id,
        )
        db.add(q)
        questions.append(q)
    db.flush()
    created["题目"] = f"{len(DEMO_QUESTIONS)} 道"

    # 创建演示考试
    teacher = users["demo_teacher@demoapp.com"]
    for e_data in DEMO_EXAMS:
        exam = Exam(
            exam_id=str(uuid.uuid4()),
            title=e_data["title"],
            description=e_data["description"],
            duration=e_data["duration"],
            total_score=e_data["total_score"],
            question_ids=[q.question_id for q in questions[:e_data["question_count"]]],
            status="published",
            created_by=teacher.user_id,
        )
        db.add(exam)
    created["考试"] = f"{len(DEMO_EXAMS)} 场"

    db.commit()
    db.close()

    print(f"\n{'=' * 60}")
    print("演示数据创建完成！")
    for item, detail in created.items():
        print(f"  {item}: {detail}")

    print(f"\n演示账号（密码统一: {DEMO_PASSWORD}）:")
    for email, (name, role) in DEMO_EMAILS.items():
        print(f"  {email}  ({name} / {role})")

    print(f"\n清理方式: python clean_demo_data.py --execute")
    print(f"  （clean_demo_data.py 已识别所有 @demoapp.com 邮箱为演示数据）")


if __name__ == "__main__":
    main()
