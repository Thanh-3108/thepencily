"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
import { TutorApplicationModal } from "@/components/Modals";
import { HomePrograms } from "@/components/HomePrograms";
import { HomeHowItWorks } from "@/components/HomeHowItWorks";
import { HomeTutorPortfolio } from "@/components/HomeTutorPortfolio";
import { HomeStudentStories } from "@/components/HomeStudentStories";
import { OwlMascot } from "@/components/Logo";
import { usePencily } from "@/context/PencilyContext";

export default function Home() {
  const [isApplyTutorOpen, setIsApplyTutorOpen] = useState(false);
  const { language } = usePencily();
  const isVi = language === "vi";

  const pillars = [
    {
      index: "01",
      title: isVi ? "Phòng học trực tuyến miễn phí" : "Free Live Study Rooms",
      body: isVi
        ? "Ôn tập Toán, Lý, Hóa, Tiếng Anh và Tin học theo từng chuyên đề cùng các Peer Tutor cùng lứa tuổi."
        : "Focused small-group sessions in Math, Sciences, English, and CS led by relatable high school peers.",
      action: isVi ? "Xem lịch lớp học" : "Browse classes",
      href: "/dashboard?tab=classes",
    },
    {
      index: "02",
      title: isVi ? "Phòng luyện thi Digital SAT" : "Digital SAT Practice Studio",
      body: isVi
        ? "Làm đề mô phỏng giao diện Bluebook hoàn chỉnh với đồng hồ đếm ngược, bảng công thức và phân tích đáp án."
        : "Realistic Bluebook-style practice modules with built-in math tools, timers, and detailed analytics.",
      action: isVi ? "Mở SAT Studio" : "Open SAT Studio",
      href: "/sat",
    },
    {
      index: "03",
      title: isVi ? "Thư viện bài giảng & ghi chú" : "Open Lecture & Notes Archive",
      body: isVi
        ? "Xem lại video chuyên đề chọn lọc, tải tóm tắt công thức và hệ thống hóa kiến thức trước kỳ thi."
        : "Rewatch curated subject sessions, review formula sheets, and organize exam prep at your own pace.",
      action: isVi ? "Mở thư viện video" : "Open video library",
      href: "/dashboard?tab=videos",
    },
    {
      index: "04",
      title: isVi ? "Đồng hành & ghi nhận cống hiến" : "Mentorship & Verified Portfolio",
      body: isVi
        ? "Đứng lớp chia sẻ thế mạnh môn học của bạn, rèn kỹ năng diễn đạt và tích lũy giờ hoạt động có xác nhận."
        : "Teach what you love, strengthen your communication skills, and earn verified community hours.",
      action: isVi ? "Tìm hiểu vai trò Tutor" : "Explore Peer Tutoring",
      href: "/dashboard?tab=become-tutor",
    },
  ];

  const charterItems = [
    {
      title: isVi ? "100% Miễn phí" : "Always Free",
      body: isVi
        ? "Không thu học phí hay phụ phí thương mại dưới bất kỳ hình thức nào."
        : "Zero tuition or hidden commercial fees for any student.",
    },
    {
      title: isVi ? "Tôn trọng & Lắng nghe" : "Safe to Ask",
      body: isVi
        ? "Không phán xét khi bạn cần hỏi lại kiến thức căn bản hay bài tập khó."
        : "Zero judgment when revisiting fundamentals or tricky questions.",
    },
    {
      title: isVi ? "Đề cương được góp ý" : "Reviewed Outlines",
      body: isVi
        ? "Mỗi buổi học đều được ban học vụ xem trước giáo án để đảm bảo chất lượng."
        : "Every session outline is reviewed beforehand for clarity and accuracy.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#0F2747]">
      <Navbar />

      <main className="flex-1">
        <Hero onApplyTutorClick={() => setIsApplyTutorOpen(true)} />

        {/* Editorial Overview Section */}
        <section id="ve-pencily" className="py-18 sm:py-24 bg-[#FAF8F4]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left Sticky-feel Editorial Intro */}
              <div className="lg:col-span-4 space-y-4">
                <p className="text-xs font-semibold text-[#2563EB]">
                  {isVi ? "Về The Pencily" : "About The Pencily"}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#0F2747] leading-[1.18] text-balance">
                  {isVi
                    ? "Không gian để học sinh tự học cùng nhau, không áp lực."
                    : "A calm space for students to learn together without pressure."}
                </h2>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  {isVi
                    ? "Chúng mình tin cách hiểu sâu một bài học nhất là cùng bạn bè mổ xẻ từng bước, đặt câu hỏi thật thoải mái và chia sẻ lại những gì mình nắm vững."
                    : "We believe the clearest way to understand any topic is working through it alongside peers, asking honest questions, and teaching back what clicks."}
                </p>
              </div>

              {/* Right 2x2 Clean Editorial Grid (No rainbow icon boxes, hairline borders) */}
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-px bg-[#E6E1D6] rounded-2xl overflow-hidden border border-[#E6E1D6]">
                {pillars.map((item) => (
                  <Link
                    key={item.index}
                    href={item.href}
                    className="group bg-white hover:bg-[#FCFBF8] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <span className="font-mono text-xs font-medium text-[#64748B] tabular-nums">
                        {item.index}
                      </span>
                      <h3 className="text-lg font-semibold text-[#0F2747] group-hover:text-[#2563EB] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed">
                        {item.body}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2747] group-hover:text-[#2563EB] transition-colors">
                      <span>{item.action}</span>
                      <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Restrained Community Charter Band */}
            <div className="mt-14 sm:mt-16 rounded-2xl bg-[#F3EFE6] border border-[#E6E1D6] p-6 sm:p-8 lg:p-10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#E2DACA]">
                <div className="flex items-center gap-4">
                  <OwlMascot size="sm" />
                  <div>
                    <p className="text-xs font-semibold text-[#2563EB]">
                      {isVi ? "Cam kết cộng đồng" : "Community Charter"}
                    </p>
                    <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0F2747]">
                      {isVi
                        ? "An toàn, bình đẳng và phi lợi nhuận"
                        : "Safe, welcoming, and strictly non-profit"}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-[#64748B] max-w-sm leading-relaxed">
                  {isVi
                    ? "Peer Tutor là các bạn học sinh đồng hành bổ trợ kiến thức, không thay thế thầy cô giáo trên lớp."
                    : "Peer Tutors are fellow students supplementing your school coursework rather than replacing formal teachers."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6">
                {charterItems.map((c) => (
                  <div key={c.title} className="space-y-1.5">
                    <h4 className="text-sm font-semibold text-[#0F2747]">{c.title}</h4>
                    <p className="text-sm text-[#475569] leading-relaxed">{c.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <HomePrograms />
        <HomeHowItWorks />
        <HomeTutorPortfolio onOpenTutorModal={() => setIsApplyTutorOpen(true)} />
        <HomeStudentStories />
      </main>

      <Footer />

      <TutorApplicationModal
        isOpen={isApplyTutorOpen}
        onClose={() => setIsApplyTutorOpen(false)}
      />
    </div>
  );
}
