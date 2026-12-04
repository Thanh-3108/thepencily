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
  imagePosition: string;
  roleVi: string;
  roleEn: string;
  school: string;
  descVi: string;
  descEn: string;
}

const BOARD_OF_DIRECTORS: BoardMember[] = [
  {
    id: "cong-thanh",
    name: "Huỳnh Công Thành",
    image: "/founder.png",
    imagePosition: "object-center",
    roleVi: "Chủ tịch Điều hành Dự án",
    roleEn: "Project President",
    school: "Phổ Thông Năng Khiếu, ĐHQG-HCM",
    descVi:
      "Định hướng sản phẩm, tầm nhìn, hệ thống vận hành và chiến lược phát triển của The Pencily qua các thế hệ.",
    descEn:
      "Directs platform strategy, organizational vision, operational framework, and cross-generational growth.",
  },
  {
    id: "bao-ngan",
    name: "Hồ Bảo Ngân",
    image: "/bao-ngan.jpg",
    imagePosition: "object-center",
    roleVi: "Phó Chủ tịch Vận hành & Kỷ luật",
    roleEn: "Vice Operational President",
    school: "Phổ Thông Năng Khiếu, ĐHQG-HCM",
    descVi:
      "Quản trị tiến độ thực thi, kỷ luật nhân sự và quy trình tổ chức, điều phối các lớp học trực tuyến.",
    descEn:
      "Directs execution timelines, team discipline, and session runsheets across all active cohorts.",
  },
  {
    id: "thuy-tram",
    name: "Nguyễn Dương Thuỷ Trâm",
    image: "/thuy-tram.png",
    imagePosition: "object-[50%_62%]",
    roleVi: "Phó Chủ tịch Phụ trách Cộng đồng",
    roleEn: "Vice Community President",
    school: "Dong A University",
    descVi:
      "Định hướng trải nghiệm cộng đồng Tutor và Học sinh; xây dựng văn hóa gắn kết và an toàn tâm lý học đường.",
    descEn:
      "Oversees tutor and student experience, nurturing inclusive culture and psychological safety.",
  },
  {
    id: "minh-khoa",
    name: "Dương Quang Minh Khoa",
    image: "/co-founder.png",
    imagePosition: "object-center",
    roleVi: "Cố vấn & Đồng sáng lập",
    roleEn: "Advisor & Co-Founder",
    school: "Phổ Thông Năng Khiếu, ĐHQG-HCM",
    descVi:
      "Định hình chiến lược dài hạn, chuẩn mực kiểm định học thuật và cố vấn các quyết định trọng yếu của tổ chức.",
    descEn:
      "Advises on strategic growth, academic quality standards, and key organizational decisions.",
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
            {isVi ? "Ban Điều Hành The Pencily" : "The Pencily Board of Directors"}
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#0F2747] leading-[1.18] text-balance">
            {isVi
              ? "Khởi xướng và vận hành bởi chính các bạn học sinh, sinh viên."
              : "Founded and operated by students."}
          </h2>
        </div>

        {/* Clean 4-Column Editorial Team Grid with proper 1:1 framing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {BOARD_OF_DIRECTORS.map((member) => (
            <article
              key={member.id}
              className="rounded-2xl bg-white border border-[#E6E1D6] overflow-hidden flex flex-col justify-between shadow-pencily-soft"
            >
              <div>
                <div className="relative aspect-square w-full bg-[#F3EFE6] overflow-hidden border-b border-[#EFECE4]">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className={`object-cover ${member.imagePosition}`}
                  />
                </div>

                <div className="p-5 space-y-2.5">
                  <div>
                    <h3 className="text-base font-semibold text-[#0F2747]">
                      {member.name}
                    </h3>
                    <p className="text-xs font-medium text-[#2563EB] mt-0.5">
                      {isVi ? member.roleVi : member.roleEn}
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      {member.school}
                    </p>
                  </div>

                  <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed pt-1">
                    {isVi ? member.descVi : member.descEn}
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
