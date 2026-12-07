"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

interface StepItem {
  num: string;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  summaryEn: string;
  detailVi: string;
  detailEn: string;
  metricValue: string;
  metricLabelVi: string;
  metricLabelEn: string;
  tipVi: string;
  tipEn: string;
}

const STEPS: StepItem[] = [
  {
    num: "01",
    titleVi: "Chọn môn học và khung giờ phù hợp",
    titleEn: "Pick a subject and time that fits",
    summaryVi: "Chọn lớp Digital SAT (Math 700+ / RW 600+) hoặc 1 trong 4 lớp kỹ năng IELTS (4 buổi/lớp) trên Dashboard.",
    summaryEn: "Pick Digital SAT (Math 700+ / RW 600+) or one of the 4 IELTS skill classes (4 sessions each) on your Dashboard.",
    detailVi:
      "Mỗi lớp học đều hiển thị rõ mục tiêu buổi học, tên Peer Tutor phụ trách, số chỗ còn trống và liên kết vào phòng. Bạn có thể đăng ký trước chỉ với một cú nhấp chuột — hoàn toàn miễn phí.",
    detailEn:
      "Every session lists clear learning goals, the peer tutor leading it, remaining seats, and direct room access. Reserve your spot in one click with zero tuition.",
    metricValue: "100%",
    metricLabelVi: "Miễn phí cho mọi học sinh",
    metricLabelEn: "Free for every student",
    tipVi: "Chưa thấy chuyên đề SAT hoặc IELTS bạn cần? Gửi đề xuất chủ đề ngay trong mục Phòng học.",
    tipEn: "Need a specific SAT or IELTS topic? Submit a topic request inside Study Rooms.",
  },
  {
    num: "02",
    titleVi: "Học theo nhóm nhỏ 3–8 bạn",
    titleEn: "Learn in focused groups of 3–8 peers",
    summaryVi: "Đủ nhỏ để mọi thành viên đều có thời gian hỏi bài và tương tác trực tiếp.",
    summaryEn: "Small enough that everyone gets airtime to ask questions and work through problems.",
    detailVi:
      "Thay vì nghe giảng thụ động trong phòng hàng trăm người, các buổi học trên The Pencily diễn ra theo quy mô nhóm nhỏ. Bạn thoải mái bật mic, chat hoặc chia sẻ màn hình bài tập đang vướng mắc.",
    detailEn:
      "Instead of passive webinars with hundreds of attendees, sessions stay intentionally small so you can unmute, share your scratch work, and discuss each step.",
    metricValue: "3–8",
    metricLabelVi: "Học viên mỗi nhóm nhỏ",
    metricLabelEn: "Peers per study group",
    tipVi: "Các phòng học tổ chức trực tiếp qua link voice Discord, Google Meet hoặc Zoom với giáo án chuẩn do The Pencily soạn sẵn.",
    tipEn: "Sessions run live via Discord, Google Meet, or Zoom links using pre-prepared Pencily lesson slides.",
  },
  {
    num: "03",
    titleVi: "Mổ xẻ bài tập trong 60 phút trọng tâm",
    titleEn: "Work through real problems in 60 focused minutes",
    summaryVi: "Tập trung vào cách hiểu bản chất và luyện ngay bài tập mẫu có phản hồi.",
    summaryEn: "Focus on core intuition first, then solve guided examples with instant feedback.",
    detailVi:
      "Mỗi buổi kéo dài khoảng 60 phút với bố cục rõ ràng: 15 phút hệ thống lại kiến thức cốt lõi, 35 phút cùng giải các dạng bài hay nhầm lẫn và 10 phút chốt lại các lưu ý cần nhớ.",
    detailEn:
      "Each 60-minute session follows a crisp structure: 15 minutes of core review, 35 minutes of guided problem solving, and 10 minutes of recap and takeaways.",
    metricValue: "60'",
    metricLabelVi: "Thời lượng chuẩn mỗi buổi",
    metricLabelEn: "Focused session length",
    tipVi: "Sau buổi học, bạn nhận điểm Pencily Points (PP) và lưu lại lịch sử học tập tự động.",
    tipEn: "After attending, you automatically earn Pencily Points (PP) and log your study progress.",
  },
  {
    num: "04",
    titleVi: "Ôn lại tài liệu hoặc thử sức làm Tutor",
    titleEn: "Revisit notes or step up as a Peer Tutor",
    summaryVi: "Củng cố kiến thức bằng video lưu trữ và chia sẻ lại kỹ năng SAT / IELTS thế mạnh của bạn.",
    summaryEn: "Reinforce what you learned with recorded sessions, or teach your strongest SAT / IELTS skill.",
    detailVi:
      "Học xong một chuyên đề là lúc bạn có thể giúp lại các bạn khóa dưới. Nhiều học viên tại The Pencily bắt đầu từ việc tham dự lớp và sau vài tháng đã trở thành Peer Tutor đứng lớp tự tin.",
    detailEn:
      "Teaching what you just mastered is the fastest way to lock it in. Many Pencily tutors started as learners and grew into confident peer mentors.",
    metricValue: "Peer",
    metricLabelVi: "Học sinh dạy học sinh",
    metricLabelEn: "Students teaching students",
    tipVi: "Mọi giờ dạy của Peer Tutor đều được ghi nhận trong hồ sơ hoạt động ngoại khóa.",
    tipEn: "Verified teaching hours are compiled into your official extracurricular portfolio.",
  },
];

