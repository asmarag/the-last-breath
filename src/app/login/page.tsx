
"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

export default function LoginPage() {
  const searchParams = useSearchParams();
  const role = searchParams.get("role") === "teacher" ? "teacher" : "student";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function signInWithGoogle() {
    setLoading(true);
    setError("");

    const supabase = createClient();
    const next = role === "teacher" ? "/teacher" : "/student";

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${next}`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  return (
    <main className="container flex min-h-screen items-center justify-center py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#102923] p-8 text-center shadow-2xl">
        <div className="mb-5 text-5xl">🌿</div>

        <h1 className="text-3xl font-black">
          THE LAST BREATH
        </h1>

        <p className="mt-3 text-[#a6c5b5]">
          {role === "teacher"
            ? "Müəllim hesabına daxil ol"
            : "Şagird hesabına daxil ol"}
        </p>

        <button
          onClick={signInWithGoogle}
          disabled={loading}
          className="mt-8 w-full rounded-2xl bg-[#9be15d] px-6 py-4 font-extrabold text-[#071b17] disabled:opacity-50"
        >
          {loading ? "Yönləndirilir..." : "Google ilə daxil ol"}
        </button>

        {error && (
          <p className="mt-5 text-sm text-red-400">
            {error}
          </p>
        )}

        <a
          href="/"
          className="mt-7 inline-block text-sm text-[#a6c5b5] hover:text-white"
        >
          ← Ana səhifəyə qayıt
        </a>
      </div>
    </main>
  );
}
