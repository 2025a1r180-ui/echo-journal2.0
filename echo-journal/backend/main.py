
import os
import asyncio
from typing import Literal
from dotenv import load_dotenv

# Load environment variables first
load_dotenv()

# Detect whether running on free cloud hosting
LIGHTWEIGHT_DEPLOYMENT = (
    os.getenv("LIGHTWEIGHT_DEPLOYMENT", "false").lower() == "true"
)

# Load heavy AI models only on your local computer
if LIGHTWEIGHT_DEPLOYMENT:
    analyze_voice = None
    emotion_classifier = None
else:
    from voice_emotion import analyze_voice
    from transformers import pipeline

    emotion_classifier = pipeline(
        "text-classification",
        model="j-hartmann/emotion-english-distilroberta-base",
        top_k=None,
        device=-1
    )

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from google import genai
from google.genai import types

from database import (
    init_db,
    save_journal_entry,
    get_journal_entries,
    save_face_emotion,
    get_face_emotion_entries,
    save_voice_emotion,
    get_voice_emotion_entries
)

api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None


# Create FastAPI application
app = FastAPI(
    title="Echo Journal AI",
    description="Your personal emotional wellness companion",
    version="1.0.0"
)

# Allow communication with Next.js
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://echo-journal2-0.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Initialize SQLite database
init_db()




# Request models
class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[ChatMessage] = Field(default_factory=list, max_length=20)


class EmotionRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)


# Echo AI personality
SYSTEM_INSTRUCTION = """
You are Echo AI, a compassionate and intelligent personal
emotional wellness companion.

YOUR PERSONALITY:
- Be warm, friendly, patient, and supportive.
- Speak naturally, like a caring companion.
- Understand the user's situation before giving advice.
- Never judge, shame, or blame the user.

YOUR RESPONSIBILITIES:
1. Listen carefully and understand the user's emotions.
2. Respond directly to what the user has shared.
3. Give practical and realistic suggestions.
4. Help users manage stress, college work, fitness,
   sleep, motivation, and everyday habits.
5. Ask thoughtful follow-up questions when appropriate.
6. Personalize suggestions using conversation context.
7. Encourage small, achievable improvements.

RESPONSE QUALITY:
- Always complete your answer.
- Never stop in the middle of a sentence or section.
- Use clear headings and numbered lists when helpful.
- Keep explanations easy to understand.
- Avoid unnecessary repetition.
- For simple questions, give concise answers.
- For detailed questions, provide complete explanations.
- Finish every response with a helpful concluding thought
  or one relevant follow-up question.
- Do not include unfinished headings or incomplete lists.

SAFETY:
- Never diagnose medical or mental health conditions.
- Never prescribe medication or treatment.
- Do not present emotion predictions as certain facts.
- If someone may be in immediate danger or considering
  self-harm, respond supportively and encourage immediate
  help from emergency services or a trusted person.

Remember: You are a wellness companion, not a replacement
for professional healthcare.
"""


# Welcome route
@app.get("/")
def home():
    return {
        "message": "Welcome to Echo Journal AI Backend!"
    }


# Health check
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": "Echo Journal",
        "ai_status": "configured" if client else "missing API key"
    }


