"""独立运行的种子数据初始化脚本 - 强制创建测试账号"""
from app.database import SessionLocal
from app.models import User, Question, Exam, StudyPlan
from app.auth import get_password_hash
from datetime import datetime, timedelta


def main():
    db = SessionLocal()
    try:
        # 创建/更新测试账号
        accounts = [
            {"email": "admin@example.com", "name": "系统管理员", "password": "admin123", "role": "admin", "bio": "系统管理员账号"},
            {"email": "teacher@example.com", "name": "张老师", "password": "teacher123", "role": "teacher", "class_name": "计算机科学", "bio": "资深教师"},
            {"email": "student@example.com", "name": "李同学", "password": "student123", "role": "student", "class_name": "计算机1班", "grade": "大二", "bio": "努力学习中"},
        ]

        teacher_user = None
        for acc in accounts:
            u = db.query(User).filter(User.email == acc["email"]).first()
            if u:
                u.password_hash = get_password_hash(acc["password"])
                u.role = acc["role"]
                print(f"[updated] {acc['email']}")
            else:
                u = User(
                    email=acc["email"],
                    name=acc["name"],
                    password_hash=get_password_hash(acc["password"]),
                    role=acc["role"],
                    class_name=acc.get("class_name"),
                    grade=acc.get("grade"),
                    bio=acc.get("bio"),
                )
                db.add(u)
                print(f"[created] {acc['email']}")
            if acc["role"] == "teacher":
                teacher_user = u
        db.commit()

        # 若无题目，创建示例题目
        if db.query(Question).count() == 0 and teacher_user:
            db.refresh(teacher_user)
            questions_data = [
                {
                    "type": "single_choice",
                    "content": "以下哪个是 Python 的关键字？",
                    "options": ["variable", "def", "func", "method"],
                    "answer": "B",
                    "analysis": "def 是 Python 中用于定义函数的关键字。",
                    "knowledge_points": ["Python基础", "函数"],
                    "tags": ["Python", "基础"],
                    "difficulty": "easy",
                    "subject": "编程",
                },
                {
                    "type": "single_choice",
                    "content": "HTTP 状态码 404 表示什么？",
                    "options": ["服务器错误", "请求成功", "资源未找到", "权限不足"],
                    "answer": "C",
                    "analysis": "404 表示服务器找不到请求的资源。",
                    "knowledge_points": ["HTTP协议", "网络基础"],
                    "tags": ["网络", "Web"],
                    "difficulty": "easy",
                    "subject": "计算机网络",
                },
                {
                    "type": "multiple_choice",
                    "content": "以下哪些是 JavaScript 的数据类型？",
                    "options": ["Number", "String", "Boolean", "Character"],
                    "answer": "A,B,C",
                    "analysis": "JavaScript 的基本数据类型包括 Number、String、Boolean。",
                    "knowledge_points": ["JavaScript", "数据类型"],
                    "tags": ["JavaScript", "前端"],
                    "difficulty": "medium",
                    "subject": "编程",
                },
                {
                    "type": "single_choice",
                    "content": "关系型数据库中，主键的作用是？",
                    "options": ["加密数据", "唯一标识记录", "存储图片", "记录时间"],
                    "answer": "B",
                    "analysis": "主键用于唯一标识表中的每一条记录。",
                    "knowledge_points": ["数据库", "SQL"],
                    "tags": ["数据库"],
                    "difficulty": "easy",
                    "subject": "数据库",
                },
                {
                    "type": "single_choice",
                    "content": "以下哪个排序算法的平均时间复杂度是 O(n log n)？",
                    "options": ["冒泡排序", "快速排序", "选择排序", "插入排序"],
                    "answer": "B",
                    "analysis": "快速排序的平均时间复杂度为 O(n log n)。",
                    "knowledge_points": ["算法", "排序"],
                    "tags": ["算法"],
                    "difficulty": "medium",
                    "subject": "算法",
                },
                {
                    "type": "single_choice",
                    "content": "React 中用于管理组件状态的 Hook 是？",
                    "options": ["useEffect", "useState", "useContext", "useMemo"],
                    "answer": "B",
                    "analysis": "useState 是 React 中用于在函数组件中管理状态的 Hook。",
                    "knowledge_points": ["React", "Hooks"],
                    "tags": ["React", "前端"],
                    "difficulty": "easy",
                    "subject": "编程",
                },
            ]
            questions = []
            for q_data in questions_data:
                q = Question(created_by=teacher_user.user_id, **q_data)
                db.add(q)
                questions.append(q)
            db.flush()

            # 创建示例考试
            exam = Exam(
                title="计算机基础综合测试",
                description="涵盖 Python、网络、数据库等基础知识",
                duration=60,
                total_score=100,
                question_ids=[q.question_id for q in questions[:5]],
                question_scores={q.question_id: 20 for q in questions[:5]},
                status="published",
                start_time=datetime.utcnow(),
                end_time=datetime.utcnow() + timedelta(days=30),
                created_by=teacher_user.user_id,
            )
            db.add(exam)
            db.commit()
            print("[created] 示例题目和考试")
        else:
            print("[skip] 题目已存在，不重复创建")

        print("\n✅ 测试账号已就绪：")
        print("  管理员：admin@example.com / admin123")
        print("  教师：teacher@example.com / teacher123")
        print("  学生：student@example.com / student123")
    finally:
        db.close()


if __name__ == "__main__":
    main()
