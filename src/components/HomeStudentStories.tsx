"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

interface BoardMember {
  id: string;
  name: string;
  image: string;
  roleVi: string;
  roleEn: string;
  quoteVi: string;
  quoteEn: string;
}

const BOARD_OF_DIRECTORS: BoardMember[] = [
  {
    id: "phuc-thanh",
    name: "Đỗ Nguyễn Phúc Thành",
    image: "/founder.png",
    roleVi: "Founder & Product Lead",
    roleEn: "Founder & Product Lead",
    quoteVi:
      "The Pencily ra đời từ mong muốn tạo một nơi mà bất kỳ học sinh nào cũng có thể học cùng bạn giỏi mà không lo rào cản chi phí.",
    quoteEn:
      "The Pencily started from a simple wish: a place where any student can learn alongside supportive peers without financial barriers.",
  },
  {
    id: "bao-ngan",
    name: "Đỗ Nguyễn Bảo Ngân",
    image: "/bao-ngan.jpg",
    roleVi: "Co-founder & Academic Operations",
    roleEn: "Co-founder & Academic Operations",
    quoteVi:
      "Mỗi buổi học chỉ cần gỡ được một nút thắt khiến bạn thấy nhẹ nhõm hơn với môn học — đó đã là thành công lớn nhất với chúng mình.",
    quoteEn:
      "If a single session untangles one tough concept and makes a subject feel approachable again, that is our biggest win.",
  },
  {
    id: "thuy-tram",
    name: "Nguyễn Thùy Trâm",
    image: "/thuy-tram.png",
    roleVi: "Head of Community & Outreach",
    roleEn: "Head of Community & Outreach",
    quoteVi:
      "Học cùng bạn đồng trang lứa giúp chúng mình bớt ngại khi đặt câu hỏi và tìm thấy niềm vui tự học mỗi tối.",
    quoteEn:
      "Learning with peers removes the fear of asking questions and turns evening study into something genuinely enjoyable.",
  },
  {
    id: "hoang-long",
    name: "Nguyễn Hoàng Long",
    image: "/co-founder.png",
    roleVi: "Co-founder & Curriculum Review",
    roleEn: "Co-founder & Curriculum Review",
    quoteVi:
      "Khi đứng lớp chia sẻ một chủ đề mình yêu thích, chính người dạy cũng hiểu sâu và trưởng thành hơn từng ngày.",
    quoteEn:
      "Teaching a topic you care about sharpens your own understanding while lifting everyone else in the room.",
  },
];

export function HomeStudentStories() {
  const { language } = usePencily();
  const isVi = language === "vi";

  return (
    <section id="doi-ngu" className="py-18 sm:py-24 bg-[#FAF8F4]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-14">
        {/* Team Header */}
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold text-[#2563EB]">
            {isVi ? "Đội ngũ đứng sau The Pencily" : "The Students Behind The Pencily"}
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#0F2747] leading-[1.18] text-balance">
            {isVi
              ? "Khởi xướng và vận hành bởi chính các bạn học sinh."
              : "Founded and run by high school students."}
          </h2>
        </div>

        {/* Clean 4-Column Editorial Team Grid (Renders real roles & quotes; zero tape/tilted gimmicks) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {BOARD_OF_DIRECTORS.map((member) => (
            <article
              key={member.id}
              className="rounded-2xl bg-white border border-[#E6E1D6] overflow-hidden flex flex-col justify-between shadow-pencily-soft"
            >
              <div>
                <div className="relative aspect-[4/3] w-full bg-[#F3EFE6] overflow-hidden border-b border-[#EFECE4]">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-top"
                  />
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#0F2747]">
                      {member.name}
                    </h3>
                    <p className="text-xs font-medium text-[#2563EB] mt-0.5">
                      {isVi ? member.roleVi : member.roleEn}
                    </p>
                  </div>

                  <p className="font-editorial italic text-sm text-[#475569] leading-relaxed">
                    “{isVi ? member.quoteVi : member.quoteEn}”
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Restrained Closing Band */}
        <div className="rounded-2xl bg-[#0F2747] text-white p-8 sm:p-11 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white text-balance">
              {isVi
                ? "Sẵn sàng tham gia buổi học đầu tiên tuần này?"
                : "Ready to join your first session this week?"}
            </h3>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              {isVi
                ? "Mở Dashboard để xem lịch lớp học đang diễn ra, thư viện video ôn tập hoặc bắt đầu luyện đề Digital SAT."
                : "Open the Dashboard to view this week's open study rooms, lecture archives, or Digital SAT practice modules."}
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FFC83D] hover:bg-[#F5B700] text-[#0F2747] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors self-start md:self-auto"
          >
            <span>{isVi ? "Mở không gian học tập" : "Open Study Dashboard"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
