"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

interface ProgramTrack {
  nameVi: string;
  nameEn: string;
  detailVi: string;
  detailEn: string;
  target: string;
}

interface ProgramItem {
  id: "sat" | "ielts";
  metaVi: string;
  metaEn: string;
  titleVi: string;
  titleEn: string;
  overallBadgeVi: string;
  overallBadgeEn: string;
  descVi: string;
  descEn: string;
  tracks: ProgramTrack[];
  highlightsVi: string[];
  highlightsEn: string[];
  href: string;
  ctaVi: string;
  ctaEn: string;
}

const PROGRAMS: ProgramItem[] = [
  {
    id: "sat",
    metaVi: "Digital SAT · 2 Lớp học chuyên biệt",
    metaEn: "Digital SAT · 2 Dedicated Classes",
    titleVi: "Digital SAT",
    titleEn: "Digital SAT",
    overallBadgeVi: "Aim tổng 1300+",
    overallBadgeEn: "Overall Aim 1300+",
    descVi:
      "Chia thành 2 lớp học riêng cho Math và Reading & Writing với mục tiêu tổng 1300+, kết hợp phòng thi thử Bluebook chuẩn thích ứng 2 module cùng Peer Tutor.",
    descEn:
      "Split into 2 dedicated classes for Math and Reading & Writing targeting 1300+ overall, paired with Bluebook-style adaptive mock tests.",
    tracks: [
      {
        nameVi: "Lớp SAT Math",
        nameEn: "SAT Math Class",
        detailVi: "Đại số, Hình học & Desmos",
        detailEn: "Algebra, Geometry & Desmos",
        target: "Aim 700+",
      },
      {
        nameVi: "Lớp SAT Reading & Writing (RW)",
        nameEn: "SAT Reading & Writing (RW)",
        detailVi: "Đọc hiểu, Logic & Ngữ pháp",
        detailEn: "Reading, Logic & Grammar",
        target: "Aim 600+",
      },
    ],
    highlightsVi: [
      "Kho đề Digital SAT tích hợp đồng hồ, bảng công thức và máy tính Desmos",
      "Giáo án chuẩn do The Pencily soạn sẵn, bám sát mục tiêu Math 700+ & RW 600+",
      "Theo dõi độ chính xác theo từng kỹ năng sau mỗi module luyện đề",
    ],
    highlightsEn: [
      "Full Bluebook-style interface with built-in timer, formulas, and Desmos",
      "Pre-prepared Pencily curriculum targeting Math 700+ and RW 600+ (1300+ overall)",
      "Skill-level accuracy tracking after every practice module",
    ],
    href: "/sat",
    ctaVi: "Mở phòng luyện SAT",
    ctaEn: "Open SAT Studio",
  },
  {
    id: "ielts",
    metaVi: "IELTS Academic · 4 Lớp kỹ năng × 4 Buổi",
    metaEn: "IELTS Academic · 4 Skill Classes × 4 Sessions",
    titleVi: "IELTS",
    titleEn: "IELTS",
    overallBadgeVi: "Aim tổng 6.5+",
    overallBadgeEn: "Overall Aim 6.5+",
    descVi:
      "Phân tách thành 4 kỹ năng với mỗi kỹ năng là một lớp học riêng kéo dài 4 buổi trọng tâm, hướng tới mục tiêu tổng từ 6.5+ trở lên.",
    descEn:
      "Divided into 4 separate skill classes of 4 focused sessions each, built to guide learners to an overall Band 6.5+ and above.",
    tracks: [
      {
        nameVi: "IELTS Reading",
        nameEn: "IELTS Reading",
        detailVi: "4 buổi · Lớp riêng",
        detailEn: "4 sessions · Separate class",
        target: "Aim 7.0+",
      },
      {
        nameVi: "IELTS Listening",
        nameEn: "IELTS Listening",
        detailVi: "4 buổi · Lớp riêng",
        detailEn: "4 sessions · Separate class",
        target: "Aim 7.0+",
      },
      {
        nameVi: "IELTS Speaking",
        nameEn: "IELTS Speaking",
        detailVi: "4 buổi · Lớp riêng",
        detailEn: "4 sessions · Separate class",
        target: "Aim 6.0+",
      },
      {
        nameVi: "IELTS Writing",
        nameEn: "IELTS Writing",
        detailVi: "4 buổi · Lớp riêng",
        detailEn: "4 sessions · Separate class",
        target: "Aim 6.0+",
      },
    ],
    highlightsVi: [
      "Mỗi kỹ năng là một lớp độc lập 4 buổi — dễ dàng chọn đúng kỹ năng cần tập trung",
      "Định mức mục tiêu rõ ràng: Reading 7.0+, Listening 7.0+, Speaking 6.0+, Writing 6.0+",
      "Giáo án chuẩn do dự án biên soạn, học trực tiếp qua Discord, Google Meet hoặc Zoom",
    ],
    highlightsEn: [
      "Each skill runs as its own 4-session class so you can target exact needs",
      "Clear band goals: Reading 7.0+, Listening 7.0+, Speaking 6.0+, Writing 6.0+ (6.5+ overall)",
      "Pre-prepared slides taught live via Discord, Google Meet, or Zoom",
    ],
    href: "/dashboard?tab=classes",
    ctaVi: "Xem lớp IELTS đang mở",
    ctaEn: "View IELTS Rooms",
  },
];

