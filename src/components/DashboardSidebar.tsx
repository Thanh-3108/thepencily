"use client";

import React from "react";
import Link from "next/link";
import {
  Calendar,
  Video,
  Trophy,
  ShoppingBag,
  GraduationCap,
  ShieldCheck,
  User,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  FileSpreadsheet,
  UserPlus,
  ExternalLink,
} from "lucide-react";
import { Logo } from "./Logo";
import { usePencily } from "@/context/PencilyContext";
import { isReviewer } from "@/lib/platform";

export type DashboardTab =
  | "calendar"
  | "classes"
  | "videos"
  | "leaderboard"
  | "shop"
  | "become-tutor"
  | "tutor-hub"
  | "academic"
  | "profile"
  | "settings";

interface DashboardSidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function DashboardSidebar({
  activeTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
}: DashboardSidebarProps) {
  const { user, language, canHostClasses, isAdminUser } = usePencily();
  const isVi = language === "vi";
  const showAcademic = isReviewer(user.platformRole);

  const handleTabClick = (tab: DashboardTab) => {
    onSelectTab(tab);
    onCloseMobile?.();
  };

  const studyItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "calendar", label: isVi ? "Lịch học tuần" : "Schedule", icon: Calendar },
    ...(isAdminUser
      ? [{ id: "videos" as DashboardTab, label: isVi ? "Thư viện video" : "Video Library", icon: Video }]
      : []),
  ];

  const communityItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "leaderboard", label: isVi ? "Bảng xếp hạng" : "Leaderboard", icon: Trophy },
    ...(isAdminUser
      ? [{ id: "shop" as DashboardTab, label: isVi ? "Cửa hàng PP" : "PP Shop", icon: ShoppingBag }]
      : []),
    ...(canHostClasses
      ? [{ id: "tutor-hub" as DashboardTab, label: isVi ? "Kênh Peer Tutor" : "Tutor Studio", icon: GraduationCap }]
      : []),
    { id: "become-tutor", label: isVi ? "Đăng ký Tutor" : "Apply as Tutor", icon: UserPlus },
    ...(showAcademic
      ? [{ id: "academic" as DashboardTab, label: "Academic", icon: ShieldCheck }]
      : []),
  ];

  const accountItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "profile", label: isVi ? "Hồ sơ học tập" : "Profile", icon: User },
    { id: "settings", label: isVi ? "Cài đặt" : "Settings", icon: Settings },
  ];

  const renderGroup = (
    title: string,
    items: Array<{
      id: DashboardTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
    }>,
    extraNode?: React.ReactNode
  ) => (
    <div className="space-y-1">
      {!isCollapsed && (
        <div className="px-3 pt-2 pb-1 text-[11px] font-semibold text-[#94A3B8] dark:text-[#64748B]">
          {title}
        </div>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleTabClick(item.id)}
            title={isCollapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={`w-full flex items-center gap-3 rounded-xl transition-colors cursor-pointer ${
              isCollapsed ? "justify-center px-2 py-2.5" : "px-3 py-2.5 text-left"
            } ${
              active
                ? "bg-[#FFF3D1]/75 dark:bg-[#1E2E47] text-[#0F2747] dark:text-[#FFC83D] font-semibold border border-[#F7C644]/50 dark:border-[#FFC83D]/30"
                : "text-[#384A61] dark:text-[#CBD5E1] hover:bg-[#FAF7EE] dark:hover:bg-[#162338] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] font-medium border border-transparent"
            }`}
          >
            <Icon
              className={`w-[18px] h-[18px] shrink-0 ${
                active
                  ? "text-[#0F2747] dark:text-[#FFC83D]"
                  : "text-[#64748B] dark:text-[#94A3B8]"
              }`}
            />
            {!isCollapsed && (
              <span className="text-sm truncate">{item.label}</span>
            )}
          </button>
        );
      })}
      {extraNode}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FFFDF8] dark:bg-[#0F1A2C] border-r border-[#0F2747]/10 dark:border-[#24344D] select-none transition-colors">
      {/* Top Brand Header (Single link to Home, zero duplicate Home icon) */}
      <div
        className={`h-16 px-4 border-b border-[#0F2747]/10 dark:border-[#24344D] flex items-center shrink-0 ${
          isCollapsed ? "justify-center" : "justify-between gap-2"
        }`}
      >
        <Link
          href="/"
          className="flex items-center min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7ECB] rounded-lg"
          title={isVi ? "Về trang chủ The Pencily" : "Back to The Pencily Home"}
        >
          {isCollapsed ? (
            <span className="w-8 h-8 rounded-lg bg-[#0F2747] dark:bg-[#FFC83D] text-[#FFC83D] dark:text-[#0F2747] font-editorial font-bold text-base flex items-center justify-center">
              P
            </span>
          ) : (
            <Logo variant="nav" size="sm" />
          )}
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#FAF7EE] dark:hover:bg-[#162338] cursor-pointer"
            aria-label={isVi ? "Đóng menu" : "Close sidebar"}
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label={isVi ? "Điều hướng Dashboard" : "Dashboard Navigation"}
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {renderGroup(
          isVi ? "Học tập" : "Learning",
          studyItems,
          <Link
            href="/sat"
            onClick={() => onCloseMobile?.()}
            title={isCollapsed ? "Digital SAT Studio" : undefined}
            className={`w-full flex items-center gap-3 rounded-xl transition-colors text-[#384A61] dark:text-[#CBD5E1] hover:bg-[#FAF7EE] dark:hover:bg-[#162338] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] font-medium border border-transparent ${
              isCollapsed ? "justify-center px-2 py-2.5" : "px-3 py-2.5"
            }`}
          >
            <FileSpreadsheet className="w-[18px] h-[18px] shrink-0 text-[#4F7ECB] dark:text-[#7FA8EC]" />
            {!isCollapsed && (
              <span className="text-sm flex-1 truncate">Digital SAT</span>
            )}
            {!isCollapsed && (
              <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8] dark:text-[#64748B] shrink-0" />
            )}
          </Link>
        )}

        {renderGroup(isVi ? "Cộng đồng" : "Community", communityItems)}

        {renderGroup(isVi ? "Tài khoản" : "Account", accountItems)}
      </nav>

      {/* Warm Points / Encouragement Card (Matches Academic Atelier Concept) */}
      {!isCollapsed && (
        <div className="px-3 pb-2 shrink-0">
          <div className="rounded-xl bg-[#FCE8A6]/75 dark:bg-[#F7C644]/15 border border-[#0F2747]/12 dark:border-[#F7C644]/25 p-3 flex items-center gap-2.5">
            <img
              src="/assets/pencily/owl-eureka.png"
              alt=""
              aria-hidden="true"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5C5349] dark:text-[#CBD5E1]">
                {activeTab === "shop"
                  ? isVi
                    ? "Điểm hiện có"
                    : "Your Points"
                  : isVi
                  ? "Tiến độ học tập"
                  : "Keep Going"}
              </p>
              <p className="font-mono text-sm font-bold text-[#0F2747] dark:text-[#F7C644] tabular-nums truncate">
                {activeTab === "shop"
                  ? `${user.points.toLocaleString()} P`
                  : isVi
                  ? "Bạn đang làm tốt lắm!"
                  : "You're doing great!"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Collapse Toggle */}
      <div className="hidden lg:flex p-3 border-t border-[#0F2747]/10 dark:border-[#24344D] shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#5A6C82] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#FAF7EE] dark:hover:bg-[#162338] transition-colors cursor-pointer ${
            isCollapsed ? "justify-center" : ""
          }`}
          aria-label={
            isCollapsed
              ? isVi
                ? "Mở rộng thanh bên"
                : "Expand sidebar"
              : isVi
              ? "Thu gọn thanh bên"
              : "Collapse sidebar"
          }
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-4 h-4 shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4 shrink-0" />
              <span>{isVi ? "Thu gọn" : "Collapse"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        id="tour-sidebar"
        className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-200 ${
          isCollapsed ? "w-[72px]" : "w-60"
        }`}
      >
        {sidebarContent}
      </aside>

      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#0F2747]/40 dark:bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-68 max-w-[82vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
