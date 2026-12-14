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
    const host = url.hostname.toLowerCase().replace(/^www\\./, "");
    let videoId: string | null = null;

    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (url.pathname === "/watch") {
        videoId = url.searchParams.get("v");
      } else {
        const parts = url.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(parts[0] ?? "")) {
          videoId = parts[1] ?? null;
        }
      }
    }

    if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      return null;
    }

    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
  } catch {
    return null;
  }
}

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
  const [missions, setMissions] = useState<LearningMission[]>([]);
  const [publishedVideos, setPublishedVideos] = useState<PublishedVideo[]>([]);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState("");

  const supabase = createClient();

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
  await loadLearningContent();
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

      {joined && (
        <section className="mt-8 rounded-3xl border border-white/10 bg-[#102923] p-6">
          <div className="flex items-center gap-3">
            <BookOpen className="text-[#9be15d]" size={27} />
            <div>
              <h2 className="text-xl font-extrabold">Ekoloji missiyaların</h2>
              <p className="mt-1 text-sm text-[#a6c5b5]">
                Missiyaları öyrən, videolara bax və planetimizi qorumağa kömək et.
              </p>
            </div>
          </div>

          {contentLoading ? (
            <div className="mt-6 flex items-center gap-3 text-sm text-[#a6c5b5]">
              <LoaderCircle className="animate-spin" size={20} />
              Missiyalar yüklənir...
            </div>
          ) : contentError ? (
            <p className="mt-5 text-sm text-red-400">{contentError}</p>
          ) : missions.length === 0 ? (
            <p className="mt-5 text-sm text-[#a6c5b5]">
              Hazırda aktiv missiya yoxdur.
            </p>
          ) : (
            <div className="mt-6 space-y-5">
              {missions.map((mission) => {
                const missionVideos = publishedVideos.filter(
                  (video) => video.mission_id === mission.id
                );

                return (
                  <article
                    key={mission.id}
                    className="rounded-2xl border border-white/10 bg-[#071b17] p-5"
                  >
                    <p className="text-sm font-bold text-[#9be15d]">
                      MİSSİYA {mission.mission_number}
                    </p>
                    <h3 className="mt-2 text-xl font-extrabold">
                      {mission.title_az}
                    </h3>
                    {mission.description_az && (
                      <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#a6c5b5]">
                        {mission.description_az}
                      </p>
                    )}

                    {missionVideos.length === 0 ? (
                      <p className="mt-4 rounded-xl border border-white/10 bg-[#102923] p-4 text-sm text-[#a6c5b5]">
                        Bu missiya üçün video hələ yayımlanmayıb.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-5">
                        {missionVideos.map((video) => {
                          const embedUrl = getYouTubeEmbedUrl(video.playback_url);

                          return (
                            <div key={video.id}>
                              <h4 className="mb-3 font-bold">
                                {video.title_az || `Video ${video.video_number}`}
                              </h4>
                              {embedUrl ? (
                                <iframe
                                  src={embedUrl}
                                  title={video.title_az || `Video ${video.video_number}`}
                                  className="aspect-video w-full rounded-2xl border border-white/10"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                  allowFullScreen
                                  referrerPolicy="strict-origin-when-cross-origin"
                                />
                              ) : (
                                <p className="rounded-xl border border-white/10 bg-[#102923] p-4 text-sm text-[#a6c5b5]">
                                  Bu video üçün keçid düzgün deyil.
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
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
