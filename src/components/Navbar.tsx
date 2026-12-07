"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, Languages, Moon, Sun } from "lucide-react";
import { Logo } from "./Logo";
import { usePencily } from "@/context/PencilyContext";

export function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  const { language, setLanguage, theme, toggleTheme, user } = usePencily();
  const isVi = language === "vi";
  const isDark = theme === "dark";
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

  const themeToggleLabel = isDark
    ? isVi
      ? "Chuyển sang chế độ sáng"
      : "Switch to light mode"
    : isVi
    ? "Chuyển sang chế độ tối"
    : "Switch to dark mode";

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        isScrolled
          ? "bg-[#FAF7EE]/95 dark:bg-[#0B1320]/95 backdrop-blur-md border-b border-[#0F2747]/10 dark:border-white/10"
          : "bg-[#FAF7EE]/85 dark:bg-[#0B1320]/85 backdrop-blur-sm border-b border-transparent"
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
                    ? "text-[#0F2747] dark:text-[#F4F1EA] font-semibold"
                    : "text-[#384A61] dark:text-[#CBD5E1] hover:text-[#4F7ECB] dark:hover:text-[#F7C644]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Theme Switch + Language Switch + Single Primary CTA */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeToggleLabel}
            aria-pressed={isDark}
            title={themeToggleLabel}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#384A61] dark:text-[#CBD5E1] hover:text-[#0F2747] dark:hover:text-[#F7C644] hover:bg-[#FFF3D1]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-[#F7C644]" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setLanguage(isVi ? "en" : "vi")}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#384A61] dark:text-[#CBD5E1] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#FFF3D1]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title={isVi ? "Switch to English" : "Chuyển sang Tiếng Việt"}
          >
            <Languages className="w-3.5 h-3.5 text-[#5A6C82] dark:text-[#94A3B8]" />
            <span>{isVi ? "VI" : "EN"}</span>
          </button>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4.5 py-2 rounded-full bg-[#0F2747] dark:bg-[#F7C644] hover:bg-[#1B3A63] dark:hover:bg-[#F2B924] text-white dark:text-[#0B1320] text-sm font-semibold whitespace-nowrap shrink-0 transition-all hover:-translate-y-0.5 shadow-xs"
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
            <ArrowRight className="w-3.5 h-3.5 text-[#FFC83D] dark:text-[#0B1320]" />
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeToggleLabel}
            aria-pressed={isDark}
            title={themeToggleLabel}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#384A61] dark:text-[#CBD5E1] hover:text-[#0F2747] dark:hover:text-[#F7C644] hover:bg-[#FFF3D1]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-[#F7C644]" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setLanguage(isVi ? "en" : "vi")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#384A61] dark:text-[#CBD5E1] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#FFF3D1]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title={isVi ? "Switch to English" : "Chuyển sang Tiếng Việt"}
          >
            <Languages className="w-3.5 h-3.5 text-[#5A6C82] dark:text-[#94A3B8]" />
            <span>{isVi ? "VI" : "EN"}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-lg text-[#0F2747] dark:text-[#F4F1EA] hover:bg-[#F3EBD8] dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-[#0F2747]/10 dark:border-white/10 bg-[#FAF7EE] dark:bg-[#0B1320] px-5 py-4 space-y-1 animate-fadeIn">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="block py-2.5 text-sm font-medium text-[#384A61] dark:text-[#CBD5E1] hover:text-[#0F2747] dark:hover:text-[#F4F1EA]"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 mt-2 border-t border-[#0F2747]/10 dark:border-white/10">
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
