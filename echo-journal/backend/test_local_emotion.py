from transformers import pipeline

print("Loading emotion detection model...")

classifier = pipeline(
    "text-classification",
    model="j-hartmann/emotion-english-distilroberta-base",
    top_k=None,
    device=-1
)

print("\nModel loaded successfully!")

text = "I am feeling very happy today! Everything is going great!"

results = classifier(text)[0]

results = sorted(results, key=lambda x: x["score"], reverse=True)

print("\nEmotion Analysis:")
for item in results:
    print(f"{item['label']}: {item['score'] * 100:.2f}%")