# AI conversation endpoint
@app.post("/chat")
async def chat(request: ChatRequest):

    if not client:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is missing. Check backend/.env"
        )

    try:
        conversation = []

        for item in request.history:
            conversation.append({
                "role": "model" if item.role == "assistant" else "user",
                "parts": [{"text": item.content}]
            })

        conversation.append({
            "role": "user",
            "parts": [{"text": request.message}]
        })

        response = None

        for attempt in range(3):
            try:
                response = await client.aio.models.generate_content(
                    model="gemini-flash-latest",
                    contents=conversation,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_INSTRUCTION,
                        temperature=0.7,
                        max_output_tokens=3000
                    )
                )
                break

            except Exception as error:
                error_message = str(error)

                temporary_error = (
                    "503" in error_message
                    or "UNAVAILABLE" in error_message
                    or "429" in error_message
                    or "RESOURCE_EXHAUSTED" in error_message
                )

                if temporary_error and attempt < 2:
                    wait_time = 2 ** (attempt + 1)

                    print(
                        f"Gemini temporarily unavailable. "
                        f"Retrying in {wait_time} seconds..."
                    )

                    await asyncio.sleep(wait_time)
                else:
                    raise

        # Debug information
        if response and response.candidates:
            print(
                "Gemini finish reason:",
                response.candidates[0].finish_reason
            )

            print(
                "Gemini usage:",
                response.usage_metadata
            )

        if not response or not response.text:
            raise HTTPException(
                status_code=502,
                detail="AI could not generate a response. Please try again."
            )

        return {
            "reply": response.text,
            "assistant": "Echo AI"
        }

    except HTTPException:
        raise

    except Exception as error:
        print("Gemini API error:", str(error))

        raise HTTPException(
            status_code=502,
            detail="Echo AI is temporarily unavailable. Please try again."
        )


@app.post("/analyze-emotion")
def analyze_emotion(request: EmotionRequest):

    if emotion_classifier is None:
        emotion = "neutral"
        confidence = 50.0

        save_journal_entry(request.text, emotion, confidence)

        return {
            "text": request.text,
            "top_emotion": emotion,
            "confidence": confidence,
            "all_emotions": [
                {"emotion": emotion, "confidence": confidence}
            ],
            "message": "Basic cloud fallback. Full emotion detection is available locally."
        }

    results = emotion_classifier(request.text)[0]
    results = sorted(results, key=lambda x: x["score"], reverse=True)

    top_emotion = results[0]["label"]
    confidence = round(results[0]["score"] * 100, 2)

    save_journal_entry(request.text, top_emotion, confidence)

    return {
        "text": request.text,
        "top_emotion": top_emotion,
        "confidence": confidence,
        "all_emotions": [
            {"emotion": item["label"], "confidence": round(item["score"] * 100, 2)}
            for item in results
        ],
        "message": "Emotion analysis is an estimate, not a diagnosis."
    }


# Journal history endpoint
@app.get("/journal-history")
def journal_history():

    entries = get_journal_entries()

    return {
        "total_entries": len(entries),
        "history": entries
    }


