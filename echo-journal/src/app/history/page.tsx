
"use client";

import { jsPDF } from "jspdf";
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

type JournalEntry = {
  id: number;
  text: string;
  emotion: string;
  confidence: number;
  created_at: string;
};
type FaceEntry = {
  id: number;
  emotion: string;
  confidence: number;
  created_at: string;
};

type VoiceEntry = {
  id: number;
  emotion: string;
  confidence: number;
  duration_seconds: number;
  created_at: string;
};
const emotionColors: Record<string, string> = {
  joy: "#a78bfa",
  sadness: "#60a5fa",
  anger: "#f87171",
  fear: "#fbbf24",
  disgust: "#4ade80",
  surprise: "#f472b6",
  neutral: "#9ca3af",
};

const emotionEmoji: Record<string, string> = {
  joy: "😊",
  sadness: "😢",
  anger: "😠",
  fear: "😨",
  disgust: "🤢",
  surprise: "😲",
  neutral: "😐",
};

export default function HistoryPage() {
  const [history, setHistory] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [insights, setInsights] = useState<any>(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
const [faceHistory, setFaceHistory] = useState<FaceEntry[]>([]);
const [voiceHistory, setVoiceHistory] = useState<VoiceEntry[]>([]);
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await fetch(
          "https://echo-journal2-0.onrender.com/journal-history"
        );

        if (!response.ok) {
          throw new Error("Unable to load history");
        }

        const data = await response.json();
        setHistory(data.history);
      } catch {
        setError("Could not connect to Echo AI. Please start the backend.");
      } finally {
        setLoading(false);
      }
    };

    const fetchInsights = async () => {
      try {
        const response = await fetch(
          "https://echo-journal2-0.onrender.com/wellness-insights"
        );

        if (!response.ok) {
          throw new Error("Unable to load wellness insights");
        }

        const data = await response.json();
        setInsights(data);
      } catch (error) {
        console.error("Wellness insights error:", error);
      } finally {
        setInsightsLoading(false);
      }
    };

    fetchHistory();
fetchInsights();

const fetchMultimodalHistory = async () => {
  try {
    const [faceResponse, voiceResponse] = await Promise.all([
      fetch("https://echo-journal2-0.onrender.com/face-emotion-history"),
      fetch("https://echo-journal2-0.onrender.com/voice-emotion-history"),
    ]);

    if (faceResponse.ok) {
      const faceData = await faceResponse.json();
      setFaceHistory(faceData.entries || []);
    }

    if (voiceResponse.ok) {
      const voiceData = await voiceResponse.json();
      setVoiceHistory(voiceData.entries || []);
    }
  } catch (error) {
    console.error("Multimodal history error:", error);
  }
};

fetchMultimodalHistory();
  }, []);
// ==================================
// MULTIMODAL EMOTION ANALYTICS
// ==================================

const normalizeEmotion = (emotion: string) => {
  const value = emotion.toLowerCase();

  const aliases: Record<string, string> = {
    happy: "joy",
    sad: "sadness",
  };

  return aliases[value] || value;
};

const totalFaceEntries = faceHistory.length;
const totalVoiceEntries = voiceHistory.length;

const totalMultimodalEntries =
  history.length + totalFaceEntries + totalVoiceEntries;

const combinedEmotionCounts: Record<string, number> = {};

[...history, ...faceHistory, ...voiceHistory].forEach((entry) => {
  const emotion = normalizeEmotion(entry.emotion);

  combinedEmotionCounts[emotion] =
    (combinedEmotionCounts[emotion] || 0) + 1;
});
  // Calculate total entries
  const totalEntries = history.length;

  // Calculate average confidence
  const averageConfidence = totalEntries
    ? history.reduce((sum, entry) => sum + entry.confidence, 0) /
      totalEntries
    : 0;

  // Count each emotion
  const emotionCounts: Record<string, number> = {};

  history.forEach((entry) => {
    const emotion = entry.emotion.toLowerCase();

    emotionCounts[emotion] =
      (emotionCounts[emotion] || 0) + 1;
  });

  // Find most frequent emotion
  const mostCommonEmotion =
    Object.entries(emotionCounts).sort(
      (a, b) => b[1] - a[1]
    )[0]?.[0] || "None yet";
// Find the latest journal entry
const latestEntry =
  history.length > 0
    ? [...history].sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      )[0]
    : null;

