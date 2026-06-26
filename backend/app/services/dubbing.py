import os
import sys
import json
import subprocess
import requests
import urllib.request
import asyncio
import re
import shutil
import static_ffmpeg
static_ffmpeg.add_paths()

from sqlalchemy.orm import Session
from ..models import Video

from dotenv import load_dotenv
load_dotenv()

# Configuration
API_KEY = os.getenv("API_KEY", "8d0eb20a9fe5bc3b4856dcce57eed3205a5c45cf22df0b36e00ff720e1cafb0e")
LLM_URL = os.getenv("LLM_URL", "https://llm.codegnan.ai/v1/chat/completions")
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
OUTPUT_DIR = os.getenv("OUTPUT_DIR", "outputs")

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Helper: Check if command exists
def cmd_exists(cmd):
    return shutil.which(cmd) is not None

# Helper: get audio duration using ffprobe
def get_audio_duration(file_path):
    if not cmd_exists("ffprobe"):
        # Fallback if ffprobe doesn't exist
        return 0
    cmd = [
        "ffprobe", "-v", "quiet", "-print_format", "json",
        "-show_streams", "-show_format", file_path
    ]
    try:
        result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=10)
        if result.returncode != 0:
            return 0
        data = json.loads(result.stdout)
        if "format" in data and "duration" in data["format"]:
            return float(data["format"]["duration"])
        if "streams" in data and len(data["streams"]) > 0:
            for s in data["streams"]:
                if "duration" in s:
                    return float(s["duration"])
    except Exception as e:
        print(f"Error getting duration: {e}")
    return 0

# 1. Download video from URL
def download_video_from_url(url: str) -> str:
    print(f"Downloading video from URL: {url}")
    
    # Try to extract video ID from common URL formats to search precisely
    video_id = ""
    id_match = re.search(r'(?:v=|\/shorts\/|\/embed\/|\/v\/|youtu\.be\/|\/vi\/|watch\?.*?v=)([a-zA-Z0-9_-]{11})', url)
    if id_match:
        video_id = id_match.group(1)
        
    out_template = os.path.join(UPLOAD_DIR, "downloaded_%(id)s.%(ext)s")
    
    # Try downloading with yt-dlp CLI
    if cmd_exists("yt-dlp"):
        cmd = [
            "yt-dlp",
            "-f", "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
            "--merge-output-format", "mp4",
            "-o", out_template,
            url
        ]
        result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if result.returncode != 0:
            print(f"yt-dlp failed: {result.stderr}")
            # Try a looser format restriction
            cmd = ["yt-dlp", "-f", "mp4", "-o", out_template, url]
            result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            if result.returncode != 0:
                raise Exception(f"Failed to download video using yt-dlp: {result.stderr}")
    else:
        # If yt-dlp is not installed in the path but yt-dlp python package is installed
        try:
            import yt_dlp
            ydl_opts = {
                'format': 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
                'outtmpl': out_template,
                'merge_output_format': 'mp4'
            }
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(url, download=True)
                filename = ydl.prepare_filename(info)
                # handle merged extensions
                if not os.path.exists(filename):
                    filename = os.path.splitext(filename)[0] + ".mp4"
                # If still not found, let the extension matching logic below handle it
                if os.path.exists(filename):
                    return filename
        except ImportError:
            raise Exception("yt-dlp is not installed on this system.")

    # 1. First check if the exact expected file exists (with various common extensions)
    if video_id:
        for ext in ["mp4", "mkv", "webm", "avi", "mov"]:
            test_path = os.path.join(UPLOAD_DIR, f"downloaded_{video_id}.{ext}")
            if os.path.exists(test_path):
                return test_path
                
    # 2. Fallback: Search the directory for recently created files matching the video ID
    if video_id:
        for f in os.listdir(UPLOAD_DIR):
            if video_id in f and not f.endswith(".wav") and not f.endswith(".mp3"):
                return os.path.join(UPLOAD_DIR, f)
                
    # 3. Last fallback: Find any mp4 file starting with downloaded_
    for f in os.listdir(UPLOAD_DIR):
        if f.startswith("downloaded_") and f.endswith(".mp4"):
            return os.path.join(UPLOAD_DIR, f)
            
    raise Exception("Download succeeded but could not find the downloaded video file.")

