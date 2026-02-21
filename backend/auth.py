"""
Authentication utilities for the OTT Review Intelligence System.
Framework-agnostic (no Flask imports) — compatible with FastAPI.
"""

import jwt
import datetime
import os
import bcrypt

def get_secret() -> str:
    return os.getenv("SECRET_KEY", "dev-secret-key-change-me")

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def check_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, name: str, email: str) -> str:
    payload = {
        'sub':   user_id,
        'name':  name,
        'email': email,
        'iat':   datetime.datetime.utcnow(),
        'exp':   datetime.datetime.utcnow() + datetime.timedelta(days=1),
    }
    return jwt.encode(payload, get_secret(), algorithm='HS256')

# Alias used by app.py imports
generate_token = create_token

def decode_token(token: str):
    """Returns payload dict or None if invalid/expired."""
    try:
        return jwt.decode(token, get_secret(), algorithms=['HS256'])
    except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
        return None
