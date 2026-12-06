"use client";

import React from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

interface HomeTutorPortfolioProps {
  onOpenTutorModal?: () => void;
}

export function HomeTutorPortfolio({ onOpenTutorModal }: HomeTutorPortfolioProps) {
  const { language } = usePencily();
  const isVi = language === "vi";

  const benefits = [
    {
      num: "01",
      titleVi: "Hiểu sâu kiến thức hơn khi giảng lại",
      titleEn: "Deepen mastery through teaching",
      descVi:
        "Chuẩn bị giáo án ngắn và trả lời câu hỏi từ bạn học giúp bạn phát hiện lỗ hổng kiến thức của chính mình nhanh hơn bất kỳ cách ôn nào.",
      descEn:
        "Preparing crisp examples and answering peer questions cements concepts faster than solo study.",
    },
    {
      num: "02",
      titleVi: "Chứng nhận giờ hoạt động minh bạch",
      titleEn: "Verifiable service portfolio",
      descVi:
        "Hệ thống tự động thống kê số buổi đứng lớp, số giờ đồng hành và phản hồi học viên thành hồ sơ PDF chuẩn cho học bổng và du học.",
      descEn:
        "Every completed session and teaching hour is compiled into a clean PDF record for university applications.",
    },
    {
      num: "03",
      titleVi: "Có Ban Academic góp ý trước khi lên lớp",
      titleEn: "Constructive review before you host",
      descVi:
        "Bạn không phải tự xoay xở một mình — Ban Academic luôn góp ý đề cương và tập giảng thử 15 phút để buổi đầu tiên thật tự tin.",
      descEn:
        "You are never left on your own — Ban Academic gives practical feedback on your outline and a quick 15-minute dry run.",
    },
  ];

  return (
    <section className="py-18 sm:py-24 bg-[#FFF9EF] border-y border-[#0F2747]/10">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Unboxed Benefits + Warm Golden Pill CTA */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4F7ECB]">
                {isVi ? "Dành cho Peer Tutor" : "For Peer Tutors"}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747] leading-[1.2] text-balance">
                {isVi
                  ? "Chia sẻ thế mạnh SAT & IELTS, xây dựng hồ sơ ngoại khóa thực chất."
                  : "Teach SAT & IELTS and build a meaningful service portfolio."}
              </h2>
            </div>

            <div className="space-y-6">
              {benefits.map((item) => (
                <div key={item.num} className="flex items-start gap-4">
                  <span className="font-mono text-xs font-bold text-[#0F2747] bg-[#FFC83D]/40 px-2 py-0.5 rounded-md mt-0.5 tabular-nums shrink-0">
                    {item.num}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#0F2747]">
                      {isVi ? item.titleVi : item.titleEn}
                    </h3>
                    <p className="text-sm text-[#384A61] leading-relaxed">
                      {isVi ? item.descVi : item.descEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {onOpenTutorModal && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenTutorModal}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#F7C644] hover:bg-[#F2B924] hover:-translate-y-0.5 text-[#0F2747] text-sm font-bold transition-all cursor-pointer shadow-pencily-soft"
                >
                  <span>{isVi ? "Đăng ký trở thành Peer Tutor" : "Apply as a Peer Tutor"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Clean, Warm Official Service Certificate Preview */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl bg-white border border-[#0F2747]/15 p-7 sm:p-9 shadow-pencily-soft space-y-7">
              <div className="absolute top-0 inset-x-0 h-1.5 bg-[#FFC83D]" />

              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#EFE7D5] pt-1">
                <div>
                  <p className="font-mono text-[11px] font-semibold text-[#4F7ECB]">
                    THE PENCILY · VERIFIED RECORD
                  </p>
                  <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#0F2747] mt-1">
                    {isVi ? "Chứng nhận Peer Tutor" : "Peer Tutor Service Record"}
                  </h3>
                </div>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  ID #PC-2026-084
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-[#64748B]">
                  {isVi ? "Cấp cho học sinh" : "Awarded to"}
                </p>
                <p className="font-editorial text-2xl font-bold text-[#0F2747]">
                  Nguyễn Hoàng Minh
                </p>
                <p className="text-sm text-[#384A61]">
                  {isVi
                    ? "Peer Tutor · Digital SAT & IELTS"
                    : "Peer Tutor · Digital SAT & IELTS"}
                </p>
              </div>

              {/* Clean Tabular Metrics Row */}
              <div className="grid grid-cols-3 gap-4 py-5 border-y border-[#EFE7D5]">
                <div>
                  <div className="font-mono text-2xl font-bold text-[#0F2747] tabular-nums">
                    24h
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    {isVi ? "Giờ đứng lớp" : "Hours taught"}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-[#0F2747] tabular-nums">
                    18
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    {isVi ? "Buổi hoàn thành" : "Sessions led"}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-[#0F2747] tabular-nums">
                    4.9/5
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    {isVi ? "Phản hồi bạn học" : "Peer rating"}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 text-xs text-[#384A61]">
                <div className="inline-flex items-center gap-1.5 text-[#15803D] font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {isVi ? "Xác nhận bởi Ban Academic The Pencily" : "Verified by Ban Academic · The Pencily"}
                  </span>
                </div>
                <span className="font-mono text-[#64748B]">PDF · 2026</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
