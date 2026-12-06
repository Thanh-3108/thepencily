"use client";

import React from "react";
import Link from "next/link";
import {
  GraduationCap,
  Award,
  BookOpen,
  ArrowRight,
  Headphones,
  Check,
  Video,
  FileText,
  Sparkles,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

interface AboutProgramsViewProps {
  onOpenTutorModal?: () => void;
}

export function AboutProgramsView({ onOpenTutorModal }: AboutProgramsViewProps) {
  const { language } = usePencily();
  const isVi = language === "vi";

  const flagshipPrograms = [
    {
      titleVi: "Digital SAT · 2 Lớp học (Aim tổng 1300+)",
      titleEn: "Digital SAT · 2 Classes (Overall Aim 1300+)",
      badgeVi: "Aim tổng 1300+",
      badgeEn: "Target 1300+",
      descVi:
        "Chia thành 2 lớp học riêng biệt: lớp SAT Math (mục tiêu 700+) và lớp SAT Reading & Writing (mục tiêu 600+), hướng tới tổng điểm từ 1300+ kết hợp phòng luyện thi thử Bluebook.",
      descEn:
        "Split into 2 dedicated classes: SAT Math (target 700+) and SAT Reading & Writing (target 600+) aiming for 1300+ overall alongside Bluebook-style adaptive mock tests.",
      subjectsVi: [
        "Lớp SAT Math — Mục tiêu 700+ (Chiến thuật & Desmos)",
        "Lớp SAT Reading & Writing (RW) — Mục tiêu 600+",
        "Phòng luyện đề Digital SAT chuẩn Bluebook miễn phí",
      ],
      subjectsEn: [
        "SAT Math Class — Target 700+ (Strategies & Desmos)",
        "SAT Reading & Writing (RW) Class — Target 600+",
        "Free Bluebook-style Digital SAT Practice Studio",
      ],
      href: "/sat",
      ctaVi: "Mở Digital SAT Studio",
      ctaEn: "Open Digital SAT Studio",
      accent: "bg-[#FFC83D]",
    },
    {
      titleVi: "IELTS · 4 Lớp kỹ năng × 4 Buổi (Aim tổng 6.5+)",
      titleEn: "IELTS · 4 Skill Classes × 4 Sessions (Overall Aim 6.5+)",
      badgeVi: "Aim tổng 6.5+",
      badgeEn: "Target 6.5+",
      descVi:
        "Phân chia thành 4 lớp học riêng cho từng kỹ năng, mỗi lớp kéo dài 4 buổi với giáo án soạn sẵn bởi The Pencily: Reading aim 7.0+, Listening aim 7.0+, Speaking aim 6.0+ và Writing aim 6.0+ (tổng 6.5+).",
      descEn:
        "Structured as 4 separate 4-session skill classes using pre-prepared Pencily lesson plans: Reading 7.0+, Listening 7.0+, Speaking 6.0+, and Writing 6.0+ (Overall 6.5+).",
      subjectsVi: [
        "IELTS Reading (4 buổi · Aim 7.0+) & Listening (4 buổi · Aim 7.0+)",
        "IELTS Speaking (4 buổi · Aim 6.0+) & Writing (4 buổi · Aim 6.0+)",
        "Học trực tuyến qua Discord, Google Meet hoặc Zoom cùng Peer Tutor",
      ],
      subjectsEn: [
        "IELTS Reading (4 sessions · Aim 7.0+) & Listening (4 sessions · Aim 7.0+)",
        "IELTS Speaking (4 sessions · Aim 6.0+) & Writing (4 sessions · Aim 6.0+)",
        "Live sessions via Discord, Google Meet, or Zoom with Peer Tutors",
      ],
      href: "/dashboard?tab=classes",
      ctaVi: "Xem lịch phòng học IELTS",
      ctaEn: "Browse IELTS Rooms",
      accent: "bg-[#4F7ECB]",
    },
  ];

  const formats = [
    {
      titleVi: "Phòng Voice Học Nhóm (Discord / Meet / Zoom)",
      titleEn: "Live Voice Study Rooms (Discord / Meet / Zoom)",
      icon: Headphones,
      descVi:
        "Học trực tiếp qua liên kết Discord, Google Meet hoặc Zoom trong không khí cởi mở, bật mic trao đổi thoải mái và chữa bài tập thực chiến mà không áp lực.",
      descEn:
        "Join live via Discord, Google Meet, or Zoom links for open discussion, real-time Q&A, and zero-pressure peer learning.",
    },
    {
      titleVi: "Giáo Án Chuẩn Do Dự Án Soạn Sẵn",
      titleEn: "Pre-Prepared Pencily Curriculum",
      icon: Video,
      descVi:
        "Mỗi lớp SAT (Math / RW) và từng lớp kỹ năng IELTS (4 buổi) đều sử dụng bộ giáo án, slide và bài tập đã được Ban Academic chuẩn hóa sẵn cho Tutor.",
      descEn:
        "Every SAT (Math / RW) and 4-session IELTS skill class uses standardized slides and drills prepared by Ban Academic.",
    },
    {
      titleVi: "Phòng Luyện Thi Digital SAT Bluebook",
      titleEn: "Digital SAT Bluebook Studio",
      icon: FileText,
      descVi:
        "Luyện đề thích ứng 2 module với ngân hàng câu hỏi phong phú, đồng hồ đếm ngược, bảng công thức, máy tính Desmos và Trợ lý AI Pencily hoàn toàn miễn phí.",
      descEn:
        "Adaptive 2-module practice with a rich question bank, timer, Desmos calculator, and Pencily AI Assistant completely free.",
    },
  ];

  return (
    <div className="space-y-12">
      {/* Intro Hero */}
      <div className="bg-white rounded-md p-6 sm:p-8 border-2 border-[#0F2747] shadow-xs">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-sm bg-[#0F2747] text-white text-xs font-bold uppercase tracking-wider mb-4">
          <GraduationCap className="w-4 h-4 text-[#FFC83D]" />
          <span>{isVi ? "Mô Hình Học Tập" : "Learning Model"}</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-poppins font-black text-[#0F2747] tracking-tight mb-3">
          {isVi
            ? "Chương Trình Học Tập Do Học Sinh Dẫn Dắt"
            : "Student-Led Curriculum & Study Programs"}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
          {isVi
            ? "Các chương trình tại The Pencily được thiết kế theo phương pháp Peer Learning (học tập đồng đẳng): học sinh khá giỏi chia sẻ kinh nghiệm và mẹo thực chiến cho các bạn khác trong một môi trường bình đẳng, dễ hiểu và không áp lực."
            : "The Pencily programs are built around peer-to-peer learning: high-achieving student peers share their experience, intuition, and battle-tested strategies in an equal, collaborative, zero-pressure atmosphere."}
        </p>

        <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap gap-3">
          <Link
            href="/dashboard?tab=classes"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#0F2747] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold border-2 border-[#0F2747] shadow-2xs transition active:scale-95"
          >
            <span>{isVi ? "Xem lịch lớp học đang mở" : "View open classes schedule"}</span>
            <ArrowRight className="w-4 h-4 text-[#FFC83D]" />
          </Link>
          {onOpenTutorModal && (
            <button
              type="button"
              onClick={onOpenTutorModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-white hover:bg-slate-50 text-[#0F2747] text-xs sm:text-sm font-bold border-2 border-slate-300 hover:border-[#0F2747] shadow-2xs transition active:scale-95 cursor-pointer"
            >
              <span>{isVi ? "Đăng ký mở lớp Tutor" : "Apply to host a class"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Flagship Programs */}
      <div>
        <div className="text-xs font-black uppercase tracking-wider text-[#4F7ECB] mb-2">
          {isVi ? "Chương trình trọng điểm" : "Flagship Tracks"}
        </div>
        <h3 className="text-xl sm:text-2xl font-poppins font-black text-[#0F2747] tracking-tight mb-6">
          {isVi ? "Các Chuỗi Lớp Học Tiêu Biểu" : "Featured Study Tracks"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {flagshipPrograms.map((prog, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#0F2747]/15 hover:border-[#0F2747]/35 bg-white shadow-pencily-soft overflow-hidden flex flex-col justify-between transition-all"
            >
              <div>
                <div className={`h-1.5 w-full ${prog.accent}`} />
                <div className="p-6">
                  <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0F2747] text-[#FFC83D] mb-3">
                    {isVi ? prog.badgeVi : prog.badgeEn}
                  </span>

                  <h4 className="text-lg sm:text-xl font-editorial font-semibold text-[#0F2747] mb-2">
                    {isVi ? prog.titleVi : prog.titleEn}
                  </h4>

                  <p className="text-xs sm:text-sm text-[#384A61] leading-relaxed mb-4">
                    {isVi ? prog.descVi : prog.descEn}
                  </p>

                  <div className="space-y-1.5 pt-3 border-t border-[#0F2747]/10">
                    {(isVi ? prog.subjectsVi : prog.subjectsEn).map((sub, sIdx) => (
                      <div key={sIdx} className="flex items-center gap-2 text-xs font-semibold text-[#0F2747]">
                        <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                        <span>{sub}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-6 pb-5">
                <Link
                  href={prog.href}
                  className="inline-flex w-full items-center justify-between text-xs font-bold text-[#4F7ECB] hover:text-[#0F2747] pt-3 border-t border-[#0F2747]/10 transition-colors"
                >
                  <span>{isVi ? prog.ctaVi : prog.ctaEn}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Learning Formats */}
      <div>
        <div className="text-xs font-black uppercase tracking-wider text-[#4F7ECB] mb-2">
          {isVi ? "Hình thức tổ chức" : "Format & Methodology"}
        </div>
        <h3 className="text-xl sm:text-2xl font-poppins font-black text-[#0F2747] tracking-tight mb-6">
          {isVi ? "Cách Thức Vận Hành Lớp Học" : "How Classes Are Conducted"}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {formats.map((f, idx) => {
            const Icon = f.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-md p-6 border-2 border-slate-300 shadow-xs"
              >
                <div className="w-10 h-10 rounded-sm border-2 border-slate-300 bg-[#FAF7F2] text-[#0F2747] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[#4F7ECB]" />
                </div>
                <h4 className="font-poppins font-bold text-sm sm:text-base text-[#0F2747] mb-2">
                  {isVi ? f.titleVi : f.titleEn}
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isVi ? f.descVi : f.descEn}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* How a Student Participates */}
      <div className="bg-[#FAF7F2] rounded-md p-6 sm:p-8 border-2 border-slate-300">
        <h3 className="font-poppins font-bold text-lg sm:text-xl text-[#0F2747] mb-4">
          {isVi ? "4 Bước Để Bắt Đầu Học Tập" : "4 Steps to Start Learning"}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: "01",
              titleVi: "Xem Danh Mục Lớp",
              titleEn: "Browse Catalog",
              descVi: "Tìm kiếm môn học bạn cần ôn luyện trên Dashboard lớp học.",
              descEn: "Find the subjects you need help with on the Classes dashboard.",
            },
            {
              step: "02",
              titleVi: "Đăng Ký Tham Gia",
              titleEn: "Enroll with 1-Click",
              descVi: "Bấm ghi danh miễn phí để nhận thông báo và link phòng học.",
              descEn: "Enroll for free to receive session reminders and room links.",
            },
            {
              step: "03",
              titleVi: "Vào Phòng Học",
              titleEn: "Join Study Room",
              descVi: "Tham gia phòng học trực tuyến, thảo luận và làm bài cùng Tutor.",
              descEn: "Join the virtual room, interact live, and practice with peers.",
            },
            {
              step: "04",
              titleVi: "Nhận Tài Liệu & Điểm",
              titleEn: "Get Notes & PP",
              descVi: "Tải slide tài liệu sau buổi học và tích lũy Pencily Points.",
              descEn: "Download slides after class and earn Pencily Points for active learning.",
            },
          ].map((item) => (
            <div key={item.step} className="bg-white rounded-sm p-4 border-2 border-slate-200">
              <span className="text-xs font-black text-[#4F7ECB] block mb-1">
                BƯỚC {item.step}
              </span>
              <div className="font-poppins font-bold text-sm text-[#0F2747] mb-1">
                {isVi ? item.titleVi : item.titleEn}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isVi ? item.descVi : item.descEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
