
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type JournalEntry = {
  id: number;
  text: string;
  emotion: string;
  mood: string;
  created_at: string;
};

const emotionColors: Record<string, string> = {
  joy: "#22c55e",
  sadness: "#3b82f6",
  stress: "#ef4444",
  neutral: "#9ca3af",
};

const emotionEmoji: Record<string, string> = {
  joy: "😊",
  sadness: "😢",
  stress: "😣",
  neutral: "😐",
};

const moodMapping: Record<string, string> = {
  amazing: "joy",
  good: "joy",
  okay: "neutral",
  low: "sadness",
  stressed: "stress",
};

const getDayCategory = (entries: JournalEntry[]) => {
  if (entries.some((entry) => entry.emotion === "stress")) {
    return "stress";
  }

  if (entries.some((entry) => entry.emotion === "sadness")) {
    return "sadness";
  }

  if (entries.some((entry) => entry.emotion === "joy")) {
    return "joy";
  }

  return entries.length > 0 ? "neutral" : "empty";
};

// Convert timestamp into the user's local calendar date
const getDateKey = (timestamp: string) => {
  const date = new Date(timestamp);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

export default function CalendarPage() {
  const [history, setHistory] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [selectedDate, setSelectedDate] = useState("");

  useEffect(() => {
    setCurrentDate(new Date());

    const fetchHistory = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          throw new Error("Please log in to view your journal.");
        }

        const { data, error: fetchError } = await supabase
          .from("journal_entries")
          .select("id, mood, content, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true });

        if (fetchError) throw fetchError;

        const formattedEntries: JournalEntry[] = (data || []).map(
          (entry) => {
            const mood = String(entry.mood || "Okay");

            return {
              id: entry.id,
              text: entry.content || "",
              mood,
              emotion: moodMapping[mood.toLowerCase()] || "neutral",
              created_at: entry.created_at,
            };
          }
        );

        setHistory(formattedEntries);
      } catch (err) {
        console.error("Calendar history error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load journal entries."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  if (!currentDate) {
    return (
      <main className="min-h-screen bg-[#0b0b14] text-white flex items-center justify-center">
        <p className="text-purple-300">
          Loading your mood calendar...
        </p>
      </main>
    );
  }

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthName = currentDate.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const todayKey = getDateKey(new Date().toISOString());

  // Group journal entries by local date
  const entriesByDate: Record<string, JournalEntry[]> = {};

  history.forEach((entry) => {
    const date = getDateKey(entry.created_at);

    if (!entriesByDate[date]) {
      entriesByDate[date] = [];
    }

    entriesByDate[date].push(entry);
  });

  const selectedEntries = selectedDate
    ? entriesByDate[selectedDate] || []
    : [];

  const monthEntries = Object.entries(entriesByDate)
    .filter(([date]) =>
      date.startsWith(
        `${year}-${String(month + 1).padStart(2, "0")}`
      )
    )
    .flatMap(([, entries]) => entries);

  const monthDays = Object.entries(entriesByDate).filter(([date]) =>
    date.startsWith(
      `${year}-${String(month + 1).padStart(2, "0")}`
    )
  );

  const happyDays = monthDays.filter(([, entries]) =>
    entries.some((entry) => entry.emotion === "joy")
  ).length;

  const sadDays = monthDays.filter(([, entries]) =>
    entries.some((entry) => entry.emotion === "sadness")
  ).length;

  const stressDays = monthDays.filter(([, entries]) =>
    entries.some((entry) => entry.emotion === "stress")
  ).length;

  const changeMonth = (amount: number) => {
    setCurrentDate(new Date(year, month + amount, 1));
    setSelectedDate("");
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(todayKey);
  };

  const categoryColors: Record<string, string> = {
    joy: "#22c55e",
    sadness: "#3b82f6",
    stress: "#ef4444",
    neutral: "#a78bfa",
    empty: "#292938",
  };

  return (
    <main className="min-h-screen bg-[#0b0b14] text-white p-5 md:p-10">
      <div className="max-w-6xl mx-auto">

        <p className="text-purple-400 text-sm font-semibold tracking-widest uppercase">
          Your personal wellness space
        </p>

        <h1 className="text-3xl md:text-5xl font-bold mt-3">
          Mood Calendar
        </h1>

        <p className="text-gray-400 mt-3 mb-8">
          Explore your emotional journey day by day.
        </p>

        {loading && (
          <p className="text-purple-300 mb-4">
            Loading your journal entries...
          </p>
        )}

        {error && (
          <p className="text-red-400 mb-4">{error}</p>
        )}

        {!loading && !error && (
          <>
            {/* Monthly Summary */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">

              <div className="bg-[#171722] border border-purple-500/20 rounded-2xl p-5">
                <p className="text-gray-400 text-sm">Total Entries</p>
                <h2 className="text-3xl font-bold text-purple-400 mt-2">
                  {monthEntries.length}
                </h2>
              </div>

              <div className="bg-[#171722] border border-green-500/20 rounded-2xl p-5">
                <p className="text-gray-400 text-sm">Happy Days</p>
                <h2 className="text-3xl font-bold text-green-400 mt-2">
                  😊 {happyDays}
                </h2>
              </div>

              <div className="bg-[#171722] border border-blue-500/20 rounded-2xl p-5">
                <p className="text-gray-400 text-sm">Sad Days</p>
                <h2 className="text-3xl font-bold text-blue-400 mt-2">
                  😢 {sadDays}
                </h2>
              </div>

              <div className="bg-[#171722] border border-red-500/20 rounded-2xl p-5">
                <p className="text-gray-400 text-sm">Stress Days</p>
                <h2 className="text-3xl font-bold text-red-400 mt-2">
                  😣 {stressDays}
                </h2>
              </div>

            </section>

            {/* Calendar */}
            <section className="bg-[#171722] border border-purple-500/20 rounded-2xl p-5 md:p-8">

              <div className="flex items-center justify-between gap-3 mb-8">

                <button
                  onClick={() => changeMonth(-1)}
                  className="bg-[#292938] hover:bg-purple-700 px-4 py-2 rounded-lg transition"
                  aria-label="Previous month"
                >
                  ←
                </button>

                <div className="text-center">
                  <h2 className="text-xl md:text-2xl font-bold">
                    {monthName}
                  </h2>

                  <button
                    onClick={goToToday}
                    className="text-purple-300 hover:text-purple-200 text-sm mt-2"
                  >
                    Today
                  </button>
                </div>

                <button
                  onClick={() => changeMonth(1)}
                  className="bg-[#292938] hover:bg-purple-700 px-4 py-2 rounded-lg transition"
                  aria-label="Next month"
                >
                  →
                </button>

              </div>

              {/* Weekdays */}
              <div className="grid grid-cols-7 gap-2 mb-3 text-center text-gray-400 text-xs md:text-sm">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (day) => (
                    <div key={day}>{day}</div>
                  )
                )}
              </div>

              {/* Calendar Days */}
              <div className="grid grid-cols-7 gap-2">

                {Array.from({ length: firstDay }).map((_, index) => (
                  <div key={`empty-${index}`} />
                ))}

                {Array.from({ length: daysInMonth }).map((_, index) => {
                  const day = index + 1;

                  const dateKey = [
                    year,
                    String(month + 1).padStart(2, "0"),
                    String(day).padStart(2, "0"),
                  ].join("-");

                  const dayEntries = entriesByDate[dateKey] || [];

                  const emotions = [
                    ...new Set(dayEntries.map((entry) => entry.emotion)),
                  ];

                  const category = getDayCategory(dayEntries);

                  const isToday = dateKey === todayKey;
                  const isSelected = selectedDate === dateKey;

                  return (
                    <button
                      key={dateKey}
                      onClick={() => setSelectedDate(dateKey)}
                      className={`min-h-16 md:min-h-24 rounded-xl flex flex-col items-center justify-center gap-1 border transition hover:scale-105 ${
                        isSelected
                          ? "border-purple-300 ring-2 ring-purple-400"
                          : "border-white/5"
                      }`}
                      style={{
                        backgroundColor: `${categoryColors[category]}30`,
                        outline: isToday ? "2px solid #facc15" : "none",
                      }}
                      aria-label={`${dateKey}, ${dayEntries.length} journal entries`}
                    >
                      <span className="font-semibold text-sm md:text-base">
                        {day}
                      </span>

                      <div className="flex flex-wrap justify-center gap-0.5">
                        {emotions.slice(0, 3).map((emotion) => (
                          <span key={emotion} className="text-xs md:text-sm">
                            {emotionEmoji[emotion] || "💭"}
                          </span>
                        ))}
                      </div>

                      {dayEntries.length > 0 && (
                        <span className="text-[10px] text-gray-300">
                          {dayEntries.length}{" "}
                          {dayEntries.length === 1 ? "entry" : "entries"}
                        </span>
                      )}
                    </button>
                  );
                })}

              </div>

              {/* Emotion Legend */}
              <div className="flex flex-wrap gap-4 mt-8 text-sm">
                {Object.entries(emotionColors).map(([emotion, color]) => (
                  <div key={emotion} className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="capitalize text-gray-300">
                      {emotionEmoji[emotion]} {emotion}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-gray-500 text-xs mt-5">
                Yellow outline = Today. Select any date to view its entries.
              </p>

              {/* Selected Date Details */}
              {selectedDate && (
                <div className="mt-8 border-t border-purple-500/20 pt-6">

                  <h3 className="text-xl font-bold">
                    📅 Journal Entries — {selectedDate}
                  </h3>

                  {selectedEntries.length === 0 ? (
                    <p className="text-gray-400 mt-4">
                      No journal entries for this date. Every day is a fresh opportunity!
                    </p>
                  ) : (
                    <div className="space-y-4 mt-5">
                      {selectedEntries.map((entry) => (
                        <article
                          key={entry.id}
                          className="bg-[#222232] rounded-xl p-5 border border-purple-500/10"
                        >
                          <div className="flex flex-wrap justify-between gap-3">
                            <p className="font-semibold">
                              {emotionEmoji[entry.emotion] || "💭"}{" "}
                              {entry.mood}
                            </p>

                            <p className="text-gray-500 text-sm">
                              {new Date(entry.created_at).toLocaleTimeString(
                                [],
                                { hour: "2-digit", minute: "2-digit" }
                              )}
                            </p>
                          </div>

                          <p className="text-gray-300 mt-3 leading-relaxed">
                            {entry.text}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </section>
          </>
        )}

        <p className="text-gray-500 text-xs mt-8 text-center">
          Mood records reflect your saved journal selections.
        </p>

      </div>
    </main>
  );
}
