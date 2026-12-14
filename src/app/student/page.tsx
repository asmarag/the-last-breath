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
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

type Team = {
  team_id: string;
  team_name: string;
};

export default function StudentPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState("");
  const [className, setClassName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [searching, setSearching] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    async function checkUser() {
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

      const { data: membership, error: membershipError } = await supabase
        .from("students")
        .select("class_id, team_id")
        .eq("profile_id", data.user.id)
        .maybeSingle();

      if (membershipError) {
        setError("Sinif məlumatını yoxlamaq mümkün olmadı.");
      } else if (membership) {
        const { data: classData } = await supabase
          .from("classes")
          .select("name")
          .eq("id", membership.class_id)
          .maybeSingle();

        const { data: teamData } = await supabase
          .from("teams")
          .select("name")
          .eq("id", membership.team_id)
          .maybeSingle();

        setClassName(classData?.name ?? "");
        setTeamName(teamData?.name ?? "");
        setJoined(true);
      }

      setLoading(false);
    }

    checkUser();
  }, [router]);

  async function findTeams() {
    setError("");
    setMessage("");
    setTeams([]);
    setSelectedTeam("");

    if (!joinCode.trim()) {
      setError("Zəhmət olmasa sinif kodunu daxil et.");
      return;
    }

    setSearching(true);

    const { data, error } = await supabase.rpc(
      "get_teams_by_join_code",
      { p_join_code: joinCode.trim() }
    );

    setSearching(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (!data || data.length === 0) {
      setError("Bu kodla sinif tapılmadı və ya sinifdə komanda yoxdur.");
      return;
    }

    setTeams(data);
    setMessage("Sinif tapıldı! İndi komandanı seç.");
  }

  async function joinClass() {
    if (!selectedTeam) {
      setError("Zəhmət olmasa komanda seç.");
      return;
    }

    setJoining(true);
    setError("");
    setMessage("");

    const { error } = await supabase.rpc("join_class", {
      p_join_code: joinCode.trim(),
      p_team_id: selectedTeam,
    });

    setJoining(false);

    if (error) {
      setError(error.message);
      return;
    }

    const team = teams.find((t) => t.team_id === selectedTeam);

    const { data: userData } = await supabase.auth.getUser();

    if (userData.user) {
      const { data: membership } = await supabase
        .from("students")
        .select("class_id")
        .eq("profile_id", userData.user.id)
        .maybeSingle();

    if (membership) {
      const { data: classData } = await supabase
        .from("classes")
        .select("name")
        .eq("id", membership.class_id)
        .maybeSingle();

      setClassName(classData?.name ?? "Sinif tapılmadı");
    }
  }

  setTeamName(team?.team_name ?? "");
  setJoined(true);
  setMessage("Təbriklər! Sinfə uğurla qoşuldun.");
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
          <span className="font-bold text-[#9be15d]">
            LUMI SƏNİ SALAMLAYIR!
          </span>
        </div>
        <h2 className="mt-4 text-3xl font-black">
          Planetimizi birlikdə xilas edək!
        </h2>
        <p className="mt-3 max-w-2xl leading-7 text-[#a6c5b5]">
          Yeddi ekoloji missiyanı tamamla, biliklərini nümayiş etdir və
          komandanla birlikdə gələcəyin qəhrəmanı ol!
        </p>
      </section>

      {!joined ? (
        <section className="mt-8 rounded-3xl border border-white/10 bg-[#102923] p-6">
          <div className="flex items-center gap-3">
            <Users className="text-[#9be15d]" size={25} />
            <h2 className="text-xl font-bold">Sinfinə qoşul</h2>
          </div>

          <p className="mt-3 text-sm text-[#a6c5b5]">
            Müəllimin verdiyi sinif kodunu daxil et.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Sinif kodu"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#173a30] px-4 py-3 outline-none"
            />

            <button
              onClick={findTeams}
              disabled={searching}
              className="rounded-xl bg-[#9be15d] px-5 py-3 font-bold text-[#102923] disabled:opacity-50"
            >
              {searching ? "Axtarılır..." : "Sinfi tap"}
            </button>
          </div>

          {teams.length > 0 && (
            <div className="mt-6">
              <label className="mb-3 block text-sm font-semibold">
                Komandanı seç
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                {teams.map((team) => (
                  <button
                    key={team.team_id}
                    onClick={() => setSelectedTeam(team.team_id)}
                    className={`rounded-xl border p-4 text-left ${
                      selectedTeam === team.team_id
                        ? "border-[#9be15d] bg-[#9be15d]/10"
                        : "border-white/10 bg-[#173a30]"
                    }`}
                  >
                    {team.team_name}
                  </button>
                ))}
              </div>

              <button
                onClick={joinClass}
                disabled={joining || !selectedTeam}
                className="mt-5 w-full rounded-xl bg-[#9be15d] px-5 py-3 font-bold text-[#102923] disabled:opacity-50"
              >
                {joining ? "Qoşulursan..." : "Sinfə və komandaya qoşul"}
              </button>
            </div>
          )}

          {message && (
            <p className="mt-4 text-sm text-[#9be15d]">{message}</p>
          )}

          {error && (
            <p className="mt-4 text-sm text-red-400">{error}</p>
          )}
        </section>
      ) : (
        <section className="mt-8 rounded-3xl border border-[#9be15d]/20 bg-[#102923] p-6">
          <div className="flex items-center gap-3">
            <Users className="text-[#9be15d]" size={25} />
            <h2 className="text-xl font-bold">Sənin komandan</h2>
          </div>
          <p className="mt-3 text-[#a6c5b5]">
            Sinif: <strong className="text-white">{className}</strong>
          </p>
          <p className="mt-2 text-[#a6c5b5]">
            Komanda: <strong className="text-white">{teamName}</strong>
          </p>
          <p className="mt-4 text-sm text-[#9be15d]">
            Sinfə uğurla qoşulmusan!
          </p>
        </section>
      )}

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
