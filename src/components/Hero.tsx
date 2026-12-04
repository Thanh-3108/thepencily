"use client";

import React from "react";
import Link from "next/link";
import { InteractiveDoodleHero } from "./InteractiveDoodleHero";
import { ArrowRight, Users, HeartHandshake, GraduationCap } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

export function Hero({ onExploreClick }: { onExploreClick?: () => void }) {
  const { language } = usePencily();
  const isVi = language === "vi";

  return (
    <div className="relative w-full overflow-hidden flex flex-col justify-center py-4 sm:py-8">
      <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 w-full">
        {/* Main 2-Column Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-12 items-center">
          {/* Left: Warm, Inviting Typography & Story */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6 text-left z-10">
            <h1 className="font-poppins font-bold text-4xl sm:text-5xl lg:text-[60px] text-[#0F2747] tracking-tight leading-[1.28]">
              The Pencily.
              <br />
              <span className="whitespace-nowrap">
                <span className="relative inline-block isolate text-[#0F2747]">
                  {isVi ? "Do Học Sinh" : "Built by Students"}
                  {/* Hand-drawn warm highlighter sweep SVG */}
                  <svg
                    viewBox="0 0 280 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="absolute -bottom-2 sm:-bottom-2.5 left-0 w-full h-2 -z-10 pointer-events-none"
                  >
                    <path
                      d="M 4 6 Q 72 4, 145 6.5 T 276 5.5"
                      fill="none"
                      stroke="#FFC83D"
                      strokeOpacity="0.68"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                ,
              </span>
              <br />
              <span className="inline-block text-[#4F7ECB] whitespace-nowrap mt-2 sm:mt-2.5">
                {isVi ? "Vì Học Sinh." : "For Students."}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#384A61] max-w-xl leading-relaxed font-normal">
              {isVi
                ? "Không gian học nhóm & kèm cặp đồng đẳng phi lợi nhuận. Mỗi buổi học 60 phút thân mật từ 3–8 bạn, thoải mái hỏi bài khó và cùng nhau tiến bộ mỗi ngày."
                : "A joyful non-profit peer-tutoring space. Intimate 60-minute study pods of 3–8 peers where asking questions feels safe, natural, and completely free."}
            </p>

            {/* Playful Pill Action Buttons */}
            <div className="pt-1 flex flex-wrap items-center gap-3.5">
              <Link
                href="/signin?mode=register"
                className="group inline-flex items-center gap-3 pl-7 pr-5 py-3.5 rounded-full bg-[#F7C644] hover:bg-[#F2B924] hover:-translate-y-0.5 text-[#0B1F3A] font-bold text-sm sm:text-base shadow-pencily-soft transition-all cursor-pointer"
              >
                <span>{isVi ? "Tham gia học ngay" : "Join for Free"}</span>
                <span className="w-7 h-7 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>

              <a
                href="#about"
                onClick={() => onExploreClick && undefined}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#FAF7EE] text-[#0B1F3A] border-[1.5px] border-[#0B1F3A] font-semibold text-sm sm:text-base shadow-pencily-soft transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span>{isVi ? "Khám phá mô hình" : "How It Works"}</span>
              </a>
            </div>

            {/* Warm, Airy Friendliness Strip (NO boxed monospace micro-tags, NO dots) */}
            <div className="pt-5 border-t border-[#0F2747]/10 flex flex-wrap lg:flex-nowrap items-center gap-x-4 gap-y-2.5 lg:gap-x-2.5 xl:gap-x-4 text-xs lg:text-[11.5px] xl:text-[13.5px] text-[#384A61]">
              <div className="flex items-center gap-2 lg:gap-1.5 xl:gap-2 shrink-0">
                <span className="w-7 h-7 lg:w-6 lg:h-6 xl:w-8 xl:h-8 rounded-xl bg-emerald-100/80 text-emerald-700 flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                </span>
                <span className="font-medium text-[#0F2747] whitespace-nowrap">
                  {isVi ? "Miễn phí 100%" : "Always 100% Free"}
                </span>
              </div>

              <div className="flex items-center gap-2 lg:gap-1.5 xl:gap-2 shrink-0">
                <span className="w-7 h-7 lg:w-6 lg:h-6 xl:w-8 xl:h-8 rounded-xl bg-sky-100/80 text-[#4F7ECB] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                </span>
                <span className="font-medium text-[#0F2747] whitespace-nowrap">
                  {isVi ? "Peer Tutors tận tâm" : "Friendly Peer Tutors"}
                </span>
              </div>

              <div className="flex items-center gap-2 lg:gap-1.5 xl:gap-2 shrink-0">
                <span className="w-7 h-7 lg:w-6 lg:h-6 xl:w-8 xl:h-8 rounded-xl bg-amber-100/80 text-amber-700 flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                </span>
                <span className="font-medium text-[#0F2747] whitespace-nowrap">
                  {isVi ? "Nhóm nhỏ 3–8 bạn" : "Cozy Pods of 3–8"}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Interactive Animated Doodle Desk Stage */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <InteractiveDoodleHero />
          </div>
        </div>
      </div>
    </div>
  );
}
