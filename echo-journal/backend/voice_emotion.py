
import io
import subprocess

import numpy as np
import soundfile as sf
import torch
import imageio_ffmpeg

from transformers import (
    AutoFeatureExtractor,
    Wav2Vec2ForSequenceClassification
)


# ==========================================
# LOAD PRETRAINED VOICE EMOTION MODEL
# ==========================================

MODEL_NAME = "marshal-yash/SER_wav2vec"

print("Loading Echo Journal voice emotion model...")

feature_extractor = AutoFeatureExtractor.from_pretrained(
    MODEL_NAME
)

voice_model = Wav2Vec2ForSequenceClassification.from_pretrained(
    MODEL_NAME
)

voice_model.eval()

emotion_labels = voice_model.config.id2label

print("Voice emotion model loaded successfully!")


# ==========================================
# AUDIO CONVERSION AND EMOTION ANALYSIS
# ==========================================

def analyze_voice(audio_bytes: bytes):

    try:

        # Check uploaded audio
        if not audio_bytes:
            raise ValueError("Audio file is empty.")

        # Locate FFmpeg
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()

        # Convert uploaded audio into WAV
        converted_audio = subprocess.run(
            [
                ffmpeg,
                "-hide_banner",
                "-loglevel", "error",
                "-i", "pipe:0",
                "-vn",
                "-ac", "1",
                "-ar", "16000",
                "-f", "wav",
                "pipe:1"
            ],
            input=audio_bytes,
            capture_output=True,
            check=True,
            timeout=60
        )

        # Read converted WAV audio
        audio, sample_rate = sf.read(
            io.BytesIO(converted_audio.stdout),
            dtype="float32"
        )

        # Convert stereo to mono if needed
        if audio.ndim > 1:
            audio = np.mean(audio, axis=1)

        # Validate audio
        if len(audio) == 0:
            raise ValueError("Audio recording is empty.")

        if sample_rate != 16000:
            raise ValueError(
                "Audio conversion failed. Expected 16000 Hz."
            )

        if not np.all(np.isfinite(audio)):
            raise ValueError("Audio contains invalid values.")

        duration = len(audio) / sample_rate

        if duration < 1:
            raise ValueError(
                "Please record at least 1 second of audio."
            )

        # Prepare input for emotion model
        inputs = feature_extractor(
            audio,
            sampling_rate=16000,
            return_tensors="pt",
            padding=True
        )

        # Predict voice emotion
        with torch.no_grad():

            outputs = voice_model(**inputs)

        probabilities = torch.softmax(
            outputs.logits,
            dim=-1
        )[0]

        # Get highest prediction
        predicted_index = int(
            torch.argmax(probabilities)
        )

        emotion = emotion_labels[predicted_index]

        confidence = round(
            float(probabilities[predicted_index]) * 100,
            2
        )

        return {
            "success": True,
            "emotion": emotion,
            "confidence": confidence,
            "duration_seconds": round(duration, 2),
            "message": (
                "Voice emotion prediction is an estimate, "
                "not a medical diagnosis."
            )
        }

    except subprocess.TimeoutExpired:
        raise ValueError(
            "Audio conversion timed out. Please try a shorter recording."
        )

    except subprocess.CalledProcessError:
        raise ValueError(
            "Unsupported or invalid audio file. Please record again."
        )

    except Exception as error:
        raise ValueError(
            f"Voice analysis failed: {str(error)}"
        )
