
"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

const moods = [
  { name: "Amazing", emoji: "😄", color: "border-yellow-400/50" },
  { name: "Good", emoji: "🙂", color: "border-green-400/50" },
  { name: "Okay", emoji: "😐", color: "border-blue-400/50" },
  { name: "Low", emoji: "😔", color: "border-purple-400/50" },
  { name: "Stressed", emoji: "😣", color: "border-pink-400/50" },
];

export default function Home() {
  const [selectedMood, setSelectedMood] = useState("");
const [todayMood, setTodayMood] = useState("Not recorded");
const [journal, setJournal] = useState("");
const [saved, setSaved] = useState(false);
const [saving, setSaving] = useState(false);
const [entryCount, setEntryCount] = useState(0);
const [message, setMessage] = useState("");
const [loadingDashboard, setLoadingDashboard] = useState(true);
const [aiInsight, setAiInsight] = useState("");
const [aiReminder, setAiReminder] = useState("");
const [loadingInsights, setLoadingInsights] = useState(true);

const [weeklyMoodData, setWeeklyMoodData] = useState<
  { day: string; score: number; mood: string; count: number }[]
>([]);
const [mostFrequentMood, setMostFrequentMood] = useState("No data");
const [averageMoodScore, setAverageMoodScore] = useState("0.0");
const [weeklyEntryCount, setWeeklyEntryCount] = useState(0);
const [positiveMoodCount, setPositiveMoodCount] = useState(0);
const [neutralMoodCount, setNeutralMoodCount] = useState(0);
const [difficultMoodCount, setDifficultMoodCount] = useState(0);
// Load saved journal data from Supabase
useEffect(() => {
  async function loadDashboardData() {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setEntryCount(0);
        setTodayMood("Not recorded");
        return;
      }

      const { data, error } = await supabase
        .from("journal_entries")
        .select("mood, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const entries = data || [];

      setEntryCount(entries.length);

      // Find today's most recent journal entry
      const today = new Date().toLocaleDateString();

      const todaysEntry = entries.find((entry) => {
        return new Date(entry.created_at).toLocaleDateString() === today;
      });

      setTodayMood(todaysEntry?.mood || "Not recorded");
    } catch (error) {
      console.error("Dashboard loading error:", error);
    } finally {
      setLoadingDashboard(false);
    }
  }

  loadDashboardData();
  generateAIInsights();
  loadWeeklyMoodData();
}, []);
async function generateAIInsights() {
  setLoadingInsights(true);

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
      setAiInsight("Sign in and start journaling to receive personal insights.");
      setAiReminder("Take a moment for yourself today. Your wellbeing matters.");
      return;
    }

    const { data, error } = await supabase
      .from("journal_entries")
      .select("mood, content, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) throw error;

    const entries = data || [];

    if (entries.length === 0) {
      setAiInsight("Your wellness journey starts here. Save your first journal entry to discover your emotional patterns.");
      setAiReminder("Start with a simple check-in. How are you feeling today?");
      return;
    }

    const moodCounts: Record<string, number> = {};

    entries.forEach((entry) => {
      const mood = entry.mood || "Unknown";
      moodCounts[mood] = (moodCounts[mood] || 0) + 1;
    });

    const dominantMood = Object.entries(moodCounts).sort(
      (a, b) => b[1] - a[1]
    )[0][0];

    const positiveMoods = ["Amazing", "Good"];
    const difficultMoods = ["Low", "Stressed"];

    if (positiveMoods.includes(dominantMood)) {
      setAiInsight(
        `Your recent journal entries show ${dominantMood.toLowerCase()} as your most frequently recorded mood. Keep noticing the activities and moments that help you feel this way.`
      );
      setAiReminder(
        "Celebrate your small wins today. Keep making time for the things you enjoy."
      );
    } else if (difficultMoods.includes(dominantMood)) {
      setAiInsight(
        `${dominantMood} appears most frequently in your recent mood check-ins. Consider reflecting on what may be contributing to these feelings. Remember, your emotions deserve attention and care.`
      );
      setAiReminder(
        "Try taking a short break, getting some fresh air, or talking to someone you trust."
      );
    } else {
      setAiInsight(
        `Your most frequently recorded mood is ${dominantMood.toLowerCase()}. Keep journaling to understand what influences your everyday wellbeing.`
      );
      setAiReminder(
        "Take a mindful pause today and check in with yourself."
      );
    }

  } catch (error) {
    console.error("AI insights error:", error);
    setAiInsight("We couldn't load your insights right now. Please try again.");
    setAiReminder("Take a moment to relax and look after yourself.");
  } finally {
    setLoadingInsights(false);
  }
}// Load mood records from the last 7 days
async function loadWeeklyMoodData() {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
      setWeeklyMoodData([]);
      return;
    }

    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    startDate.setDate(startDate.getDate() - 6);

    const { data, error } = await supabase
      .from("journal_entries")
      .select("mood, created_at")
      .eq("user_id", user.id)
      .gte("created_at", startDate.toISOString())
      .order("created_at", { ascending: true });

    if (error) throw error;

    const entries = data || [];

    const moodScores: Record<string, number> = {
      Amazing: 5,
      Good: 4,
      Okay: 3,
      Low: 2,
      Stressed: 1,
    };

    const weeklyData = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const dayEntries = entries.filter(
        (entry) =>
          new Date(entry.created_at).toLocaleDateString() ===
          date.toLocaleDateString()
      );

      const counts: Record<string, number> = {};

      dayEntries.forEach((entry) => {
        const mood = entry.mood || "Unknown";
        counts[mood] = (counts[mood] || 0) + 1;
      });

      const dominantMood =
        Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
        "No entries";

      const totalScore = dayEntries.reduce(
        (sum, entry) => sum + (moodScores[entry.mood] || 0),
        0
      );

      const averageScore =
        dayEntries.length > 0
          ? Number((totalScore / dayEntries.length).toFixed(1))
          : 0;

      weeklyData.push({
        day: date.toLocaleDateString("en-US", {
          weekday: "short",
        }),
        score: averageScore,
        mood: dominantMood,
        count: dayEntries.length,
      });
    }