export function HomeHowItWorks() {
  const { language } = usePencily();
  const isVi = language === "vi";
  const [activeIndex, setActiveIndex] = useState(0);
  const current = STEPS[activeIndex];

  return (
    <section className="py-18 sm:py-24 bg-[#FAF7EE] dark:bg-[#0B1320] border-b border-[#0F2747]/10 dark:border-white/10">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#0F2747] dark:text-[#F4F1EA] leading-[1.18] text-balance">
            {isVi
              ? "Bốn bước đơn giản cho một buổi học hiệu quả."
              : "Four simple steps from joining to mastering a topic."}
          </h2>
        </div>

        {/* Interactive Split Walkthrough */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Step Selector List */}
          <div className="lg:col-span-6 space-y-2.5" role="tablist" aria-label="Learning steps">
            {STEPS.map((step, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={step.num}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full text-left p-5 rounded-2xl border transition-all cursor-pointer flex items-start gap-4 ${
                    isActive
                      ? "bg-white dark:bg-[#111C2E] border-[#0F2747]/25 dark:border-[#F7C644]/40 shadow-pencily-soft -translate-y-0.5"
                      : "bg-[#FFF9EF]/60 dark:bg-[#111C2E]/40 border-transparent hover:bg-white/80 dark:hover:bg-[#111C2E]/80 hover:border-[#0F2747]/12 dark:hover:border-white/10"
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md tabular-nums shrink-0 mt-0.5 ${
                      isActive
                        ? "bg-[#FFC83D] text-[#0F2747]"
                        : "bg-[#0F2747]/8 dark:bg-white/10 text-[#64748B] dark:text-[#94A3B8]"
                    }`}
                  >
                    {step.num}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3
                      className={`text-base font-semibold transition-colors ${
                        isActive ? "text-[#0F2747] dark:text-[#F4F1EA]" : "text-[#384A61] dark:text-[#CBD5E1]"
                      }`}
                    >
                      {isVi ? step.titleVi : step.titleEn}
                    </h3>
                    <p className="text-sm text-[#5A6C82] dark:text-[#94A3B8] leading-relaxed">
                      {isVi ? step.summaryVi : step.summaryEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detail Panel */}
          <div
            role="tabpanel"
            className="lg:col-span-6 rounded-3xl bg-white dark:bg-[#111C2E] border border-[#0F2747]/12 dark:border-white/10 overflow-hidden flex flex-col justify-between shadow-pencily-soft"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#FFC83D] via-[#F7C644] to-[#4F7ECB]" />
            <div className="p-7 sm:p-9 flex-1 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <div className="flex items-baseline justify-between gap-4 pb-6 border-b border-[#0F2747]/10 dark:border-white/10">
                  <div>
                    <span className="font-mono text-4xl sm:text-5xl font-semibold text-[#0F2747] dark:text-[#F4F1EA] tabular-nums tracking-tight">
                      {current.metricValue}
                    </span>
                    <p className="text-xs sm:text-sm font-medium text-[#5A6C82] dark:text-[#94A3B8] mt-1">
                      {isVi ? current.metricLabelVi : current.metricLabelEn}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#4F7ECB] dark:text-[#7DA4E6] bg-[#4F7ECB]/10 dark:bg-[#4F7ECB]/20 px-2.5 py-1 rounded-full tabular-nums">
                    {current.num} / 04
                  </span>
                </div>

                <div className="space-y-3">
                  <h3 className="font-editorial text-2xl font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                    {isVi ? current.titleVi : current.titleEn}
                  </h3>
                  <p className="text-sm sm:text-base text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
                    {isVi ? current.detailVi : current.detailEn}
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-5 border-t border-[#0F2747]/10 dark:border-white/10">
                <div className="p-3.5 rounded-xl bg-[#FFF9EF] dark:bg-[#0B1320] border border-[#0F2747]/8 dark:border-white/10 text-xs sm:text-sm text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
                  <span className="font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                    {isVi ? "Ghi chú: " : "Note: "}
                  </span>
                  {isVi ? current.tipVi : current.tipEn}
                </div>

                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#0F2747] dark:text-[#F7C644] hover:text-[#4F7ECB] dark:hover:text-[#FDE047] transition-colors"
                >
                  <span>{isVi ? "Trải nghiệm ngay trên Dashboard" : "Try it on the Dashboard"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
