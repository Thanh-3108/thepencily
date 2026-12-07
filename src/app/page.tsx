"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Footer } from "@/components/Footer";
import { TutorApplicationModal } from "@/components/Modals";
import { HomePrograms } from "@/components/HomePrograms";
import { HomeHowItWorks } from "@/components/HomeHowItWorks";
import { HomeTutorPortfolio } from "@/components/HomeTutorPortfolio";
import { HomeStudentStories } from "@/components/HomeStudentStories";
import { usePencily } from "@/context/PencilyContext";

export default function Home() {
  const router = useRouter();
  const [isApplyTutorOpen, setIsApplyTutorOpen] = useState(false);
  const { language, backendAuthenticated } = usePencily();
  const isVi = language === "vi";

  const handleHeroApplyTutor = () => {
    const targetPath = "/dashboard?tab=become-tutor";
    if (backendAuthenticated) {
      router.push(targetPath);
    } else {
      router.push(`/signin?redirect=${encodeURIComponent(targetPath)}`);
    }
  };

  const pillars = [
    {
      index: "01",
      title: isVi ? "Phòng học trực tuyến miễn phí" : "Free Live Study Rooms",
      body: isVi
        ? "Học theo lớp chuyên biệt: Digital SAT gồm 2 lớp Math (700+) & RW (600+) mục tiêu 1300+, IELTS gồm 4 lớp kỹ năng riêng (4 buổi/lớp) mục tiêu 6.5+."
        : "Focused tracks: Digital SAT (Math 700+ & RW 600+, target 1300+) and 4 separate 4-session IELTS skill classes (target 6.5+).",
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

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7EE] dark:bg-[#0B1320] text-[#0F2747] dark:text-[#F4F1EA]">
      <Navbar />

      <main className="flex-1">
        <Hero onApplyTutorClick={handleHeroApplyTutor} />

        {/* Editorial Overview Section with Warm Stationery Palette */}
        <section id="ve-pencily" className="py-18 sm:py-24 bg-[#FAF7EE] dark:bg-[#0B1320]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left Intro */}
              <div className="lg:col-span-4 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4F7ECB] dark:text-[#7DA4E6]">
                  {isVi ? "Về The Pencily" : "About The Pencily"}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747] dark:text-[#F4F1EA] leading-[1.2] text-balance">
                  {isVi
                    ? "Không gian để học sinh tự học cùng nhau, không áp lực."
                    : "A warm space for students to learn together without pressure."}
                </h2>
                <p className="text-sm sm:text-base text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
                  {isVi
                    ? "Chúng mình tin cách hiểu sâu một bài học nhất là cùng bạn bè mổ xẻ từng bước, đặt câu hỏi thật thoải mái và chia sẻ lại những gì mình nắm vững."
                    : "We believe the clearest way to master SAT and IELTS is working through them alongside peers, asking honest questions, and teaching back what clicks."}
                </p>
              </div>

              {/* Right 2x2 Clean Warm Stationery Grid */}
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pillars.map((item) => (
                  <Link
                    key={item.index}
                    href={item.href}
                    className="group rounded-2xl bg-white dark:bg-[#111C2E] hover:bg-[#FFFDF7] dark:hover:bg-[#162339] border border-[#0F2747]/12 dark:border-white/10 hover:border-[#0F2747]/35 dark:hover:border-[#F7C644]/40 p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-pencily-soft shadow-pencily-hover transition-all hover:-translate-y-0.5"
                  >
                    <div className="space-y-2.5">
                      <span className="inline-block font-mono text-xs font-bold text-[#0F2747] dark:text-[#F7C644] bg-[#FFC83D]/35 dark:bg-[#F7C644]/15 px-2.5 py-0.5 rounded-md tabular-nums">
                        {item.index}
                      </span>
                      <h3 className="font-editorial text-lg font-bold text-[#0F2747] dark:text-[#F4F1EA] group-hover:text-[#4F7ECB] dark:group-hover:text-[#F7C644] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#384A61] dark:text-[#CBD5E1] leading-relaxed">
                        {item.body}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2747] dark:text-[#F4F1EA] group-hover:text-[#4F7ECB] dark:group-hover:text-[#F7C644] transition-colors">
                      <span>{item.action}</span>
                      <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </Link>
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
