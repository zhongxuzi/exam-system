"""加密工具 - API Key 加密存储"""
from cryptography.fernet import Fernet
from cryptography.fernet import InvalidToken
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import base64
import os


def _get_salt() -> bytes:
    """从环境变量获取 salt，无配置时使用内置默认值"""
    import os
    salt_str = os.environ.get("CRYPTO_SALT", "exam-system-ai-config-salt")
    return salt_str.encode()


def _get_key(secret: str) -> bytes:
    """从 SECRET_KEY 派生 Fernet 密钥"""
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=_get_salt(),
        iterations=100_000,
    )
    return base64.urlsafe_b64encode(kdf.derive(secret.encode()))


_cipher = None
_cipher_key = None


def _get_cipher():
    global _cipher, _cipher_key
    if _cipher is None:
        from .config import settings
        key = _get_key(settings.SECRET_KEY)
        _cipher = Fernet(key)
        _cipher_key = settings.SECRET_KEY
    # 如果 SECRET_KEY 变了，重新初始化
    else:
        from .config import settings
        if settings.SECRET_KEY != _cipher_key:
            key = _get_key(settings.SECRET_KEY)
            _cipher = Fernet(key)
            _cipher_key = settings.SECRET_KEY
    return _cipher


def encrypt_key(plaintext: str) -> str:
    """加密 API Key"""
    return _get_cipher().encrypt(plaintext.encode()).decode()


def decrypt_key(encrypted: str) -> str:
    """解密 API Key"""
    try:
        return _get_cipher().decrypt(encrypted.encode()).decode()
    except InvalidToken:
        # 解密失败说明数据是在密钥更换前写入的旧数据，直接返回原值
        return encrypted


def is_encrypted(text: str) -> bool:
    """判断是否为加密后的字符串（Fernet 格式：gAAAAAB...）"""
    return text.startswith("gAAAAA")
