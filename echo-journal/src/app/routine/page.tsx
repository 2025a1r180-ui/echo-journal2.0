
"use client";

import { useEffect, useState } from "react";

type RoutineItem = {
  time: string;
  activity: string;
  category: string;
  duration?: string;
  end_time?: string;
};

export default function RoutinePage() {
  const [wakeTime, setWakeTime] = useState("06:30");
  const [collegeStart, setCollegeStart] = useState("09:00");
  const [collegeEnd, setCollegeEnd] = useState("15:00");
  const [sleepTime, setSleepTime] = useState("22:30");
  const [exerciseMinutes, setExerciseMinutes] = useState(30);

  const [routine, setRoutine] = useState<RoutineItem[]>([]);
  const [completedTasks, setCompletedTasks] = useState<Set<number>>(
  new Set()
);
const [isProgressLoaded, setIsProgressLoaded] = useState(false);
const [storageKey, setStorageKey] = useState("");

useEffect(() => {
  const today = new Date().toLocaleDateString("en-CA");
  const key = `echo-routine-progress-${today}`;

  setStorageKey(key);

  try {
    const savedProgress = localStorage.getItem(key);

    if (savedProgress) {
      const parsedProgress: number[] = JSON.parse(savedProgress);
      setCompletedTasks(new Set(parsedProgress));
    }
  } catch (error) {
    console.error("Could not load routine progress:", error);
  } finally {
    setIsProgressLoaded(true);
  }
}, []);

useEffect(() => {
  if (!isProgressLoaded || !storageKey) return;

  localStorage.setItem(
    storageKey,
    JSON.stringify(Array.from(completedTasks))
  );
}, [completedTasks, storageKey, isProgressLoaded]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const categoryEmoji: Record<string, string> = {
    personal: "🌸",
    fitness: "💪",
    college: "🎓",
    study: "📚",
    project: "💻",
    break: "☕",
    sleep: "🌙",
  };
const completedCount = routine.filter((_, index) =>
  completedTasks.has(index)
).length;

const progress = routine.length
  ? Math.round((completedCount / routine.length) * 100)
  : 0;
  async function generateRoutine() {
    setLoading(true);
    setError("");
    setRoutine([]);

    try {
      const response = await fetch(
        "https://echo-journal2-0.onrender.com/generate-routine",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            wake_time: wakeTime,
            college_start: collegeStart,
            college_end: collegeEnd,
            sleep_time: sleepTime,
            exercise_minutes: exerciseMinutes,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Unable to generate your routine.");
      }

     const data = await response.json();
setRoutine(data.routine || []);
setCompletedTasks(new Set());
    } catch {
      setError(
        "Could not connect to Echo AI. Please check that your backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0d0d18] text-white px-5 py-10">
      <div className="max-w-4xl mx-auto">

        <a
          href="/history"
          className="text-purple-300 hover:text-purple-200"
        >
          ← Back to Dashboard
        </a>

        <div className="mt-8 mb-8">
          <p className="text-purple-300 font-semibold">
            ECHO JOURNAL AI
          </p>

          <h1 className="text-3xl md:text-4xl font-bold mt-2">
            🗓️ Smart Daily Routine Generator
          </h1>

          <p className="text-gray-400 mt-3">
            Build a balanced day for college, assignments,
            fitness, projects, and proper sleep.
          </p>
        </div>

        <section className="bg-[#171725] border border-purple-500/20 rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-5">
            ⚙️ Customize Your Day
          </h2>

          <div className="grid md:grid-cols-2 gap-5">

            <div>
              <label className="block text-gray-300 mb-2">
                Wake-up time
              </label>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="w-full bg-[#252538] rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">
                Sleep time
              </label>
              <input
                type="time"
                value={sleepTime}
                onChange={(e) => setSleepTime(e.target.value)}
                className="w-full bg-[#252538] rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">
                College start time
              </label>
              <input
                type="time"
                value={collegeStart}
                onChange={(e) => setCollegeStart(e.target.value)}
                className="w-full bg-[#252538] rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">
                College end time
              </label>
              <input
                type="time"
                value={collegeEnd}
                onChange={(e) => setCollegeEnd(e.target.value)}
                className="w-full bg-[#252538] rounded-lg p-3"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">
                Exercise duration
              </label>
              <select
                value={exerciseMinutes}
                onChange={(e) =>
                  setExerciseMinutes(Number(e.target.value))
                }
                className="w-full bg-[#252538] rounded-lg p-3"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
              </select>
            </div>

          </div>

          <button
            onClick={generateRoutine}
            disabled={loading}
            className="w-full mt-7 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-xl py-3 font-bold transition"
          >
            {loading
              ? "Generating your routine..."
              : "✨ Generate My Daily Routine"}
          </button>

          {error && (
            <p className="text-red-400 mt-4">{error}</p>
          )}
        </section>

        {routine.length > 0 && (
          <section className="mt-10">
            <h2 className="text-2xl font-bold mb-2">
              🌟 Your Personalized Daily Routine
            </h2>

            <p className="text-gray-400 mb-6">
              Your suggested daily schedule, generated by Echo.
            </p>

            <div className="space-y-4"><div className="bg-[#171725] border border-green-500/20 rounded-2xl p-5 mb-6">

  <div className="flex justify-between items-center mb-3">
    <h3 className="font-bold text-lg">
      📈 Daily Progress
    </h3>

    <span className="text-green-400 font-bold">
      {progress}%
    </span>
  </div>

  <div className="w-full bg-[#303044] rounded-full h-3 overflow-hidden">
    <div
      className="bg-green-500 h-3 rounded-full transition-all duration-500"
      style={{ width: `${progress}%` }}
    />
  </div>

  <p className="text-gray-400 text-sm mt-3">
    {completedCount} of {routine.length} activities completed.
  </p>

  {progress === 100 && (
    <p className="text-green-400 mt-3 font-semibold">
      🎉 Amazing! You completed your entire daily routine!
    </p>
  )}

</div>
{routine.map((item, index) => {
  const isCompleted = completedTasks.has(index);

  return (
    <div
      key={index}
      className={`bg-[#171725] border rounded-xl p-5 flex gap-4 items-start transition ${
        isCompleted
          ? "border-green-500/40 opacity-70"
          : "border-purple-500/20"
      }`}
    >
      <div className="text-2xl">
        {categoryEmoji[item.category] || "✨"}
      </div>

      <div className="flex-1">
        <p className="text-purple-300 font-semibold">
          {item.time}
          {item.end_time ? ` – ${item.end_time}` : ""}
        </p>

        <h3
          className={`font-bold mt-1 ${
            isCompleted ? "line-through text-gray-400" : ""
          }`}
        >
          {item.activity}
        </h3>

        {item.duration && (
          <p className="text-gray-400 text-sm mt-1">
            Duration: {item.duration}
          </p>
        )}

        <p className="text-gray-500 text-xs mt-2 capitalize">
          {item.category}
        </p>
      </div>

      <button
        onClick={() => {
          setCompletedTasks((previous) => {
            const updated = new Set(previous);

            if (updated.has(index)) {
              updated.delete(index);
            } else {
              updated.add(index);
            }

            return updated;
          });
        }}
        className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
          isCompleted
            ? "bg-green-600 text-white"
            : "bg-[#303044] text-gray-300 hover:bg-purple-600"
        }`}
      >
        {isCompleted ? "✓ Done" : "Mark Done"}
      </button>
    </div>
  );
})}

            </div>

            <p className="text-gray-500 text-xs mt-6">
              This is a suggested routine. Adjust it according
              to your actual commitments and personal needs.
            </p>
          </section>
        )}

      </div>
    </main>
  );
}
