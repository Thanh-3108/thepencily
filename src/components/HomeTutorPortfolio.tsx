"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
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
    <section className="py-18 sm:py-24 bg-[#FFF9EF] dark:bg-[#0F1A2C] border-y border-[#0F2747]/10 dark:border-white/10">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Unboxed Benefits + Warm Golden Pill CTA */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-3">
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747] dark:text-[#F4F1EA] leading-[1.2] text-balance">
                {isVi
                  ? "Chia sẻ thế mạnh SAT & IELTS, xây dựng hồ sơ ngoại khóa thực chất."
                  : "Teach SAT & IELTS and build a meaningful service portfolio."}
              </h2>
            </div>

            <div className="space-y-6">
              {benefits.map((item) => (
                <div key={item.num} className="flex items-start gap-4">
                  <span className="font-mono text-xs font-bold text-[#0F2747] dark:text-[#F7C644] bg-[#FFC83D]/40 dark:bg-[#F7C644]/15 px-2 py-0.5 rounded-md mt-0.5 tabular-nums shrink-0">
                    {item.num}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#0F2747] dark:text-[#F4F1EA]">
                      {isVi ? item.titleVi : item.titleEn}
                    </h3>
                    <p className="text-sm text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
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

          {/* Right Column: Official Certificate of Completion Preview */}
          <div className="lg:col-span-6 space-y-2.5">
            <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#111C2E] border border-[#0F2747]/15 dark:border-white/12 p-2.5 sm:p-3 shadow-pencily-soft">
              <img
                src="/assets/pencily/tutor-certificate-sample.jpg"
                alt={
                  isVi
                    ? "Mẫu Chứng nhận Hoàn thành Flagship Tutor của The Pencily"
                    : "The Pencily Flagship Tutor Certificate of Completion"
                }
                className="w-full h-auto rounded-xl object-contain block"
              />
            </div>
            <p className="text-xs text-[#5A6C82] dark:text-[#94A3B8] text-center px-2 leading-relaxed">
              {isVi
                ? "Mẫu chứng nhận hoạt động — Peer Tutor có thể yêu cầu xuất file PDF ghi chi tiết giờ giảng dạy."
                : "Activity Certificate sample — Peer Tutors can request a detailed PDF record of teaching hours."}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
