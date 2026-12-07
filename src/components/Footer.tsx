"use client";

import React from "react";
import Link from "next/link";
import { Logo } from "./Logo";
import { usePencily } from "@/context/PencilyContext";

export function Footer() {
  const { language } = usePencily();
  const isVi = language === "vi";

  return (
    <footer className="bg-[#FAF7EE] dark:bg-[#0B1320] border-t border-[#0F2747]/10 dark:border-white/10 text-[#0F2747] dark:text-[#F4F1EA]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#0F2747]/10 dark:border-white/10">
          <div className="md:col-span-5 space-y-3">
            <Link href="/" className="inline-block">
              <Logo variant="nav" size="sm" />
            </Link>
            <p className="text-sm text-[#384A61] dark:text-[#CBD5E1] leading-relaxed max-w-sm">
              {isVi
                ? "Cộng đồng học tập đồng đẳng Digital SAT & IELTS 100% phi lợi nhuận do học sinh THPT khởi xướng và vận hành."
                : "A 100% non-profit Digital SAT & IELTS peer-learning community founded and run by high school students."}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[#0F2747] dark:text-[#F4F1EA]">
              {isVi ? "Không gian học tập" : "Learning Spaces"}
            </h4>
            <ul className="space-y-2 text-sm text-[#384A61] dark:text-[#CBD5E1]">
              <li>
                <Link href="/dashboard?tab=classes" className="hover:text-[#4F7ECB] dark:hover:text-[#F7C644] transition-colors">
                  {isVi ? "Phòng học SAT & IELTS" : "SAT & IELTS Study Rooms"}
                </Link>
              </li>
              <li>
                <Link href="/sat" className="hover:text-[#4F7ECB] dark:hover:text-[#F7C644] transition-colors">
                  Digital SAT Studio
                </Link>
              </li>
              <li>
                <Link href="/dashboard?tab=calendar" className="hover:text-[#4F7ECB] dark:hover:text-[#F7C644] transition-colors">
                  {isVi ? "Lịch học tuần" : "Weekly Schedule"}
                </Link>
              </li>
              <li>
                <Link href="/dashboard?tab=become-tutor" className="hover:text-[#4F7ECB] dark:hover:text-[#F7C644] transition-colors">
                  {isVi ? "Trở thành Peer Tutor" : "Become a Peer Tutor"}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wide text-[#0F2747] dark:text-[#F4F1EA]">
              {isVi ? "Thông tin & Liên hệ" : "Info & Contact"}
            </h4>
            <ul className="space-y-2 text-sm text-[#384A61] dark:text-[#CBD5E1]">
              <li>
                <a
                  href="mailto:contact@thepencily.com"
                  className="hover:text-[#4F7ECB] dark:hover:text-[#F7C644] transition-colors"
                >
                  contact@thepencily.com
                </a>
              </li>
              <li>
                <Link href="/brand" className="hover:text-[#4F7ECB] dark:hover:text-[#F7C644] transition-colors">
                  {isVi ? "Design Asset Sheet" : "Design Asset Sheet"}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#4F7ECB] dark:hover:text-[#F7C644] transition-colors">
                  {isVi ? "Chính sách bảo mật" : "Privacy Policy"}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#4F7ECB] dark:hover:text-[#F7C644] transition-colors">
                  {isVi ? "Điều khoản & Quy chuẩn cộng đồng" : "Terms & Community Charter"}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5A6C82] dark:text-[#94A3B8]">
          <span>© {new Date().getFullYear()} The Pencily.</span>
          <span>
            {isVi
              ? "Digital SAT & IELTS · Học tập đồng đẳng 100% phi lợi nhuận"
              : "Digital SAT & IELTS · 100% non-profit peer learning"}
          </span>
        </div>
      </div>
    </footer>
  );
}
