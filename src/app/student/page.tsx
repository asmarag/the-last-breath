
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Leaf,
  Trophy,
  BookOpen,
  Sparkles,
  LogOut,
  LoaderCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

export default function StudentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function checkUser() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login?role=student");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profile?.role === "teacher" || profile?.role === "admin") {
        router.replace("/teacher");
        return;
      }

      setEmail(data.user.email ?? "");
      setLoading(false);
    }

    checkUser();
  }, [router]);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <LoaderCircle className="animate-spin text-[#9be15d]" size={40} />
      </main>
    );
  }

  return (
    <main className="container min-h-screen py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-[#9be15d]">
            <Leaf size={23} />
            <span className="font-black tracking-wider">THE LAST BREATH</span>
          </div>
          <h1 className="mt-4 text-3xl font-black">Şagird paneli</h1>
          <p className="mt-1 text-sm text-[#a6c5b5]">{email}</p>
        </div>

        <button
          onClick={signOut}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm"
        >
          <LogOut size={17} />
          Çıxış
        </button>
      </header>

      <section className="mt-10 rounded-3xl border border-[#9be15d]/20 bg-gradient-to-br from-[#173a30] to-[#102923] p-8">
        <div className="flex items-center gap-3">
          <Sparkles className="text-[#9be15d]" size={28} />
          <span className="font-bold text-[#9be15d]">LUMI SƏNİ SALAMLAYIR!</span>
        </div>
        <h2 className="mt-4 text-3xl font-black">
          Planetimizi birlikdə xilas edək!
        </h2>
        <p className="mt-3 max-w-2xl leading-7 text-[#a6c5b5]">
          Yeddi ekoloji missiyanı tamamla, biliklərini nümayiş etdir və
          komandanla birlikdə gələcəyin qəhrəmanı ol!
        </p>
      </section>

      <section className="mt-8 grid gap-5 md:grid-cols-3">
        {[
          { title: "Missiyalar", icon: BookOpen, value: "7", text: "Ekoloji macəra" },
          { title: "Xallarım", icon: Sparkles, value: "0", text: "Topladığın ballar" },
          { title: "Reytinq", icon: Trophy, value: "—", text: "Sənin mövqeyin" },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-3xl border border-white/10 bg-[#102923] p-6"
            >
              <Icon size={27} className="text-[#9be15d]" />
              <p className="mt-4 text-sm text-[#a6c5b5]">{item.title}</p>
              <p className="mt-2 text-3xl font-black">{item.value}</p>
              <p className="mt-1 text-sm text-[#a6c5b5]">{item.text}</p>
            </div>
          );
        })}
      </section>

      <footer className="mt-20 border-t border-white/10 pt-6 text-center text-sm text-[#a6c5b5]">
        Created by Əsmər Hüseynli (Qocayeva)
        <br />
        asmarag@code.edu.az
      </footer>
    </main>
  );
}