// Calculate weekly mood analytics
const allMoods = entries.map((entry) => entry.mood);

if (allMoods.length > 0) {
  const moodCounts: Record<string, number> = {};

  allMoods.forEach((mood) => {
    moodCounts[mood] = (moodCounts[mood] || 0) + 1;
  });

  const frequentMood = Object.entries(moodCounts).sort(
    (a, b) => b[1] - a[1]
  )[0][0];

  const totalScore = allMoods.reduce(
    (sum, mood) => sum + (moodScores[mood] || 0),
    0
  );

  const averageScore = totalScore / allMoods.length;

  setMostFrequentMood(frequentMood);
  setAverageMoodScore(averageScore.toFixed(1));
  setWeeklyEntryCount(allMoods.length);
} else {
  setMostFrequentMood("No data");
  setAverageMoodScore("0.0");
  setWeeklyEntryCount(0);
}// Calculate mood distribution
let positiveCount = 0;
let neutralCount = 0;
let difficultCount = 0;

entries.forEach((entry) => {
  if (entry.mood === "Amazing" || entry.mood === "Good") {
    positiveCount++;
  } else if (entry.mood === "Okay") {
    neutralCount++;
  } else if (entry.mood === "Low" || entry.mood === "Stressed") {
    difficultCount++;
  }
});

setPositiveMoodCount(positiveCount);
setNeutralMoodCount(neutralCount);
setDifficultMoodCount(difficultCount);
    setWeeklyMoodData(weeklyData);
  } catch (error) {
    console.error("Weekly mood loading error:", error);
  }
}
async function saveEntry() {
  if (!selectedMood || !journal.trim()) {
    setMessage("Please select your mood and write something first.");
    return;
  }

  setSaving(true);
  setSaved(false);
  setMessage("");

  try {
    // STEP 1: Check whether the user is logged in
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
      setMessage("Please sign in before saving your journal entry.");
      return;
    }

    // STEP 2: Send journal text to Echo AI for emotion analysis
    const analysisResponse = await fetch(
      "https://echo-journal2-0.onrender.com/analyze-emotion",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: journal.trim(),
        }),
      }
    );

    if (!analysisResponse.ok) {
      throw new Error("Echo AI could not analyze your journal entry.");
    }

    const analysisData = await analysisResponse.json();

    // STEP 3: Save the journal entry in Supabase
    const { error: saveError } = await supabase
      .from("journal_entries")
      .insert({
        user_id: user.id,
        mood: selectedMood,
        content: journal.trim(),
      });

    if (saveError) throw saveError;

    // STEP 4: Update the homepage
    setSaved(true);
    setEntryCount((count) => count + 1);