function SatCalculatorDoodle({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="24"
        y="14"
        width="72"
        height="92"
        rx="12"
        transform="rotate(-5 60 60)"
        fill="#FFFFFF"
        stroke="#0F2747"
        strokeWidth="2.4"
      />
      <rect
        x="33"
        y="24"
        width="52"
        height="28"
        rx="5"
        transform="rotate(-5 59 38)"
        fill="#F1F5F9"
        stroke="#0F2747"
        strokeWidth="1.8"
      />
      {/* Axes & Parabola */}
      <path
        d="M39 40 L78 36 M58 27 L60 49"
        stroke="#94A3B8"
        strokeWidth="1.2"
        strokeDasharray="2 2"
      />
      <path
        d="M42 46 Q58 24 76 43"
        stroke="#0F2747"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="58.5" cy="34" r="2.5" fill="#F7C644" />
      {/* Keys */}
      <g transform="rotate(-5 60 60)">
        <rect x="35" y="61" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="50" y="61" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="65" y="61" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="80" y="61" width="9" height="9" rx="2.5" fill="#4F7ECB" stroke="#0F2747" strokeWidth="1.8" />

        <rect x="35" y="74" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="50" y="74" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="65" y="74" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="80" y="74" width="9" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />

        <rect x="35" y="87" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="50" y="87" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="65" y="87" width="11" height="9" rx="2.5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.8" />
        <rect x="80" y="87" width="9" height="9" rx="2.5" fill="#F7C644" stroke="#0F2747" strokeWidth="1.8" />
      </g>
      {/* Sparkle */}
      <path
        d="M105 30 L107 35 L112 37 L107 39 L105 44 L103 39 L98 37 L103 35 Z"
        fill="#F7C644"
        stroke="#0F2747"
        strokeWidth="1.4"
      />
    </svg>
  );
}