// Get the latest detected emotion
const latestEmotion =
  latestEntry?.emotion.toLowerCase() || "None yet";
  // Prepare daily emotion data
  const dailyEmotionData: Record<
    string,
    Record<string, string | number>
  > = {};

  history.forEach((entry) => {
    const date = entry.created_at.slice(0, 10);
    const emotion = entry.emotion.toLowerCase();

    if (!dailyEmotionData[date]) {
      dailyEmotionData[date] = { date };
    }

    const currentCount = Number(
      dailyEmotionData[date][emotion] || 0
    );

    dailyEmotionData[date][emotion] = currentCount + 1;
  });

  // Sort daily chart data
  const chartData = Object.values(dailyEmotionData).sort(
    (a, b) => String(a.date).localeCompare(String(b.date))
  );

  // Prepare weekly emotion data
  const weeklyEmotionData: Record<string, any> = {};

  history.forEach((entry) => {
    const entryDate = new Date(entry.created_at);
    const day = entryDate.getDay();

    const monday = new Date(entryDate);
    monday.setDate(entryDate.getDate() - ((day + 6) % 7));

    const weekKey = monday.toISOString().slice(0, 10);
    const emotion = entry.emotion.toLowerCase();

    if (!weeklyEmotionData[weekKey]) {
      weeklyEmotionData[weekKey] = {
        week: weekKey,
        joy: 0,
        sadness: 0,
        anger: 0,
        fear: 0,
        disgust: 0,
        surprise: 0,
        neutral: 0,
      };
    }

    if (emotion in weeklyEmotionData[weekKey]) {
      weeklyEmotionData[weekKey][emotion]++;
    }
  });

  const weeklyChartData = Object.values(weeklyEmotionData).sort(
    (a, b) => a.week.localeCompare(b.week)
  );

  // ==================================
  // AUTOMATIC MOOD INSIGHTS
  // ==================================

  const positiveCount = history.filter((entry) =>
    ["joy", "surprise"].includes(entry.emotion.toLowerCase())
  ).length;

  const stressCount = history.filter((entry) =>
    ["anger", "fear", "sadness", "disgust"].includes(
      entry.emotion.toLowerCase()
    )
  ).length;

  const moodInsights: string[] = [];

  if (totalEntries === 0) {
    moodInsights.push(
      "Start writing journal entries to discover your emotional patterns."
    );
  } else {
    if (positiveCount > 0) {
      moodInsights.push(
        `You recorded ${positiveCount} positive emotional ${
          positiveCount === 1 ? "entry" : "entries"
        }. Keep doing activities that make you feel good!`
      );
    }

    if (stressCount > 0) {
      moodInsights.push(
        `You recorded ${stressCount} entries involving difficult emotions. Try relaxation, exercise, or talking to someone you trust.`
      );
    }

    if (positiveCount > 0 && stressCount > 0) {
      moodInsights.push(
        "Your journal shows a mix of positive and challenging emotions. Remember that experiencing different emotions is normal."
      );
    }

    if (positiveCount === 0 && stressCount === 0) {
      moodInsights.push(
        "Your entries show a different emotional pattern. Continue journaling to understand it better."
      );
    }
  }
    // ==================================
  // PERSONALIZED MOOD RECOMMENDATIONS
  // ==================================

  const recommendations: Record<
    string,
    { title: string; tips: string[]; emoji: string }
  > = {
    joy: {
      title: "Keep Your Positive Energy",
      emoji: "😊",
      tips: [
        "Continue activities that make you happy.",
        "Celebrate your small achievements.",
        "Maintain a healthy sleep routine.",
      ],
    },
    anger: {
      title: "Relax and Release Tension",
      emoji: "😠",
      tips: [
        "Try slow, deep breathing for a few minutes.",
        "Take a short break from stressful activities.",
        "Write down what is bothering you.",
      ],
    },
    sadness: {
      title: "Take Care of Yourself",
      emoji: "😢",
      tips: [
        "Talk to someone you trust.",
        "Try a gentle walk or light exercise.",
        "Give yourself time to rest and express your feelings.",
      ],
    },
    fear: {
      title: "Find Your Calm",
      emoji: "😨",
      tips: [
        "Try a simple grounding exercise.",
        "Take slow and steady breaths.",
        "Focus on one manageable task at a time.",
      ],
    },
    disgust: {
      title: "Create a Comfortable Space",
      emoji: "🤢",
      tips: [
        "Take a moment away from uncomfortable situations.",
        "Spend some time in a pleasant environment.",
        "Write about what triggered this feeling.",
      ],
    },
    surprise: {
      title: "Explore Your Experience",
      emoji: "😲",
      tips: [
        "Reflect on what surprised you.",
        "Write down what you learned from the experience.",
        "Take time to process unexpected changes.",
      ],
    },
    neutral: {
      title: "Maintain Your Balance",
      emoji: "😐",
      tips: [
        "Maintain your regular daily routine.",
        "Try a new activity or hobby.",
        "Continue recording your thoughts.",
      ],
    },
  };

 const personalizedRecommendations =
  totalEntries === 0
    ? []
    : recommendations[latestEmotion]
      ? [recommendations[latestEmotion]]
      : [];

  // Calculate mood statistics by unique day
  const dailyMoodCounts: Record<string, Record<string, number>> = {};

  history.forEach((entry) => {
    const date = entry.created_at.slice(0, 10);
    const emotion = entry.emotion.toLowerCase();

    if (!dailyMoodCounts[date]) {
      dailyMoodCounts[date] = {};
    }

    dailyMoodCounts[date][emotion] =
      (dailyMoodCounts[date][emotion] || 0) + 1;
  });

  // Count unique days containing selected emotions
  const countDaysWithEmotion = (emotions: string[]) =>
    Object.values(dailyMoodCounts).filter((day) =>
      emotions.some((emotion) => (day[emotion] || 0) > 0)
    ).length;

  const happyDays = countDaysWithEmotion(["joy"]);
  const sadDays = countDaysWithEmotion(["sadness"]);

  const stressDays = countDaysWithEmotion([
    "anger",
    "fear",
    "sadness",
  ]);

  // Find happiest day
  const happiestDay =
    Object.entries(dailyMoodCounts)
      .filter(([, counts]) => (counts["joy"] || 0) > 0)
      .sort(
        (a, b) => (b[1]["joy"] || 0) - (a[1]["joy"] || 0)
      )[0]?.[0] || "Not yet";

 
