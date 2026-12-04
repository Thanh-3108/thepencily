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
    summaryVi: "Xem lịch các buổi học đang mở theo môn hoặc trình độ ngay trên Dashboard.",
    summaryEn: "Browse open weekly sessions filtered by subject or exam goal right on your Dashboard.",
    detailVi:
      "Mỗi lớp học đều hiển thị rõ mục tiêu buổi học, tên Peer Tutor phụ trách, số chỗ còn trống và liên kết vào phòng. Bạn có thể đăng ký trước chỉ với một cú nhấp chuột — hoàn toàn miễn phí.",
    detailEn:
      "Every session lists clear learning goals, the peer tutor leading it, remaining seats, and direct room access. Reserve your spot in one click with zero tuition.",
    metricValue: "100%",
    metricLabelVi: "Miễn phí cho mọi học sinh",
    metricLabelEn: "Free for every student",
    tipVi: "Chưa thấy chuyên đề bạn cần? Bạn có thể gửi đề xuất chủ đề ngay trong mục Lớp học.",
    tipEn: "Need a specific topic? Submit a topic request inside the Classes tab.",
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
    tipVi: "Phòng học hỗ trợ ghi chú trực tiếp và chia sẻ màn hình ngay trên trình duyệt.",
    tipEn: "Rooms support live shared notes and browser screen sharing out of the box.",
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
    summaryVi: "Củng cố kiến thức bằng video lưu trữ và chia sẻ lại môn thế mạnh của bạn.",
    summaryEn: "Reinforce what you learned with recorded sessions, or teach a topic you have mastered.",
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
    <section className="py-18 sm:py-24 bg-[#FAF8F4]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold text-[#2563EB]">
            {isVi ? "Mô hình học đồng đẳng" : "How Peer Learning Works"}
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#0F2747] leading-[1.18] text-balance">
            {isVi
              ? "Bốn bước đơn giản cho một buổi học hiệu quả."
              : "Four simple steps from joining to mastering a topic."}
          </h2>
        </div>

        {/* Interactive Split Walkthrough (Zero duplicate cards, zero soap bubble clipart) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Step Selector List */}
          <div className="lg:col-span-6 space-y-2" role="tablist" aria-label="Learning steps">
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
                      ? "bg-white border-[#0F2747] shadow-pencily-soft"
                      : "bg-transparent border-transparent hover:bg-white/70 hover:border-[#E6E1D6]"
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-semibold pt-0.5 tabular-nums shrink-0 ${
                      isActive ? "text-[#2563EB]" : "text-[#94A3B8]"
                    }`}
                  >
                    {step.num}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3
                      className={`text-base font-semibold transition-colors ${
                        isActive ? "text-[#0F2747]" : "text-[#334155]"
                      }`}
                    >
                      {isVi ? step.titleVi : step.titleEn}
                    </h3>
                    <p className="text-sm text-[#64748B] leading-relaxed">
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
            className="lg:col-span-6 rounded-2xl bg-white border border-[#E6E1D6] p-7 sm:p-9 flex flex-col justify-between gap-8 shadow-pencily-soft"
          >
            <div className="space-y-6">
              <div className="flex items-baseline justify-between gap-4 pb-6 border-b border-[#EFECE4]">
                <div>
                  <span className="font-mono text-4xl sm:text-5xl font-semibold text-[#0F2747] tabular-nums tracking-tight">
                    {current.metricValue}
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-[#64748B] mt-1">
                    {isVi ? current.metricLabelVi : current.metricLabelEn}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                  {current.num} / 04
                </span>
              </div>

              <div className="space-y-3">
                <h3 className="font-editorial text-2xl font-semibold text-[#0F2747]">
                  {isVi ? current.titleVi : current.titleEn}
                </h3>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  {isVi ? current.detailVi : current.detailEn}
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-5 border-t border-[#EFECE4]">
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                <span className="font-semibold text-[#0F2747]">
                  {isVi ? "Ghi chú: " : "Note: "}
                </span>
                {isVi ? current.tipVi : current.tipEn}
              </p>

              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F2747] hover:text-[#2563EB] transition-colors"
              >
                <span>{isVi ? "Trải nghiệm ngay trên Dashboard" : "Try it on the Dashboard"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
