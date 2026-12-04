"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

interface ProgramItem {
  id: string;
  track: "en" | "vi";
  metaVi: string;
  metaEn: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  highlightsVi: string[];
  highlightsEn: string[];
  href: string;
  ctaVi: string;
  ctaEn: string;
}

const PROGRAMS: ProgramItem[] = [
  {
    id: "sat",
    track: "en",
    metaVi: "Digital SAT · Bluebook Studio",
    metaEn: "Digital SAT · Bluebook Studio",
    titleVi: "Luyện thi Digital SAT",
    titleEn: "Digital SAT Prep",
    descVi: "Phòng thi thử chuẩn cấu trúc thích ứng 2 module kết hợp các buổi chữa đề Reading & Writing và Math cùng Tutor đạt 1500+.",
    descEn: "Adaptive 2-module Bluebook practice tests paired with peer-led Reading, Writing, and Math walkthroughs.",
    highlightsVi: [
      "Kho đề Digital SAT đầy đủ công cụ tính toán & ghi chú",
      "Chữa chi tiết bẫy tư duy đọc hiểu và hình học",
      "Theo dõi độ chính xác theo từng dạng câu hỏi",
    ],
    highlightsEn: [
      "Full Bluebook-style interface with built-in math tools",
      "Step-by-step walkthroughs for common traps",
      "Topic-level accuracy tracking after each module",
    ],
    href: "/sat",
    ctaVi: "Mở phòng luyện SAT",
    ctaEn: "Open SAT Studio",
  },
  {
    id: "ielts",
    track: "en",
    metaVi: "IELTS Academic · 4 Kỹ năng",
    metaEn: "IELTS Academic · 4 Skills",
    titleVi: "IELTS Speaking & Writing",
    titleEn: "IELTS Speaking & Writing",
    descVi: "Thực hành phản xạ nói theo cặp trong phòng nhỏ và góp ý bài luận Task 1, Task 2 tập trung vào lập luận rõ ràng.",
    descEn: "Small-group Speaking mock rooms and constructive Task 1 & Task 2 essay peer reviews focused on clarity.",
    highlightsVi: [
      "Phòng luyện Speaking Part 1–3 mỗi tuần",
      "Phân tích tiêu chí chấm điểm và diễn đạt tự nhiên",
      "Học từ vựng học thuật theo ngữ cảnh thực tế",
    ],
    highlightsEn: [
      "Weekly Speaking Part 1–3 partner drills",
      "Clear rubric breakdowns for natural phrasing",
      "Contextual academic vocabulary practice",
    ],
    href: "/dashboard?tab=classes",
    ctaVi: "Xem lớp IELTS",
    ctaEn: "View IELTS Rooms",
  },
  {
    id: "ap-ib",
    track: "en",
    metaVi: "STEM Quốc tế · AP / IB",
    metaEn: "International STEM · AP / IB",
    titleVi: "AP Calculus, Physics & CS",
    titleEn: "AP Calculus, Physics & CS",
    descVi: "Cùng thảo luận các bài FRQ kinh điển, trực quan hóa khái niệm giải tích và lập trình tư duy thuật toán nền tảng.",
    descEn: "Collaborate on classic FRQs, build visual intuition for Calculus, and sharpen algorithmic problem-solving.",
    highlightsVi: [
      "Giải đáp từng bước đề FRQ các năm gần nhất",
      "Ôn chắc nền tảng Toán — Lý — Tin bằng tiếng Anh",
      "Chia sẻ cheat sheet công thức ngắn gọn",
    ],
    highlightsEn: [
      "Walkthroughs of recent FRQ exam prompts",
      "Concept-first review for Math, Physics & CS",
      "Concise community-edited formula guides",
    ],
    href: "/dashboard?tab=classes",
    ctaVi: "Khám phá lớp STEM",
    ctaEn: "Explore STEM Rooms",
  },
  {
    id: "thpt-math",
    track: "vi",
    metaVi: "Toán 10–12 · Ôn thi THPT",
    metaEn: "Grades 10–12 · National Exam",
    titleVi: "Toán THPT & Vận dụng cao",
    titleEn: "High School Mathematics",
    descVi: "Hệ thống hóa chuyên đề Hàm số, Tích phân, Hình không gian Oxyz và phương pháp trình bày chắc chắn cho kỳ thi tốt nghiệp.",
    descEn: "Structured review of Calculus, Integrals, 3D Geometry, and exam strategies tailored to the Vietnamese curriculum.",
    highlightsVi: [
      "Phân dạng từ căn bản đến câu hỏi phân loại 8.5+",
      "Luyện giải nhanh có kiểm chứng bước làm",
      "Giải đáp bài tập trên lớp ngay trong buổi học",
    ],
    highlightsEn: [
      "Structured progression from fundamentals to advanced problems",
      "Step-verified solving habits for exam day",
      "Open Q&A for tough homework problems",
    ],
    href: "/dashboard?tab=classes",
    ctaVi: "Xem lớp Toán",
    ctaEn: "View Math Rooms",
  },
  {
    id: "dgnl",
    track: "vi",
    metaVi: "ĐGNL ĐHQG · Tư duy tổng hợp",
    metaEn: "University Competency Exam",
    titleVi: "Ôn thi Đánh giá Năng lực",
    titleEn: "National Competency Prep",
    descVi: "Rèn tư duy logic, phân tích số liệu, khoa học tự nhiên và đọc hiểu tiếng Việt với tốc độ làm bài ổn định.",
    descEn: "Build speed and accuracy across logical reasoning, data analysis, sciences, and comprehension.",
    highlightsVi: [
      "Chiến lược phân bổ thời gian 120 câu hỏi",
      "Luyện tập phần tư duy logic và biểu đồ số liệu",
      "Tổng hợp lỗi sai phổ biến từ các anh chị khóa trước",
    ],
    highlightsEn: [
      "Time-allocation pacing for 120-question tests",
      "Focused practice on logic and data interpretation",
      "Curated mistake logs from previous cohorts",
    ],
    href: "/dashboard?tab=classes",
    ctaVi: "Xem lớp ĐGNL",
    ctaEn: "View Exam Rooms",
  },
  {
    id: "science-cs",
    track: "vi",
    metaVi: "Vật lý · Hóa học · Tin học",
    metaEn: "Physics · Chemistry · CS",
    titleVi: "Khoa học Tự nhiên & Lập trình",
    titleEn: "Natural Sciences & Coding",
    descVi: "Hiểu bản chất hiện tượng Vật lý, phản ứng Hóa học và luyện thuật toán C++/Python theo hướng dễ tiếp cận.",
    descEn: "Grasp core intuition in Physics and Chemistry, plus beginner-friendly C++ and Python problem solving.",
    highlightsVi: [
      "Thư viện video chuyên đề Hóa học & Khoa học chọn lọc",
      "Luyện tư duy lập trình cơ bản và cấu trúc dữ liệu",
      "Học theo nhóm nhỏ, thoải mái đặt câu hỏi",
    ],
    highlightsEn: [
      "Curated Chemistry & Science lecture library",
      "Fundamentals of coding and data structures",
      "Small, supportive discussion format",
    ],
    href: "/dashboard?tab=videos",
    ctaVi: "Xem bài giảng & lớp",
    ctaEn: "View Lectures & Rooms",
  },
];

