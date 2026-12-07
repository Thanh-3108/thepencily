"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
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

export function HomePrograms() {
  const { language } = usePencily();
  const isVi = language === "vi";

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

        {/* Clean 2-Column Signature Pencily Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PROGRAMS.map((prog) => {
            const highlights = isVi ? prog.highlightsVi : prog.highlightsEn;
            const isSat = prog.id === "sat";
            return (
              <div
                key={prog.id}
                className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111C2E] border border-[#0F2747]/12 dark:border-white/10 hover:border-[#0F2747]/35 dark:hover:border-white/25 p-7 sm:p-8 flex flex-col justify-between gap-7 shadow-pencily-soft shadow-pencily-hover transition-all hover:-translate-y-0.5"
              >
                <div
                  className={`absolute top-0 inset-x-0 h-1.5 ${
                    isSat ? "bg-[#FFC83D]" : "bg-[#4F7ECB]"
                  }`}
                />

                <div className="space-y-4 pt-1">
                  <div>
                    <span
                      className={`inline-block font-mono text-xs font-bold px-2.5 py-0.5 rounded-md tabular-nums ${
                        isSat
                          ? "bg-[#FFC83D]/35 dark:bg-[#F7C644]/20 text-[#0F2747] dark:text-[#F7C644]"
                          : "bg-[#4F7ECB]/15 dark:bg-[#4F7ECB]/25 text-[#0F2747] dark:text-[#93C5FD]"
                      }`}
                    >
                      {isVi ? prog.overallBadgeVi : prog.overallBadgeEn}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="font-editorial text-2xl sm:text-[26px] font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                      {isVi ? prog.titleVi : prog.titleEn}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
                      {isVi ? prog.descVi : prog.descEn}
                    </p>
                  </div>

                  {/* Structured Class Tracks Grid */}
                  <div
                    className={`grid gap-2.5 pt-2 ${
                      prog.tracks.length > 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
                    }`}
                  >
                    {prog.tracks.map((track) => (
                      <div
                        key={track.nameEn}
                        className="rounded-xl bg-[#FAF7EE] dark:bg-[#0B1320] border border-[#0F2747]/10 dark:border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                            {isVi ? track.nameVi : track.nameEn}
                          </p>
                          <p className="text-[11px] text-[#5A6C82] dark:text-[#94A3B8]">
                            {isVi ? track.detailVi : track.detailEn}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#0F2747] dark:text-[#F4F1EA] bg-white dark:bg-[#162236] border border-[#0F2747]/12 dark:border-white/12 px-2 py-0.5 rounded-md shrink-0 tabular-nums">
                          {track.target}
                        </span>
                      </div>
                    ))}
                  </div>

                  <ul className="space-y-2.5 pt-4 border-t border-[#EFE7D5] dark:border-white/10">
                    {highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed"
                      >
                        <Check className="w-4 h-4 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={prog.href}
                  className={`inline-flex items-center justify-between px-5 py-3 rounded-full text-sm font-bold transition-all ${
                    isSat
                      ? "bg-[#F7C644] hover:bg-[#F2B924] text-[#0F2747]"
                      : "bg-[#0F2747] dark:bg-[#1E3A63] hover:bg-[#1B3A63] dark:hover:bg-[#274B7D] text-white"
                  }`}
                >
                  <span>{isVi ? prog.ctaVi : prog.ctaEn}</span>
                  <ArrowUpRight
                    className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                      isSat ? "text-[#0F2747]" : "text-[#FFC83D]"
                    }`}
                  />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
