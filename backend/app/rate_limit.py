"""API 限流中间件 - 基于 Redis（支持多实例）"""
import time
import logging
from fastapi import Request, HTTPException

logger = logging.getLogger(__name__)


class RateLimiter:
    def __init__(self, redis_client=None):
        self.redis = redis_client

    def is_allowed(self, key: str, limit: int, window: int = 60) -> bool:
        """滑动窗口限流"""
        now = time.time()
        window_key = f"rate:{key}"

        if self.redis:
            try:
                # 使用 ZSET 存储时间戳，实现滑动窗口
                pipe = self.redis.pipeline()
                # 移除窗口外的数据
                pipe.zremrangebyscore(window_key, 0, now - window)
                # 统计当前窗口内请求数
                pipe.zcard(window_key)
                results = pipe.execute()
                current_count = results[1]

                if current_count >= limit:
                    return False

                # 添加当前请求时间戳
                self.redis.zadd(window_key, {f"{now}:{id(self)}:{current_count}": now})
                self.redis.expire(window_key, window + 1)
                return True
            except Exception as e:
                logger.warning(f"Redis rate limiter failed, falling back: {e}")
        else:
            logger.warning("Redis not available, using in-memory limiter (unsafe for multi-instance)")

        # 降级到内存限流（仅限单进程开发环境）
        return self._memory_check(key, limit, window)

    def _memory_check(self, key: str, limit: int, window: int) -> bool:
        """内存限流（降级方案）"""
        if not hasattr(self, '_memory_cache'):
            self._memory_cache = {}
        now = time.time()
        if key not in self._memory_cache:
            self._memory_cache[key] = []
        self._memory_cache[key] = [t for t in self._memory_cache[key] if now - t < window]
        if len(self._memory_cache[key]) >= limit:
            return False
        self._memory_cache[key].append(now)
        return True


# 创建全局限流器（Redis 实例将在 main.py 中注入）
limiter = RateLimiter()
auth_limiter = RateLimiter()


def init_rate_limiter(redis_client):
    """注入 Redis 客户端"""
    global limiter, auth_limiter
    limiter.redis = redis_client
    auth_limiter.redis = redis_client


async def rate_limit_middleware(request: Request, call_next):
    """限流中间件"""
    # 测试环境跳过限流
    import os as _os
    if _os.environ.get("DISABLE_RATE_LIMIT", "").lower() in ("1", "true", "yes"):
        return await call_next(request)

    client_ip = request.client.host if request.client else "unknown"
    path = request.url.path

    # 认证接口更严格
    if "/auth/login" in path or "/auth/register" in path:
        if not auth_limiter.is_allowed(f"auth:{client_ip}", limit=30):
            raise HTTPException(status_code=429, detail="请求过于频繁，请稍后再试")
    else:
        if not limiter.is_allowed(f"api:{client_ip}", limit=200):
            raise HTTPException(status_code=429, detail="请求过于频繁，请稍后再试")

    response = await call_next(request)
    return response