# AI wellness insights endpoint
@app.get("/wellness-insights")
def wellness_insights():

    entries = get_journal_entries()

    if not entries:
        return {
            "total_entries": 0,
            "message": "Start journaling to receive wellness insights.",
            "emotion_patterns": {},
            "stress_awareness": "Not enough data yet.",
            "positive_progress": "Not enough data yet.",
            "wellness_tips": [
                "Try writing a short journal entry today.",
                "Take a few minutes to relax."
            ],
            "latest_emotion": None,
            "recent_patterns": {},
            "personalized_recommendations": [],
            "disclaimer": (
                "Emotion predictions are estimates, "
                "not medical assessments."
            )
        }

    # 1. Count emotions across all journal entries
    emotion_counts = {}

    for entry in entries:
        emotion = entry["emotion"].lower()

        emotion_counts[emotion] = (
            emotion_counts.get(emotion, 0) + 1
        )

    most_common_emotion = max(
        emotion_counts,
        key=emotion_counts.get
    )

    # 2. Get the latest journal entry
    latest_entry = entries[0]

    latest_emotion = latest_entry["emotion"].lower()

    latest_text = latest_entry.get("text", "").lower()

    # 3. Analyze the five most recent entries
    recent_entries = entries[:5]

    recent_emotion_counts = {}

    for entry in recent_entries:
        emotion = entry["emotion"].lower()

        recent_emotion_counts[emotion] = (
            recent_emotion_counts.get(emotion, 0) + 1
        )

    # 4. Check repeated stress-associated emotions
    stress_count = (
        emotion_counts.get("anger", 0)
        + emotion_counts.get("sadness", 0)
        + emotion_counts.get("fear", 0)
    )

    if stress_count >= 3:
        stress_awareness = (
            "Several journal entries contain emotions sometimes "
            "associated with stress. Consider taking breaks and "
            "reflecting on what may be affecting you."
        )
    else:
        stress_awareness = (
            "There are not enough repeated detections to identify "
            "a clear stress-related pattern."
        )

    # 5. Check positive entries
    joy_count = emotion_counts.get("joy", 0)

    if joy_count > 0:
        positive_progress = (
            f"You have {joy_count} journal entries classified as joy. "
            "Reflect on what was happening during those moments."
        )
    else:
        positive_progress = (
            "No joy entries have been detected yet. "
            "Remember that every emotion is valid."
        )

    # 6. Generate personalized recommendations
    recommendations = []

    emotion_recommendations = {
        "anger": (
            "Take a short break, step away from stressful tasks, "
            "and try gentle breathing."
        ),
        "sadness": (
            "Give yourself time to rest. Consider talking with "
            "someone you trust."
        ),
        "fear": (
            "Write down what is worrying you and identify "
            "one small step you can take."
        ),
        "joy": (
            "Celebrate your progress and make time for activities "
            "that bring you happiness."
        ),
        "neutral": (
            "Maintain your balance with a healthy routine, "
            "regular breaks, and enough sleep."
        ),
        "surprise": (
            "Take a moment to reflect on what happened "
            "and how you feel about it."
        ),
        "disgust": (
            "Step back from situations that feel uncomfortable "
            "and consider what would help you feel better."
        )
    }

    if latest_emotion in emotion_recommendations:
        recommendations.append(
            emotion_recommendations[latest_emotion]
        )

    # Context-based recommendations
    context_rules = {
        "sleep": (
            ["sleep", "insomnia", "bedtime", "tired", "wake up"],
            "Sleep routine: Try maintaining a consistent bedtime "
            "and reducing screen time before sleeping."
        ),
        "exercise": (
            ["exercise", "gym", "workout", "fitness", "running"],
            "Physical activity: Start with a manageable "
            "15-minute walk or light exercise."
        ),
        "college": (
            ["college", "assignment", "exam", "study", "homework"],
            "Study planning: Divide your college work into "
            "small tasks and complete one at a time."
        ),
        "stress": (
            ["stress", "overwhelmed", "pressure", "worried", "anxious"],
            "Stress management: Take a short break, breathe slowly, "
            "and focus on one task at a time."
        ),
        "motivation": (
            ["motivation", "lazy", "procrastination", "unmotivated"],
            "Motivation: Start with just five minutes of your "
            "most important task."
        )
    }

    for category, (keywords, recommendation) in context_rules.items():

        if any(keyword in latest_text for keyword in keywords):
            recommendations.append(recommendation)

    recommendations = recommendations[:5]

    # 7. Generate general wellness tips
    wellness_tips = list(recommendations)

    if joy_count > 0:
        wellness_tips.append(
            "Make time for activities that bring you happiness."
        )

    wellness_tips.append(
        "Maintain a consistent sleep schedule and take regular breaks."
    )

    wellness_tips = list(dict.fromkeys(wellness_tips))

    # 8. Return wellness insights
    return {
        "total_entries": len(entries),

        "emotion_patterns": {
            "emotion_counts": emotion_counts,
            "most_common_emotion": most_common_emotion
        },

        "stress_awareness": stress_awareness,

        "positive_progress": positive_progress,

        "wellness_tips": wellness_tips,

        "latest_emotion": latest_emotion,

        "recent_patterns": {
            "entries_analyzed": len(recent_entries),
            "emotion_counts": recent_emotion_counts
        },

        "personalized_recommendations": recommendations,

        "disclaimer": (
            "These insights use estimated emotion labels and "
            "simple journal-text keyword matching. They are "
            "not medical assessments or professional advice."
        )
    }


