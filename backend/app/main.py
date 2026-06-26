from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import os
import shutil
import uuid
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

from .database import engine, Base, get_db
from .models import User, Video
from .schemas import UserSignup, UserLogin, UserResponse, Token, VideoResponse, VideoURLImport
from .services.auth import get_password_hash, verify_password, create_access_token, get_current_user
from .services.dubbing import run_dubbing_pipeline, UPLOAD_DIR, OUTPUT_DIR

# Auto-create tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Video Dubbing API", version="1.0.0")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads and outputs static directories for playing videos in browser
app.mount("/static/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
app.mount("/static/outputs", StaticFiles(directory=OUTPUT_DIR), name="outputs")

@app.get("/health")
def health_check():
    return {}

# --- Authentication Endpoints ---

@app.post("/api/auth/signup", response_model=UserResponse)
def signup(user_data: UserSignup, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user_data.email).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    hashed_password = get_password_hash(user_data.password)
    new_user = User(
        name=user_data.name,
        email=user_data.email,
        password=hashed_password
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/api/auth/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

# --- Video Processing Endpoints ---

@app.post("/api/videos/upload", response_model=VideoResponse)
async def upload_video(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    language: str = Form("Telugu"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Validate it is a video file
    if not file.content_type.startswith("video/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only video files are supported."
        )

    # Generate unique filename to avoid conflict
    file_ext = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    dest_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    with open(dest_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    new_video = Video(
        user_id=current_user.id,
        original_video=dest_path,
        language=language,
        status="pending",
        progress=0
    )
    db.add(new_video)
    db.commit()
    db.refresh(new_video)
    
    # Run the pipeline in background
    background_tasks.add_task(run_dubbing_pipeline, new_video.id, db)
    
    return new_video

@app.post("/api/videos/import-url", response_model=VideoResponse)
def import_video_url(
    import_data: VideoURLImport,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    url = import_data.url.strip()
    if not url.startswith("http://") and not url.startswith("https://"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid URL format."
        )
        
    new_video = Video(
        user_id=current_user.id,
        original_video="",  # Will be updated when downloaded
        source_url=url,
        language=import_data.language,
        status="pending",
        progress=0
    )
    db.add(new_video)
    db.commit()
    db.refresh(new_video)
    
    # Run the pipeline in background
    background_tasks.add_task(run_dubbing_pipeline, new_video.id, db)
    
    return new_video

@app.get("/api/videos/history", response_model=list[VideoResponse])
def get_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    videos = db.query(Video).filter(Video.user_id == current_user.id).order_by(Video.created_at.desc()).all()
    
    # Normalize paths to URL-friendly versions relative to the host
    # For playing in React
    for v in videos:
        if v.original_video and os.path.exists(v.original_video):
            v.original_video = v.original_video.replace("\\", "/")
        if v.dubbed_video and os.path.exists(v.dubbed_video):
            v.dubbed_video = v.dubbed_video.replace("\\", "/")
    return videos

@app.get("/api/videos/status/{video_id}", response_model=VideoResponse)
def get_status(video_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == video_id, Video.user_id == current_user.id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video job not found.")
        
    if video.original_video:
        video.original_video = video.original_video.replace("\\", "/")
    if video.dubbed_video:
        video.dubbed_video = video.dubbed_video.replace("\\", "/")
    return video

@app.get("/api/videos/download/{video_id}")
def download_dubbed_video(video_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == video_id, Video.user_id == current_user.id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video job not found.")
    if video.status != "completed" or not video.dubbed_video:
        raise HTTPException(status_code=400, detail="Video has not been processed successfully.")
        
    if not os.path.exists(video.dubbed_video):
        raise HTTPException(status_code=404, detail="Processed video file not found on disk.")
        
    return FileResponse(
        path=video.dubbed_video,
        filename=os.path.basename(video.dubbed_video),
        media_type="video/mp4"
    )

@app.delete("/api/videos/{video_id}")
def delete_video(video_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    video = db.query(Video).filter(Video.id == video_id, Video.user_id == current_user.id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video job not found.")
        
    # Delete local files
    try:
        if video.original_video and os.path.exists(video.original_video):
            os.remove(video.original_video)
        if video.dubbed_video and os.path.exists(video.dubbed_video):
            os.remove(video.dubbed_video)
    except Exception as e:
        print(f"Error deleting local files: {e}")
        
    db.delete(video)
    db.commit()
    return {"success": True, "message": "Video job deleted successfully"}