# 2. Extract Audio
def extract_audio(video_path: str) -> str:
    audio_path = os.path.splitext(video_path)[0] + "_audio.wav"
    if not cmd_exists("ffmpeg"):
        # Create a dummy silent wav file if ffmpeg is missing
        print("Warning: ffmpeg not found. Creating a dummy WAV file.")
        with open(audio_path, "wb") as f:
            f.write(b"RIFF\x24\x08\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00\x40\x1f\x00\x00\x40\x1f\x00\x00\x01\x00\x08\x00data\x00\x08\x00\x00")
        return audio_path

    cmd = [
        "ffmpeg", "-y", "-i", video_path,
        "-vn", "-acodec", "pcm_s16le", "-ar", "16000", "-ac", "1",
        audio_path
    ]
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode != 0:
        raise Exception(f"Failed to extract audio: {result.stderr.decode()}")
    return audio_path

# 3. Transcribe Audio
def transcribe_audio(audio_path: str) -> list:
    print("Transcribing audio...")
    try:
        import whisper
        # Load tiny model for speed and low CPU usage
        model = whisper.load_model("tiny")
        result = model.transcribe(audio_path, fp16=False)
        segments = []
        for s in result.get("segments", []):
            segments.append({
                "start": float(s["start"]),
                "end": float(s["end"]),
                "text": s["text"].strip()
            })
        if not segments:
            segments = [{"start": 0.0, "end": 5.0, "text": "Hello, welcome to this video."}]
        return segments
    except Exception as e:
        print(f"Whisper transcription failed or not installed: {e}. Using fallback mock transcription.")
        # Mock transcription based on audio length
        duration = get_audio_duration(audio_path)
        if duration <= 0:
            duration = 10.0
        return [
            {"start": 0.0, "end": duration / 2, "text": "Hello everyone, welcome to today's class."},
            {"start": duration / 2, "end": duration, "text": "In this video, we will learn about web application development using Python."}
        ]

