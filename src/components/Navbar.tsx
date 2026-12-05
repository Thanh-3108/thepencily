"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight } from "lucide-react";
import { Logo } from "./Logo";
import { usePencily } from "@/context/PencilyContext";

export function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  const { language, setLanguage, user } = usePencily();
  const isVi = language === "vi";
  const isProfileCompleted = Boolean(user.hasCompletedProfile);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { href: "/#ve-pencily", label: isVi ? "Về Pencily" : "About" },
    { href: "/#chuong-trinh", label: isVi ? "Chương trình" : "Programs" },
    { href: "/sat", label: "Digital SAT" },
    { href: "/#doi-ngu", label: isVi ? "Đội ngũ" : "Team" },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        isScrolled
          ? "bg-[#FAF7EE]/95 backdrop-blur-md border-b border-[#0F2747]/10"
          : "bg-[#FAF7EE]/85 backdrop-blur-sm border-b border-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-17 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <Link
          href="/"
          className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7ECB] rounded-lg"
          aria-label="The Pencily Home"
        >
          <Logo variant="nav" size="sm" />
        </Link>

        {/* Zone 2: Primary Navigation Links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7"
        >
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors relative py-1 ${
                  isActive
                    ? "text-[#0F2747] font-semibold"
                    : "text-[#384A61] hover:text-[#4F7ECB]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch + Single Primary CTA */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <div
            className="inline-flex items-center text-xs font-medium text-[#64748B] select-none"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLanguage("vi")}
              className={`px-1.5 py-1 transition-colors cursor-pointer ${
                isVi ? "text-[#0F2747] font-semibold" : "hover:text-[#0F2747]"
              }`}
            >
              VI
            </button>
            <span className="text-[#CBD5E1]">/</span>
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`px-1.5 py-1 transition-colors cursor-pointer ${
                !isVi ? "text-[#0F2747] font-semibold" : "hover:text-[#0F2747]"
              }`}
            >
              EN
            </button>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4.5 py-2 rounded-full bg-[#0F2747] hover:bg-[#1B3A63] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-all hover:-translate-y-0.5 shadow-xs"
          >
            <span>
              {isProfileCompleted
                ? isVi
                  ? "Vào Dashboard"
                  : "Dashboard"
                : isVi
                ? "Bắt đầu học"
                : "Start Learning"}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FFC83D]" />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLanguage(isVi ? "en" : "vi")}
            className="px-2.5 py-1.5 text-xs font-semibold text-[#384A61] hover:text-[#0F2747] cursor-pointer"
          >
            {isVi ? "EN" : "VI"}
          </button>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-lg text-[#0F2747] hover:bg-[#F3EBD8] transition-colors cursor-pointer"
            aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-[#0F2747]/10 bg-[#FAF7EE] px-5 py-4 space-y-1 animate-fadeIn">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="block py-2.5 text-sm font-medium text-[#384A61] hover:text-[#0F2747]"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 mt-2 border-t border-[#0F2747]/10">
            <Link
              href="/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#F7C644] hover:bg-[#F2B924] text-[#0F2747] text-sm font-bold transition-colors"
            >
              <span>{isVi ? "Vào Dashboard" : "Open Dashboard"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
