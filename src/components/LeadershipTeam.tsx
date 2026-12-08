import React from "react";
import Image from "next/image";
import {
  Users,
  Shield,
  BookCheck,
  Terminal,
  Megaphone,
  Handshake,
  Heart,
  Award,
  Mail,
  Phone,
  GraduationCap,
  ExternalLink,
} from "lucide-react";
import { FacebookLogo, DiscordLogo } from "@/components/BrandIcons";

export function LeadershipTeam() {
  const boardOfDirectors = [
    {
      role: "President",
      name: "Huỳnh Công Thành",
      title: "Chủ tịch Điều hành Dự án",
      level: "THPT",
      school: "Phổ Thông Năng Khiếu, ĐHQG-HCM",
      desc: "Đưa ra quyết định cuối cùng về sản phẩm, tầm nhìn, hệ thống vận hành và định vị chiến lược phát triển của The Pencily qua các thế hệ.",
      badge: "Vision & Strategy",
      email: "hhuuyynnhhccoonnggtthhaannhh@gmail.com",
      phone: "0909945423",
      facebook: {
        label: "Cong Thanh",
        url: "https://www.facebook.com/UncleRoThanh/",
      },
      discord: "hcongthanh",
      image: "/founder.png",
      initials: "CT",
    },
    {
      role: "Vice Operational President",
      name: "Hồ Bảo Ngân",
      title: "Phó Chủ tịch Vận hành & Kỷ luật",
      level: "THPT",
      school: "Phổ Thông Năng Khiếu, ĐHQG-HCM",
      desc: "Quản trị tiến độ thực thi, kỷ luật nhân sự và quy trình tổ chức lớp; làm chủ hệ thống dữ liệu Keep Track, Master Sheet và Runsheet điều phối.",
      badge: "Operations & Quality",
      email: "hobaongan1707@gmail.com",
      phone: "0777170711",
      facebook: {
        label: "Bảo Ngân",
        url: "https://www.facebook.com/bao.ngan.981769/",
      },
      discord: "selene_1711",
      image: "/bao-ngan.jpg",
      initials: "BN",
    },
    {
      role: "Vice Community President",
      name: "Nguyễn Dương Thuỷ Trâm",
      title: "Phó Chủ tịch Phụ trách Cộng đồng",
      level: "Đại học",
      school: "Dong A University",
      desc: "Quản lý và định hướng trải nghiệm cho cộng đồng Tutor - Học sinh; kiến tạo văn hóa gắn kết, đa dạng và bảo vệ an toàn tâm lý học đường.",
      badge: "Community & Culture",
      email: "ngdttram07@gmail.com",
      phone: "0388272007",
      facebook: {
        label: "Thủy Trâm",
        url: "https://www.facebook.com/share/18F3kZ2Vv7/?mibextid=wwXIfr",
      },
      image: "/thuy-tram.png",
      initials: "TT",
    },
    {
      role: "Advisor",
      name: "Dương Quang Minh Khoa",
      title: "Cố Vấn & Đồng Sáng Lập",
      level: "THPT",
      school: "Phổ Thông Năng Khiếu, ĐHQG-HCM",
      desc: "Đồng hành định hình chiến lược dài hạn, tiêu chuẩn kiểm định học thuật và cố vấn định hướng phát triển toàn diện của The Pencily.",
      badge: "Advisory",
      discord: "god_daren",
      image: "/co-founder.png",
      initials: "MK",
    },
  ];

  const departments = [
    {
      code: "ACA",
      name: "Academic & Quality",
      vn: "Ban Học thuật & Kiểm duyệt",
      icon: BookCheck,
      duties: "Thẩm định giáo trình, dự giờ thử nghiệm giảng dạy, đánh giá tài liệu và giám sát chất lượng buổi học.",
      color: "border-amber-400/40 bg-amber-500/5 text-amber-700",
    },
    {
      code: "HR-ADLOGS",
      name: "Human Resources & Logistics",
      vn: "Ban Nhân sự & Hậu cần Số",
      icon: Shield,
      duties: "Quản trị tiến độ công việc, văn hóa tổ chức, lưu trữ văn bản, chuẩn hóa pháp lý và quản lý cấp chứng nhận Tutor Certificate.",
      color: "border-blue-400/40 bg-blue-500/5 text-blue-700",
    },
    {
      code: "DISCORD",
      name: "Discord Community",
      vn: "Ban Quản trị Máy chủ",
      icon: Users,
      duties: "Điều phối server Discord, thiết lập quyền hạn lớp học, trực giám sát trật tự, duy trì nhịp tương tác và tổ chức hoạt động nội bộ.",
      color: "border-indigo-400/40 bg-indigo-500/5 text-indigo-700",
    },
    {
      code: "TECH",
      name: "Technical & Platform",
      vn: "Ban Công nghệ & Nền tảng",
      icon: Terminal,
      duties: "Phát triển và vận hành website The Pencily, tích hợp hệ thống form, webhook thông báo tự động và quản lý kho tài liệu số.",
      color: "border-emerald-400/40 bg-emerald-500/5 text-emerald-700",
    },
    {
      code: "PR & MEDIA",
      name: "Communications & Design",
      vn: "Ban Truyền thông & Thiết kế",
      icon: Megaphone,
      duties: "Quản lý Fanpage Facebook, xây dựng content calendar, sáng tạo bộ nhận diện thương hiệu, ấn phẩm truyền thông và dựng video lưu trữ bài học.",
      color: "border-rose-400/40 bg-rose-500/5 text-rose-700",
    },
    {
      code: "ER",
      name: "External Relations & Partners",
      vn: "Ban Đối ngoại & Hợp tác",
      icon: Handshake,
      duties: "Mở rộng mạng lưới đối tác trường THPT, câu lạc bộ học thuật liên trường, tìm kiếm nguồn bảo trợ và kết nối diễn giả khách mời.",
      color: "border-purple-400/40 bg-purple-500/5 text-purple-700",
    },
  ];

  return (
    <section id="team" className="py-16 sm:py-24 bg-[#FFF9EF] border-b border-[#0F2747]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F2747] text-[#FFF9EF] text-xs font-bold uppercase tracking-wider mb-3">
            <Users className="w-3.5 h-3.5 text-[#FFC83D]" />
            <span>Bộ Máy Tổ Chức</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] font-heading tracking-tight">
            Ban Điều Hành & Các Ban Chuyên Môn
          </h2>
          <p className="mt-4 text-base text-[#4B5563]">
            Cơ cấu tổ chức chuyên nghiệp, phân công nhiệm vụ minh bạch giữa Ban Điều hành, 6 Ban Chuyên môn cùng Mạng lưới Tutor và Executive Members.
          </p>
        </div>

        {/* 1. Ban Điều Hành / Board of Directors */}
        <div className="mb-14">
          <h3 className="text-2xl font-poppins font-black text-[#0F2747] text-center mb-8">
            Board of Directors
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-3">
            {boardOfDirectors.map((member, idx) => {
              const tiltClass =
                idx === 0
                  ? "-rotate-1.5"
                  : idx === 1
                    ? "rotate-1"
                    : idx === 2
                      ? "-rotate-1"
                      : "rotate-1.5";
              return (
                <div
                  key={member.role}
                  className={`group relative bg-white rounded-xl border border-stone-200/90 p-3.5 pb-4 shadow-[0_10px_28px_-12px_rgba(15,39,71,0.18)] hover:rotate-0 hover:-translate-y-1.5 hover:shadow-[0_18px_36px_-14px_rgba(15,39,71,0.24)] transition-all duration-300 flex flex-col justify-between ${tiltClass}`}
                >
                  {/* Signature Stationery Accents (Crown / Masking Tape / Editorial Sparks) */}
                  {idx === 0 && (
                    <svg
                      viewBox="0 0 36 26"
                      fill="none"
                      aria-hidden="true"
                      className="w-8 h-6 -rotate-12 absolute -top-3.5 -left-2.5 drop-shadow-xs pointer-events-none"
                    >
                      <path
                        d="M3 21 L5 7 L13 14 L18 4 L23 14 L31 7 L33 21 Z"
                        fill="#FDE68A"
                        stroke="#F59E0B"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {idx === 1 && (
                    <span
                      aria-hidden="true"
                      className="w-14 h-5 bg-[#FCD34D]/85 rounded-[2px] shadow-2xs -rotate-2 absolute -top-2.5 left-1/2 -translate-x-1/2 pointer-events-none"
                    />
                  )}
                  {idx === 2 && (
                    <span
                      aria-hidden="true"
                      className="w-14 h-5 bg-[#93B4E8]/85 rounded-[2px] shadow-2xs rotate-2 absolute -top-2.5 left-1/2 -translate-x-1/2 pointer-events-none"
                    />
                  )}
                  {idx === 3 && (
                    <svg
                      viewBox="0 0 28 28"
                      fill="none"
                      aria-hidden="true"
                      className="w-7 h-7 absolute -top-3 -right-2.5 pointer-events-none"
                    >
                      <path
                        d="M14 2 L16.5 11.5 L26 14 L16.5 16.5 L14 26 L11.5 16.5 L2 14 L11.5 11.5 Z"
                        fill="#F7C644"
                        stroke="#0F2747"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}

                  <div>
                    {/* Polaroid Square Photo */}
                    <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#FAF7F2] border border-stone-200 mb-3.5">
                      {member.image ? (
                        <Image
                          src={member.image}
                          alt={`${member.name} - ${member.role}`}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 240px"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#0F2747] text-[#FFC83D] font-black text-2xl flex items-center justify-center">
                          {member.initials}
                        </div>
                      )}
                    </div>

                    {/* Polaroid Caption */}
                    <div className="px-1 space-y-1">
                      <h4 className="font-editorial italic font-bold text-lg text-[#0F2747] leading-snug">
                        {member.name}
                      </h4>
                      <p className="text-xs font-semibold text-[#384A61] leading-snug">
                        {member.title}
                      </p>
                      <p className="text-[11px] text-[#64748B] leading-snug">
                        {member.school}
                      </p>
                    </div>
                  </div>

                  {/* Compact Contact Pills */}
                  <div className="mt-3 pt-2.5 border-t border-stone-100 flex flex-wrap gap-1.5 text-[11px] px-1">
                    {member.facebook && (
                      <a
                        href={member.facebook.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-[#1877F2] border border-blue-200/80 transition font-medium"
                      >
                        <FacebookLogo className="w-3 h-3" />
                        <span>{member.facebook.label}</span>
                      </a>
                    )}

                    {member.discord && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5865F2]/10 text-[#5865F2] border border-[#5865F2]/25 font-medium">
                        <DiscordLogo className="w-3 h-3" />
                        <span>@{member.discord}</span>
                      </span>
                    )}

                    {member.email && (
                      <a
                        href={`mailto:${member.email}`}
                        title={member.email}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-50 hover:bg-stone-100 text-[#0F2747] border border-stone-200 transition font-medium"
                      >
                        <Mail className="w-3 h-3 text-[#4F7ECB]" />
                        <span>Email</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Sáu Ban Chuyên Môn */}
        <div>
          <div className="text-xs font-extrabold uppercase tracking-widest text-[#6B7280] mb-4 text-center">
            6 Ban Chuyên Môn Nòng Cốt (Core Team Departments)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {departments.map((dept) => {
              const Icon = dept.icon;
              return (
                <div
                  key={dept.code}
                  className={`bg-white rounded-2xl border-2 p-6 transition-all hover:shadow-md flex flex-col justify-between ${dept.color}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-white/80 border border-current">
                        {dept.code}
                      </span>
                      <Icon className="w-5 h-5" />
                    </div>

                    <h4 className="text-lg font-extrabold text-[#0F2747] font-heading mb-0.5">
                      {dept.name}
                    </h4>
                    <div className="text-xs font-semibold text-[#6B7280] mb-3">
                      {dept.vn}
                    </div>

                    <p className="text-xs text-[#4B5563] leading-relaxed">
                      {dept.duties}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#0F2747]/10 flex items-center justify-between text-[11px] font-bold text-[#0F2747]">
                    <span>Head & Vice Head</span>
                    <span>Tuyển theo nhiệm kỳ</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
