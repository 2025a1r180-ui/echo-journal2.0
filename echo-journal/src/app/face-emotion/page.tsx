
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

type FaceApi = typeof import("@vladmandic/face-api");

type FaceEmotionEntry = {
  id: number;
  emotion: string;
  confidence: number;
  created_at: string;
};

const CHART_COLORS = [
  "#22c55e",
  "#3b82f6",
  "#eab308",
  "#ef4444",
  "#a855f7",
  "#ec4899",
  "#06b6d4",
];

export default function FaceEmotionPage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const [faceapi, setFaceapi] = useState<FaceApi | null>(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);

  const [emotion, setEmotion] = useState("Waiting...");
  const [confidence, setConfidence] = useState(0);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const [history, setHistory] = useState<FaceEmotionEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  // Load facial emotion history
  async function loadFaceHistory() {
    try {
      setHistoryLoading(true);
      setHistoryError("");

      const response = await fetch(
        "https://echo-journal2-0.onrender.com/face-emotion-history"
      );

      if (!response.ok) {
        throw new Error("Could not load facial emotion history.");
      }

      const data = await response.json();

      setHistory(
        Array.isArray(data.entries) ? data.entries : []
      );
    } catch (err) {
      console.error("History loading error:", err);
      setHistoryError("Unable to load facial emotion history.");
    } finally {
      setHistoryLoading(false);
    }
  }

  // Load AI models in the browser
  useEffect(() => {
    let active = true;

    async function loadModels() {
      try {
        setLoading(true);
        setError("");

        const api = await import("@vladmandic/face-api");

        await api.nets.tinyFaceDetector.loadFromUri("/models");
        await api.nets.faceExpressionNet.loadFromUri("/models");

        if (active) {
          setFaceapi(api);
          setModelsLoaded(true);
          setLoading(false);
        }
      } catch (err) {
        console.error("Model loading error:", err);

        if (active) {
          setError(
            "Could not load AI models. Please check the model files and refresh the page."
          );
          setLoading(false);
        }
      }
    }

    loadModels();

    return () => {
      active = false;
    };
  }, []);

  // Load history when page opens
  useEffect(() => {
    void loadFaceHistory();
  }, []);

  // Start camera
  async function startCamera() {
    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera access is not supported by this browser.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
        },
        audio: false,
      });

      const video = videoRef.current;

      if (video) {
        video.srcObject = stream;
        await video.play();
        setCameraOn(true);
      } else {
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch (err) {
      console.error("Camera error:", err);
      setError(
        "Camera permission denied or camera unavailable. Please allow camera access."
      );
    }
  }

  // Stop camera
  function stopCamera() {
    const video = videoRef.current;
    const stream = video?.srcObject as MediaStream | null;

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    if (video) {
      video.srcObject = null;
    }

    setCameraOn(false);
    setEmotion("Waiting...");
    setConfidence(0);
  }

  // Detect facial expression
  async function detectEmotion() {
    const video = videoRef.current;

    if (!faceapi || !video || video.readyState < 2) {
      return;
    }

    try {
      const result = await faceapi
        .detectSingleFace(
          video,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 224,
            scoreThreshold: 0.5,
          })
        )
        .withFaceExpressions();

      if (!result) {
        setEmotion("No face detected");
        setConfidence(0);
        return;
      }

      const expressions = result.expressions;

      const bestEmotion = Object.entries(expressions).sort(
        (a, b) => b[1] - a[1]
      )[0];

      if (bestEmotion) {
        const detectedEmotion = bestEmotion[0];

        const detectedConfidence = Number(
          (bestEmotion[1] * 100).toFixed(2)
        );

        setEmotion(detectedEmotion);
        setConfidence(detectedConfidence);
      }
    } catch (err) {
      console.error("Emotion detection error:", err);
      setError("Emotion detection failed. Please try again.");
    }
  }

  // Save current facial emotion
  async function saveCurrentEmotion() {
    if (
      !cameraOn ||
      emotion === "Waiting..." ||
      emotion === "No face detected"
    ) {
      setSaveMessage("Please detect a face before saving.");
      return;
    }

    try {
      setSaving(true);
      setSaveMessage("");
      setError("");

      const response = await fetch(
        "https://echo-journal2-0.onrender.com/save-face-emotion",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            emotion: emotion,
            confidence: confidence,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Could not save facial emotion.");
      }

      setSaveMessage(
        "Your facial emotion has been saved successfully!"
      );

      await loadFaceHistory();
    } catch (err) {
      console.error("Save emotion error:", err);
      setSaveMessage("Failed to save emotion. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // Run detection every second
  useEffect(() => {
    if (!cameraOn || !modelsLoaded) {
      return;
    }

    const interval = window.setInterval(() => {
      void detectEmotion();
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [cameraOn, modelsLoaded, faceapi]);

  // Stop camera when leaving page
  useEffect(() => {
    return () => {
      const video = videoRef.current;
      const stream = video?.srcObject as MediaStream | null;

      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // Calculate emotion counts
  const emotionCounts = history.reduce<Record<string, number>>(
    (counts, entry) => {
      const key = entry.emotion.toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
      return counts;
    },
    {}
  );

  // Prepare chart data
  const chartData = Object.entries(emotionCounts).map(
    ([name, count]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      count,
    })
  );

  // Calculate average confidence
  const averageConfidence =
    history.length > 0
      ? history.reduce(
          (total, entry) => total + Number(entry.confidence || 0),
          0
        ) / history.length
      : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-white px-5 py-10">
      <div className="max-w-5xl mx-auto space-y-7">

        {/* Page Header */}
        <header className="text-center space-y-3">
          <h1 className="text-3xl md:text-4xl font-bold">
            Face Emotion Detection
          </h1>

          <p className="text-slate-400">
            Echo Journal - Understand your facial expressions
          </p>
        </header>

        {/* Camera Section */}
        <section className="bg-slate-900 rounded-2xl p-5 space-y-5">

          <div className="text-center">
            <p className="text-sm text-slate-400">
              AI Model Status
            </p>

            <p
              className={`font-semibold mt-1 ${
                modelsLoaded
                  ? "text-green-400"
                  : error
                  ? "text-red-400"
                  : "text-yellow-400"
              }`}
            >
              {loading
                ? "Loading AI models..."
                : modelsLoaded
                ? "Models Loaded Successfully"
                : "Model Loading Failed"}
            </p>
          </div>

          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full max-h-[450px] rounded-xl bg-black object-cover"
          />

          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={startCamera}
              disabled={!modelsLoaded || cameraOn}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed px-6 py-3 rounded-xl font-semibold"
            >
              Start Camera
            </button>

            <button
              onClick={stopCamera}
              disabled={!cameraOn}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed px-6 py-3 rounded-xl font-semibold"
            >
              Stop Camera
            </button>
          </div>
        </section>

        {/* Emotion Analysis */}
        <section className="bg-slate-900 rounded-2xl p-7 text-center space-y-4">

          <h2 className="text-xl font-semibold">
            Emotion Analysis
          </h2>

          <p className="text-3xl font-bold capitalize text-blue-400">
            {emotion}
          </p>

          <p className="text-slate-400">
            Model confidence: {confidence}%
          </p>

          {cameraOn && (
            <p className="text-sm text-green-400">
              Camera is active - detecting expressions
            </p>
          )}

          <button
            onClick={saveCurrentEmotion}
            disabled={
              !cameraOn ||
              saving ||
              emotion === "Waiting..." ||
              emotion === "No face detected"
            }
            className="bg-green-600 hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed px-6 py-3 rounded-xl font-semibold"
          >
            {saving ? "Saving..." : "Save Current Emotion"}
          </button>

          {saveMessage && (
            <p
              className={`text-sm ${
                saveMessage.includes("successfully")
                  ? "text-green-400"
                  : "text-red-400"
              }`}
            >
              {saveMessage}
            </p>
          )}
        </section>

        {/* Facial Emotion History */}
        <section className="bg-slate-900 rounded-2xl p-6 space-y-6">

          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-2xl font-bold">
                Facial Emotion History
              </h2>

              <p className="text-sm text-slate-400 mt-1">
                Your previously saved facial expressions
              </p>
            </div>

            <button
              onClick={loadFaceHistory}
              disabled={historyLoading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-4 py-2 rounded-lg font-semibold"
            >
              {historyLoading ? "Refreshing..." : "Refresh History"}
            </button>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div className="bg-slate-800 rounded-xl p-5">
              <p className="text-slate-400 text-sm">
                Total Saved Records
              </p>

              <p className="text-4xl font-bold text-blue-400 mt-2">
                {history.length}
              </p>
            </div>

            <div className="bg-slate-800 rounded-xl p-5">
              <p className="text-slate-400 text-sm">
                Average Model Confidence
              </p>

              <p className="text-4xl font-bold text-green-400 mt-2">
                {averageConfidence.toFixed(2)}%
              </p>
            </div>
          </div>

          {/* Emotion Distribution */}
          <div>
            <h3 className="text-lg font-semibold mb-3">
              Emotion Distribution
            </h3>

            {history.length === 0 ? (
              <p className="text-slate-400 text-sm">
                No emotion records available yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(emotionCounts).map(
                  ([emotionName, count]) => (
                    <div
                      key={emotionName}
                      className="bg-slate-800 rounded-xl p-4"
                    >
                      <p className="capitalize text-slate-300">
                        {emotionName}
                      </p>

                      <p className="text-2xl font-bold text-blue-400 mt-1">
                        {count}
                      </p>

                      <p className="text-xs text-slate-400">
                        {(
                          (count / history.length) *
                          100
                        ).toFixed(1)}
                        %
                      </p>
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          {/* Facial Emotion Analytics */}
          <div className="space-y-5">
            <h3 className="text-xl font-bold">
              Facial Emotion Analytics
            </h3>

            {history.length === 0 ? (
              <p className="text-slate-400 text-sm">
                Save some facial emotion records to see your analytics.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {/* Pie Chart */}
                <div className="bg-slate-800 rounded-xl p-4">
                  <h4 className="font-semibold mb-4">
                    Emotion Percentage
                  </h4>

                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                        label={({ name, percent }) =>
                          `${name} ${(
                            (percent ?? 0) * 100
                          ).toFixed(1)}%`
                        }
                      >
                        {chartData.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={
                              CHART_COLORS[
                                index % CHART_COLORS.length
                              ]
                            }
                          />
                        ))}
                      </Pie>

                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Bar Chart */}
                <div className="bg-slate-800 rounded-xl p-4">
                  <h4 className="font-semibold mb-4">
                    Emotion Record Count
                  </h4>

                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#475569"
                      />

                      <XAxis
                        dataKey="name"
                        stroke="#cbd5e1"
                      />

                      <YAxis
                        allowDecimals={false}
                        stroke="#cbd5e1"
                      />

                      <Tooltip />

                      <Bar
                        dataKey="count"
                        name="Saved Records"
                        fill="#3b82f6"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

              </div>
            )}
          </div>

          {/* History Loading */}
          {historyLoading && (
            <p className="text-yellow-400 text-center">
              Loading facial emotion history...
            </p>
          )}

          {/* History Error */}
          {historyError && (
            <p className="text-red-400 text-center">
              {historyError}
            </p>
          )}

          {/* Recent Records */}
          <div>
            <h3 className="text-lg font-semibold mb-3">
              Saved Records
            </h3>

            {!historyLoading &&
              history.length === 0 &&
              !historyError && (
                <p className="text-slate-400 text-center py-5">
                  No saved facial emotions yet. Start your camera and save
                  your first emotion!
                </p>
              )}

            <div className="space-y-3">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="bg-slate-800 rounded-xl p-4 flex flex-wrap justify-between items-center gap-3"
                >
                  <div>
                    <p className="text-lg font-semibold capitalize text-blue-400">
                      {entry.emotion}
                    </p>

                    <p className="text-xs text-slate-400 mt-1">
                      {entry.created_at}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold">
                      {Number(entry.confidence).toFixed(2)}%
                    </p>

                    <p className="text-xs text-slate-400">
                      Confidence
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Error Message */}
        {error && (
          <div className="bg-red-950 border border-red-700 rounded-xl p-4 text-red-300">
            {error}
          </div>
        )}

        {/* Disclaimer */}
        <p className="text-xs text-center text-slate-500">
          Facial expression predictions are estimates and do not reliably
          establish a person's actual emotional state. They are not medical
          diagnoses.
        </p>

      </div>
    </main>
  );
}