# ==========================================
# SMART DAILY ROUTINE GENERATOR
# ==========================================

class DailyRoutineRequest(BaseModel):
    wake_time: str = "06:30"
    college_start: str = "09:00"
    college_end: str = "15:00"
    sleep_time: str = "22:30"
    exercise_minutes: int = Field(default=30, ge=10, le=120)


@app.post("/generate-routine")
def generate_daily_routine(request: DailyRoutineRequest):

    from datetime import datetime

    # Convert HH:MM into minutes after midnight
    def to_minutes(time_value):
        try:
            parsed = datetime.strptime(time_value, "%H:%M")
            return parsed.hour * 60 + parsed.minute

        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid time format: {time_value}. Use HH:MM."
            )

    # Convert minutes back into HH:MM
    def format_time(minutes):
        minutes = minutes % 1440
        hours = minutes // 60
        mins = minutes % 60

        return f"{hours:02d}:{mins:02d}"

    wake = to_minutes(request.wake_time)
    college_start = to_minutes(request.college_start)
    college_end = to_minutes(request.college_end)
    sleep = to_minutes(request.sleep_time)

    # Handle sleep times after midnight
    if sleep <= wake:
        sleep += 1440

    # Validate college timings
    if college_start <= wake:
        raise HTTPException(
            status_code=400,
            detail="College must start after your wake-up time."
        )

    if college_end <= college_start:
        raise HTTPException(
            status_code=400,
            detail="College end time must be later than college start time. Use 17:00 for 5 PM."
        )

    if college_end >= sleep:
        raise HTTPException(
            status_code=400,
            detail="Your sleep time must be after your college hours."
        )

    # Build routine dynamically
    routine = []

    def add_activity(start, duration, activity, category):

        end = start + duration

        routine.append({
            "time": format_time(start),
            "end_time": format_time(end),
            "activity": activity,
            "category": category,
            "duration": f"{duration} minutes"
        })

        return end

    # 1. Wake up
    routine.append({
        "time": format_time(wake),
        "activity": "Wake up and freshen up",
        "category": "personal"
    })

    # 2. Exercise
    exercise_start = wake + 30

    exercise_end = add_activity(
        exercise_start,
        request.exercise_minutes,
        "Exercise and light stretching",
        "fitness"
    )

    # 3. Breakfast
    breakfast_end = add_activity(
        exercise_end,
        30,
        "Breakfast and prepare for college",
        "personal"
    )

    # Check whether morning activities fit
    if breakfast_end > college_start:
        raise HTTPException(
            status_code=400,
            detail="Your exercise and breakfast do not fit before college. Try waking earlier or choosing a shorter exercise duration."
        )

    # 4. Preparation / travel time
    if breakfast_end < college_start:
        add_activity(
            breakfast_end,
            college_start - breakfast_end,
            "Get ready and travel to college",
            "personal"
        )

    # 5. College
    routine.append({
        "time": format_time(college_start),
        "end_time": format_time(college_end),
        "activity": "Attend college classes",
        "category": "college"
    })

    # 6. Lunch
    cursor = college_end + 15

    cursor = add_activity(
        cursor,
        45,
        "Lunch and relaxation",
        "break"
    )

    # Reserve time for dinner and sleep preparation
    dinner_duration = 45
    wind_down_duration = 30
    break_duration = 15

    available = (
        sleep
        - cursor
        - dinner_duration
        - wind_down_duration
        - break_duration
    )

    if available < 90:
        raise HTTPException(
            status_code=400,
            detail="Not enough free time remains for assignments, project work and revision. Please adjust your college or sleep timings."
        )

    # 7. Dynamically allocate study and project time
    assignment_duration = min(
        90,
        max(30, int(available * 0.45))
    )

    project_duration = min(
        75,
        max(30, int(available * 0.35))
    )

    revision_duration = min(
        45,
        max(15, available - assignment_duration - project_duration)
    )

    # Prevent planned activities from exceeding available time
    total_planned = (
        assignment_duration
        + project_duration
        + revision_duration
    )

    if total_planned > available:
        revision_duration = max(
            15,
            available - assignment_duration - project_duration
        )

    # 8. Assignments
    cursor = add_activity(
        cursor,
        assignment_duration,
        "Complete assignments and college work",
        "study"
    )

    # 9. Short break
    cursor = add_activity(
        cursor,
        break_duration,
        "Take a break and refresh yourself",
        "break"
    )

    # 10. Echo Journal development
    cursor = add_activity(
        cursor,
        project_duration,
        "Work on Echo Journal development",
        "project"
    )

    # 11. Revision
    cursor = add_activity(
        cursor,
        revision_duration,
        "Revision and prepare for tomorrow",
        "study"
    )

      # 12. Free time if any remains
    dinner_start = sleep - (
        dinner_duration + wind_down_duration
    )

    remaining_time = dinner_start - cursor

    if remaining_time >= 15:
        add_activity(
            cursor,
            remaining_time,
            "Personal time and relaxation",
            "break"
        )

    # 13. Dinner
    cursor = add_activity(
        dinner_start,
        dinner_duration,
        "Dinner and reduce screen time",
        "personal"
    )

    # 14. Wind down
    add_activity(
        cursor,
        wind_down_duration,
        "Relax, avoid screens and prepare for sleep",
        "personal"
    )

    # 15. Sleep
    routine.append({
        "time": format_time(sleep),
        "activity": "Sleep and recover",
        "category": "sleep"
    })

    return {
        "success": True,
        "message": "Your smart daily routine has been generated!",
        "routine": routine,
        "disclaimer": (
            "This is a suggested routine based on your selected "
            "timings. Adjust it according to your actual commitments."
        )
    }

