from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

# --- Auth Schemas ---
class UserSignup(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# --- Video Schemas ---
class VideoCreate(BaseModel):
    language: Optional[str] = "Telugu"

class VideoURLImport(BaseModel):
    url: str
    language: Optional[str] = "Telugu"

class VideoResponse(BaseModel):
    id: int
    user_id: int
    original_video: str
    dubbed_video: Optional[str] = None
    language: str
    status: str
    progress: int
    transcription: Optional[List[Dict[str, Any]]] = None
    translation: Optional[List[Dict[str, Any]]] = None
    source_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
