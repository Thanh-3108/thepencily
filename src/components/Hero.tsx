"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, GraduationCap, HeartHandshake, Radio, Users } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { InteractiveDoodleHero } from "./InteractiveDoodleHero";

interface HeroProps {
  onApplyTutorClick?: () => void;
}

export function Hero({ onApplyTutorClick }: HeroProps) {
  const { language, classes, onlineStudentsCount, activeVoiceRoomsCount } = usePencily();
  const isVi = language === "vi";

  const liveClasses = classes.filter((c) => c.status === "live");
  const featuredRoom = liveClasses[0] || classes[0] || null;
  const totalEnrolled = classes.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);
  const activeRoomsDisplay = activeVoiceRoomsCount || liveClasses.length || classes.length;

  return (
    <section className="relative bg-stationery-grid border-b border-[#0F2747]/10 dark:border-white/10 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Signature Warm Pencily Typography & Golden CTA */}
          <div className="lg:col-span-6 space-y-6 text-left relative">
            {/* Handwritten Margin Annotation (matches editorial mockup) */}
            <div className="hidden sm:flex items-center gap-2 text-xs font-serif italic text-[#5C5349] dark:text-[#94A3B8] select-none">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="w-4 h-4 text-[#0F2747]/70 dark:text-[#F7C644]"
              >
                <path
                  d="M12 2 L14.2 9.2 L21.5 9.5 L15.6 14 L17.6 21.2 L12 17 L6.4 21.2 L8.4 14 L2.5 9.5 L9.8 9.2 Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
              <span>
                {isVi ? "Vận hành bởi học sinh · Cộng đồng học tập" : "Student-run & community-led"}
              </span>
              <svg
                viewBox="0 0 36 18"
                fill="none"
                aria-hidden="true"
                className="w-8 h-4 text-[#0F2747]/55 dark:text-[#94A3B8]"
              >
                <path
                  d="M2 14 C12 4, 24 4, 33 12"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path
                  d="M28 12.5 L33.5 12.5 L32 7.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <h1 className="font-editorial font-bold text-4xl sm:text-5xl lg:text-[3.5rem] text-[#0F2747] dark:text-[#F4F1EA] tracking-tight leading-[1.18]">
              The Pencily.
              <br />
              <span className="whitespace-nowrap">
                <span className="text-[#0F2747] dark:text-[#F4F1EA]">
                  {isVi ? "Do Học Sinh" : "Built by Students"}
                </span>
                ,
              </span>
              <br />
              <span className="relative inline-block isolate text-[#4F7ECB] dark:text-[#7DA4E6] mt-1">
                {isVi ? "Vì Học Sinh." : "For Students."}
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
                    strokeOpacity="0.82"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#384A61] dark:text-[#CBD5E1] max-w-xl leading-relaxed">
              {isVi
                ? "Không gian học tập Digital SAT và IELTS miễn phí, vận hành bởi học sinh."
                : "A free Digital SAT and IELTS study space run by students."}
            </p>

            {/* Signature Golden Primary Pill + Clean Outlined Secondary Pill */}
            <div className="pt-1 flex flex-wrap items-center gap-3.5">
              <Link
                href="/classes"
                className="group inline-flex items-center gap-3 pl-6 pr-4 py-3 rounded-full bg-[#F7C644] hover:bg-[#F2B924] hover:-translate-y-0.5 text-[#0B1F3A] font-bold text-sm sm:text-base shadow-pencily-soft transition-all"
              >
                <span>{isVi ? "Khám phá Study Rooms" : "Browse Study Rooms"}</span>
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

            {/* Real Synced Community Line (Zero hallucinated numbers) */}
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] text-[#5C5349] dark:text-[#94A3B8] tabular-nums">
              <span className="font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                {activeRoomsDisplay > 0
                  ? isVi
                    ? `${activeRoomsDisplay} lớp học đang mở`
                    : `${activeRoomsDisplay} active study room${activeRoomsDisplay === 1 ? "" : "s"}`
                  : isVi
                    ? "Cộng đồng học tập mở"
                    : "Open peer study community"}
              </span>
              {totalEnrolled > 0 && (
                <span>
                  ·{" "}
                  {isVi
                    ? `${totalEnrolled.toLocaleString()} lượt đăng ký`
                    : `${totalEnrolled.toLocaleString()} student enrollments`}
                </span>
              )}
              {onlineStudentsCount > 0 && (
                <span>
                  ·{" "}
                  {isVi
                    ? `${onlineStudentsCount} bạn đang online`
                    : `${onlineStudentsCount} online now`}
                </span>
              )}
            </div>

            {/* Pastel Feature Pills (Zero dots) */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5 text-xs">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/25 text-emerald-900 dark:text-emerald-300 font-medium">
                <HeartHandshake className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>{isVi ? "Miễn phí 100%" : "Always 100% Free"}</span>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200/80 dark:border-sky-500/25 text-[#0F2747] dark:text-sky-200 font-medium">
                <GraduationCap className="w-3.5 h-3.5 text-[#4F7ECB] dark:text-[#7DA4E6] shrink-0" />
                <span>Digital SAT &amp; IELTS</span>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-500/15 border border-orange-200/80 dark:border-orange-500/25 text-orange-950 dark:text-orange-200 font-medium">
                <Users className="w-3.5 h-3.5 text-orange-600 dark:text-orange-300 shrink-0" />
                <span>{isVi ? "Nhóm nhỏ 3–8 bạn" : "Small Groups of 3–8"}</span>
              </div>
            </div>
          </div>

          {/* Right: Live Study Room Header + Interactive Stationery Scratchpad */}
          <div className="lg:col-span-6 space-y-2.5">
            <Link
              href="/classes"
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white/95 dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-white/12 shadow-xs hover:border-[#0F2747]/35 transition-colors text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-[#0F2747] dark:text-[#F4F1EA] truncate max-w-[230px] sm:max-w-[280px]">
                  {featuredRoom
                    ? featuredRoom.title
                    : isVi
                      ? "Study Room • Digital SAT & IELTS"
                      : "Study Room • Digital SAT & IELTS"}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/25 text-[11px] font-semibold shrink-0">
                  <Radio className="w-3 h-3" />
                  {featuredRoom?.status === "live"
                    ? "Live"
                    : isVi
                      ? "Đang mở"
                      : "Open"}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-[#5C5349] dark:text-[#94A3B8] shrink-0 tabular-nums">
                {featuredRoom ? (
                  <>
                    <span className="font-medium text-[#0F2747] dark:text-[#CBD5E1]">
                      {featuredRoom.tutorName}
                    </span>
                    <span>·</span>
                    <span>
                      {featuredRoom.enrolledCount ?? 0} {isVi ? "học viên" : "learners"}
                    </span>
                  </>
                ) : (
                  <span>{isVi ? "Xem lịch lớp →" : "View rooms →"}</span>
                )}
              </div>
            </Link>

            <InteractiveDoodleHero />
          </div>
        </div>
      </div>
    </section>
  );
}