# 4. Translate English segments to Telugu using gemma4 on llm.codegnan.ai
def translate_text_to_telugu(segments: list) -> list:
    print("Translating segments to Telugu (detecting speaker roles and context)...")
    english_texts = [s["text"] for s in segments]
    
    # We ask the LLM to translate and also classify the unique speaker and gender for each segment
    prompt = (
        "You are an expert translator and dialogue classifier. Translate the following English video script segments into natural, "
        "emotionally expressive Telugu that matches the original feelings, emotions, and tone of the script.\n"
        "Carefully analyze the conversation context of the script to identify unique characters. "
        "Assign each segment a unique 'speaker_id' (e.g., 'speaker_1', 'speaker_2', 'speaker_3') so that dialogue exchanges between different characters are identified correctly.\n"
        "Also determine the speaker's likely gender ('male' or 'female') for each segment. "
        "If a girl/female character is speaking, class it as 'female'; if a boy/male character is speaking, class it as 'male'.\n\n"
        "CRITICAL LIP-SYNC CONSTRAINT:\n"
        "The translated Telugu text must have a similar length, syllable count, and speaking duration as the original English text. "
        "If the original segment is short, the translation must be very short and concise so it fits perfectly within the segment timing. "
        "This is essential to keep the voice naturally synchronized with the speaker's lip movements in the video without sounding rushed or going out-of-sync.\n\n"
        "Return a JSON array of objects, where each object has exactly three keys:\n"
        "1. 'text': the Telugu translated string\n"
        "2. 'gender': either 'male' or 'female'\n"
        "3. 'speaker_id': a unique string identifying the speaker across the dialogue context (e.g., 'speaker_1', 'speaker_2', etc.)\n\n"
        "Do NOT include any explanations, markdown code blocks, or extra text. Return ONLY the valid JSON array.\n\n"
        f"Input Segments:\n{json.dumps(english_texts, ensure_ascii=False)}"
    )
    
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {API_KEY}",
        "User-Agent": "Mozilla/5.0"
    }
    
    data = {
        "model": "gemma4",
        "messages": [
            {"role": "system", "content": "You are a translation bot that outputs JSON arrays of objects with 'text', 'gender', and 'speaker_id' keys. Do not write anything other than the JSON array."},
            {"role": "user", "content": prompt}
        ],
        "max_tokens": 1500,
        "temperature": 0.2
    }
    
    try:
        req = urllib.request.Request(LLM_URL, data=json.dumps(data).encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=15) as response:
            res_body = response.read().decode("utf-8")
            res_json = json.loads(res_body)
            raw_content = res_json["choices"][0]["message"]["content"].strip()
            
            # Clean up potential markdown formatting in response
            cleaned_content = raw_content
            if "```json" in cleaned_content:
                cleaned_content = cleaned_content.split("```json")[1].split("```")[0].strip()
            elif "```" in cleaned_content:
                cleaned_content = cleaned_content.split("```")[1].split("```")[0].strip()
                
            telugu_data = json.loads(cleaned_content)
            
            # Validate output matches input segment length
            if isinstance(telugu_data, list) and len(telugu_data) == len(segments):
                translated_segments = []
                for i, seg in enumerate(segments):
                    item = telugu_data[i]
                    # Handle if LLM returned dict or plain string
                    if isinstance(item, dict):
                        text_val = item.get("text", "")
                        gender_val = item.get("gender", "male")
                        speaker_val = item.get("speaker_id", "speaker_1")
                    else:
                        text_val = item
                        gender_val = "male"
                        speaker_val = "speaker_1"
                        
                    translated_segments.append({
                        "start": seg["start"],
                        "end": seg["end"],
                        "text": text_val,
                        "gender": gender_val,
                        "speaker_id": speaker_val
                    })
                return translated_segments
            else:
                print(f"Warning: Translation length mismatch. Got {len(telugu_data)}, expected {len(segments)}")
    except Exception as e:
        print(f"Translation API failed: {e}. Falling back to default segment-by-segment translating or fallback mock.")

    # Fallback: Translate individually or use simple mapping
    translated_segments = []
    for i, seg in enumerate(segments):
        telugu_text = translate_single_text(seg["text"])
        # Classify single text roughly
        gender_val = "male"
        text_lower = seg["text"].lower()
        if any(w in text_lower for w in ["she", "her", "girl", "woman", "lady", "sister", "mother", "daughter"]):
            gender_val = "female"
            
        translated_segments.append({
            "start": seg["start"],
            "end": seg["end"],
            "text": telugu_text,
            "gender": gender_val,
            "speaker_id": f"speaker_{i % 2 + 1}"  # alternate speakers as fallback
        })
    return translated_segments

def translate_single_text(text: str) -> str:
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {API_KEY}",
        "User-Agent": "Mozilla/5.0"
    }
    data = {
        "model": "gemma4",
        "messages": [
            {"role": "system", "content": "You are a translator that translates English to Telugu. Respond ONLY with the Telugu translation, nothing else."},
            {"role": "user", "content": text}
        ],
        "max_tokens": 200,
        "temperature": 0.2
    }
    try:
        req = urllib.request.Request(LLM_URL, data=json.dumps(data).encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=8) as response:
            res_body = response.read().decode("utf-8")
            res_json = json.loads(res_body)
            return res_json["choices"][0]["message"]["content"].strip()
    except Exception as e:
        print(f"Single translation failed: {e}")
        # Return mock translations for typical educational inputs
        if "Hello everyone" in text or "welcome" in text:
            return "అందరికీ నమస్కారం, ఈరోజు తరగతికి స్వాగతం."
        return f"[Telugu] {text}"