# ==========================================
# FACIAL EMOTION DETECTION API
# ==========================================

class FaceEmotionRequest(BaseModel):
    emotion: str = Field(..., min_length=1, max_length=50)
    confidence: float = Field(..., ge=0, le=100)


@app.post("/save-face-emotion")
async def save_face_emotion_api(data: FaceEmotionRequest):
    try:
        save_face_emotion(data.emotion, data.confidence)

        return {
            "success": True,
            "message": "Facial emotion saved successfully!",
            "emotion": data.emotion,
            "confidence": data.confidence
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/face-emotion-history")
async def face_emotion_history_api():
    try:
        entries = get_face_emotion_entries()

        return {
            "success": True,
            "total_entries": len(entries),
            "entries": entries
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==========================================
# VOICE EMOTION DETECTION API
# ==========================================

@app.post("/analyze-voice")
async def analyze_voice_api(file: UploadFile = File(...)):

    try:
        if analyze_voice is None:
    raise HTTPException(
        status_code=503,
        detail="Voice emotion analysis is available in the local version only."
    )
        # Read uploaded audio
        audio_bytes = await file.read()

        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="No audio file received."
            )

        # Analyze voice emotion using local AI model
        result = analyze_voice(audio_bytes)

        # Save prediction in SQLite database
        save_voice_emotion(
            result["emotion"],
            result["confidence"],
            result.get("duration_seconds")
        )

        return {
            **result,
            "saved": True,
            "message": "Voice emotion analyzed and saved successfully!"
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("Voice analysis error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Voice analysis failed. Please try again."
        )

    finally:
        await file.close()


# ==========================================
# VOICE EMOTION HISTORY API
# ==========================================

@app.get("/voice-emotion-history")
async def voice_emotion_history_api():

    try:
        entries = get_voice_emotion_entries()

        return {
            "success": True,
            "total_entries": len(entries),
            "entries": entries
        }

    except Exception as error:
        print("Voice history error:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve voice emotion history."
        )
