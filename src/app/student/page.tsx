"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  CirclePlay,
  Compass,
  FlaskConical,
  Leaf,
  LoaderCircle,
  LogOut,
  Sparkles,
  Users,
  Wind,
} from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

type Team = { team_id: string; team_name: string };
type LearningMission = {
  id: string;
  mission_number: number;
  title_az: string;
  title_en: string;
  description_az: string | null;
  description_en: string | null;
};
type PublishedVideo = {
  id: string;
  video_number: number;
  mission_id: string | null;
  title_az: string | null;
  title_en: string | null;
  playback_url: string | null;
};

function getYouTubeEmbedUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace("www.", "");
    let videoId: string | null = null;
    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      if (url.pathname === "/watch") videoId = url.searchParams.get("v");
      else {
        const parts = url.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(parts[0] ?? "")) videoId = parts[1] ?? null;
      }
    }
    if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
    return "https://www.youtube-nocookie.com/embed/" + videoId + "?rel=0";
  } catch {
    return null;
  }
}

export default function StudentPage() {
  const router = useRouter();
  const supabase = createClient();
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
  const [missions, setMissions] = useState<LearningMission[]>([]);
  const [publishedVideos, setPublishedVideos] = useState<PublishedVideo[]>([]);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState("");

  async function loadLearningContent() {
    setContentLoading(true);
    setContentError("");
    const { data: missionData, error: missionError } = await supabase
      .from("missions")
      .select("id, mission_number, title_az, title_en, description_az, description_en")
      .eq("is_active", true)
      .order("mission_number");
    if (missionError) {
      setContentError("Missiyaları yükləmək mümkün olmadı: " + missionError.message);
      setContentLoading(false);
      return;
    }
    const { data: videoData, error: videoError } = await supabase
      .from("videos")
      .select("id, video_number, mission_id, title_az, title_en, playback_url")
      .eq("status", "published")
      .not("playback_url", "is", null)
      .order("video_number");
    if (videoError) {
      setContentError("Videoları yükləmək mümkün olmadı: " + videoError.message);
      setContentLoading(false);
      return;
    }
    setMissions((missionData ?? []) as LearningMission[]);
    setPublishedVideos((videoData ?? []) as PublishedVideo[]);
    setContentLoading(false);
  }

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.replace("/login?role=student");
        return;
      }
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
      if (profile?.role === "teacher" || profile?.role === "admin") {
        router.replace("/teacher");
        return;
      }
      setEmail(data.user.email ?? "");
      const { data: membership, error: membershipError } = await supabase
        .from("students").select("class_id, team_id").eq("profile_id", data.user.id).maybeSingle();
      if (membershipError) {
        setError("Sinif məlumatını yoxlamaq mümkün olmadı.");
      } else if (membership) {
        const { data: classData } = await supabase.from("classes").select("name").eq("id", membership.class_id).maybeSingle();
        const { data: teamData } = await supabase.from("teams").select("name").eq("id", membership.team_id).maybeSingle();
        setClassName(classData?.name ?? "");
        setTeamName(teamData?.name ?? "");
        setJoined(true);
        await loadLearningContent();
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
    const { data, error: rpcError } = await supabase.rpc("get_teams_by_join_code", { p_join_code: joinCode.trim() });
    setSearching(false);
    if (rpcError) {
      setError(rpcError.message);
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
    const { error: joinError } = await supabase.rpc("join_class", {
      p_join_code: joinCode.trim(),
      p_team_id: selectedTeam,
    });
    setJoining(false);
    if (joinError) {
      setError(joinError.message);
      return;
    }
    const team = teams.find((item) => item.team_id === selectedTeam);
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      const { data: membership } = await supabase.from("students")
        .select("class_id").eq("profile_id", userData.user.id).maybeSingle();
      if (membership) {
        const { data: classData } = await supabase.from("classes")
          .select("name").eq("id", membership.class_id).maybeSingle();
        setClassName(classData?.name ?? "Sinif tapılmadı");
      }
    }
    setTeamName(team?.team_name ?? "");
    setJoined(true);
    setMessage("Təbriklər! Sinfə uğurla qoşuldun.");
    await loadLearningContent();
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#071b17]">
        <div className="flex flex-col items-center gap-4 text-[#b5cbc4]">
          <LoaderCircle className="animate-spin text-[#9be15d]" size={38} />
          <span className="text-sm tracking-wide">Ekoloji dünya hazırlanır...</span>
        </div>
      </main>
    );
  }

  const initials = email ? email.slice(0, 1).toUpperCase() : "Ş";

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071b17] text-[#f1fff5]">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#49dcb1]/[0.08] blur-[120px]" />
        <div className="absolute -left-48 top-[48%] h-[480px] w-[480px] rounded-full bg-[#9be15d]/[0.07] blur-[130px]" />
        <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(#9be15d 0.7px, transparent 0.7px)", backgroundSize: "30px 30px" }} />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[248px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0b211c]/80 px-6 py-8 backdrop-blur-xl lg:flex">
          <a href="/student" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#9be15d]/30 bg-[#9be15d]/10 text-[#9be15d] shadow-[0_0_28px_rgba(155,225,93,0.12)]">
              <Leaf size={23} />
            </span>
            <span className="leading-tight">
              <span className="block text-[11px] font-bold tracking-[0.22em] text-[#9be15d]">THE LAST</span>
              <span className="block text-lg font-black tracking-[0.08em]">BREATH</span>
            </span>
          </a>

          <div className="mt-12">
            <p className="mb-4 px-3 text-[10px] font-bold tracking-[0.2em] text-[#729187]">KƏŞF ET</p>
            <div className="space-y-2">
              <a href="#missions" className="flex items-center gap-3 rounded-xl border border-[#9be15d]/20 bg-[#9be15d]/[0.09] px-3 py-3 text-sm font-semibold text-[#c7f59e]">
                <Compass size={18} /> Missiyalar
              </a>
              <a href="#videos" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#a9c0b8] transition hover:bg-white/[0.05] hover:text-white">
                <CirclePlay size={18} /> Video kitabxanası
              </a>
              <a href="#lab" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#a9c0b8] transition hover:bg-white/[0.05] hover:text-white">
                <FlaskConical size={18} /> Elm laboratoriyası
              </a>
            </div>
          </div>

          <div className="mt-auto rounded-2xl border border-[#49dcb1]/15 bg-gradient-to-br from-[#173a30] to-[#102923] p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#49dcb1]/10 text-[#49dcb1]"><Wind size={19} /></div>
            <p className="text-sm font-bold">Hər nəfəs vacibdir.</p>
            <p className="mt-1 text-xs leading-5 text-[#9bb8ad]">Kiçik addımlar böyük dəyişiklik yaradır.</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-7 lg:px-10 lg:pt-8 xl:px-12">
          <header className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div className="flex items-center gap-3 lg:hidden">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#9be15d]/10 text-[#9be15d]"><Leaf size={22} /></span>
              <span className="text-sm font-black tracking-[0.12em]">THE LAST BREATH</span>
            </div>
            <div className="hidden lg:block">
              <p className="text-xs tracking-wide text-[#86a69a]">EKOLOJİ KƏŞFİYYAT MƏRKƏZİ</p>
              <p className="mt-1 text-sm text-[#d8e8df]">Salam, tədqiqatçı! Bu gün nəyi kəşf edirik?</p>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold">{email}</p>
                <p className="mt-0.5 text-[11px] text-[#86a69a]">{className || "Şagird hesabı"}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#9be15d]/30 bg-[#9be15d]/10 font-bold text-[#c7f59e]">{initials}</div>
              <button onClick={signOut} aria-label="Hesabdan çıxış" title="Çıxış" className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-[#a9c0b8] transition hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-300">
                <LogOut size={17} />
              </button>
            </div>
          </header>

          <section className="relative mt-7 overflow-hidden rounded-[28px] border border-[#9be15d]/20 bg-gradient-to-br from-[#173a30] via-[#102923] to-[#0b211c] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.22)] sm:p-9 lg:mt-10 lg:p-11">
            <div aria-hidden="true" className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[#9be15d]/10 blur-[80px]" />
            <div aria-hidden="true" className="absolute bottom-0 right-[18%] h-32 w-32 rounded-full bg-[#49dcb1]/10 blur-[60px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[1fr_230px]">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#9be15d]/25 bg-[#9be15d]/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.17em] text-[#c7f59e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#9be15d] shadow-[0_0_10px_#9be15d]" />
                  LUMI-NİN KƏŞFİYYAT DÜNYASI
                </div>
                <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-[46px]">
                  Planetin gələcəyi <span className="text-[#a9e978]">sənin</span> əlindədir.
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-7 text-[#b5cbc4] sm:text-base">
                  Yeddi ekoloji missiyaya qoşul, elmin gücü ilə görünməyəni kəşf et və təbiəti qorumaq üçün biliklərini hərəkətə çevir.
                </p>
                <a href="#missions" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#9be15d] px-5 py-3 text-sm font-extrabold text-[#10251c] shadow-[0_8px_30px_rgba(155,225,93,0.18)] transition hover:-translate-y-0.5 hover:bg-[#b0ef7a]">
                  Kəşfə başla <ArrowUpRight size={17} />
                </a>
              </div>
              <div className="relative mx-auto flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
                <div className="absolute inset-0 rounded-full border border-[#9be15d]/20" />
                <div className="absolute inset-4 rounded-full border border-dashed border-[#49dcb1]/25" />
                <div className="absolute inset-8 rounded-full bg-[#9be15d]/10 blur-2xl" />
                <div className="relative flex h-28 w-28 items-center justify-center rounded-[38%_62%_55%_45%/48%_43%_57%_52%] border border-[#c7f59e]/50 bg-gradient-to-br from-[#c7f59e]/35 via-[#79d96d]/20 to-[#49dcb1]/20 shadow-[0_0_55px_rgba(155,225,93,0.22)]">
                  <div className="relative flex h-12 w-16 items-center justify-center gap-4 rounded-[50%] bg-[#071b17]/80 shadow-inner">
                    <span className="h-3 w-2.5 rounded-full bg-[#c7f59e] shadow-[0_0_9px_#9be15d]" />
                    <span className="h-3 w-2.5 rounded-full bg-[#c7f59e] shadow-[0_0_9px_#9be15d]" />
                  </div>
                  <span className="absolute -top-3 left-5 h-7 w-4 -rotate-12 rounded-full border border-[#c7f59e]/40 bg-[#9be15d]/30" />
                  <span className="absolute -top-3 right-5 h-7 w-4 rotate-12 rounded-full border border-[#c7f59e]/40 bg-[#9be15d]/30" />
                </div>
                <span className="absolute right-2 top-7 h-2 w-2 rounded-full bg-[#9be15d] shadow-[0_0_14px_#9be15d]" />
                <span className="absolute bottom-8 left-1 h-1.5 w-1.5 rounded-full bg-[#49dcb1] shadow-[0_0_12px_#49dcb1]" />
              </div>
            </div>
          </section>

          {joined ? (
            <section className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="glass-panel flex items-center gap-4 rounded-2xl p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#49dcb1]/10 text-[#49dcb1]"><Users size={21} /></div>
                <div><p className="text-[10px] font-bold tracking-[0.16em] text-[#86a69a]">SİNİFİN</p><p className="mt-1 font-bold">{className || "Məlumat yoxdur"}</p></div>
              </div>
              <div className="glass-panel flex items-center gap-4 rounded-2xl p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#9be15d]/10 text-[#9be15d]"><Sparkles size={21} /></div>
                <div><p className="text-[10px] font-bold tracking-[0.16em] text-[#86a69a]">SƏNİN KOMANDAN</p><p className="mt-1 font-bold">{teamName || "Məlumat yoxdur"}</p></div>
              </div>
            </section>
          ) : (
            <section className="glass-panel mt-6 rounded-2xl p-6 sm:p-7">
              <div className="flex items-center gap-3"><Users className="text-[#9be15d]" size={23} /><h2 className="text-lg font-extrabold">Kəşfiyyat komandasına qoşul</h2></div>
              <p className="mt-2 text-sm leading-6 text-[#a9c0b8]">Müəllimin verdiyi sinif kodunu daxil et və komandanı seç.</p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <input value={joinCode} onChange={(event) => setJoinCode(event.target.value.toUpperCase())} placeholder="SİNİF KODU" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#071b17]/80 px-4 py-3 text-sm tracking-[0.12em] text-white outline-none transition placeholder:text-[#668278] focus:border-[#9be15d]/60 focus:ring-2 focus:ring-[#9be15d]/10" />
                <button onClick={findTeams} disabled={searching} className="rounded-xl bg-[#9be15d] px-6 py-3 text-sm font-extrabold text-[#10251c] transition hover:bg-[#b0ef7a] disabled:opacity-50">{searching ? "Axtarılır..." : "Sinfi tap"}</button>
              </div>
              {teams.length > 0 && <div className="mt-6">
                <p className="mb-3 text-sm font-semibold">Komandanı seç</p>
                <div className="grid gap-3 sm:grid-cols-2">{teams.map((team) => <button key={team.team_id} onClick={() => setSelectedTeam(team.team_id)} className={"rounded-xl border p-4 text-left text-sm font-semibold transition " + (selectedTeam === team.team_id ? "border-[#9be15d]/70 bg-[#9be15d]/10 text-[#d8f8bd]" : "border-white/10 bg-white/[0.03] text-[#c0d2ca] hover:border-white/20")}>{team.team_name}</button>)}</div>
                <button onClick={joinClass} disabled={joining || !selectedTeam} className="mt-4 w-full rounded-xl bg-[#9be15d] px-5 py-3 text-sm font-extrabold text-[#10251c] transition hover:bg-[#b0ef7a] disabled:opacity-40">{joining ? "Qoşulursan..." : "Sinfə və komandaya qoşul"}</button>
              </div>}
              {message && <p className="mt-4 flex items-center gap-2 text-sm text-[#a9e978]"><CheckCircle2 size={16} />{message}</p>}
              {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
            </section>
          )}

          <section id="missions" className="mt-10 scroll-mt-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-[10px] font-bold tracking-[0.2em] text-[#9be15d]">SƏNİN MACƏRAN</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Ekoloji missiyalar</h2><p className="mt-2 text-sm text-[#91ada1]">Hər missiya planetimiz haqqında yeni bir sirri açır.</p></div>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-[#a9c0b8]">{missions.length} aktiv missiya</span>
            </div>

            {!joined ? <div className="glass-panel rounded-2xl p-6 text-sm text-[#a9c0b8]">Missiyaları görmək üçün əvvəlcə sinfinə qoşul.</div> :
              contentLoading ? <div className="glass-panel flex items-center gap-3 rounded-2xl p-6 text-sm text-[#a9c0b8]"><LoaderCircle className="animate-spin text-[#9be15d]" size={20} />Missiyalar yüklənir...</div> :
              contentError ? <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-300">{contentError}</div> :
              missions.length === 0 ? <div className="glass-panel rounded-2xl p-6 text-sm text-[#a9c0b8]">Hazırda aktiv missiya yoxdur.</div> :
              <div className="grid gap-4 xl:grid-cols-2">{missions.map((mission) => {
                const missionVideos = publishedVideos.filter((video) => video.mission_id === mission.id);
                return <article key={mission.id} className="group overflow-hidden rounded-2xl border border-white/[0.09] bg-[#102923]/75 transition duration-300 hover:-translate-y-1 hover:border-[#9be15d]/30 hover:shadow-[0_18px_50px_rgba(0,0,0,0.2)]">
                  <div className="relative overflow-hidden bg-gradient-to-br from-[#173a30] to-[#0c211b] p-5 sm:p-6">
                    <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#9be15d]/10 blur-3xl transition group-hover:bg-[#9be15d]/20" />
                    <div className="relative flex items-start justify-between gap-4">
                      <div><span className="inline-flex rounded-full border border-[#9be15d]/25 bg-[#9be15d]/10 px-3 py-1 text-[10px] font-bold tracking-[0.16em] text-[#b8ed8b]">MİSSİYA {String(mission.mission_number).padStart(2, "0")}</span><h3 className="mt-4 text-xl font-extrabold leading-snug">{mission.title_az}</h3></div>
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#49dcb1]/20 bg-[#49dcb1]/10 text-[#49dcb1]"><Activity size={21} /></div>
                    </div>
                    {mission.description_az && <p className="relative mt-3 text-sm leading-6 text-[#a9c0b8]">{mission.description_az}</p>}
                    <div className="relative mt-5 flex items-center gap-2 text-xs font-semibold text-[#9be15d]"><BookOpen size={15} />{missionVideos.length} yayımlanmış video <span className="ml-auto flex items-center gap-1 text-[#9bb8ad]">Araşdır <ArrowUpRight size={14} /></span></div>
                  </div>
                  {missionVideos.length > 0 && <div id="videos" className="space-y-5 p-5 sm:p-6">{missionVideos.map((video) => {
                    const embedUrl = getYouTubeEmbedUrl(video.playback_url);
                    return <div key={video.id} className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#071b17]/70">
                      <div className="flex items-center gap-2 px-4 py-3"><CirclePlay size={16} className="shrink-0 text-[#9be15d]" /><h4 className="text-sm font-semibold">{video.title_az || "Video " + video.video_number}</h4></div>
                      {embedUrl ? <iframe src={embedUrl} title={video.title_az || "Video " + video.video_number} className="aspect-video w-full border-t border-white/[0.07]" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <p className="px-4 pb-4 text-xs text-[#91ada1]">Bu video üçün keçid düzgün deyil.</p>}
                    </div>;
                  })}</div>}
                  {missionVideos.length === 0 && <div className="px-5 pb-5 sm:px-6 sm:pb-6"><p className="rounded-xl border border-dashed border-white/10 bg-[#071b17]/40 p-4 text-xs text-[#91ada1]">Bu missiya üçün video hələ yayımlanmayıb.</p></div>}
                </article>;
              })}</div>
            }
          </section>

          <section id="lab" className="glass-panel mt-8 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#49dcb1]/10 text-[#49dcb1]"><FlaskConical size={24} /></div><div><p className="font-bold">Elm laboratoriyası</p><p className="mt-1 text-sm text-[#91ada1]">Təcrübələr və interaktiv tapşırıqlar üçün hazırlanır.</p></div></div>
            <span className="w-fit rounded-full border border-[#f4b860]/20 bg-[#f4b860]/[0.08] px-3 py-1.5 text-[10px] font-bold tracking-wide text-[#f4c77f]">TEZLİKLƏ</span>
          </section>

          <footer className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-white/[0.08] pt-6 text-center text-[11px] text-[#668278] sm:flex-row sm:text-left">
            <span>THE LAST BREATH · Ekoloji gələcək üçün birlikdə</span>
            <span>Created by Əsmər Hüseynli (Qocayeva)</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