// Download complete multimodal wellness report
const downloadReport = () => {
  const doc = new jsPDF();

  let y = 20;
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = 170;

  // Add text and automatically create new pages
  const addText = (
    text: string,
    fontSize = 10,
    spacing = 6,
    indent = 0
  ) => {
    doc.setFontSize(fontSize);

    const lines = doc.splitTextToSize(
      text,
      contentWidth - indent
    );

    lines.forEach((line: string) => {
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 20;
      }

      doc.text(line, margin + indent, y);
      y += spacing;
    });
  };

  // Section heading
  const addHeading = (heading: string) => {
    y += 5;

    if (y > pageHeight - 25) {
      doc.addPage();
      y = 20;
    }

    doc.setFont("helvetica", "bold");
    addText(heading, 15, 8);
    doc.setFont("helvetica", "normal");
    y += 3;
  };

  // Calculate average confidence
  const calculateAverage = (
    entries: { confidence: number }[]
  ) => {
    if (entries.length === 0) return 0;

    return (
      entries.reduce(
        (sum, entry) => sum + entry.confidence,
        0
      ) / entries.length
    );
  };

  // ==================================
  // 1. REPORT TITLE
  // ==================================

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);

  doc.text("Echo Journal", margin, y);
  y += 10;

  doc.setFontSize(16);
  doc.text("Complete Wellness Report", margin, y);
  y += 10;

  doc.setFont("helvetica", "normal");

  addText(
    `Generated on: ${new Date().toLocaleString()}`,
    10
  );

  // ==================================
  // 2. JOURNAL MOOD STATISTICS
  // ==================================

  addHeading("1. Journal Mood Statistics");

  addText(`Total Journal Entries: ${totalEntries}`);
  addText(
    `Average Journal Confidence: ${averageConfidence.toFixed(2)}%`
  );
  addText(`Most Frequent Emotion: ${mostCommonEmotion}`);
  addText(`Happy Days: ${happyDays}`);
  addText(`Sad Days: ${sadDays}`);
  addText(`Stress-associated Days: ${stressDays}`);
  addText(`Happiest Day: ${happiestDay}`);

  // ==================================
  // 3. MULTIMODAL OVERVIEW
  // ==================================

  addHeading("2. Multimodal Emotion Overview");

  addText(
    `Total Emotion Records: ${totalMultimodalEntries}`
  );
  addText(`Text Records: ${history.length}`);
  addText(`Face Records: ${faceHistory.length}`);
  addText(`Voice Records: ${voiceHistory.length}`);

  addText(
    `Average Face Confidence: ${calculateAverage(faceHistory).toFixed(2)}%`
  );

  addText(
    `Average Voice Confidence: ${calculateAverage(voiceHistory).toFixed(2)}%`
  );

  // ==================================
  // 4. COMBINED EMOTION DISTRIBUTION
  // ==================================

  addHeading("3. Combined Emotion Distribution");

  const sortedEmotions = Object.entries(
    combinedEmotionCounts
  ).sort((a, b) => b[1] - a[1]);

  if (sortedEmotions.length === 0) {
    addText("No emotion records available.");
  } else {
    sortedEmotions.forEach(([emotion, count]) => {
      const percentage =
        totalMultimodalEntries > 0
          ? (count / totalMultimodalEntries) * 100
          : 0;

      addText(
        `${emotion}: ${count} records (${percentage.toFixed(1)}%)`
      );
    });
  }

  // ==================================
  // 5. JOURNAL HISTORY
  // ==================================

  addHeading("4. Journal History");

  if (history.length === 0) {
    addText("No journal entries available.");
  } else {
    history.forEach((entry, index) => {
      addText(
        `${index + 1}. Emotion: ${entry.emotion} | Confidence: ${entry.confidence}%`,
        10
      );

      addText(`Date: ${entry.created_at}`, 9);
      addText(`Journal: ${entry.text}`, 10, 5, 5);

      y += 4;
    });
  }

  // ==================================
  // 6. FACE EMOTION HISTORY
  // ==================================

  addHeading("5. Face Emotion History");

  if (faceHistory.length === 0) {
    addText("No face emotion records available.");
  } else {
    faceHistory.forEach((entry, index) => {
      addText(
        `${index + 1}. Emotion: ${entry.emotion} | Confidence: ${entry.confidence}%`,
        10
      );

      addText(`Date: ${entry.created_at}`, 9);
      y += 3;
    });
  }

  // ==================================
  // 7. VOICE EMOTION HISTORY
  // ==================================

  addHeading("6. Voice Emotion History");

  if (voiceHistory.length === 0) {
    addText("No voice emotion records available.");
  } else {
    voiceHistory.forEach((entry, index) => {
      addText(
        `${index + 1}. Emotion: ${entry.emotion} | Confidence: ${entry.confidence}%`,
        10
      );

      addText(
        `Duration: ${Number(entry.duration_seconds).toFixed(2)} seconds`,
        9
      );

      addText(`Date: ${entry.created_at}`, 9);
      y += 3;
    });
  }

  // ==================================
  // 8. DISCLAIMER
  // ==================================

  addHeading("7. Important Disclaimer");

  addText(
    "All emotion predictions and confidence values are AI-generated estimates. They are not medical diagnoses, clinical assessments, or professional healthcare advice."
  );

  // ==================================
  // SAVE PDF
  // ==================================

  doc.save("Echo-Journal-Complete-Wellness-Report.pdf");
};

  return (
    <main className="min-h-screen bg-[#0b0b14] text-white p-5 md:p-10">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-10">
          <p className="text-purple-400 text-sm font-semibold tracking-widest uppercase">
            Your personal wellness space
          </p>

          <h1 className="text-3xl md:text-5xl font-bold mt-3">
            Emotional Dashboard
          </h1>

          <a
            href="/calendar"
            className="inline-flex items-center gap-2 mt-5 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold transition"
          >
            📅 Open Mood Calendar
          </a>

          <p className="text-gray-400 mt-3">
            Understand your emotions and explore your journey.
          </p>
        </div>

        {/* Download Report */}
        <button
          onClick={downloadReport}
          disabled={loading || !!error}
          className="mb-8 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold transition"
        >
          📄 Download Wellness Report
        </button>

        {loading && (
          <p className="text-purple-300">Loading your analytics...</p>
        )}

        {error && (
          <p className="text-red-400">{error}</p>
        )}

        {!loading && !error && (
          <>
            {/* Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

              <div className="bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
                <p className="text-gray-400 text-sm">
                  Total Journal Entries
                </p>
                <h2 className="text-4xl font-bold text-purple-400 mt-3">
                  {totalEntries}
                </h2>
                <p className="text-gray-500 text-sm mt-2">
                  Your saved memories
                </p>
              </div>

              <div className="bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
                <p className="text-gray-400 text-sm">
                  Average Confidence
                </p>
                <h2 className="text-4xl font-bold text-purple-400 mt-3">
                  {averageConfidence.toFixed(2)}%
                </h2>
                <p className="text-gray-500 text-sm mt-2">
                  AI prediction confidence
                </p>
              </div>

              <div className="bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
                <p className="text-gray-400 text-sm">
                  Most Detected Emotion
                </p>
                <h2 className="text-3xl font-bold text-purple-400 mt-3 capitalize">
                  {mostCommonEmotion}
                </h2>
                <p className="text-gray-500 text-sm mt-2">
                  Based on saved entries
                </p>
              </div>

            </div>
{/* MULTIMODAL EMOTION OVERVIEW */}
<section className="mt-10">
  <h2 className="text-2xl font-bold mb-2">
    🧠 Multimodal Emotion Overview
  </h2>

  <p className="text-gray-400 text-sm mb-6">
    Your emotional data collected through text, facial expressions,
    and voice analysis.
  </p>

  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

    <div className="bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
      <p className="text-gray-400 text-sm">Total Emotion Records</p>
      <h3 className="text-4xl font-bold text-purple-400 mt-3">
        {totalMultimodalEntries}
      </h3>
      <p className="text-gray-500 text-sm mt-2">All three sources combined</p>
    </div>

    <div className="bg-[#171722] border border-blue-500/20 rounded-2xl p-6">
      <p className="text-gray-400 text-sm">Text Entries</p>
      <h3 className="text-4xl font-bold text-blue-400 mt-3">
        {history.length}
      </h3>
      <p className="text-gray-500 text-sm mt-2">Journal emotion analysis</p>
    </div>

    <div className="bg-[#171722] border border-green-500/20 rounded-2xl p-6">
      <p className="text-gray-400 text-sm">Face Records</p>
      <h3 className="text-4xl font-bold text-green-400 mt-3">
        {totalFaceEntries}
      </h3>
      <p className="text-gray-500 text-sm mt-2">Facial emotion analysis</p>
    </div>

    <div className="bg-[#171722] border border-yellow-500/20 rounded-2xl p-6">
      <p className="text-gray-400 text-sm">Voice Records</p>
      <h3 className="text-4xl font-bold text-yellow-400 mt-3">
        {totalVoiceEntries}
      </h3>
      <p className="text-gray-500 text-sm mt-2">Voice emotion analysis</p>
    </div>

  </div>

  <div className="mt-6 bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
    <h3 className="text-xl font-bold mb-5">
      📊 Combined Emotion Distribution
    </h3>

    {totalMultimodalEntries === 0 ? (
      <p className="text-gray-400">
        Your combined emotion analytics will appear here after your first analysis.
      </p>
    ) : (
      <div className="space-y-5">
        {Object.entries(combinedEmotionCounts)
          .sort((a, b) => b[1] - a[1])
          .map(([emotion, count]) => {
            const percentage =
              (count / totalMultimodalEntries) * 100;

            return (
              <div key={emotion}>
                <div className="flex justify-between mb-2">
                  <span className="capitalize">
                    {emotionEmoji[emotion] || "💭"} {emotion}
                  </span>

                  <span className="text-gray-400 text-sm">
                    {count} records ({percentage.toFixed(1)}%)
                  </span>
                </div>

                <div className="w-full bg-[#292938] h-3 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: emotionColors[emotion] || "#a78bfa",
                    }}
                  />
                </div>
              </div>
            );
          })}
      </div>
    )}
  </div>
</section>
            {/* Mood Statistics */}
            <section className="mt-10">
              <h2 className="text-2xl font-bold mb-2">
                📊 Mood Statistics
              </h2>

              <p className="text-gray-400 text-sm mb-6">
                A summary of your emotional journey based on saved journal entries.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

                <div className="bg-[#171722] border border-green-500/20 rounded-2xl p-6">
                  <p className="text-gray-400 text-sm">Happy Days</p>
                  <h3 className="text-4xl font-bold text-green-400 mt-3">
                    😊 {happyDays}
                  </h3>
                  <p className="text-gray-500 text-sm mt-2">
                    Days containing joy entries
                  </p>
                </div>

                <div className="bg-[#171722] border border-blue-500/20 rounded-2xl p-6">
                  <p className="text-gray-400 text-sm">Sad Days</p>
                  <h3 className="text-4xl font-bold text-blue-400 mt-3">
                    😢 {sadDays}
                  </h3>
                  <p className="text-gray-500 text-sm mt-2">
                    Days containing sadness entries
                  </p>
                </div>

                <div className="bg-[#171722] border border-red-500/20 rounded-2xl p-6">
                  <p className="text-gray-400 text-sm">Stress-associated Days</p>
                  <h3 className="text-4xl font-bold text-red-400 mt-3">
                    😠 {stressDays}
                  </h3>
                  <p className="text-gray-500 text-sm mt-2">
                    Days containing anger, fear or sadness
                  </p>
                </div>

                <div className="bg-[#171722] border border-yellow-500/20 rounded-2xl p-6">
                  <p className="text-gray-400 text-sm">Happiest Day</p>
                  <h3 className="text-xl font-bold text-yellow-400 mt-3">
                    🏆 {happiestDay}
                  </h3>
                  <p className="text-gray-500 text-sm mt-2">
                    Day with the most joy entries
                  </p>
                </div>

                <div className="bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
                  <p className="text-gray-400 text-sm">Most Frequent Emotion</p>
                  <h3 className="text-2xl font-bold text-purple-400 mt-3 capitalize">
                    {emotionEmoji[mostCommonEmotion] || "💭"} {mostCommonEmotion}
                  </h3>
                  <p className="text-gray-500 text-sm mt-2">
                    Based on all saved entries
                  </p>
                </div>

              </div>
            </section>

            {/* Existing AI Wellness Insights */}
            <section className="mt-10 bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
              <h2 className="text-2xl font-bold">
                ✨ AI Wellness Insights
              </h2>

              <p className="text-gray-400 text-sm mt-2 mb-6">
                Understand your emotional patterns and discover helpful suggestions.
              </p>

              {insightsLoading ? (
                <p className="text-purple-300">
                  Generating your wellness insights...
                </p>
              ) : insights ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                  <div className="bg-[#222232] rounded-xl p-5">
                    <h3 className="font-bold text-purple-300">
                      🧠 Emotion Patterns
                    </h3>

                    <p className="text-gray-300 mt-3 capitalize">
                      Most detected emotion:{" "}
                      <strong>
                        {insights.emotion_patterns?.most_common_emotion || "None"}
                      </strong>
                    </p>

                    <p className="text-gray-400 text-sm mt-2">
                      Your saved emotion detections help reveal patterns over time.
                    </p>
                  </div>

                  <div className="bg-[#222232] rounded-xl p-5">
                    <h3 className="font-bold text-yellow-300">
                      💛 Stress Awareness
                    </h3>

                    <p className="text-gray-300 mt-3 leading-relaxed">
                      {insights.stress_awareness}
                    </p>
                  </div>

                  <div className="bg-[#222232] rounded-xl p-5">
                    <h3 className="font-bold text-green-300">
                      🌱 Positive Progress
                    </h3>

                    <p className="text-gray-300 mt-3 leading-relaxed">
                      {insights.positive_progress}
                    </p>
                  </div>

                  <div className="bg-[#222232] rounded-xl p-5">
                    <h3 className="font-bold text-blue-300">
                      💡 Daily Wellness Tips
                    </h3>

                    <ul className="text-gray-300 text-sm mt-3 space-y-3">
                      {insights.wellness_tips?.map(
                        (tip: string, index: number) => (
                          <li key={index}>• {tip}</li>
                        )
                      )}
                    </ul>
                  </div>

                </div>
              ) : (
                <p className="text-gray-400">
                  Wellness insights are currently unavailable.
                </p>
              )}

              <p className="text-gray-500 text-xs mt-6">
                {insights?.disclaimer ||
                  "Insights are estimates based on saved emotion detections, not medical assessments."}
              </p>
            </section>

            {/* NEW: Automatic Mood Insights */}
            <section className="mt-10 bg-[#171722] border border-purple-500/30 rounded-2xl p-6">
              <h2 className="text-2xl font-bold">
                🔍 Your Personal Mood Insights
              </h2>

              <p className="text-gray-400 text-sm mt-2 mb-6">
                Automatic observations based on your saved journal entries.
              </p>

              <div className="space-y-4">
                {moodInsights.map((insight, index) => (
                  <div
                    key={index}
                    className="bg-[#222232] border border-purple-500/10 rounded-xl p-5 flex gap-3"
                  >
                    <span className="text-xl">
                      {index === 0 ? "🌟" : index === 1 ? "💛" : "🧠"}
                    </span>

                    <p className="text-gray-300 leading-relaxed">
                      {insight}
                    </p>
                  </div>
                ))}
              </div>

              <p className="text-gray-500 text-xs mt-6">
                These observations are based on recorded emotions and are not medical assessments.
              </p>
            </section>
           
