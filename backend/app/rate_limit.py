"""API 限流中间件"""
import time
from collections import defaultdict
from fastapi import Request, HTTPException


class RateLimiter:
    def __init__(self, requests_per_minute: int = 60):
        self.requests_per_minute = requests_per_minute
        self.requests: dict[str, list[float]] = defaultdict(list)

    def is_allowed(self, key: str) -> bool:
        now = time.time()
        window = 60  # 1 分钟窗口
        self.requests[key] = [t for t in self.requests[key] if now - t < window]
        if len(self.requests[key]) >= self.requests_per_minute:
            return False
        self.requests[key].append(now)
        return True


limiter = RateLimiter(requests_per_minute=120)
auth_limiter = RateLimiter(requests_per_minute=10)  # 登录注册限流更严格


async def rate_limit_middleware(request: Request, call_next):
    """限流中间件"""
    client_ip = request.client.host if request.client else "unknown"
    path = request.url.path

    # 认证接口更严格
    if "/auth/login" in path or "/auth/register" in path:
        if not auth_limiter.is_allowed(client_ip):
            raise HTTPException(status_code=429, detail="请求过于频繁，请稍后再试")
    else:
        if not limiter.is_allowed(client_ip):
            raise HTTPException(status_code=429, detail="请求过于频繁，请稍后再试")

    response = await call_next(request)
    return response