export function HomePrograms() {
  const { language } = usePencily();
  const isVi = language === "vi";
  const [activeTrack, setActiveTrack] = useState<"all" | "en" | "vi">("all");

  const visiblePrograms =
    activeTrack === "all"
      ? PROGRAMS
      : PROGRAMS.filter((p) => p.track === activeTrack);

  return (
    <section
      id="chuong-trinh"
      className="py-18 sm:py-24 bg-white border-y border-[#E6E1D6]"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
        {/* Header + Interactive Track Filter */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold text-[#2563EB]">
              {isVi ? "Chương trình học đồng hành" : "Learning Tracks"}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#0F2747] leading-[1.18] text-balance">
              {isVi
                ? "Từ chương trình THPT trong nước đến chứng chỉ quốc tế."
                : "From national exams to international test preparation."}
            </h2>
          </div>

          {/* Clean Segmented Control */}
          <div
            className="inline-flex p-1 rounded-xl bg-[#F3EFE6] border border-[#E6E1D6] self-start md:self-auto"
            role="tablist"
            aria-label={isVi ? "Lọc nhóm chương trình" : "Filter program tracks"}
          >
            {(
              [
                { id: "all", labelVi: "Tất cả (6)", labelEn: "All (6)" },
                { id: "en", labelVi: "Quốc tế (SAT / IELTS)", labelEn: "International" },
                { id: "vi", labelVi: "THPT & ĐGNL", labelEn: "National" },
              ] as const
            ).map((tab) => {
              const active = activeTrack === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTrack(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-white text-[#0F2747] shadow-2xs font-semibold"
                      : "text-[#475569] hover:text-[#0F2747]"
                  }`}
                >
                  {isVi ? tab.labelVi : tab.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean 3-Column Program Cards (Unified hairline borders, zero rainbow gradients) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePrograms.map((prog) => {
            const highlights = isVi ? prog.highlightsVi : prog.highlightsEn;
            return (
              <div
                key={prog.id}
                className="group rounded-2xl bg-[#FAF8F4] hover:bg-white border border-[#E6E1D6] hover:border-[#C9C1B0] p-6 flex flex-col justify-between gap-6 transition-all"
              >
                <div className="space-y-4">
                  <p className="text-xs font-medium text-[#64748B]">
                    {isVi ? prog.metaVi : prog.metaEn}
                  </p>
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold text-[#0F2747]">
                      {isVi ? prog.titleVi : prog.titleEn}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {isVi ? prog.descVi : prog.descEn}
                    </p>
                  </div>

                  <ul className="space-y-2 pt-2 border-t border-[#EAE5DA]">
                    {highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs sm:text-[13px] text-[#334155] leading-relaxed"
                      >
                        <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={prog.href}
                  className="inline-flex items-center justify-between pt-4 border-t border-[#EAE5DA] text-sm font-medium text-[#0F2747] group-hover:text-[#2563EB] transition-colors"
                >
                  <span>{isVi ? prog.ctaVi : prog.ctaEn}</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