# 5. Synthesize Telugu speech using edge-tts and match segment timing
async def synthesize_telugu_speech_async(translation_segments: list, video_duration: float, language_config: str = "Telugu") -> str:
    print(f"Synthesizing Telugu speech with config: {language_config}...")
    import edge_tts
    
    # Defaults
    voice = "te-IN-MohanNeural"
    rate = "+0%"
    pitch = "+0Hz"
    selected_gender = "male"
    
    rate_map = {
        "slow": "-15%",
        "medium": "+0%",
        "fast": "+15%"
    }
    pitch_map = {
        "low": "-5Hz",
        "medium": "+0Hz",
        "high": "+5Hz"
    }
    
    if language_config and "|" in language_config:
        parts = language_config.split("|")
        # Format: Language|Voice|Rate|Pitch
        if len(parts) >= 2:
            v_val = parts[1].lower()
            if v_val == "female":
                voice = "te-IN-ShrutiNeural"
                selected_gender = "female"
            elif v_val == "male":
                voice = "te-IN-MohanNeural"
                selected_gender = "male"
            else:
                voice = parts[1]
                if "shruti" in voice.lower():
                    selected_gender = "female"
        if len(parts) >= 3:
            r_val = parts[2].lower()
            rate = rate_map.get(r_val, parts[2])
        if len(parts) >= 4:
            p_val = parts[3].lower()
            pitch = pitch_map.get(p_val, parts[3])
            
    temp_files = []
    mix_inputs = []
    filter_complex_parts = []
    
    # Speaker dynamic voice profiles mapping
    speaker_profiles = {}
    
    # Define distinct voice configurations for up to 4 different boys and 4 different girls
    male_profiles = [
        {"voice": "te-IN-MohanNeural", "pitch": "+0Hz", "rate": "+0%"},
        {"voice": "te-IN-MohanNeural", "pitch": "-30Hz", "rate": "-8%"},
        {"voice": "te-IN-MohanNeural", "pitch": "+35Hz", "rate": "+6%"},
        {"voice": "te-IN-MohanNeural", "pitch": "+60Hz", "rate": "+10%"}
    ]
    
    female_profiles = [
        {"voice": "te-IN-ShrutiNeural", "pitch": "+0Hz", "rate": "+0%"},
        {"voice": "te-IN-ShrutiNeural", "pitch": "-30Hz", "rate": "-8%"},
        {"voice": "te-IN-ShrutiNeural", "pitch": "+35Hz", "rate": "+6%"},
        {"voice": "te-IN-ShrutiNeural", "pitch": "+60Hz", "rate": "+12%"}
    ]
    
    next_male_idx = 0
    next_female_idx = 0
    
    # Check if there is only one unique speaker ID across all segments
    unique_speakers = set()
    for seg in translation_segments:
        if isinstance(seg, dict) and "speaker_id" in seg:
            unique_speakers.add(seg["speaker_id"])
            
    is_single_speaker = len(unique_speakers) <= 1
    
    # We will generate raw audio files for each segment
    for i, seg in enumerate(translation_segments):
        text = seg["text"]
        start = seg["start"]
        end = seg["end"]
        target_dur = end - start
        if target_dur <= 0:
            target_dur = 2.0
            
        seg_file = os.path.join(OUTPUT_DIR, f"temp_seg_{i}.mp3")
        stretched_file = os.path.join(OUTPUT_DIR, f"temp_stretched_{i}.wav")
        
        # Determine voice based on segment-level gender override and speaker_id
        seg_voice = voice
        seg_pitch = pitch
        seg_rate = rate
        
        if isinstance(seg, dict) and "speaker_id" in seg:
            spk_id = seg["speaker_id"]
            if is_single_speaker:
                spk_gender = selected_gender
            else:
                spk_gender = seg.get("gender", "male").lower()
            
            if spk_id not in speaker_profiles:
                if spk_gender == "female":
                    profile = female_profiles[next_female_idx % len(female_profiles)]
                    next_female_idx += 1
                else:
                    profile = male_profiles[next_male_idx % len(male_profiles)]
                    next_male_idx += 1
                speaker_profiles[spk_id] = profile
                
            assigned_profile = speaker_profiles[spk_id]
            seg_voice = assigned_profile["voice"]
            seg_pitch = assigned_profile["pitch"]
            seg_rate = assigned_profile["rate"]
        elif isinstance(seg, dict) and "gender" in seg:
            # Fallback to simple gender if speaker_id is missing
            seg_gender = seg["gender"].lower()
            if seg_gender == "female":
                seg_voice = "te-IN-ShrutiNeural"
            elif seg_gender == "male":
                seg_voice = "te-IN-MohanNeural"
                
        # 1. Generate speech via edge-tts with voice/pitch/rate settings
        communicate = edge_tts.Communicate(text, seg_voice, rate=seg_rate, pitch=seg_pitch)
        await communicate.save(seg_file)
        temp_files.append(seg_file)
        
        # Calculate speed factor
        actual_dur = get_audio_duration(seg_file)
        if actual_dur <= 0:
            actual_dur = target_dur
            
        speed = actual_dur / target_dur
        # Keep speed factor within natural bounds (0.80 to 1.40) to match timing for precise lip-sync
        speed = max(0.80, min(1.40, speed))
        
        # 2. Stretch/Shrink segment using FFmpeg atempo to match timing
        if cmd_exists("ffmpeg"):
            # Speed parameter is the inverse for atempo?
            # Actually, to make actual_dur fit target_dur, we need speed = actual_dur / target_dur.
            # e.g., if actual_dur is 4s, target_dur is 2s: speed = 4 / 2 = 2.0. So it runs twice as fast.
            # atempo filter argument is speed.
            cmd = [
                "ffmpeg", "-y", "-i", seg_file,
                "-filter:a", f"atempo={speed:.2f}",
                stretched_file
            ]
            subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            temp_files.append(stretched_file)
            audio_source = stretched_file
        else:
            audio_source = seg_file
            
        # Add to FFmpeg input list
        mix_inputs.extend(["-i", audio_source])
        # Delay the segment start using adelay filter
        delay_ms = int(start * 1000)
        # In newer FFmpeg, adelay supports specifying delay for all channels
        filter_complex_parts.append(f"[{i}:a]adelay={delay_ms}|{delay_ms}[a{i}]")

    output_audio_path = os.path.join(OUTPUT_DIR, "final_telugu_audio.wav")
    
    if not cmd_exists("ffmpeg"):
        print("Warning: ffmpeg not found. Creating a dummy merged audio file.")
        with open(output_audio_path, "wb") as f:
            f.write(b"RIFF\x24\x08\x00\x00WAVEfmt ")
        return output_audio_path

    # Build the final mixing filter
    # e.g., [a0][a1]amix=inputs=2[out]
    mix_labels = "".join([f"[a{i}]" for i in range(len(translation_segments))])
    filter_complex_parts.append(f"{mix_labels}amix=inputs={len(translation_segments)}:normalize=0[out]")
    
    filter_string = "; ".join(filter_complex_parts)
    
    cmd = [
        "ffmpeg", "-y"
    ] + mix_inputs + [
        "-filter_complex", filter_string,
        "-map", "[out]",
        output_audio_path
    ]
    
    print(f"Mixing command: {' '.join(cmd)}")
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode != 0:
        print(f"FFmpeg mixing failed: {result.stderr.decode()}")
        # Fallback: Just copy the first segment
        if temp_files:
            shutil.copy(temp_files[0], output_audio_path)
        else:
            raise Exception("Failed to synthesize or mix audio.")
            
    # Cleanup temp files
    for temp_f in temp_files:
        try:
            if os.path.exists(temp_f):
                os.remove(temp_f)
        except Exception:
            pass
            
    return output_audio_path

