"""认证模块测试"""
from fastapi.testclient import TestClient
import pytest

from app.main import app
from app.database import Base, engine

client = TestClient(app)


class TestAuth:
    def test_register_validation(self):
        """测试注册验证"""
        response = client.post("/auth/register", json={
            "email": "invalid",
            "password": "123",
            "username": ""
        })
        assert response.status_code == 422

    def test_login_empty(self):
        """测试空登录"""
        response = client.post("/auth/login", json={})
        assert response.status_code == 422