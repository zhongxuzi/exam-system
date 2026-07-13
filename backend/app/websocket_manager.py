"""WebSocket 连接管理器（独立模块，避免循环导入）"""
from typing import Dict, List
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id] = [
                ws for ws in self.active_connections[user_id] if ws != websocket
            ]

    async def send_to_user(self, user_id: str, message: dict):
        if user_id in self.active_connections:
            dead = []
            for ws in self.active_connections[user_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead.append(ws)
            # 清理死连接
            for ws in dead:
                try:
                    self.active_connections[user_id].remove(ws)
                except ValueError:
                    pass

    async def broadcast(self, message: dict):
        """向所有连接的用户广播"""
        for user_id in list(self.active_connections.keys()):
            await self.send_to_user(user_id, message)


# 全局单例
manager = ConnectionManager()