setTodayMood(selectedMood);
await generateAIInsights();
await loadWeeklyMoodData();
    setMessage(
      `✓ Entry saved! Echo AI detected: ${analysisData.top_emotion} (${Number(analysisData.confidence).toFixed(1)}% confidence).`
    );

    setJournal("");
    setSelectedMood("");

  } catch (error) {
    console.error("Journal save error:", error);

    setSaved(false);
    setMessage(
      error instanceof Error
        ? error.message
        : "Something went wrong while saving."
    );
  } finally {
    setSaving(false);
  }
}

 
  return (
    <main className="min-h-screen bg-[#090B14] text-white">
      <div className="mx-auto max-w-7xl px-5 py-6 md:px-10">

        {/* NAVBAR */}
        <nav className="flex items-center justify-between border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-600 text-2xl">
              ✦
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wide">Echo Journal</h1>
              <p className="text-xs text-gray-400">Your mind. Your space.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm">

  <a
    href="/history"
    className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-violet-300 transition hover:bg-violet-600 hover:text-white"
  >
    📊 Emotional Dashboard
  </a>

  <a
    href="/chat"
    className="rounded-xl border border-pink-500/40 bg-pink-500/10 px-3 py-2 text-pink-300 transition hover:bg-pink-600 hover:text-white"
  >
    🤖 AI Chatbot
  </a>

  <a href="#journal" className="px-2 py-2 text-gray-400 hover:text-white">
    My Journal
  </a>

  <a href="#insights" className="px-2 py-2 text-gray-400 hover:text-white">
    AI Insights
  </a>
<a
  href="/calendar"
  className="rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 py-2 text-blue-300 transition hover:bg-blue-600 hover:text-white"
>
  📅 Mood Calendar
</a>
<a
  href="/routine"
  className="rounded-xl border border-green-500/40 bg-green-500/10 px-3 py-2 text-green-300 transition hover:bg-green-600 hover:text-white"
>
  ⏰ Smart Routine
</a>
<a
  href="/face-emotion"
  className="rounded-xl border border-pink-500/40 bg-pink-500/10 px-3 py-2 text-pink-300 transition hover:bg-pink-600 hover:text-white"
>
  😊 Face Emotion
</a>
<a
  href="/voice-emotion"
  className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-cyan-300 transition hover:bg-cyan-600 hover:text-white"
>
  🎙️ Voice Emotion
</a>
</div>

          <a href="/login" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm hover:border-violet-500/50">
            👤 My Space
          </a>
        </nav>

        {/* HERO */}
        <section className="grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="mb-5 inline-flex rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-xs text-violet-300">
              ✨ YOUR PERSONAL WELLNESS COMPANION
            </p>

            <h2 className="max-w-xl text-4xl font-bold leading-tight md:text-6xl">
              Understand your
              <span className="block bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">
                emotions.
              </span>
              Find your balance.
            </h2>

            <p className="mt-6 max-w-lg leading-7 text-gray-400">
              A private space to express your thoughts, understand your
              emotions, and build healthier everyday habits.
            </p>

            <a
              href="#journal"
              className="mt-8 inline-block rounded-xl bg-violet-600 px-7 py-3.5 font-semibold transition hover:bg-violet-500"
            >
              Start your journal →
            </a>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-950 via-[#17132D] to-[#101827] p-8 md:p-12">
            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-500/20 blur-3xl" />
            <div className="relative">
              <p className="text-sm text-violet-300">A MOMENT FOR YOURSELF</p>
              <div className="my-8 text-center text-7xl">🌙</div>
              <h3 className="text-center text-2xl font-semibold">
                Take a deep breath.
              </h3>
              <p className="mt-3 text-center text-sm leading-6 text-gray-400">
                You don't have to figure everything out today.
                One small step is enough.
              </p>
              <div className="mt-8 flex justify-center gap-2">
                <span className="h-1.5 w-8 rounded-full bg-violet-400" />
                <span className="h-1.5 w-3 rounded-full bg-white/20" />
                <span className="h-1.5 w-3 rounded-full bg-white/20" />
              </div>
            </div>
          </div>
        </section>

        {/* DASHBOARD */}
        <section id="dashboard" className="py-8">
          <div className="mb-7">
            <p className="text-sm text-violet-400">YOUR OVERVIEW</p>
            <h2 className="mt-2 text-2xl font-bold">Your wellness dashboard</h2>
            <p className="mt-2 text-sm text-gray-400">
              A quick look at your daily wellbeing.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Today's Mood", value: loadingDashboard ? "Loading..." : todayMood, icon: "💜", note: "Check in with yourself" },
              { title: "Journal Entries", value: String(entryCount), icon: "📖", note: "Saved in your journal" },
              { title: "Sleep Goal", value: "8 hours", icon: "🌙", note: "Daily target" },
              { title: "Water Goal", value: "2.5 L", icon: "💧", note: "Daily target" },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/10 bg-[#121522] p-5 transition hover:border-violet-500/40">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">{item.title}</p>
                  <span className="text-2xl">{item.icon}</span>
                </div>
                <h3 className="mt-5 text-2xl font-bold">{item.value}</h3>
                <p className="mt-2 text-xs text-gray-500">{item.note}</p>
              </div>
            ))}
          </div>
        </section>
                {/* MOOD ANALYTICS SUMMARY */}
        <section className="py-8">
          <div className="mb-7">
            <p className="text-sm text-violet-400">
              YOUR MOOD STATISTICS
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              Mood Analytics Summary
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Understand your emotional patterns over the last seven days.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {/* MOST FREQUENT MOOD */}
            <div className="rounded-2xl border border-white/10 bg-[#121522] p-6 transition hover:border-violet-500/40">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">
                  Most Frequent Mood
                </p>
                <span className="text-2xl">💜</span>
              </div>
              <h3 className="mt-6 text-2xl font-bold">
                {mostFrequentMood}
              </h3>
              <p className="mt-2 text-xs text-gray-500">
                Your most selected mood this week
              </p>
            </div>

            {/* AVERAGE MOOD SCORE */}
            <div className="rounded-2xl border border-white/10 bg-[#121522] p-6 transition hover:border-violet-500/40">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">
                  Average Mood Score
                </p>
                <span className="text-2xl">📊</span>
              </div>
              <h3 className="mt-6 text-2xl font-bold">
                {averageMoodScore}
                <span className="text-sm text-gray-500"> / 5</span>
              </h3>
              <p className="mt-2 text-xs text-gray-500">
                Your average mood rating this week
              </p>
            </div>

            {/* WEEKLY JOURNAL ACTIVITY */}
            <div className="rounded-2xl border border-white/10 bg-[#121522] p-6 transition hover:border-violet-500/40">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">
                  Weekly Journal Activity
                </p>
                <span className="text-2xl">📖</span>
              </div>
              <h3 className="mt-6 text-2xl font-bold">
                {weeklyEntryCount}
              </h3>
              <p className="mt-2 text-xs text-gray-500">
                Entries recorded in the last seven days
              </p>
            </div>

          </div>
        </section>
        {/* WEEKLY MOOD TRENDS */}
        <section id="weekly-trends" className="py-12">
          <div className="mb-7">
            <p className="text-sm text-violet-400">
              YOUR EMOTIONAL JOURNEY
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              Weekly Mood Trends
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Explore how your selected moods have changed over the last seven days.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#121522] p-6 md:p-8">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">
                  Your mood activity
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Mood score: 1 = Stressed, 5 = Amazing
                </p>
              </div>
              <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-xs text-violet-300">
                Last 7 days
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-5">
              {weeklyMoodData.map((item, index) => (
                <div key={`${item.day}-${index}`} className="flex min-w-0 flex-col items-center">
                  <p className="mb-3 text-xs font-medium text-gray-400">
                    {item.day}
                  </p>

                  <div className="flex h-40 w-full max-w-12 items-end overflow-hidden rounded-xl bg-white/5">
                    <div
                      className="w-full rounded-xl bg-gradient-to-t from-violet-700 to-pink-400 transition-all duration-700"
                      style={{
                        height: `${(item.score / 5) * 100}%`,
                        minHeight: item.score > 0 ? "8px" : "0px",
                      }}
                    />
                  </div>

                  <p className="mt-3 text-sm font-bold">
                    {item.score > 0 ? `${item.score}/5` : "—"}
                  </p>

                  <p className="mt-1 max-w-full truncate text-center text-[10px] text-gray-400 sm:text-xs">
                    {item.mood}
                  </p>

                  <p className="mt-1 text-[10px] text-gray-500">
                    {item.count} {item.count === 1 ? "entry" : "entries"}
                  </p>
                </div>
              ))}
            </div>

            {weeklyMoodData.every((item) => item.count === 0) && (
              <p className="mt-6 text-center text-sm text-gray-500">
                No mood records yet. Start journaling to build your weekly trends.
              </p>
            )}

            <div className="mt-8 border-t border-white/10 pt-5">
              <p className="text-xs leading-6 text-gray-500">
                Your chart uses the moods you select during daily check-ins.
                It shows average mood scores for each day, not AI emotion predictions.
              </p>
            </div>
          </div>
        </section>
        {/* Mood Distribution Analytics */}
