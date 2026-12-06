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
  quoteVi?: string;
  quoteEn?: string;
  quoteAccent?: string;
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
    roleEn: "Founder & President Gen 1.0",
    school: "Phổ Thông Năng Khiếu, ĐHQG-HCM",
    quoteVi: "“Chào buổi sáng mọi người lúc 3 giờ sáng nha”",
    quoteEn: "“Chào buổi sáng mọi người lúc 3 giờ sáng nha”",
    quoteAccent: "border-[#FFC83D]",
    descVi:
      "Đưa ra quyết định cuối cùng về sản phẩm, tầm nhìn, hệ thống vận hành và định vị chiến lược phát triển của The Pencily qua các thế hệ.",
    descEn:
      "Final decision-maker for platform strategy, organizational vision, operational framework, and cross-generational growth.",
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
      "Quản trị tiến độ thực thi, kỷ luật nhân sự và quy trình tổ chức lớp; làm chủ hệ thống dữ liệu Keep Track, Master Sheet và Runsheet điều phối.",
    descEn:
      "Directs execution timelines, team discipline, and class operations across Keep Track, Master Sheet, and Runsheet coordination.",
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
      "Quản lý và định hướng trải nghiệm cho cộng đồng Tutor - Học sinh; kiến tạo văn hóa gắn kết, đa dạng và bảo vệ an toàn tâm lý học đường.",
    descEn:
      "Oversees tutor and student experience, nurturing inclusive culture, diversity, and psychological safety.",
  },
  {
    id: "minh-khoa",
    name: "Dương Quang Minh Khoa",
    image: "/co-founder.png",
    imagePosition: "object-center",
    roleVi: "Cố vấn & Đồng sáng lập",
    roleEn: "Co-Founder & Advisor",
    school: "Phổ Thông Năng Khiếu, ĐHQG-HCM",
    quoteVi: "“Kiên định với giá trị đồng đẳng, trao quyền cho từng thành viên phát triển.”",
    quoteEn: "“Steadfast in peer values, empowering every member to thrive.”",
    quoteAccent: "border-[#4F7ECB]",
    descVi:
      "Đồng hành định hình chiến lược dài hạn, tiêu chuẩn kiểm định học thuật và cố vấn định hướng phát triển toàn diện của The Pencily.",
    descEn:
      "Advises on long-term strategic growth, academic quality standards, and holistic development of The Pencily.",
  },
];

export function HomeStudentStories() {
  const { language } = usePencily();
  const isVi = language === "vi";

  return (
    <section id="doi-ngu" className="py-18 sm:py-24 bg-[#FAF7EE]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-14">
        {/* Team Header */}
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F7ECB]">
            {isVi ? "Ban Điều Hành The Pencily" : "The Pencily Board of Directors"}
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747] leading-[1.2] text-balance">
            {isVi
              ? "Khởi xướng và vận hành bởi chính các bạn học sinh, sinh viên."
              : "Founded and operated by students."}
          </h2>
        </div>

        {/* Clean 4-Column Editorial Team Grid with proper 1:1 framing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {BOARD_OF_DIRECTORS.map((member) => {
            const quote = isVi ? member.quoteVi : member.quoteEn;
            return (
              <article
                key={member.id}
                className="rounded-2xl bg-white border border-[#0F2747]/12 hover:border-[#0F2747]/35 overflow-hidden flex flex-col justify-between shadow-pencily-soft shadow-pencily-hover transition-all hover:-translate-y-0.5"
              >
                <div>
                  <div className="relative aspect-square w-full bg-[#FFF9EF] overflow-hidden border-b border-[#EFE7D5]">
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
                      <h3 className="font-editorial text-base font-bold text-[#0F2747]">
                        {member.name}
                      </h3>
                      <p className="text-xs font-semibold text-[#4F7ECB] mt-0.5">
                        {isVi ? member.roleVi : member.roleEn}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {member.school}
                      </p>
                    </div>

                    {quote && (
                      <blockquote
                        className={`font-serif italic text-xs sm:text-[13px] text-[#0F2747] border-l-3 ${
                          member.quoteAccent || "border-[#FFC83D]"
                        } pl-2.5 py-0.5 leading-snug bg-[#FFFDF8]`}
                      >
                        {quote}
                      </blockquote>
                    )}

                    <p className="text-xs sm:text-[13px] text-[#384A61] leading-relaxed pt-1">
                      {isVi ? member.descVi : member.descEn}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Warm Navy & Gold Closing Band */}
        <div className="rounded-2xl bg-[#0F2747] text-white p-8 sm:p-11 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-pencily-soft">
          <div className="space-y-2 max-w-xl">
            <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-white text-balance">
              {isVi
                ? "Sẵn sàng tham gia buổi học SAT hoặc IELTS đầu tiên tuần này?"
                : "Ready for your first SAT or IELTS session this week?"}
            </h3>
            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
              {isVi
                ? "Mở Dashboard để xem lịch phòng học đang mở, thư viện bài giảng hoặc bắt đầu luyện đề Digital SAT."
                : "Open the Dashboard to join live study rooms, review recordings, or launch Digital SAT Studio."}
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-[#F7C644] hover:bg-[#F2B924] hover:-translate-y-0.5 text-[#0F2747] text-sm font-bold whitespace-nowrap shrink-0 transition-all self-start md:self-auto"
          >
            <span>{isVi ? "Mở không gian học tập" : "Open Study Dashboard"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