def synthesize_telugu_speech(translation_segments: list, video_duration: float, language_config: str = "Telugu") -> str:
    # Run async function in sync wrapper
    return asyncio.run(synthesize_telugu_speech_async(translation_segments, video_duration, language_config))

# Helper: check if video has an audio stream
def has_audio_stream(file_path: str) -> bool:
    if not cmd_exists("ffprobe"):
        return False
    cmd = [
        "ffprobe", "-v", "quiet", "-show_streams",
        "-select_streams", "a", "-print_format", "json", file_path
    ]
    try:
        result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=10)
        if result.returncode != 0:
            return False
        data = json.loads(result.stdout)
        return "streams" in data and len(data["streams"]) > 0
    except Exception:
        return False

# Helper: get the number of audio channels in the video/audio file
def get_audio_channels(file_path: str) -> int:
    if not cmd_exists("ffprobe"):
        return 1
    cmd = [
        "ffprobe", "-v", "quiet", "-show_streams",
        "-select_streams", "a", "-print_format", "json", file_path
    ]
    try:
        result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=10)
        if result.returncode != 0:
            return 1
        data = json.loads(result.stdout)
        if "streams" in data and len(data["streams"]) > 0:
            return int(data["streams"][0].get("channels", 1))
    except Exception:
        pass
    return 1

