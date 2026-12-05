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
      titleVi: "Digital SAT: Reading & Writing + Math",
      titleEn: "Digital SAT: Reading & Writing + Math",
      badgeVi: "Chương trình cốt lõi",
      badgeEn: "Core Track",
      descVi:
        "Phân tích tư duy đọc hiểu Reading & Writing theo từng dạng câu hỏi (Craft & Structure, Information & Ideas, Standard English Conventions) kết hợp chiến thuật SAT Math, Desmos và phòng thi thử chuẩn Bluebook.",
      descEn:
        "Targeted breakdowns for Digital SAT Reading & Writing alongside Math problem-solving, Desmos workflows, and full Bluebook-style adaptive practice.",
      subjectsVi: [
        "Reading & Writing (Inference, Transitions, Grammar)",
        "SAT Math & Desmos tốc độ",
        "Chữa đề thực chiến theo nhóm 3–8 bạn",
      ],
      subjectsEn: [
        "Reading & Writing (Inference, Transitions, Grammar)",
        "SAT Math & Desmos Shortcuts",
        "Small-Group Mock Review (3–8 Peers)",
      ],
      href: "/sat",
      ctaVi: "Mở Digital SAT Studio",
      ctaEn: "Open Digital SAT Studio",
      accent: "bg-[#FFC83D]",
    },
    {
      titleVi: "IELTS Academic: Road to 6.5 – 8.0+",
      titleEn: "IELTS Academic: Road to 6.5 – 8.0+",
      badgeVi: "Chương trình cốt lõi",
      badgeEn: "Core Track",
      descVi:
        "Tập trung phát triển đồng đều 4 kỹ năng với điểm nhấn ở Writing & Speaking. Sửa chi tiết lập luận Task 1 & Task 2, luyện phản xạ Speaking theo bộ đề Forecast cùng Peer Tutor đạt 7.5 – 8.5+.",
      descEn:
        "Balanced four-skill training focused on Writing & Speaking. Peer essay reviews for Task 1 & 2 plus weekly voice practice using current Speaking prompts with 7.5–8.5+ tutors.",
      subjectsVi: [
        "IELTS Writing Task 1 & Task 2",
        "IELTS Speaking Part 1–3 & Forecast",
        "Reading & Listening Strategy",
      ],
      subjectsEn: [
        "IELTS Writing Task 1 & Task 2",
        "IELTS Speaking Part 1–3 & Forecast",
        "Reading & Listening Strategy",
      ],
      href: "/dashboard?tab=classes",
      ctaVi: "Xem lịch phòng học IELTS",
      ctaEn: "Browse IELTS Rooms",
      accent: "bg-[#4F7ECB]",
    },
  ];

  const formats = [
    {
      titleVi: "Phòng Voice Học Nhóm (Voice Pods)",
      titleEn: "Study Voice Pods",
      icon: Headphones,
      descVi:
        "Quy mô từ 3 đến 6 bạn học sinh. Không khí thảo luận cởi mở, bật mic trao đổi trực tiếp, giải đề theo nhóm mà không bị cảm giác e ngại hay phán xét.",
      descEn:
        "Small 3 to 6-student audio rooms for open, stress-free discussion, real-time problem solving, and peer accountability.",
    },
    {
      titleVi: "Lớp Học Chuyên Đề Trực Tuyến (Meet & Rooms)",
      titleEn: "Interactive Classrooms",
      icon: Video,
      descVi:
        "Tutor chia sẻ màn hình slide, bảng vẽ tương tác, giảng lý thuyết cô đọng trong 45 phút và dành 30 phút còn lại để giải đáp toàn bộ thắc mắc của người học.",
      descEn:
        "Live screen-sharing and interactive whiteboards with 45 minutes of concise concept breakdown followed by 30 minutes of open Q&A.",
    },
    {
      titleVi: "Kho Tài Liệu & Ghi Chú Trọng Tâm (Library)",
      titleEn: "Open Resource Library",
      icon: FileText,
      descVi:
        "Toàn bộ tài liệu tóm tắt trọng tâm, slide bài giảng, đề thi thử có lời giải chi tiết đều được lưu trữ vĩnh viễn và chia sẻ miễn phí 100% cho mọi thành viên.",
      descEn:
        "Curated concise notes, presentation decks, and annotated mock exams stored permanently and shared completely free of charge.",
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
