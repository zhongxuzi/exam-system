"""AI 服务客户端 - 支持 OpenAI 兼容协议的多种 LLM"""
import json
import httpx
from typing import Optional, List, Dict, Any


class AIClient:
    """通用 AI 客户端（OpenAI 兼容协议）"""

    PROVIDER_DEFAULTS = {
        'openai': {
            'api_base': 'https://api.openai.com/v1',
            'model': 'gpt-4o-mini'
        },
        'deepseek': {
            'api_base': 'https://api.deepseek.com/v1',
            'model': 'deepseek-chat'
        },
        'moonshot': {
            'api_base': 'https://api.moonshot.cn/v1',
            'model': 'moonshot-v1-8k'
        },
        'zhipu': {
            'api_base': 'https://open.bigmodel.cn/api/paas/v4',
            'model': 'glm-4-flash'
        },
        'qwen': {
            'api_base': 'https://dashscope.aliyuncs.com/compatible-mode/v1',
            'model': 'qwen-turbo'
        }
    }

    def __init__(self, provider: str, api_key: str, api_base: str = None, model: str = None):
        self.provider = provider
        self.api_key = api_key
        # 使用用户配置的 api_base，若无则使用默认
        defaults = self.PROVIDER_DEFAULTS.get(provider, {})
        self.api_base = api_base or defaults.get('api_base', 'https://api.openai.com/v1')
        self.model = model or defaults.get('model', 'gpt-3.5-turbo')

    async def chat(self, messages: List[Dict[str, str]], temperature: float = 0.7, 
                   max_tokens: int = 2000, response_format: str = None) -> Dict[str, Any]:
        """
        调用 chat completions API
        返回: {"content": str, "tokens": int, "raw": dict}
        """
        url = f"{self.api_base.rstrip('/')}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        if response_format == 'json':
            payload["response_format"] = {"type": "json_object"}

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code != 200:
                raise Exception(f"AI API 错误 ({resp.status_code}): {resp.text[:300]}")
            data = resp.json()

        content = data.get('choices', [{}])[0].get('message', {}).get('content', '')
        tokens = data.get('usage', {}).get('total_tokens', 0)
        return {"content": content, "tokens": tokens, "raw": data}

    async def test_connection(self) -> Dict[str, Any]:
        """测试 API 连通性"""
        try:
            result = await self.chat(
                messages=[{"role": "user", "content": "你好，请回复：测试成功"}],
                max_tokens=50
            )
            return {"success": True, "message": "连接成功", "reply": result['content']}
        except Exception as e:
            return {"success": False, "message": str(e)}


def get_user_ai_client(db, user_id: str) -> Optional[AIClient]:
    """获取用户的默认 AI 客户端"""
    from .models import AIConfig
    config = db.query(AIConfig).filter(
        AIConfig.user_id == user_id,
        AIConfig.is_active == 1,
        AIConfig.is_default == 1
    ).first()
    if not config:
        # 若无默认，取任一启用的
        config = db.query(AIConfig).filter(
            AIConfig.user_id == user_id,
            AIConfig.is_active == 1
        ).first()
    if not config:
        return None
    return AIClient(
        provider=config.provider,
        api_key=config.api_key,
        api_base=config.api_base,
        model=config.model
    )


def parse_ai_questions(text: str) -> List[Dict]:
    """从 AI 返回文本中解析题目 JSON"""
    text = text.strip()
    # 尝试直接解析
    try:
        data = json.loads(text)
        if isinstance(data, list):
            return data
        if isinstance(data, dict):
            if 'questions' in data:
                return data['questions']
            return [data]
    except:
        pass
    # 提取 markdown 代码块中的 JSON
    import re
    match = re.search(r'```(?:json)?\s*([\s\S]+?)```', text)
    if match:
        try:
            data = json.loads(match.group(1))
            if isinstance(data, list):
                return data
            if isinstance(data, dict) and 'questions' in data:
                return data['questions']
        except:
            pass
    return []
