# Echo Journal 2.0
### Your Mind. Your Space.

**Echo Journal 2.0** is an AI-powered personal emotional wellness platform that helps users understand, track, and improve their emotional well-being through text, facial expressions, and voice analysis.

The project combines Artificial Intelligence, Machine Learning, and web technologies to provide a personalized digital wellness experience.

---

## 1. Project Objectives

- To provide a digital platform for personal journaling.
- To analyze emotions using AI and machine learning.
- To recognize emotions through text, facial expressions, and voice.
- To maintain emotional history and visualize mood patterns.
- To provide personalized wellness insights and recommendations.
- To generate downloadable wellness reports.

## 2. Key Features

### 📝 Text-Based Emotion Detection
- Write daily journal entries.
- Analyze emotions using a pretrained NLP model.
- Save detected emotions and confidence scores.

### 😊 Facial Emotion Detection
- Use the device camera for facial expression analysis.
- Detect facial emotions.
- Save and view previous face emotion records.

### 🎤 Voice Emotion Detection
- Record voice through a microphone.
- Analyze voice recordings using a speech emotion recognition model.
- Save voice emotion results and confidence scores.

### 🤖 AI Chat Companion
- Interact with an AI-powered wellness companion.
- Receive supportive responses and suggestions.

### 📊 Emotional Dashboard
- View emotional history and statistics.
- Explore emotion distribution and trends.
- Compare text, face, and voice analysis records.

### 💡 AI Wellness Insights
- Receive personalized wellness suggestions.
- Explore practical recommendations for daily routines.
- Understand emotional patterns.

### 📄 PDF Wellness Report
- Generate and download a wellness report.
- Review journal, face, and voice emotion history.

### 🔐 User Authentication
- Secure user authentication using Supabase.
- Save personal journal entries.

## 3. Technologies Used

| Category | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Database | Supabase, SQLite |
| Text Emotion Model | DistilRoBERTa Emotion Model |
| Face Detection | face-api.js |
| Voice Emotion Model | Wav2Vec2 |
| Data Visualization | Recharts |
| AI Integration | Gemini API |
| PDF Generation | PDF report generation |

## 4. AI and Machine Learning Models

**Text Emotion Analysis**

Model: `j-hartmann/emotion-english-distilroberta-base`

Used to identify emotions from written journal entries.

**Voice Emotion Analysis**

Model: `marshal-yash/SER_wav2vec`

Used for speech emotion recognition from recorded audio.

**Facial Emotion Analysis**

Technology: `@vladmandic/face-api`

Used for facial expression detection and emotion analysis.

*Note: AI emotion predictions are estimates and should not be treated as medical diagnoses.*

## 5. Project Structure

```text
echo-journal/
│
├── backend/
│   ├── main.py
│   ├── voice_emotion.py
│   ├── echo_journal.db
│   └── .env
│
├── src/
│   ├── app/
│   └── lib/
│
├── public/
├── package.json
├── README.md
└── .gitignore
```

## 6. Installation and Setup

### Prerequisites
- Node.js and npm
- Python 3.12
- Visual Studio Code
- Supabase account

### Step 1: Clone the project

```bash
git clone YOUR_REPOSITORY_URL
cd echo-journal
```

### Step 2: Install frontend dependencies

```bash
npm install
```

### Step 3: Start the frontend

```bash
npm run dev
```

Open:

`http://localhost:3000`

### Step 4: Start the backend

Open a separate terminal:

```bash
cd backend
uvicorn main:app --reload
```

Backend URL:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### Step 5: Configure environment variables

Configure the required Supabase credentials and any API keys in the appropriate environment files.

Never upload secret keys or `.env` files to a public repository.

## 7. Database

Echo Journal uses two database systems:

**Supabase**
- User authentication.
- Personal journal entries.

**SQLite**
- Text emotion history.
- Facial emotion history.
- Voice emotion history.

## 8. Future Scope

- Improve emotion recognition accuracy.
- Add multilingual emotion detection.
- Develop a mobile application.
- Introduce more advanced personalized wellness recommendations.
- Add long-term emotional pattern analysis.
- Improve AI companion capabilities.

## 9. Learning Outcomes

Through this project, we explored:

- Full-stack web development.
- Python backend development using FastAPI.
- AI and machine learning integration.
- Natural Language Processing.
- Facial expression and speech emotion recognition.
- Database management.
- API development and integration.
- Data visualization and report generation.

## 10. Conclusion

Echo Journal 2.0 demonstrates how Artificial Intelligence and modern web technologies can be combined to create a personal emotional wellness platform.

By integrating text, facial expression, and voice emotion analysis, the project provides users with multiple ways to understand their emotional patterns and receive practical wellness suggestions.

**Echo Journal 2.0 — Your Mind. Your Space.**

---

**Developed as an academic project.**