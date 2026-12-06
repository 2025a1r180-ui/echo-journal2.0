
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.push("/");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setMessage(
            "Account created! Please check your email to confirm your account."
          );
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090B14] px-5 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#121522] p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 text-3xl">
            ✦
          </div>

          <h1 className="mt-5 text-3xl font-bold">Echo Journal</h1>

          <p className="mt-2 text-sm text-gray-400">
            Your mind. Your space.
          </p>
        </div>

        <h2 className="text-2xl font-semibold">
          {isLogin ? "Welcome back" : "Create your account"}
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          {isLogin
            ? "Sign in to continue your wellness journey."
            : "Start your personal wellness journey today."}
        </p>

        <form onSubmit={handleAuth} className="mt-7 space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/10 bg-[#090B14] px-4 py-3 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-white/10 bg-[#090B14] px-4 py-3 outline-none focus:border-violet-500"
            />
          </div>

          {message && (
            <p className="rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-sm text-violet-200">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-violet-600 py-3 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          {isLogin ? "New to Echo Journal?" : "Already have an account?"}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage("");
            }}
            className="ml-2 font-semibold text-violet-400 hover:text-violet-300"
          >
            {isLogin ? "Sign up" : "Sign in"}
          </button>
        </p>

        <button
          onClick={() => router.push("/")}
          className="mt-6 w-full text-center text-sm text-gray-500 hover:text-white"
        >
          ← Back to home
        </button>
      </div>
    </main>
  );
}