function IeltsTowerBookDoodle({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Clock Tower (Big Ben style) */}
      <path d="M74 34 L86 14 L98 34 Z" fill="#FFFFFF" stroke="#0F2747" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M86 9 L86 14" stroke="#0F2747" strokeWidth="2" strokeLinecap="round" />
      <rect x="74" y="34" width="24" height="24" fill="#FFFFFF" stroke="#0F2747" strokeWidth="2.2" />
      <circle cx="86" cy="46" r="7.5" fill="#FFF2B2" stroke="#0F2747" strokeWidth="1.8" />
      <path d="M86 41.5 V46 L89.5 47.5" stroke="#0F2747" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="76" y="58" width="20" height="36" fill="#FFFFFF" stroke="#0F2747" strokeWidth="2.2" />
      <path d="M82 65 V87 M90 65 V87" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />

      {/* Open Academic Notebook */}
      <path
        d="M18 54 C28 50, 38 51, 46 56 L46 92 C38 88, 28 87, 18 90 Z"
        fill="#FFFFFF"
        stroke="#0F2747"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M74 54 C64 50, 54 51, 46 56 L46 92 C54 88, 64 87, 74 90 Z"
        fill="#FFFFFF"
        stroke="#0F2747"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M25 64 L38 62 M25 72 L38 70 M25 80 L35 78" stroke="#4F7ECB" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M53 62 L66 64 M53 70 L66 72 M53 78 L63 80" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />

      {/* Listening waves + Sparkle */}
      <path d="M26 36 C31 32, 37 32, 42 36" stroke="#4F7ECB" strokeWidth="2" strokeLinecap="round" />
      <path d="M29 41 C32.5 38.5, 35.5 38.5, 39 41" stroke="#4F7ECB" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M57 22 L59 26 L63 28 L59 30 L57 34 L55 30 L51 28 L55 26 Z"
        fill="#F7C644"
        stroke="#0F2747"
        strokeWidth="1.3"
      />
    </svg>
  );
}

