"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

interface ProgramItem {
  id: "sat" | "ielts";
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
    metaVi: "Digital SAT · Reading & Writing · Math",
    metaEn: "Digital SAT · Reading & Writing · Math",
    titleVi: "Digital SAT",
    titleEn: "Digital SAT",
    descVi:
      "Phòng thi thử mô phỏng Bluebook chuẩn cấu trúc thích ứng 2 module, kết hợp các buổi chữa đề Reading & Writing và Math cùng Peer Tutor.",
    descEn:
      "Adaptive 2-module Bluebook-style practice tests paired with peer-led Reading & Writing and Math walkthroughs.",
    highlightsVi: [
      "Kho đề Digital SAT tích hợp đồng hồ, bảng công thức và máy tính Desmos",
      "Chữa chi tiết bẫy tư duy Reading & Writing và các dạng Math trọng tâm",
      "Theo dõi độ chính xác theo từng kỹ năng sau mỗi module",
    ],
    highlightsEn: [
      "Full Bluebook-style interface with built-in timer, formulas, and Desmos",
      "Step-by-step walkthroughs for Reading & Writing and Math traps",
      "Skill-level accuracy tracking after every practice module",
    ],
    href: "/sat",
    ctaVi: "Mở phòng luyện SAT",
    ctaEn: "Open SAT Studio",
  },
  {
    id: "ielts",
    metaVi: "IELTS Academic · 4 Kỹ năng",
    metaEn: "IELTS Academic · 4 Skills",
    titleVi: "IELTS",
    titleEn: "IELTS",
    descVi:
      "Thực hành Speaking theo cặp trong phòng nhóm nhỏ, góp ý bài viết Task 1 & Task 2 chi tiết và rèn chiến lược Listening, Reading.",
    descEn:
      "Small-group Speaking mock rooms, constructive Task 1 & Task 2 essay peer reviews, and focused Listening & Reading drills.",
    highlightsVi: [
      "Phòng luyện Speaking Part 1–3 và phản xạ trực tiếp mỗi tuần",
      "Phân tích tiêu chí chấm điểm và góp ý lập luận Writing Task 1 & 2",
      "Hệ thống hóa chiến lược làm bài Reading & Listening cùng bạn học",
    ],
    highlightsEn: [
      "Weekly Speaking Part 1–3 partner drills with live feedback",
      "Clear rubric breakdowns for Writing Task 1 & Task 2 clarity",
      "Focused Listening and Reading pacing strategies with peers",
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
      className="py-18 sm:py-24 bg-[#FFF9EF] border-y border-[#0F2747]/10"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F7ECB]">
            {isVi ? "Hai chương trình trọng tâm" : "Two Focused Programs"}
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747] leading-[1.2] text-balance">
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
                className="group relative overflow-hidden rounded-2xl bg-white border border-[#0F2747]/12 hover:border-[#0F2747]/35 p-7 sm:p-8 flex flex-col justify-between gap-7 shadow-pencily-soft shadow-pencily-hover transition-all hover:-translate-y-0.5"
              >
                <div
                  className={`absolute top-0 inset-x-0 h-1.5 ${
                    isSat ? "bg-[#FFC83D]" : "bg-[#4F7ECB]"
                  }`}
                />

                <div className="space-y-4 pt-1">
                  <p className="text-xs font-semibold text-[#4F7ECB]">
                    {isVi ? prog.metaVi : prog.metaEn}
                  </p>
                  <div className="space-y-2.5">
                    <h3 className="font-editorial text-2xl sm:text-[26px] font-bold text-[#0F2747]">
                      {isVi ? prog.titleVi : prog.titleEn}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#384A61] leading-relaxed">
                      {isVi ? prog.descVi : prog.descEn}
                    </p>
                  </div>

                  <ul className="space-y-2.5 pt-4 border-t border-[#EFE7D5]">
                    {highlights.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-[#334155] leading-relaxed"
                      >
                        <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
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
                      : "bg-[#0F2747] hover:bg-[#1B3A63] text-white"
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
