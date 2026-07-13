"""认证模块测试"""
from fastapi.testclient import TestClient
import pytest
import os

# 测试环境：使用 SQLite 内存数据库，避免依赖 MySQL
os.environ.setdefault("DATABASE_URL", "sqlite:///./test.db")
os.environ.setdefault("SECRET_KEY", "ci-test-secret-key-only-for-testing-abc123")
os.environ.setdefault("DEBUG", "true")
os.environ.setdefault("REDIS_URL", "")
os.environ.setdefault("DISABLE_RATE_LIMIT", "true")

# 必须在导入 app 前设置环境变量
from app.main import app
from app.database import SessionLocal, engine, Base
from app.models import User
from app.auth import get_password_hash


# 创建测试表
Base.metadata.create_all(bind=engine)

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_db():
    """每个测试前清理数据"""
    db = SessionLocal()
    try:
        db.query(User).delete()
        db.commit()
    finally:
        db.close()
    yield
    # 测试后清理
    db = SessionLocal()
    try:
        db.query(User).delete()
        db.commit()
    finally:
        db.close()


class TestAuth:
    def test_register_validation(self):
        """测试注册验证 - 无效邮箱"""
        response = client.post("/auth/register", json={
            "email": "invalid-email",
            "password": "123",
            "name": ""
        })
        assert response.status_code == 422

    def test_login_empty(self):
        """测试空登录"""
        response = client.post("/auth/login", json={})
        assert response.status_code == 422

    def test_register_success(self):
        """测试注册成功"""
        response = client.post("/auth/register", json={
            "email": "test@example.com",
            "password": "test123456",
            "name": "测试用户"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["user"]["email"] == "test@example.com"

    def test_register_duplicate_email(self):
        """测试重复邮箱注册"""
        # 先注册一个用户
        client.post("/auth/register", json={
            "email": "duplicate@example.com",
            "password": "test123456",
            "name": "用户A"
        })
        # 再次注册同一邮箱
        response = client.post("/auth/register", json={
            "email": "duplicate@example.com",
            "password": "test123456",
            "name": "用户B"
        })
        assert response.status_code == 400
        assert "已被注册" in response.json()["detail"]

    def test_login_success(self):
        """测试登录成功"""
        # 先注册
        client.post("/auth/register", json={
            "email": "login@example.com",
            "password": "test123456",
            "name": "登录测试"
        })
        # 再登录
        response = client.post("/auth/login", json={
            "email": "login@example.com",
            "password": "test123456"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == "login@example.com"

    def test_login_wrong_password(self):
        """测试错误密码登录"""
        client.post("/auth/register", json={
            "email": "wrongpwd@example.com",
            "password": "correct123",
            "name": "密码测试"
        })
        response = client.post("/auth/login", json={
            "email": "wrongpwd@example.com",
            "password": "wrong456"
        })
        assert response.status_code == 401

    def test_get_profile(self):
        """测试获取用户信息"""
        # 注册并登录
        client.post("/auth/register", json={
            "email": "profile@example.com",
            "password": "test123456",
            "name": "个人信息测试"
        })
        login_resp = client.post("/auth/login", json={
            "email": "profile@example.com",
            "password": "test123456"
        })
        token = login_resp.json()["access_token"]

        # 获取个人信息
        response = client.get("/auth/me", headers={
            "Authorization": f"Bearer {token}"
        })
        assert response.status_code == 200
        assert response.json()["email"] == "profile@example.com"


# 清理测试数据库
def teardown_module(module):
    """测试模块结束时清理"""
    import os
    import time
    test_db = "test.db"
    if os.path.exists(test_db):
        try:
            os.remove(test_db)
        except PermissionError:
            # Windows 上可能文件仍在占用，等待后重试
            time.sleep(0.5)
            try:
                os.remove(test_db)
            except PermissionError:
                pass