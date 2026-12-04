"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { InteractiveDoodleHero } from "./InteractiveDoodleHero";

interface HeroProps {
  onApplyTutorClick?: () => void;
}

export function Hero({ onApplyTutorClick }: HeroProps) {
  const { language } = usePencily();
  const isVi = language === "vi";

  return (
    <section className="relative bg-[#FAF8F4] border-b border-[#E6E1D6]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-sm font-medium text-[#2563EB]">
              {isVi
                ? "Cộng đồng học tập đồng đẳng dành cho học sinh THPT"
                : "Student-led peer-learning community for high schoolers"}
            </p>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold text-[#0F2747] leading-[1.12] tracking-tight text-balance">
              {isVi ? (
                <>
                  Học cùng bạn đồng trang lứa,{" "}
                  <span className="italic font-normal text-[#1B3A63] underline decoration-[#FFC83D] decoration-[3px] underline-offset-[6px]">
                    tiến bộ mỗi ngày.
                  </span>
                </>
              ) : (
                <>
                  Learn alongside peers,{" "}
                  <span className="italic font-normal text-[#1B3A63] underline decoration-[#FFC83D] decoration-[3px] underline-offset-[6px]">
                    grow together every day.
                  </span>
                </>
              )}
            </h1>

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
              {isVi
                ? "The Pencily kết nối học sinh THPT khắp cả nước qua các buổi học nhóm nhỏ miễn phí, kho bài giảng mở và phòng luyện thi Digital SAT chuẩn hóa — hoàn toàn do học sinh tổ chức."
                : "The Pencily connects high school students through free small-group sessions, open study archives, and a realistic Digital SAT studio — built and run by students."}
            </p>

            {/* Primary CTA + Quiet Secondary Link */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/dashboard?tab=classes"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-sm font-semibold transition-colors shadow-xs"
              >
                <span>{isVi ? "Khám phá lớp học đang mở" : "Browse Open Classes"}</span>
                <ArrowRight className="w-4 h-4 text-[#FFC83D]" />
              </Link>

              {onApplyTutorClick ? (
                <button
                  type="button"
                  onClick={onApplyTutorClick}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#0F2747] hover:text-[#2563EB] transition-colors cursor-pointer"
                >
                  <span>{isVi ? "Đăng ký làm Peer Tutor" : "Apply as Peer Tutor"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <Link
                  href="/sat"
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#0F2747] hover:text-[#2563EB] transition-colors"
                >
                  <span>{isVi ? "Luyện đề Digital SAT" : "Practice Digital SAT"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>

            {/* Unboxed Editorial Proof Strip (Zero pills, zero dots) */}
            <div className="pt-4 border-t border-[#E6E1D6] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#64748B]">
              <span className="font-medium text-[#0F2747]">
                {isVi ? "100% phi lợi nhuận" : "100% non-profit"}
              </span>
              <span aria-hidden="true">·</span>
              <span>{isVi ? "Lớp nhóm nhỏ 3–8 bạn" : "Small groups of 3–8 peers"}</span>
              <span aria-hidden="true">·</span>
              <span>{isVi ? "Giáo án được ban học vụ góp ý" : "Peer-vetted study outlines"}</span>
            </div>
          </div>

          {/* Right Interactive Sketchpad */}
          <div className="lg:col-span-5">
            <InteractiveDoodleHero />
          </div>
        </div>
      </div>
    </section>
  );
}
