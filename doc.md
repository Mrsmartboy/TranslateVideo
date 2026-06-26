# AI Video Dubbing Platform

## Overview

AI-powered platform that converts English videos into Telugu dubbed videos using Speech-to-Text, Translation, Voice Cloning, and Video Processing.

### Tech Stack

#### Frontend

* React
* TypeScript
* Tailwind CSS
* Vite
* Axios
* React Router DOM

#### Backend

* Python
* FastAPI
* PostgreSQL
* Redis
* Celery

#### AI Services

* Whisper (Speech-to-Text)
* IndicTrans2 (Translation)
* XTTS v2 / OpenVoice (Voice Cloning)
* FFmpeg (Video Processing)

---

# Features

* Upload English video
* Extract audio automatically
* English speech transcription
* English to Telugu translation
* Voice cloning
* Telugu audio generation
* Merge Telugu audio with video
* Download dubbed video
* Job status tracking
* User authentication
* Processing history

---

# System Architecture

```text
Frontend (React + TS + Tailwind)
                |
                v
         FastAPI Backend
                |
      --------------------
      |         |        |
 PostgreSQL   Redis   Storage
                |
                v
          Celery Workers
                |
      -------------------
      |        |        |
 Whisper  Translation  XTTS
                |
                v
         Telugu Video
```

---

# Project Structure

```text
ai-video-dubbing/

├── frontend/
│
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── types/
│   │   ├── routes/
│   │   └── App.tsx
│
│   ├── public/
│   └── package.json
│
├── backend/
│
│   ├── app/
│   │
│   │   ├── api/
│   │   ├── services/
│   │   ├── workers/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── database/
│   │   ├── middleware/
│   │   └── main.py
│
│   ├── uploads/
│   ├── outputs/
│   └── requirements.txt
│
├── docker-compose.yml
│
└── README.md
```

---

# Frontend Setup

## Create Project

```bash
npm create vite@latest frontend -- --template react-ts
```

## Install Packages

```bash
npm install
npm install axios react-router-dom
npm install tailwindcss
```

## Start Application

```bash
npm run dev
```

---

# Backend Setup

## Create Virtual Environment

```bash
python -m venv venv
```

## Activate Environment

### Windows

```bash
venv\Scripts\activate
```

### Linux

```bash
source venv/bin/activate
```

## Install Dependencies

```bash
pip install fastapi
pip install uvicorn
pip install sqlalchemy
pip install psycopg2-binary
pip install redis
pip install celery
pip install ffmpeg-python
pip install openai-whisper
pip install transformers
pip install TTS
```

---

# Database Schema

## Users

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(255),
    password TEXT,
    created_at TIMESTAMP
);
```

## Videos

```sql
CREATE TABLE videos (
    id SERIAL PRIMARY KEY,
    user_id INTEGER,
    original_video TEXT,
    dubbed_video TEXT,
    language VARCHAR(50),
    status VARCHAR(50),
    created_at TIMESTAMP
);
```

---

# API Endpoints

## Upload Video

```http
POST /api/videos/upload
```

Response

```json
{
  "success": true,
  "videoId": 1
}
```

---

## Start Processing

```http
POST /api/videos/process
```

Response

```json
{
  "status": "processing"
}
```

---

## Get Status

```http
GET /api/videos/status/{id}
```

Response

```json
{
  "status": "completed",
  "progress": 100
}
```

---

## Download Video

```http
GET /api/videos/download/{id}
```

---

# AI Processing Flow

## Step 1

Extract audio

```bash
ffmpeg -i input.mp4 audio.wav
```

---

## Step 2

Transcribe audio

```python
model = whisper.load_model("base")
result = model.transcribe("audio.wav")
```

Output

```text
Hello everyone welcome to today's class.
```

---

## Step 3

Translate

```text
Hello everyone welcome to today's class.
```

↓

```text
అందరికీ నమస్కారం, ఈరోజు తరగతికి స్వాగతం.
```

---

## Step 4

Voice Cloning

Input

* Original speaker voice
* Telugu translated text

Output

```text
telugu_audio.wav
```

---

## Step 5

Merge Audio

```bash
ffmpeg -i video.mp4 -i telugu_audio.wav \
-map 0:v -map 1:a \
-c:v copy \
-shortest output.mp4
```

---

# Frontend Pages

## Login Page

Features

* User login
* JWT authentication

---

## Dashboard

Features

* Upload video
* View processing history

---

## Video Details

Features

* Processing status
* Download output

---

# Storage

## Local Development

```text
uploads/
outputs/
```

## Production

Options

* MinIO
* AWS S3
* Cloudflare R2

---

# Deployment

## Frontend

* Vercel
* Netlify

## Backend

* Docker
* VPS
* AWS EC2

## Database

* PostgreSQL

## Cache

* Redis

---

# Future Enhancements

## Multi Language Support

* Telugu
* Hindi
* Tamil
* Kannada
* Malayalam

## Lip Sync

* Wav2Lip
* SadTalker

## Real-Time Translation

Live English speech to Telugu speech.

## Speaker Detection

Automatically detect multiple speakers and assign cloned voices.

---

# Performance

| Video Length | Approx Time  |
| ------------ | ------------ |
| 30 Seconds   | 1 Minute     |
| 1 Minute     | 2 Minutes    |
| 5 Minutes    | 5-10 Minutes |

---

# Conclusion

This platform enables automatic English-to-Telugu video dubbing using open-source AI models and modern web technologies. The architecture is scalable, cloud-ready, and suitable for LMS platforms, educational videos, YouTube Shorts, and content localization.
