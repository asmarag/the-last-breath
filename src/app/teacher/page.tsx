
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

type SchoolTeam = {
  id: string;
  class_id: string;
  name: string;
};

export default function TeacherPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [className, setClassName] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [teams, setTeams] = useState<SchoolTeam[]>([]);
  const [teamName, setTeamName] = useState("");
  const [saving, setSaving] = useState(false);
  const [teamSaving, setTeamSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [teamMessage, setTeamMessage] = useState("");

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

    const classList = data ?? [];
    setClasses(classList);

    setSelectedClassId((current) => {
      if (current && classList.some((item) => item.id === current)) {
        return current;
      }
      return classList[0]?.id ?? "";
    });
  }

  async function loadTeams(classId: string) {
    const { data, error } = await supabase
      .from("teams")
      .select("id, class_id, name")
      .eq("class_id", classId)
      .order("name");

    if (error) {
      setTeamMessage("Komandalar yüklənmədi: " + error.message);
      setTeams([]);
      return;
    }

    setTeams(data ?? []);
    setTeamMessage("");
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

  useEffect(() => {
    if (selectedClassId) {
      loadTeams(selectedClassId);
    } else {
      setTeams([]);
    }
  }, [selectedClassId]);

  async function createClass() {
    if (!className.trim()) {
      setMessage("Sinif adını daxil et.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { error } = await supabase.rpc("create_class", {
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

  async function createTeam() {
    if (!selectedClassId) {
      setTeamMessage("Əvvəlcə sinif seç.");
      return;
    }

    if (!teamName.trim()) {
      setTeamMessage("Komanda adını daxil et.");
      return;
    }

    setTeamSaving(true);
    setTeamMessage("");

    const { error } = await supabase.rpc("create_team", {
      p_class_id: selectedClassId,
      p_name: teamName.trim(),
    });

    if (error) {
      setTeamMessage("Komanda yaradılmadı: " + error.message);
    } else {
      setTeamMessage("Komanda uğurla yaradıldı!");
      setTeamName("");
      await loadTeams(selectedClassId);
    }

    setTeamSaving(false);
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

        <button
          onClick={signOut}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm"
        >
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

        {message && (
          <p className="mt-4 text-sm text-[#9be15d]">{message}</p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-extrabold">Mənim siniflərim</h2>

        {classes.length === 0 ? (
          <p className="mt-5 text-[#a6c5b5]">Hələ sinif yaradılmayıb.</p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl border border-white/10 bg-[#102923] p-6"
              >
                <BookOpen className="text-[#9be15d]" size={28} />
                <h3 className="mt-4 text-xl font-extrabold">{item.name}</h3>
                <p className="mt-3 text-sm text-[#a6c5b5]">
                  Qoşulma kodu:{" "}
                  <strong className="text-[#9be15d]">
                    {item.join_code}
                  </strong>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 rounded-3xl border border-white/10 bg-[#102923] p-6">
        <div className="flex items-center gap-3">
          <Users className="text-[#9be15d]" size={28} />
          <h2 className="text-xl font-extrabold">Komandaların idarə edilməsi</h2>
        </div>

        <label className="mt-6 block text-sm font-semibold text-[#a6c5b5]">
          Sinif seç
        </label>

        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="mt-2 w-full rounded-xl border border-white/10 bg-[#071b17] px-4 py-3 outline-none focus:border-[#9be15d]"
        >
          <option value="">Sinif seçin</option>
          {classes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        <h3 className="mt-6 font-bold">Yeni komanda yarat</h3>

        <div className="mt-3 flex flex-wrap gap-3">
          <input
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="Məsələn: Green Guardians"
            disabled={!selectedClassId}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#071b17] px-4 py-3 outline-none focus:border-[#9be15d] disabled:opacity-50"
          />

          <button
            onClick={createTeam}
            disabled={teamSaving || !selectedClassId}
            className="flex items-center gap-2 rounded-xl bg-[#9be15d] px-5 py-3 font-bold text-[#071b17] disabled:opacity-50"
          >
            <Plus size={18} />
            {teamSaving ? "Yaradılır..." : "Komanda yarat"}
          </button>
        </div>

        {teamMessage && (
          <p className="mt-4 text-sm text-[#9be15d]">{teamMessage}</p>
        )}

        <div className="mt-8">
          <h3 className="font-bold">Seçilmiş sinfin komandaları</h3>

          {!selectedClassId ? (
            <p className="mt-3 text-sm text-[#a6c5b5]">
              Komandaları görmək üçün sinif seç.
            </p>
          ) : teams.length === 0 ? (
            <p className="mt-3 text-sm text-[#a6c5b5]">
              Bu sinifdə hələ komanda yaradılmayıb.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="rounded-2xl border border-white/10 bg-[#071b17] p-4"
                >
                  <Users className="text-[#9be15d]" size={23} />
                  <p className="mt-3 font-bold">{team.name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-3">
        {[
          { title: "Komandalar", icon: Users },
          { title: "Videolar", icon: Video },
          { title: "Nəticələr", icon: Trophy },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-[#102923] p-6"
            >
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