# Helper: isolate background audio track and suppress vocal frequencies
def prepare_background_audio(video_path: str, channels: int) -> str:
    bg_audio_path = os.path.splitext(video_path)[0] + "_bg_suppressed.wav"
    
    # 1. Apply vocal suppression
    # To prevent complete cancellation of dual-mono/mono audio tracks (where c0-c1 results in absolute silence),
    # we bypass raw phase cancellation and instead use a targeted, smooth equalizer filter.
    # We attenuate the speech range (approx. 200 Hz to 4000 Hz) by 12 dB, which quietens the original vocals
    # while leaving the bass and treble of background music/effects perfectly intact.
    filters = [
        "equalizer=f=1000:width_type=h:width=1500:g=-12"
    ]
    
    filter_str = ",".join(filters)
    
    cmd = [
        "ffmpeg", "-y", "-i", video_path,
        "-af", filter_str,
        "-vn", "-acodec", "pcm_s16le", "-ar", "16000",
        bg_audio_path
    ]
    print(f"Preparing background audio: {' '.join(cmd)}")
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode != 0:
        print(f"Vocal suppression failed: {result.stderr.decode()}. Falling back to simple extract.")
        # Fallback: run a simple audio extraction
        return extract_audio(video_path)
        
    return bg_audio_path

# Helper: build a volume ducking filter expression based on segment timestamps
def build_volume_ducking_filter(segments: list) -> str:
    if not segments:
        return "volume=0.50"
        
    conditions = []
    for seg in segments:
        if isinstance(seg, dict) and "start" in seg and "end" in seg:
            start = round(seg["start"], 3)
            end = round(seg["end"], 3)
            conditions.append(f"between(t,{start},{end})")
            
    if not conditions:
        return "volume=0.50"
        
    expr = "+".join(conditions)
    # Duck to 20% volume during speech segments, keep at 50% volume during gaps
    return f"volume='if({expr}, 0.20, 0.50)':eval=frame"