export function HomePrograms() {
  const { language } = usePencily();
  const isVi = language === "vi";

  const sat = PROGRAMS[0];
  const ielts = PROGRAMS[1];

  return (
    <section
      id="chuong-trinh"
      className="py-18 sm:py-24 bg-[#FFF9EF] dark:bg-[#0F1A2C] border-y border-[#0F2747]/10 dark:border-white/10"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F7ECB] dark:text-[#7DA4E6]">
            {isVi ? "Hai chương trình trọng tâm" : "Two Focused Programs"}
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747] dark:text-[#F4F1EA] leading-[1.2] text-balance">
            {isVi
              ? "Tập trung chuyên sâu cho Digital SAT và IELTS."
              : "Built exclusively for Digital SAT and IELTS."}
          </h2>
        </div>

        {/* 2-Column Editorial Programme Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* PROGRAMME 01 · DIGITAL SAT (Warm Yellow) */}
          <div className="lg:col-span-7 relative overflow-hidden rounded-2xl bg-[#FCE8A6] dark:bg-[#192234] border-[1.5px] border-[#0F2747] dark:border-[#F7C644]/35 p-7 sm:p-9 flex flex-col justify-between gap-7 shadow-[0_6px_0_0_rgba(15,39,71,0.12)]">
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5C5349] dark:text-[#94A3B8]">
                    PROGRAMME 01 · DIGITAL SAT
                  </p>
                  <h3 className="font-editorial text-4xl sm:text-[42px] font-black tracking-tight text-[#0F2747] dark:text-[#F4F1EA] leading-none">
                    SAT.
                  </h3>
                  <p className="text-sm sm:text-base font-bold text-[#0F2747] dark:text-[#F4F1EA] pt-1">
                    {isVi
                      ? "Tư duy bằng con số & lập luận."
                      : "Reason with numbers & clear logic."}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-editorial italic text-4xl sm:text-[44px] font-black text-[#0F2747] dark:text-[#F7C644] leading-none tabular-nums">
                    1300+
                  </div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C5349] dark:text-[#CBD5E1] mt-1">
                    {isVi ? "MỤC TIÊU TỔNG" : "OVERALL AIM"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-8 space-y-5">
                  <p className="text-sm text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
                    {isVi
                      ? "Tách thành 2 lớp chuyên biệt cho Math và Reading & Writing, kết hợp phòng thi thử Bluebook chuẩn thích ứng 2 module ngay trên web."
                      : sat.descEn}
                  </p>

                  <div className="divide-y divide-[#0F2747]/15 dark:divide-white/10 border-t border-[#0F2747]/15 dark:border-white/10">
                    {sat.tracks.map((track) => (
                      <div
                        key={track.nameEn}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                            {isVi ? track.nameVi : track.nameEn}
                          </p>
                          <p className="text-xs text-[#5C5349] dark:text-[#94A3B8]">
                            {isVi ? track.detailVi : track.detailEn}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#0F2747] dark:text-[#F7C644] shrink-0 tabular-nums">
                          {track.target}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-4 flex justify-center">
                  <SatCalculatorDoodle className="w-28 h-28 sm:w-32 sm:h-32 drop-shadow-sm" />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <Link
                href="/sat"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F2747] hover:bg-[#1B3A63] dark:bg-[#F7C644] dark:hover:bg-[#F2B924] text-white dark:text-[#0F2747] text-sm font-bold transition-all"
              >
                <span>{isVi ? "Mở Digital SAT Studio" : "Open Digital SAT Studio"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/classes"
                className="text-xs sm:text-sm font-semibold text-[#0F2747] dark:text-[#CBD5E1] underline underline-offset-4 hover:opacity-80"
              >
                {isVi ? "Xem lịch lớp SAT" : "View SAT class schedule"}
              </Link>
            </div>
          </div>

          {/* PROGRAMME 02 · IELTS (Soft Sky Blue) */}
          <div className="lg:col-span-5 relative overflow-hidden rounded-2xl bg-[#E1ECFA] dark:bg-[#132136] border-[1.5px] border-[#0F2747] dark:border-[#7DA4E6]/35 p-7 sm:p-9 flex flex-col justify-between gap-6 shadow-[0_6px_0_0_rgba(15,39,71,0.12)]">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4E6380] dark:text-[#94A3B8]">
                    PROGRAMME 02 · IELTS
                  </p>
                  <h3 className="font-editorial text-4xl sm:text-[42px] font-black tracking-tight text-[#0F2747] dark:text-[#F4F1EA] leading-none">
                    IELTS.
                  </h3>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-editorial italic text-4xl sm:text-[44px] font-black text-[#2B59A8] dark:text-[#7DA4E6] leading-none tabular-nums">
                    6.5+
                  </div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4E6380] dark:text-[#CBD5E1] mt-1">
                    {isVi ? "BAND TỔNG" : "OVERALL BAND"}
                  </div>
                </div>
              </div>

              {/* Tagline with Signature Blue Marker Underline */}
              <div className="inline-block">
                <p className="text-sm sm:text-base font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                  {isVi
                    ? "Tìm tiếng nói học thuật của riêng bạn."
                    : "Find your own academic voice."}
                </p>
                <svg
                  viewBox="0 0 240 10"
                  fill="none"
                  className="w-full h-2.5 mt-0.5"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 6 C65 3.5, 165 3.5, 238 5.5"
                    stroke="#6B9BE3"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="text-sm text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
                {isVi
                  ? "Mỗi kỹ năng là một lớp độc lập kéo dài 4 buổi trọng tâm — chọn đúng kỹ năng bạn cần nâng band."
                  : ielts.descEn}
              </p>

              {/* 4 Skills 2x2 Grid */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1">
                {ielts.tracks.map((track) => {
                  const skillName = track.nameEn.replace(/^IELTS\s+/i, "");
                  const band = track.target.replace(/^Aim\s+/i, "");
                  return (
                    <div key={track.nameEn} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#2B59A8] dark:text-[#7DA4E6] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#0F2747] dark:text-[#F4F1EA] tabular-nums">
                          {skillName}{" "}
                          <span className="text-[#2B59A8] dark:text-[#7DA4E6]">{band}</span>
                        </div>
                        <div className="text-[11px] text-[#5A6C82] dark:text-[#94A3B8]">
                          {isVi ? "4 buổi" : "4 sessions"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-end justify-between gap-4 pt-2">
              <Link
                href="/classes"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F2747] hover:bg-[#1B3A63] dark:bg-[#4F7ECB] dark:hover:bg-[#3E6BB8] text-white text-sm font-bold transition-all shrink-0"
              >
                <span>{isVi ? "Xem lớp IELTS" : "View IELTS Classes"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <IeltsTowerBookDoodle className="w-24 h-22 sm:w-28 sm:h-24 shrink-0" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
