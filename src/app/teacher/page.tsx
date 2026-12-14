
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Users,
  Video,
  Trophy,
  LogOut,
  Leaf,
  LoaderCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

export default function TeacherPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function checkUser() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login?role=teacher");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profile?.role !== "teacher" && profile?.role !== "admin") {
        router.replace("/student");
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

  const cards = [
    { title: "Siniflər", description: "Siniflərini yarat və idarə et.", icon: BookOpen },
    { title: "Komandalar", description: "Şagirdləri komandalara böl.", icon: Users },
    { title: "Videolar", description: "Dərs videolarını yerləşdir.", icon: Video },
    { title: "Nəticələr", description: "Balları və reytinqləri izlə.", icon: Trophy },
  ];

  return (
    <main className="container min-h-screen py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-[#9be15d]">
            <Leaf size={23} />
            <span className="font-black tracking-wider">THE LAST BREATH</span>
          </div>
          <h1 className="mt-4 text-3xl font-black">Müəllim paneli</h1>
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

      <section className="mt-10">
        <h2 className="text-xl font-extrabold">İdarəetmə bölmələri</h2>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="rounded-3xl border border-white/10 bg-[#102923] p-6"
              >
                <Icon size={32} className="text-[#9be15d]" />
                <h3 className="mt-5 text-lg font-extrabold">{card.title}</h3>
                <p className="mt-2 text-sm text-[#a6c5b5]">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="mt-20 border-t border-white/10 pt-6 text-center text-sm text-[#a6c5b5]">
        Created by Əsmər Hüseynli (Qocayeva)
        <br />
        asmarag@code.edu.az
      </footer>
    </main>
  );
}
