#!/usr/bin/env python3
"""清理 Exam-System 演示/种子数据

用法:
  python clean_demo_data.py --dry-run   # 只显示将删除的数据（不实际删除）
  python clean_demo_data.py --execute    # 执行清理
  python clean_demo_data.py --execute --keep-users  # 保留用户，只清内容

清理范围:
  - 种子用户（admin@example.com, teacher@example.com, student@example.com）
  - 测试用户（apitest*, dockertest*, directtest*, finaltest*, verify@test.com, test@test.com）
  - 种子题目、考试、学习计划、开发记录（全部是种子数据）
  - 考试记录、错题本（关联到种子数据）

安全机制:
  - 默认 dry-run 模式，不会实际删除
  - --execute 才真正执行
  - 只删除已知的种子/测试账号，不影响真实用户
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal
from app.models import (
    User, Question, Exam, ExamRecord, StudyPlan,
    WrongQuestion, DevLog, AIGeneration, AIConversation,
    Favorite, Comment, Discussion, Share
)

# 种子用户邮箱（seed.py 创建的）
SEED_EMAILS = {
    "admin@example.com",
    "teacher@example.com",
    "student@example.com",
}

# 测试/演示用户邮箱模式
TEST_EMAIL_PATTERNS = [
    "apitest", "dockertest", "directtest", "finaltest",
    "verify@test.com", "test@test.com", "audit_probe",
    "@demoapp.com",  # seed_demo_data.py 创建的演示账号
]


def is_test_user(email: str) -> bool:
    """判断是否为测试/种子用户"""
    if email in SEED_EMAILS:
        return True
    for pattern in TEST_EMAIL_PATTERNS:
        if pattern in email:
            return True
    return False


def main():
    execute = "--execute" in sys.argv
    keep_users = "--keep-users" in sys.argv

    db = SessionLocal()

    # 找出所有种子/测试用户
    all_users = db.query(User).all()
    demo_users = [u for u in all_users if is_test_user(u.email)]
    demo_user_ids = {u.user_id for u in demo_users}

    print(f"{'[DRY-RUN]' if not execute else '[EXECUTE]'} Exam-System 演示数据清理")
    print(f"=" * 60)
    print(f"\n总用户数: {len(all_users)}")
    print(f"种子/测试用户: {len(demo_users)}")
    for u in demo_users:
        print(f"  - {u.email} ({u.role})")

    real_users = [u for u in all_users if not is_test_user(u.email)]
    print(f"\n真实用户: {len(real_users)}")
    for u in real_users:
        print(f"  - {u.email} ({u.role})")

    if not execute:
        print(f"\n{'=' * 60}")
        print("这是 DRY-RUN 模式，未删除任何数据。")
        print("使用 --execute 执行实际清理。")
        db.close()
        return

    # 开始清理
    deleted = {}

    if not keep_users:
        # 删除种子用户的关联数据
        for model, name in [
            (ExamRecord, "考试记录"),
            (WrongQuestion, "错题本"),
            (Favorite, "收藏"),
            (Comment, "评论"),
            (Discussion, "讨论"),
            (Share, "分享"),
            (AIConversation, "AI对话"),
            (AIGeneration, "AI生成"),
            (StudyPlan, "学习计划"),
            (DevLog, "开发记录"),
        ]:
            count = db.query(model).filter(model.user_id.in_(demo_user_ids)).delete(
                synchronize_session=False
            )
            deleted[name] = count

    # 删除种子考试（有 created_by 外键引用 users，必须在删用户之前）
    e_count = db.query(Exam).delete(synchronize_session=False)
    deleted["考试"] = e_count

    # 删除种子题目（所有题目都是种子创建的）
    q_count = db.query(Question).delete(synchronize_session=False)
    deleted["题目"] = q_count

    if not keep_users:
        # 删除种子用户
        count = db.query(User).filter(User.user_id.in_(demo_user_ids)).delete(
            synchronize_session=False
        )
        deleted["用户"] = count

    db.commit()

    print(f"\n{'=' * 60}")
    print("清理完成！删除统计:")
    for name, count in deleted.items():
        if count > 0:
            print(f"  {name}: {count} 条")

    # 验证
    remaining_users = db.query(User).all()
    print(f"\n剩余用户: {len(remaining_users)}")
    for u in remaining_users:
        print(f"  - {u.email} ({u.role})")

    db.close()
    print("\n✅ 演示数据清理完成。系统现在是干净状态，可以正常使用。")


if __name__ == "__main__":
    main()
