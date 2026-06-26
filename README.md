# AI Video Dubbing & Translation Pipeline

A premium, high-fidelity AI-powered video translation and dubbing application that translates English video audio into natural, expressive Telugu voiceovers with multi-character voice support, precise lip-syncing, and vocal-suppressed background effects.

## Features

- **Multi-Speaker Support & Voice Clones:** Dynamically analyzes scripts using Gemma LLM to identify different speakers and their genders. Synthesizes distinct character voices by applying custom pitch and rate modulations to Microsoft's Telugu voices.
- **Precise Lip-Syncing:** Utilizes length-constrained translation prompting to ensure Telugu speech duration aligns naturally with the original English segment, coupled with dynamic FFmpeg `atempo` stretching to match timings.
- **Natural Vocal Suppression & Ducking:** Uses FFmpeg equalizer filters to attenuate original vocal frequencies while preserving stereo-separated background music and sound effects. Applies dynamic audio ducking (20% volume during speech, 50% during silent gaps).
- **Background Audio Checkbox:** Exposes a toggle on the frontend upload form allowing users to choose whether to keep background sounds or completely replace the audio track.
- **Modern Glassmorphism UI:** Built with React, Tailwind CSS/Vanilla CSS, and Lucide React.
- **Robust FastAPI Backend:** Powered by FastAPI, SQLAlchemy, Whisper, and edge-tts.

## Tech Stack

- **Frontend:** React, Vite, TypeScript, React Router
- **Backend:** FastAPI, Uvicorn, SQLite, SQLAlchemy, python-dotenv
- **Media Processing:** FFmpeg (via static-ffmpeg), Whisper (transcription), edge-tts (Telugu TTS synthesis)

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js & npm
- FFmpeg (automatically configured inside python package)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Mrsmartboy/TranslateVideo.git
   cd TranslateVideo
   ```

2. **Configure Environment Variables:**
   Create a `.env` file in the `backend/` folder:
   ```ini
   API_KEY=your_gemini_or_gemma_api_key
   LLM_URL=https://llm.codegnan.ai/v1/chat/completions
   DATABASE_URL=sqlite:///./dubbing.db
   UPLOAD_DIR=uploads
   OUTPUT_DIR=outputs
   ```

3. **Backend Setup:**
   ```bash
   cd backend
   python -m venv venv
   venv\Scripts\activate   # On Windows
   pip install -r requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

4. **Frontend Setup:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## License

This project is licensed under the MIT License.
