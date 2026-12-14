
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
  UserRound,
  UserCheck,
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

type ClassStudent = {
  student_id: string;
  profile_id: string;
  full_name: string | null;
  team_id: string | null;
  team_name: string | null;
};
type MissionOption = {
  id: string;
  mission_number: number;
  title_az: string;
  title_en: string;
};

type VideoStatus =
  | "planned"
  | "ready_to_upload"
  | "published";

type VideoSlot = {
  id: string;
  video_number: number;
  mission_id: string | null;
  title_az: string | null;
  title_en: string | null;
  provider: string | null;
  playback_url: string | null;
  status: VideoStatus;
};

type VideoEdit = {
  mission_id: string;
  title_az: string;
  title_en: string;
  playback_url: string;
  status: VideoStatus;
};
export default function TeacherPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [className, setClassName] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [teams, setTeams] = useState<SchoolTeam[]>([]);
  const [students, setStudents] = useState<ClassStudent[]>([]);
  const [teamName, setTeamName] = useState("");
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [teamSaving, setTeamSaving] = useState(false);
  const [assigningId, setAssigningId] = useState("");
  const [message, setMessage] = useState("");
  const [teamMessage, setTeamMessage] = useState("");
  const [studentMessage, setStudentMessage] = useState("");
  const [missions, setMissions] = useState<MissionOption[]>([]);
  const [videos, setVideos] = useState<VideoSlot[]>([]);
  const [videoEdits, setVideoEdits] = useState<Record<string, VideoEdit>>({});
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoSavingId, setVideoSavingId] = useState("");
  const [videoMessage, setVideoMessage] = useState("");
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

  async function loadStudents(classId: string) {
    const { data, error } = await supabase.rpc("get_class_students", {
      p_class_id: classId,
    });

    if (error) {
      setStudentMessage("Şagirdlər yüklənmədi: " + error.message);
      setStudents([]);
      return;
    }

    const studentList = (data ?? []) as ClassStudent[];
    setStudents(studentList);

    const currentAssignments: Record<string, string> = {};

    studentList.forEach((student) => {
      currentAssignments[student.student_id] = student.team_id ?? "";
    });

    setAssignments(currentAssignments);
    setStudentMessage("");
  }
  async function loadVideoData() {
    setVideoLoading(true);
    setVideoMessage("");

    const { data: missionData, error: missionError } = await supabase
      .from("missions")
      .select("id, mission_number, title_az, title_en")
      .order("mission_number");

    if (missionError) {
      setVideoMessage("Missiyalar yüklənmədi: " + missionError.message);
      setVideoLoading(false);
      return;
    }

    const { data: videoData, error: videoError } = await supabase
      .from("videos")
      .select(
        "id, video_number, mission_id, title_az, title_en, provider, playback_url, status"
      )
      .order("video_number");

    if (videoError) {
      setVideoMessage("Videolar yüklənmədi: " + videoError.message);
      setVideoLoading(false);
      return;
    }

    const missionRows = (missionData ?? []) as MissionOption[];
    const videoRows = (videoData ?? []) as VideoSlot[];

    setMissions(missionRows);
    setVideos(videoRows);

    const edits: Record<string, VideoEdit> = {};

    videoRows.forEach((video) => {
      edits[video.id] = {
        mission_id: video.mission_id ?? "",
        title_az: video.title_az ?? "",
        title_en: video.title_en ?? "",
        playback_url: video.playback_url ?? "",
        status: video.status,
      };
    });

    setVideoEdits(edits);
    setVideoLoading(false);
  }
  function updateVideoEdit(videoId: string, changes: Partial<VideoEdit>) {
    setVideoEdits((current) => {
      const existing = current[videoId];
      if (!existing) return current;

      return {
        ...current,
        [videoId]: {
          ...existing,
          ...changes,
        },
      };
    });
  }

  async function saveVideo(videoId: string) {
    const edit = videoEdits[videoId];

    if (!edit) return;

    const playbackUrl = edit.playback_url.trim();

    if (
      playbackUrl &&
      !/^https:\/\/(www\.)?(m\.)?(youtube\.com\/(watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)/i.test(
        playbackUrl
      )
    ) {
      setVideoMessage("Düzgün YouTube linki daxil et.");
      return;
    }

    if (
      edit.status === "published" &&
      (!playbackUrl || !edit.mission_id || (!edit.title_az.trim() && !edit.title_en.trim()))
    ) {
      setVideoMessage(
        "Videonu yayımlamaq üçün missiya, ən azı bir dildə başlıq və YouTube linki daxil et."
      );
      return;
    }

    setVideoSavingId(videoId);
    setVideoMessage("");

    const { error } = await supabase
      .from("videos")
      .update({
        mission_id: edit.mission_id || null,
        title_az: edit.title_az.trim() || null,
        title_en: edit.title_en.trim() || null,
        provider: playbackUrl ? "youtube" : null,
        playback_url: playbackUrl || null,
        status: edit.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", videoId);

    if (error) {
      setVideoMessage("Video yadda saxlanmadı: " + error.message);
    } else {
      setVideos((current) =>
        current.map((video) =>
          video.id === videoId
            ? {
                ...video,
                mission_id: edit.mission_id || null,
                title_az: edit.title_az.trim() || null,
                title_en: edit.title_en.trim() || null,
                provider: playbackUrl ? "youtube" : null,
                playback_url: playbackUrl || null,
                status: edit.status,
              }
            : video
        )
      );

      setVideoMessage("Video məlumatları uğurla yadda saxlanıldı!");
    }

    setVideoSavingId("");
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

      setIsAdmin(role === "admin");
      setEmail(data.user.email ?? "");
      await loadClasses();
      await loadVideoData();
      setLoading(false);
    }

    checkUser();
  }, [router]);

  useEffect(() => {
    if (selectedClassId) {
      loadTeams(selectedClassId);
      loadStudents(selectedClassId);
    } else {
      setTeams([]);
      setStudents([]);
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

  async function assignStudent(studentId: string) {
    const teamId = assignments[studentId];

    if (!teamId) {
      setStudentMessage("Əvvəlcə komanda seç.");
      return;
    }

    setAssigningId(studentId);
    setStudentMessage("");

    const { error } = await supabase.rpc("assign_student_to_team", {
      p_student_id: studentId,
      p_team_id: teamId,
    });

    if (error) {
      setStudentMessage("Təyinat uğursuz oldu: " + error.message);
    } else {
      setStudentMessage("Şagird komandaya uğurla yerləşdirildi!");
      await loadStudents(selectedClassId);
    }

    setAssigningId("");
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

          {teams.length === 0 ? (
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

      <section className="mt-12 rounded-3xl border border-white/10 bg-[#102923] p-6">
        <div className="flex items-center gap-3">
          <UserRound className="text-[#9be15d]" size={28} />
          <h2 className="text-xl font-extrabold">Şagirdlərin komandaya təyini</h2>
        </div>

        <p className="mt-2 text-sm text-[#a6c5b5]">
          Sinfi seç və şagirdləri mövcud komandalara yerləşdir.
        </p>

        {!selectedClassId ? (
          <p className="mt-5 text-sm text-[#a6c5b5]">
            Əvvəlcə yuxarıdan sinif seç.
          </p>
        ) : students.length === 0 ? (
          <p className="mt-5 text-sm text-[#a6c5b5]">
            Bu sinifdə hələ qeydiyyatdan keçmiş şagird yoxdur.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {students.map((student) => (
              <div
                key={student.student_id}
                className="rounded-2xl border border-white/10 bg-[#071b17] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">
                      {student.full_name || "Adsız şagird"}
                    </p>
                    <p className="mt-1 text-xs text-[#a6c5b5]">
                      Hazırkı komanda: {student.team_name || "Təyin edilməyib"}
                    </p>
                  </div>

                  <UserCheck className="text-[#9be15d]" size={23} />
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <select
                    value={assignments[student.student_id] ?? ""}
                    onChange={(e) =>
                      setAssignments((current) => ({
                        ...current,
                        [student.student_id]: e.target.value,
                      }))
                    }
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#102923] px-4 py-3 outline-none focus:border-[#9be15d]"
                  >
                    <option value="">Komanda seç</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => assignStudent(student.student_id)}
                    disabled={
                      assigningId === student.student_id ||
                      !assignments[student.student_id] ||
                      teams.length === 0
                    }
                    className="rounded-xl bg-[#9be15d] px-5 py-3 font-bold text-[#071b17] disabled:opacity-50"
                  >
                    {assigningId === student.student_id
                      ? "Yerləşdirilir..."
                      : "Təyin et"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {studentMessage && (
          <p className="mt-4 text-sm text-[#9be15d]">{studentMessage}</p>
        )}
      </section>

      <section className="mt-12 rounded-3xl border border-white/10 bg-[#102923] p-6">
        <div className="flex items-center gap-3">
          <Video className="text-[#9be15d]" size={28} />
          <div>
            <h2 className="text-xl font-extrabold">Video kitabxanasının idarə edilməsi</h2>
            <p className="mt-1 text-sm text-[#a6c5b5]">
              7 missiya üzrə 21 video yuvası. YouTube Unlisted linklərini burada əlavə et.
            </p>
          </div>
        </div>

        {!isAdmin && (
          <p className="mt-5 rounded-xl border border-white/10 bg-[#071b17] p-4 text-sm text-[#a6c5b5]">
            Videoları redaktə etmək yalnız administrator üçün mümkündür. Hazırkı hesabın baxış rejimindədir.
          </p>
        )}

        {videoMessage && (
          <p className="mt-5 rounded-xl border border-white/10 bg-[#071b17] p-4 text-sm text-[#9be15d]">
            {videoMessage}
          </p>
        )}

        {videoLoading ? (
          <div className="mt-6 flex items-center gap-3 text-sm text-[#a6c5b5]">
            <LoaderCircle className="animate-spin" size={20} />
            Missiyalar və videolar yüklənir...
          </div>
        ) : videos.length === 0 ? (
          <p className="mt-6 text-sm text-[#a6c5b5]">
            Video yuvaları tapılmadı.
          </p>
        ) : (
          <div className="mt-6 space-y-5">
            {videos.map((video) => {
              const edit = videoEdits[video.id] ?? {
                mission_id: video.mission_id ?? "",
                title_az: video.title_az ?? "",
                title_en: video.title_en ?? "",
                playback_url: video.playback_url ?? "",
                status: video.status,
              };

              const statusLabel =
                edit.status === "published"
                  ? "Yayımlanıb"
                  : edit.status === "ready_to_upload"
                    ? "Yüklənməyə hazır"
                    : "Planlaşdırılıb";

              return (
                <article
                  key={video.id}
                  className="rounded-2xl border border-white/10 bg-[#071b17] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-extrabold text-[#9be15d]">
                        Video {video.video_number}
                      </p>
                      <p className="mt-1 text-sm text-[#a6c5b5]">
                        {missions.find((mission) => mission.id === edit.mission_id)?.title_az ??
                          "Missiya seçilməyib"}
                      </p>
                    </div>
                    <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#a6c5b5]">
                      {statusLabel}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <label className="block text-sm font-semibold text-[#a6c5b5]">
                      Aid olduğu missiya
                      <select
                        value={edit.mission_id}
                        onChange={(e) =>
                          updateVideoEdit(video.id, { mission_id: e.target.value })
                        }
                        disabled={!isAdmin}
                        className="mt-2 w-full rounded-xl border border-white/10 bg-[#102923] px-4 py-3 text-white outline-none focus:border-[#9be15d] disabled:opacity-50"
                      >
                        <option value="">Missiya seç</option>
                        {missions.map((mission) => (
                          <option key={mission.id} value={mission.id}>
                            {mission.mission_number}. {mission.title_az}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-sm font-semibold text-[#a6c5b5]">
                      Video statusu
                      <select
                        value={edit.status}
                        onChange={(e) =>
                          updateVideoEdit(video.id, {
                            status: e.target.value as VideoStatus,
                          })
                        }
                        disabled={!isAdmin}
                        className="mt-2 w-full rounded-xl border border-white/10 bg-[#102923] px-4 py-3 text-white outline-none focus:border-[#9be15d] disabled:opacity-50"
                      >
                        <option value="planned">Planlaşdırılıb</option>
                        <option value="ready_to_upload">Yüklənməyə hazır</option>
                        <option value="published">Yayımlanıb</option>
                      </select>
                    </label>

                    <label className="block text-sm font-semibold text-[#a6c5b5]">
                      Video başlığı (Azərbaycan dili)
                      <input
                        value={edit.title_az}
                        onChange={(e) =>
                          updateVideoEdit(video.id, { title_az: e.target.value })
                        }
                        disabled={!isAdmin}
                        placeholder="Məsələn: Görünməz düşmən"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-[#102923] px-4 py-3 text-white outline-none focus:border-[#9be15d] disabled:opacity-50"
                      />
                    </label>

                    <label className="block text-sm font-semibold text-[#a6c5b5]">
                      Video başlığı (English)
                      <input
                        value={edit.title_en}
                        onChange={(e) =>
                          updateVideoEdit(video.id, { title_en: e.target.value })
                        }
                        disabled={!isAdmin}
                        placeholder="Video title in English"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-[#102923] px-4 py-3 text-white outline-none focus:border-[#9be15d] disabled:opacity-50"
                      />
                    </label>

                    <label className="block text-sm font-semibold text-[#a6c5b5] md:col-span-2">
                      YouTube video linki
                      <input
                        type="url"
                        value={edit.playback_url}
                        onChange={(e) =>
                          updateVideoEdit(video.id, { playback_url: e.target.value })
                        }
                        disabled={!isAdmin}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="mt-2 w-full rounded-xl border border-white/10 bg-[#102923] px-4 py-3 text-white outline-none focus:border-[#9be15d] disabled:opacity-50"
                      />
                      <span className="mt-2 block text-xs font-normal text-[#a6c5b5]">
                        YouTube-da paylaşım rejimini “Unlisted” seç və linki bura daxil et.
                      </span>
                    </label>
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      onClick={() => saveVideo(video.id)}
                      disabled={!isAdmin || videoSavingId === video.id}
                      className="rounded-xl bg-[#9be15d] px-5 py-3 font-bold text-[#071b17] disabled:opacity-50"
                    >
                      {videoSavingId === video.id ? "Yadda saxlanılır..." : "Videonu yadda saxla"}
                    </button>
                  </div>
                </article>
              );
            })}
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
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-[#102923] p-6"
            >
              <Icon className="text-[#9be15d]" size={28} />
              <h3 className="mt-3 font-extrabold">{item.title}</h3>
              <p className="mt-1 text-sm text-[#a6c5b5]">{item.title === "Videolar" ? videos.length + " video yuvası" : "Hazırlanır"}</p>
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