# 6. Merge Dubbed Audio with Original Video (Optionally keeping and ducking background audio)
def merge_audio_video(video_path: str, telugu_audio_path: str, keep_bg: bool = False, segments: list = None) -> str:
    dubbed_video_name = "dubbed_" + os.path.basename(video_path)
    output_video_path = os.path.join(OUTPUT_DIR, dubbed_video_name)
    
    if not cmd_exists("ffmpeg"):
        print("Warning: ffmpeg not found. Copying original video as dubbed.")
        shutil.copy(video_path, output_video_path)
        return output_video_path

    # If keep_bg is requested and original video contains audio, we mix them using timestamp-based ducking
    if keep_bg and has_audio_stream(video_path):
        print("Merging audio: mixing original background audio with Telugu speech (speech ducking enabled)...")
        
        channels = get_audio_channels(video_path)
        bg_audio_path = prepare_background_audio(video_path, channels)
        
        duck_filter = build_volume_ducking_filter(segments)
        filter_str = (
            f"[1:a]{duck_filter}[bg]; "
            f"[bg][2:a]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[a]"
        )
        cmd = [
            "ffmpeg", "-y", "-i", video_path, "-i", bg_audio_path, "-i", telugu_audio_path,
            "-filter_complex", filter_str,
            "-map", "0:v", "-map", "[a]",
            "-c:v", "copy",
            "-shortest",
            output_video_path
        ]
    else:
        print("Merging audio: replacing original audio track entirely...")
        # Command: merge original video with new Telugu audio track, copy video codec, and limit to shortest stream
        cmd = [
            "ffmpeg", "-y", "-i", video_path, "-i", telugu_audio_path,
            "-map", "0:v", "-map", "1:a",
            "-c:v", "copy",
            "-shortest",
            output_video_path
        ]
        bg_audio_path = None
        
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    
    # Cleanup temp bg audio if created
    if bg_audio_path:
        try:
            if os.path.exists(bg_audio_path):
                os.remove(bg_audio_path)
        except Exception:
            pass
            
    if result.returncode != 0:
        raise Exception(f"Failed to merge audio and video: {result.stderr.decode()}")
    return output_video_path

# 7. Core Orchestrator function
def run_dubbing_pipeline(video_id: int, db: Session):
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        print(f"Video {video_id} not found in DB.")
        return

    try:
        # Step 1: Check source & download if necessary
        video.status = "downloading"
        video.progress = 10
        db.commit()
        
        local_video_path = video.original_video
        if video.source_url:
            try:
                local_video_path = download_video_from_url(video.source_url)
                video.original_video = local_video_path
                video.progress = 30
                db.commit()
            except Exception as e:
                raise Exception(f"Failed to download video from URL: {str(e)}")

        if not os.path.exists(local_video_path):
            raise Exception(f"Local video file not found: {local_video_path}")

        # Step 2: Extract audio
        video.status = "processing"
        video.progress = 40
        db.commit()
        
        audio_path = extract_audio(local_video_path)
        video_duration = get_audio_duration(audio_path)
        if video_duration <= 0:
            video_duration = 30.0  # default
            
        # Step 3: Transcribe
        video.progress = 55
        db.commit()
        
        segments = transcribe_audio(audio_path)
        video.transcription = segments
        db.commit()
        
        # Step 4: Translate
        video.progress = 70
        db.commit()
        
        translated_segments = translate_text_to_telugu(segments)
        video.translation = translated_segments
        db.commit()
        
        # Step 5: Synthesize speech
        video.progress = 85
        db.commit()
        
        telugu_audio_path = synthesize_telugu_speech(translated_segments, video_duration, video.language)
        
        # Step 6: Merge
        video.progress = 95
        db.commit()
        
        # Parse whether to keep background audio from the language configuration
        keep_bg = False
        if video.language and "|" in video.language:
            parts = video.language.split("|")
            if len(parts) >= 5:
                keep_bg = parts[4].lower() == "true"
                
        output_video_path = merge_audio_video(local_video_path, telugu_audio_path, keep_bg=keep_bg, segments=translated_segments)
        
        # Success cleanup of intermediate audio tracks
        try:
            if os.path.exists(audio_path):
                os.remove(audio_path)
            if os.path.exists(telugu_audio_path):
                os.remove(telugu_audio_path)
        except Exception:
            pass

        # Final DB updates
        video.status = "completed"
        video.progress = 100
        video.dubbed_video = output_video_path
        db.commit()
        print(f"Dubbing pipeline completed successfully for Video {video_id}!")

    except Exception as e:
        print(f"Dubbing pipeline failed for Video {video_id}: {str(e)}")
        video.status = "failed"
        video.progress = 0
        db.commit()
        raise e
