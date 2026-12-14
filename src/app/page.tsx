
"use client";

import { useState } from "react";
import { Leaf, Globe2, Wind, Sparkles, GraduationCap } from "lucide-react";

export default function Home() {
  const [language, setLanguage] = useState<"az" | "en">("az");

  const content = {
    az: {
      subtitle: "SON NƏFƏSİN SİRRİ",
      title: "Gələcəyi dəyişmək",
      highlight: "sənin əlindədir.",
      description:
        "2050-ci ilə səyahət et, planetimizin üzləşdiyi ekoloji problemləri araşdır və Yer kürəsini xilas etmək üçün missiyalara qoşul.",
      teacher: "Müəllim girişi",
      student: "Şagird girişi",
      mission: "7 ekoloji missiya",
      future: "2050-ci ilin gələcəyi",
      team: "Komanda yarışları",
      footer: "Created by Əsmər Hüseynli (Qocayeva)",
    },
    en: {
      subtitle: "THE SECRET OF THE LAST BREATH",
      title: "Changing the future",
      highlight: "is in your hands.",
      description:
        "Travel to 2050, explore the environmental challenges facing our planet, and join missions to help save Earth.",
      teacher: "Teacher Login",
      student: "Student Login",
      mission: "7 Eco Missions",
      future: "The Future of 2050",
      team: "Team Challenges",
      footer: "Created by Əsmər Hüseynli (Qocayeva)",
    },
  };

  const t = content[language];

  return (
    <main className="min-h-screen overflow-hidden">
      <header className="container flex items-center justify-between py-7">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-[#9be15d]/15 p-3">
            <Leaf className="text-[#9be15d]" size={27} />
          </div>
          <div>
            <h2 className="font-black tracking-wider">THE LAST BREATH</h2>
            <p className="text-xs text-[#9be15d]">SON NƏFƏSİN SİRRİ</p>
          </div>
        </div>

        <button
          onClick={() =>
            setLanguage(language === "az" ? "en" : "az")
          }
          className="flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm"
        >
          <Globe2 size={17} />
          {language === "az" ? "AZ / EN" : "EN / AZ"}
        </button>
      </header>

      <section className="container grid min-h-[70vh] items-center gap-12 py-16 md:grid-cols-2">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#9be15d]/30 bg-[#9be15d]/10 px-4 py-2 text-sm text-[#9be15d]">
            <Sparkles size={16} />
            {t.subtitle}
          </div>

          <h1 className="text-5xl font-black leading-tight md:text-7xl">
            {t.title}
            <br />
            <span className="gradient-text">{t.highlight}</span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-[#a6c5b5]">
            {t.description}
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              href="/login?role=teacher"
              className="rounded-2xl bg-[#9be15d] px-7 py-4 font-extrabold text-[#071b17] transition hover:scale-105"
            >
              <span className="flex items-center gap-2">
                <GraduationCap size={20} />
                {t.teacher}
              </span>
            </a>

            <a
              href="/login?role=student"
              className="rounded-2xl border border-white/20 px-7 py-4 font-bold transition hover:bg-white/10"
            >
              {t.student}
            </a>
          </div>
        </div>

        <div className="relative flex min-h-[380px] items-center justify-center">
          <div className="absolute h-72 w-72 rounded-full bg-[#9be15d]/10 blur-3xl" />
          <div className="relative flex h-72 w-72 items-center justify-center rounded-full border border-[#9be15d]/20 bg-gradient-to-br from-[#173a30] to-[#071b17] shadow-[0_0_90px_rgba(155,225,93,0.15)]">
            <div className="text-center">
              <Leaf size={110} className="mx-auto text-[#9be15d]" />
              <p className="mt-4 text-3xl font-black tracking-widest text-[#9be15d]">
                LUMI
              </p>
              <p className="mt-2 text-sm text-[#a6c5b5]">
                Guardian of the Future
              </p>
            </div>
          </div>
          <Sparkles className="absolute right-10 top-10 text-[#9be15d]" size={30} />
          <Wind className="absolute bottom-12 left-8 text-[#49dcb1]" size={35} />
        </div>
      </section>

      <section className="container grid gap-5 pb-20 md:grid-cols-3">
        {[t.mission, t.future, t.team].map((item, index) => (
          <div
            key={index}
            className="rounded-3xl border border-white/10 bg-[#102923] p-7 text-center"
          >
            <div className="mb-3 text-3xl">
              {["🌿", "🌍", "🏆"][index]}
            </div>
            <h3 className="font-extrabold">{item}</h3>
          </div>
        ))}
      </section>

      <footer className="border-t border-white/10 py-7 text-center text-sm text-[#a6c5b5]">
        <p>{t.footer}</p>
        <a
          href="mailto:asmarag@code.edu.az"
          className="mt-2 inline-block text-[#9be15d]"
        >
          asmarag@code.edu.az
        </a>
      </footer>
    </main>
  );
}