{/* SMART WELLNESS RECOMMENDATIONS 2.0 */}
<section className="mt-10 bg-[#171722] border border-green-500/20 rounded-2xl p-6">

  <h2 className="text-2xl font-bold">
    💚 Smart Wellness Recommendations 2.0
  </h2>

  <p className="text-gray-400 text-sm mt-2 mb-6">
    Practical suggestions based on your latest emotion and recent journal entries.
  </p>

  {insightsLoading ? (
    <p className="text-purple-300">
      Preparing your personalized wellness suggestions...
    </p>
  ) : insights ? (
    <div className="space-y-6">

      {/* Latest Emotion */}
      <div className="bg-[#222232] rounded-xl p-5">
        <h3 className="text-lg font-bold text-purple-300">
          🧠 Your Latest Emotion
        </h3>

        <p className="text-2xl font-bold text-white mt-3 capitalize">
          {emotionEmoji[insights.latest_emotion] || "💭"}{" "}
          {insights.latest_emotion || "Not available"}
        </p>

        <p className="text-gray-400 text-sm mt-2">
          Based on your most recent journal entry.
        </p>
      </div>

      {/* Recent Mood Patterns */}
      <div className="bg-[#222232] rounded-xl p-5">
        <h3 className="text-lg font-bold text-blue-300">
          📊 Recent Mood Patterns
        </h3>

        <p className="text-gray-400 text-sm mt-2">
          Entries analyzed:{" "}
          {insights.recent_patterns?.entries_analyzed || 0}
        </p>

        <div className="mt-4 space-y-3">
          {Object.entries(
            insights.recent_patterns?.emotion_counts || {}
          ).map(([emotion, count]) => (
            <div
              key={emotion}
              className="flex justify-between items-center"
            >
              <span className="text-gray-300 capitalize">
                {emotionEmoji[emotion] || "💭"} {emotion}
              </span>

              <span className="text-purple-300 font-semibold">
                {String(count)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Personalized Recommendations */}
      <div className="bg-[#222232] rounded-xl p-5">
        <h3 className="text-lg font-bold text-green-300">
          ✨ Your Personalized Action Plan
        </h3>

        {insights.personalized_recommendations?.length > 0 ? (
          <div className="mt-4 space-y-4">
            {insights.personalized_recommendations.map(
              (recommendation: string, index: number) => (
                <div
                  key={index}
                  className="flex gap-3 items-start"
                >
                  <span className="text-green-400 font-bold">
                    {index + 1}.
                  </span>

                  <p className="text-gray-300 leading-relaxed">
                    {recommendation}
                  </p>
                </div>
              )
            )}
          </div>
        ) : (
          <p className="text-gray-400 mt-3">
            Start journaling to receive personalized suggestions.
          </p>
        )}
      </div>

      {/* General Wellness Tips */}
      <div className="bg-[#222232] rounded-xl p-5">
        <h3 className="text-lg font-bold text-yellow-300">
          🌱 Daily Wellness Actions
        </h3>

        <ul className="mt-4 space-y-3">
          {insights.wellness_tips?.map(
            (tip: string, index: number) => (
              <li key={index} className="flex gap-3">
                <span className="text-yellow-400">✓</span>
                <span className="text-gray-300">{tip}</span>
              </li>
            )
          )}
        </ul>
      </div>

    </div>
  ) : (
    <p className="text-gray-400">
      Smart wellness recommendations are currently unavailable.
    </p>
  )}

  <p className="text-gray-500 text-xs mt-6">
    Recommendations are based on estimated emotion labels and
    simple journal-text keyword matching. They are not medical advice.
  </p>

</section>


            {/* Emotion Distribution */}
            <section className="mt-10 bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
              <h2 className="text-xl font-bold">
                Emotion Distribution
              </h2>

              <p className="text-gray-400 text-sm mt-2 mb-7">
                How often each emotion appears in your journal.
              </p>

              {totalEntries === 0 ? (
                <p className="text-gray-400">
                  Your emotion analytics will appear here after your first entry.
                </p>
              ) : (
                <div className="space-y-6">
                  {Object.entries(emotionCounts)
                    .sort((a, b) => b[1] - a[1])
                    .map(([emotion, count]) => {
                      const percentage = (count / totalEntries) * 100;

                      return (
                        <div key={emotion}>
                          <div className="flex justify-between mb-2">
                            <span className="capitalize font-medium">
                              {emotionEmoji[emotion] || "💭"} {emotion}
                            </span>

                            <span className="text-gray-400 text-sm">
                              {count} entries ({percentage.toFixed(0)}%)
                            </span>
                          </div>

                          <div className="w-full bg-[#292938] h-3 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor:
                                  emotionColors[emotion] || "#a78bfa",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </section>

            {/* Daily Emotional Trends */}
            <section className="mt-10 bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
              <h2 className="text-xl font-bold">
                Daily Emotional Trends
              </h2>

              <p className="text-gray-400 text-sm mt-2 mb-7">
                Track how often different emotions appear each day.
              </p>

              {chartData.length === 0 ? (
                <p className="text-gray-400">
                  Your emotional trends will appear after your first journal entry.
                </p>
              ) : (
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#343447"
                      />

                      <XAxis dataKey="date" stroke="#9ca3af" />

                      <YAxis
                        allowDecimals={false}
                        stroke="#9ca3af"
                      />

                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#171722",
                          border: "1px solid #6b46c1",
                          borderRadius: "12px",
                          color: "#ffffff",
                        }}
                      />

                      <Legend />

                      <Bar dataKey="joy" stackId="a" fill="#a78bfa" />
                      <Bar dataKey="sadness" stackId="a" fill="#60a5fa" />
                      <Bar dataKey="anger" stackId="a" fill="#f87171" />
                      <Bar dataKey="fear" stackId="a" fill="#fbbf24" />
                      <Bar dataKey="disgust" stackId="a" fill="#4ade80" />
                      <Bar dataKey="surprise" stackId="a" fill="#f472b6" />
                      <Bar dataKey="neutral" stackId="a" fill="#9ca3af" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Weekly Mood Trends */}
            <section className="mt-10 bg-[#171722] border border-purple-500/20 rounded-2xl p-6">
              <h2 className="text-xl font-bold">
                📈 Weekly Mood Trends
              </h2>

              <p className="text-gray-400 text-sm mt-2 mb-7">
                Understand how your emotions change from week to week.
              </p>

              {weeklyChartData.length === 0 ? (
                <p className="text-gray-400">
                  Your weekly mood trends will appear after your first journal entry.
                </p>
              ) : (
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyChartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#343447"
                      />

                      <XAxis dataKey="week" stroke="#9ca3af" />

                      <YAxis
                        allowDecimals={false}
                        stroke="#9ca3af"
                      />

                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#171722",
                          border: "1px solid #6b46c1",
                          borderRadius: "12px",
                          color: "#ffffff",
                        }}
                      />

                      <Legend />

                      <Bar dataKey="joy" stackId="a" fill="#a78bfa" />
                      <Bar dataKey="sadness" stackId="a" fill="#60a5fa" />
                      <Bar dataKey="anger" stackId="a" fill="#f87171" />
                      <Bar dataKey="fear" stackId="a" fill="#fbbf24" />
                      <Bar dataKey="disgust" stackId="a" fill="#4ade80" />
                      <Bar dataKey="surprise" stackId="a" fill="#f472b6" />
                      <Bar dataKey="neutral" stackId="a" fill="#9ca3af" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Journal History */}
            <section className="mt-10">
              <h2 className="text-2xl font-bold">
                Your Journal History
              </h2>

              <p className="text-gray-400 text-sm mt-2 mb-6">
                All your previously saved emotional entries.
              </p>

              {history.length === 0 ? (
                <div className="bg-[#171722] rounded-2xl p-8 text-center">
                  <p className="text-gray-300">
                    No journal entries yet.
                  </p>
                  <p className="text-gray-500 text-sm mt-2">
                    Start chatting with Echo AI to build your history.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {history.map((entry) => (
                    <article
                      key={entry.id}
                      className="bg-[#171722] border border-purple-500/20 rounded-2xl p-6 hover:border-purple-400/50 transition"
                    >
                      <div className="flex flex-wrap justify-between gap-3">
                        <span className="text-purple-300 font-semibold capitalize">
                          {emotionEmoji[entry.emotion] || "💭"}{" "}
                          {entry.emotion}
                        </span>

                        <span className="text-gray-500 text-sm">
                          {entry.created_at}
                        </span>
                      </div>

                      <p className="text-gray-200 mt-4 leading-relaxed">
                        {entry.text}
                      </p>

                      <p className="text-gray-400 text-sm mt-4">
                        Confidence: {entry.confidence}%
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <p className="text-gray-500 text-xs mt-8 text-center">
              Emotion predictions are estimates, not medical diagnoses.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
