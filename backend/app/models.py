from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    videos = relationship("Video", back_populates="user", cascade="all, delete-orphan")

class Video(Base):
    __tablename__ = "videos"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    original_video = Column(Text, nullable=False)
    dubbed_video = Column(Text, nullable=True)
    language = Column(String(50), default="Telugu")
    status = Column(String(50), default="pending")  # pending, downloading, processing, completed, failed
    progress = Column(Integer, default=0)
    transcription = Column(JSON, nullable=True)  # List of dicts: {"start": float, "end": float, "text": str}
    translation = Column(JSON, nullable=True)    # List of dicts: {"start": float, "end": float, "text": str}
    source_url = Column(Text, nullable=True)     # Store YouTube/Insta/FB url if imported
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="videos")
