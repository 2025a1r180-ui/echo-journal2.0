
"use client";

import { useEffect, useRef, useState } from "react";

type VoiceResult = {
  success: boolean;
  emotion: string;
  confidence: number;
  duration_seconds?: number;
  message: string;
  saved?: boolean;
};

type VoiceEntry = {
  id: number;
  emotion: string;
  confidence: number;
  duration_seconds: number | null;
  created_at: string;
};

export default function VoiceEmotionPage() {
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [result, setResult] = useState<VoiceResult | null>(null);
  const [error, setError] = useState("");

  const [history, setHistory] = useState<VoiceEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Load voice emotion history
  const fetchHistory = async () => {
    try {
      setHistoryError("");
      setHistoryLoading(true);

      const response = await fetch(
        "https://echo-journal2-0.onrender.com/voice-emotion-history"
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Unable to load voice emotion history.");
      }

      setHistory(data.entries || []);
    } catch (err) {
      setHistoryError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // Load history when page opens
  useEffect(() => {
    fetchHistory();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      setError("");
      setResult(null);
      setAudioUrl("");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      mediaRecorder.current = recorder;
      audioChunks.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunks.current, {
          type: recorder.mimeType,
        });

        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };

      recorder.start();
      setRecording(true);
    } catch {
      setError(
        "Microphone access denied. Please allow microphone permission."
      );
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorder.current &&
      mediaRecorder.current.state === "recording"
    ) {
      mediaRecorder.current.stop();
      setRecording(false);
    }
  };

  const analyzeVoice = async () => {
    if (audioChunks.current.length === 0) {
      setError("Please record your voice first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const audioBlob = new Blob(audioChunks.current, {
        type: mediaRecorder.current?.mimeType || "audio/webm",
      });

      const formData = new FormData();
      formData.append("file", audioBlob, "recording.webm");

      const response = await fetch(
        "https://echo-journal2-0.onrender.com/analyze-voice",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Voice analysis failed."
        );
      }

      setResult(data);

      // Refresh history after successful analysis and saving
      if (data.saved === true || data.success === true) {
        await fetchHistory();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to analyze voice."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-100 px-5 py-12">
      <div className="mx-auto max-w-3xl">

        {/* Page Heading */}
        <div className="mb-10 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-indigo-600">
            Echo Journal AI
          </p>

          <h1 className="text-4xl font-bold text-gray-900 md:text-5xl">
            Voice Emotion Analysis
          </h1>

          <p className="mt-4 text-gray-600">
            Express yourself through your voice.
            Let AI estimate your emotional expression.
          </p>
        </div>

        {/* Recording Section */}
        <div className="rounded-3xl border border-indigo-100 bg-white p-8 shadow-xl">

          <div className="mb-8 text-center">
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-indigo-100 text-5xl">
              🎙️
            </div>

            <h2 className="mt-5 text-2xl font-bold text-gray-800">
              {recording
                ? "Recording your voice..."
                : "Ready to listen"}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Speak naturally for at least 3 seconds.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            {!recording ? (
              <button
                onClick={startRecording}
                disabled={loading}
                className="rounded-xl bg-indigo-600 px-7 py-3 font-semibold text-white shadow-lg transition hover:bg-indigo-700 disabled:opacity-50"
              >
                🎤 Start Recording
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="rounded-xl bg-red-600 px-7 py-3 font-semibold text-white shadow-lg transition hover:bg-red-700"
              >
                ⏹ Stop Recording
              </button>
            )}
          </div>

          {/* Audio Playback */}
          {audioUrl && (
            <div className="mt-8 rounded-2xl bg-gray-50 p-5">
              <h3 className="mb-3 font-semibold text-gray-800">
                Your Recording
              </h3>

              <audio
                controls
                src={audioUrl}
                className="w-full"
              />

              <button
                onClick={analyzeVoice}
                disabled={loading}
                className="mt-5 w-full rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white transition hover:bg-purple-700 disabled:opacity-50"
              >
                {loading
                  ? "Analyzing your voice..."
                  : "✨ Analyze My Emotion"}
              </button>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-6 rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Prediction Result */}
          {result && (
            <div className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50 p-6 text-center">

              <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
                Detected Emotion
              </p>

              <h2 className="mt-3 text-4xl font-bold capitalize text-gray-900">
                {result.emotion}
              </h2>

              <p className="mt-4 text-2xl font-bold text-indigo-700">
                {result.confidence}%
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Model confidence
              </p>

              {result.duration_seconds !== undefined && (
                <p className="mt-2 text-sm text-gray-600">
                  Recording duration: {result.duration_seconds} seconds
                </p>
              )}

              <p className="mt-5 text-xs text-gray-500">
                {result.message}
              </p>

              {result.saved && (
                <p className="mt-3 text-sm font-semibold text-green-700">
                  ✓ Prediction saved to your history!
                </p>
              )}
            </div>
          )}
        </div>

        {/* Voice Emotion History */}
        <div className="mt-10 rounded-3xl border border-indigo-100 bg-white p-7 shadow-xl">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                📊 Voice Emotion History
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Your previously analyzed voice recordings.
              </p>
            </div>

            <button
              onClick={fetchHistory}
              disabled={historyLoading}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {historyLoading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          {historyError && (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {historyError}
            </div>
          )}

          {historyLoading ? (
            <p className="py-8 text-center text-gray-500">
              Loading your voice history...
            </p>
          ) : history.length === 0 && !historyError ? (
            <div className="rounded-2xl bg-gray-50 px-4 py-10 text-center">
              <p className="text-4xl">🎙️</p>
              <p className="mt-3 font-semibold text-gray-700">
                No voice records yet.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Analyze your first recording to see it here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 transition hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
                        Recording #{entry.id}
                      </p>

                      <h3 className="mt-1 text-xl font-bold capitalize text-gray-900">
                        {entry.emotion}
                      </h3>
                    </div>

                    <div className="rounded-xl bg-white px-4 py-2 text-center shadow-sm">
                      <p className="text-lg font-bold text-indigo-700">
                        {entry.confidence}%
                      </p>
                      <p className="text-xs text-gray-500">
                        Confidence
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
                    <p>
                      ⏱ Duration:{" "}
                      {entry.duration_seconds !== null
                        ? `${entry.duration_seconds} seconds`
                        : "Not available"}
                    </p>

                    <p>
                      📅 {new Date(
                        entry.created_at.replace(" ", "T") + "Z"
                      ).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!historyLoading && !historyError && history.length > 0 && (
            <p className="mt-5 text-center text-sm font-medium text-gray-500">
              Total voice recordings: {history.length}
            </p>
          )}
        </div>

        {/* Disclaimer */}
        <p className="mt-6 text-center text-xs text-gray-500">
          Voice emotion predictions are estimates, not medical diagnoses.
        </p>

      </div>
    </main>
  );
}
