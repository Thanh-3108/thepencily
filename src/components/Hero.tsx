"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, HeartHandshake, GraduationCap, Users } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { InteractiveDoodleHero } from "./InteractiveDoodleHero";

interface HeroProps {
  onApplyTutorClick?: () => void;
}

export function Hero({ onApplyTutorClick }: HeroProps) {
  const { language } = usePencily();
  const isVi = language === "vi";

  return (
    <section className="relative bg-stationery-grid border-b border-[#0F2747]/10 dark:border-white/10 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Signature Warm Pencily Typography & Golden CTA */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <h1 className="font-editorial font-bold text-4xl sm:text-5xl lg:text-[3.5rem] text-[#0F2747] dark:text-[#F4F1EA] tracking-tight leading-[1.2]">
              The Pencily.
              <br />
              <span className="whitespace-nowrap">
                <span className="relative inline-block isolate text-[#0F2747] dark:text-[#F4F1EA]">
                  {isVi ? "Do Học Sinh" : "Built by Students"}
                  <svg
                    viewBox="0 0 280 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="absolute -bottom-1.5 sm:-bottom-2 left-0 w-full h-2.5 -z-10 pointer-events-none"
                  >
                    <path
                      d="M 4 6 Q 72 4, 145 6.5 T 276 5.5"
                      fill="none"
                      stroke="#FFC83D"
                      strokeOpacity="0.78"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                ,
              </span>
              <br />
              <span className="inline-block text-[#4F7ECB] dark:text-[#7DA4E6] mt-1">
                {isVi ? "Vì Học Sinh." : "For Students."}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#384A61] dark:text-[#CBD5E1] max-w-xl leading-relaxed">
              {isVi
                ? "Không gian học tập Digital SAT và IELTS free, vận hành bởi học sinh."
                : "A free Digital SAT and IELTS study space run by students."}
            </p>

            {/* Signature Golden Primary Pill + Clean Outlined Secondary Pill */}
            <div className="pt-1 flex flex-wrap items-center gap-3.5">
              <Link
                href="/dashboard?tab=classes"
                className="group inline-flex items-center gap-3 pl-6 pr-4 py-3 rounded-full bg-[#F7C644] hover:bg-[#F2B924] hover:-translate-y-0.5 text-[#0B1F3A] font-bold text-sm sm:text-base shadow-pencily-soft transition-all"
              >
                <span>{isVi ? "Khám phá lớp học" : "Browse Study Rooms"}</span>
                <span className="w-7 h-7 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>

              {onApplyTutorClick ? (
                <button
                  type="button"
                  onClick={onApplyTutorClick}
                  className="inline-flex items-center gap-2 px-5.5 py-3 rounded-full bg-white dark:bg-[#111C2E] hover:bg-[#FFF9EF] dark:hover:bg-[#18263D] text-[#0B1F3A] dark:text-[#F4F1EA] border-[1.5px] border-[#0F2747]/80 dark:border-white/25 font-semibold text-sm sm:text-base shadow-pencily-soft transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>{isVi ? "Đăng ký làm Peer Tutor" : "Apply as Peer Tutor"}</span>
                </button>
              ) : (
                <Link
                  href="/sat"
                  className="inline-flex items-center gap-2 px-5.5 py-3 rounded-full bg-white dark:bg-[#111C2E] hover:bg-[#FFF9EF] dark:hover:bg-[#18263D] text-[#0B1F3A] dark:text-[#F4F1EA] border-[1.5px] border-[#0F2747]/80 dark:border-white/25 font-semibold text-sm sm:text-base shadow-pencily-soft transition-all hover:-translate-y-0.5"
                >
                  <span>{isVi ? "Mở phòng luyện SAT" : "Open SAT Studio"}</span>
                </Link>
              )}
            </div>

            {/* Warm Pencily Friendliness Strip (Zero dots, soft icon accents) */}
            <div className="pt-5 border-t border-[#0F2747]/10 dark:border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs sm:text-[13px] text-[#384A61] dark:text-[#CBD5E1]">
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-7 h-7 rounded-xl bg-emerald-100/80 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-3.5 h-3.5" />
                </span>
                <span className="font-medium text-[#0F2747] dark:text-[#F4F1EA]">
                  {isVi ? "Miễn phí 100%" : "Always 100% Free"}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="w-7 h-7 rounded-xl bg-sky-100/80 dark:bg-sky-500/15 text-[#4F7ECB] dark:text-[#7DA4E6] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-3.5 h-3.5" />
                </span>
                <span className="font-medium text-[#0F2747] dark:text-[#F4F1EA]">
                  {isVi ? "Digital SAT & IELTS" : "Digital SAT & IELTS"}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="w-7 h-7 rounded-xl bg-amber-100/85 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" />
                </span>
                <span className="font-medium text-[#0F2747] dark:text-[#F4F1EA]">
                  {isVi ? "Nhóm nhỏ 3–8 bạn" : "Small Groups of 3–8"}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Interactive Stationery Scratchpad */}
          <div className="lg:col-span-6">
            <InteractiveDoodleHero />
          </div>
        </div>
      </div>
    </section>
  );
}