<section className="py-10">
  <h2 className="text-2xl font-bold mb-6">
    Mood Distribution Analytics
  </h2>

  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
    <div className="rounded-2xl border border-green-400/30 bg-green-500/10 p-6">
      <p className="text-sm text-gray-400">Positive Moods</p>
      <h3 className="text-3xl font-bold text-green-400 mt-2">
        {positiveMoodCount}
      </h3>
      <p className="text-sm text-gray-400 mt-2">Amazing + Good</p>
    </div>

    <div className="rounded-2xl border border-blue-400/30 bg-blue-500/10 p-6">
      <p className="text-sm text-gray-400">Neutral Moods</p>
      <h3 className="text-3xl font-bold text-blue-400 mt-2">
        {neutralMoodCount}
      </h3>
      <p className="text-sm text-gray-400 mt-2">Okay</p>
    </div>

    <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-6">
      <p className="text-sm text-gray-400">Difficult Moods</p>
      <h3 className="text-3xl font-bold text-red-400 mt-2">
        {difficultMoodCount}
      </h3>
      <p className="text-sm text-gray-400 mt-2">Low + Stressed</p>
    </div>
  </div>
</section>
        {/* JOURNAL */}
        <section id="journal" className="grid gap-6 py-12 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <div className="rounded-3xl border border-white/10 bg-[#121522] p-6 md:p-8">
              <p className="text-sm font-medium text-violet-400">DAILY CHECK-IN</p>
              <h2 className="mt-2 text-2xl font-bold">How are you feeling today?</h2>
              <p className="mt-2 text-sm text-gray-400">
                Choose the emotion that best describes how you feel.
              </p>

              <div className="mt-7 grid grid-cols-3 gap-3 sm:grid-cols-5">
                {moods.map((mood) => (
                  <button
                    key={mood.name}
                    onClick={() => {
                      setSelectedMood(mood.name);
                      setSaved(false);
                      setMessage("");
                    }}
                    className={`rounded-2xl border bg-white/[0.03] p-3 transition hover:bg-violet-500/10 ${
                      selectedMood === mood.name
                        ? `${mood.color} bg-violet-500/10`
                        : "border-white/10"
                    }`}
                  >
                    <span className="block text-3xl">{mood.emoji}</span>
                    <span className="mt-2 block text-xs text-gray-300">
                      {mood.name}
                    </span>
                  </button>
                ))}
              </div>

              <label className="mt-8 block text-sm font-medium">
                Write down your thoughts
              </label>
              <textarea
                value={journal}
                onChange={(e) => {
                  setJournal(e.target.value);
                  setSaved(false);
                  setMessage("");
                }}
                placeholder="What's on your mind today? Express yourself freely..."
                className="mt-3 min-h-36 w-full resize-y rounded-2xl border border-white/10 bg-[#0B0E18] p-4 text-sm text-white outline-none placeholder:text-gray-600 focus:border-violet-500"
              />

              <button
                onClick={saveEntry}
                disabled={saving}
                className="mt-5 w-full rounded-xl bg-violet-600 py-3.5 font-semibold transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save my entry →"}
              </button>

              {message && (
                <p className={`mt-4 text-center text-sm ${
                  saved ? "text-green-400" : "text-violet-300"
                }`}>
                  {message}
                </p>
              )}
            </div>
          </div>

          {/* AI INSIGHTS */}
          <div id="insights" className="lg:col-span-2">
            <div className="h-full rounded-3xl border border-violet-500/20 bg-gradient-to-b from-[#21183C] to-[#121522] p-6 md:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/20 text-2xl">
                  ✨
                </div>
                <div>
                  <p className="font-semibold">Echo AI</p>
                  <p className="text-xs text-violet-300">Your wellness assistant</p>
                </div>
              </div>

              <h3 className="mt-8 text-xl font-bold">Your personal insights</h3>
             <p className="mt-3 text-sm leading-7 text-gray-300">
  {loadingInsights
    ? "Echo AI is analyzing your recent journal entries..."
    : aiInsight}
</p>

              <div className="mt-7 rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm font-semibold">💡 A small reminder</p>
                <p className="mt-2 text-sm leading-6 text-gray-400">
  {loadingInsights
    ? "Preparing a wellness reminder for you..."
    : aiReminder}
</p>
              </div>

             <p className="mt-6 text-xs leading-5 text-gray-500">
  These insights are based on your recorded moods and are intended
  for general wellness support, not medical diagnosis.
</p>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-10 border-t border-white/10 py-8 text-center">
          <h3 className="font-semibold">Echo Journal ✦</h3>
          <p className="mt-2 text-xs text-gray-500">
            Your mind deserves a little care every day.
          </p>
          <p className="mt-4 text-xs text-gray-600">
            © 2026 Echo Journal. Built with care.
          </p>
        </footer>

      </div>
    </main>
  );
}
