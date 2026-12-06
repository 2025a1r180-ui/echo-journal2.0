
"use client";

import { useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};
type EmotionResult = {
  top_emotion: string;
  confidence: number;
};
export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
const [emotionResult, setEmotionResult] =
  useState<EmotionResult | null>(null);
  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();

    const text = input.trim();

    if (!text || loading) return;

    const userMessage: Message = {
      role: "user",
      content: text,
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput("");
    setLoading(true);
setEmotionResult(null);
    try {
      const response = await fetch("https://echo-journal2-0.onrender.com/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      body: JSON.stringify({
  message: text,
  history: messages
    .filter(
      (message) =>
        !(
          message.role === "assistant" &&
          message.content.startsWith("Sorry, I couldn't respond.")
        )
    )
    .slice(-20),
}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Something went wrong.");
      }

      const aiMessage: Message = {
        role: "assistant",
        content: data.reply,
      };

      setMessages([...updatedMessages, aiMessage]);
      // Analyze the user's emotion
const emotionResponse = await fetch(
  "https://echo-journal2-0.onrender.com/analyze-emotion",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: text,
    }),
  }
);

if (!emotionResponse.ok) {
  throw new Error("Emotion analysis failed.");
}

const emotionData = await emotionResponse.json();

setEmotionResult({
  top_emotion: emotionData.top_emotion,
  confidence: emotionData.confidence,
});
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unable to connect to Echo AI.";

      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: `Sorry, I couldn't respond. ${errorMessage}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#09090f] text-white px-5 py-8">
      <div className="max-w-3xl mx-auto">
        <a href="/" className="text-sm text-purple-400 hover:text-purple-300">
          ← Back to Home
        </a>

        <header className="text-center mt-10 mb-8">
          <div className="text-5xl mb-4">✦</div>
          <h1 className="text-4xl font-bold">
            Talk with <span className="text-purple-400">Echo AI</span>
          </h1>
          <p className="text-gray-400 mt-3">
            Your personal emotional wellness companion.
          </p>
        </header>

        <section className="bg-[#12121c] border border-white/10 rounded-2xl p-5 min-h-[400px]">
          {messages.length === 0 ? (
            <div className="text-center py-24">
              <h2 className="text-xl font-semibold">
                Hello! I'm Echo. 💜
              </h2>
              <p className="text-gray-400 mt-3">
                How are you feeling today? I'm here to listen.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                      message.role === "user"
                        ? "bg-purple-600 text-white"
                        : "bg-[#252536] text-gray-100"
                    }`}
                  >
                    <p className="text-xs opacity-70 mb-1">
                      {message.role === "user" ? "You" : "Echo AI"}
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed">
                      {message.content}
                    </p>
                  </div>
                </div>
              ))}

              {loading && (
                <p className="text-purple-300 text-sm animate-pulse">
                  Echo is thinking...
                </p>
              )}
            </div>
          )}
        </section>
                {emotionResult && (
          <div className="mt-5 bg-[#171722] border border-purple-500/30 rounded-xl p-4">
            <h3 className="text-purple-400 font-semibold mb-2">
              ✦ Emotion Analysis
            </h3>

            <p className="text-white">
              Detected Emotion:{" "}
              <span className="text-purple-300 font-bold capitalize">
                {emotionResult.top_emotion}
              </span>
            </p>

            <p className="text-gray-400 text-sm mt-1">
              Confidence: {emotionResult.confidence}%
            </p>
          </div>
        )}

        <form onSubmit={sendMessage} className="mt-5 flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Share what's on your mind..."
            disabled={loading}
            className="flex-1 min-w-0 bg-[#171722] border border-white/10 rounded-xl px-4 py-4 outline-none focus:border-purple-500"
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded-xl px-6 font-semibold transition"
          >
            Send
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-4">
          Echo AI offers general emotional wellness support, not medical
          diagnosis or treatment.
        </p>
      </div>
    </main>
  );
}
