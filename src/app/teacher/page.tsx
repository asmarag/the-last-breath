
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
  Plus,
} from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

type SchoolClass = {
  id: string;
  name: string;
  join_code: string;
};

export default function TeacherPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [className, setClassName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const supabase = createClient();

  
  async function loadClasses() {
    const { data, error } = await supabase
      .from("classes")
      .select("id, name, join_code")
      .order("name");

    if (error) {
      setMessage("Siniflər yüklənmədi: " + error.message);
      return;
    }

    setClasses(data ?? []);
  }


  
  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login?role=teacher");
        return;
      }

      const { data: role, error: roleError } =
        await supabase.rpc("get_my_role");

      if (roleError) {
        setMessage("Rol yoxlanarkən xəta: " + roleError.message);
        setLoading(false);
        return;
      }

      if (role !== "teacher" && role !== "admin") {
        router.replace("/student");
        return;
      }

      setEmail(data.user.email ?? "");
      await loadClasses();
      setLoading(false);
    }

    checkUser();
  }, [router]);


  async function createClass() {
    if (!className.trim()) {
      setMessage("Sinif adını daxil et.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { data, error } = await supabase.rpc("create_class", {
      p_name: className.trim(),
    });

    if (error) {
      setMessage("Sinif yaradılmadı: " + error.message);
    } else {
      setMessage("Sinif uğurla yaradıldı!");
      setClassName("");
      await loadClasses();
    }

    setSaving(false);
  }

  async function signOut() {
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
          <h1 className="mt-4 text-3xl font-black">Müəllim paneli</h1>
          <p className="mt-1 text-sm text-[#a6c5b5]">{email}</p>
        </div>

        <button onClick={signOut} className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm">
          <LogOut size={17} /> Çıxış
        </button>
      </header>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold">Yeni sinif yarat</h2>

        <div className="mt-5 flex flex-wrap gap-3">
          <input
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Məsələn: 7A"
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#102923] px-4 py-3 outline-none focus:border-[#9be15d]"
          />

          <button
            onClick={createClass}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-[#9be15d] px-5 py-3 font-bold text-[#071b17] disabled:opacity-50"
          >
            <Plus size={18} />
            {saving ? "Yaradılır..." : "Sinif yarat"}
          </button>
        </div>

        {message && <p className="mt-4 text-sm text-[#9be15d]">{message}</p>}
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-extrabold">Mənim siniflərim</h2>

        {classes.length === 0 ? (
          <p className="mt-5 text-[#a6c5b5]">Hələ sinif yaradılmayıb.</p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((item) => (
              <div key={item.id} className="rounded-3xl border border-white/10 bg-[#102923] p-6">
                <BookOpen className="text-[#9be15d]" size={28} />
                <h3 className="mt-4 text-xl font-extrabold">{item.name}</h3>
                <p className="mt-3 text-sm text-[#a6c5b5]">
                  Qoşulma kodu: <strong className="text-[#9be15d]">{item.join_code}</strong>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-3">
        {[
          { title: "Komandalar", icon: Users },
          { title: "Videolar", icon: Video },
          { title: "Nəticələr", icon: Trophy },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-white/10 bg-[#102923] p-6">
              <Icon className="text-[#9be15d]" size={28} />
              <h3 className="mt-3 font-extrabold">{item.title}</h3>
              <p className="mt-1 text-sm text-[#a6c5b5]">Hazırlanır</p>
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
