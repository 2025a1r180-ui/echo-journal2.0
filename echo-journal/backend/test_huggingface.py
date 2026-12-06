
import os
from dotenv import load_dotenv
from huggingface_hub import InferenceClient

# Load the secret token from .env
load_dotenv()

token = os.getenv("HF_TOKEN")

if not token:
    print("Error: Hugging Face token not found!")
    raise SystemExit

# Connect to Hugging Face
client = InferenceClient(
    provider="hf-inference",
    api_key=token
)

# Select our emotion detection model
model = "j-hartmann/emotion-english-distilroberta-base"

# Test sentence
text = "I am feeling very happy today!"

# Predict emotions
result = client.text_classification(
    text,
    model=model,
    top_k=7
)

# Display results
print("\nEmotion Detection Results:")

for emotion in result:
    print(
        emotion.label,
        round(emotion.score * 100, 2),
        "%"
    )
