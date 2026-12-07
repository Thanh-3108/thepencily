"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DashboardSidebar,
  DashboardTab,
} from "@/components/DashboardSidebar";
import { SchoolhouseDashboard } from "@/components/SchoolhouseDashboard";
import {
  TutorApplicationModal,
  RequestClassModal,
  EditProfileModal,
} from "@/components/Modals";
import { TutorClassStudioDrawer } from "@/components/TutorClassStudioDrawer";
import { ClassVideoLibrary } from "@/components/ClassVideoLibrary";
import { DashboardLeaderboard } from "@/components/DashboardLeaderboard";
import { DashboardShop } from "@/components/DashboardShop";
import { PPExchangeShopModal } from "@/components/PPExchangeShopModal";
import { OnboardingTourModal } from "@/components/OnboardingTourModal";
import { DashboardSettings } from "@/components/DashboardSettings";
import { TutorWorkspace } from "./TutorWorkspace";
import { AcademicWorkspace } from "./AcademicWorkspace";
import {
  ReferFriendModal,
  ReportBugModal,
  HelpCenterModal,
  SafetyReportModal,
} from "@/components/SupportModals";
import {
  Menu,
  Award,
  Download,
  Edit3,
  Gift,
  ChevronDown,
  X,
  CheckCircle2,
  Clock,
  ExternalLink,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { api } from "@/lib/api";
import { SchoolhouseHeaderMenu } from "./SchoolhouseHeaderMenu";
import { downloadPencilyCertificatePdf } from "@/lib/certificatePdf";

const VALID_TABS: DashboardTab[] = [
  "calendar",
  "videos",
  "leaderboard",
  "shop",
  "become-tutor",
  "tutor-hub",
  "academic",
  "profile",
  "settings",
];

function normalizeTab(raw: string | null, fallback: DashboardTab): DashboardTab {
  if (!raw) return fallback;
  if (raw === "resources") return "videos";
  if (raw === "tutor") return "become-tutor";
  if (raw === "schedule" || raw === "classes") return "calendar";
  if ((VALID_TABS as string[]).includes(raw)) return raw as DashboardTab;
  return fallback;
}

export function DashboardContent({ defaultTab = "calendar" }: { defaultTab?: DashboardTab }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawQueryTab = searchParams.get("tab");
  const resolvedQueryTab = normalizeTab(rawQueryTab, defaultTab);

  const {
    user,
    backendAuthenticated,
    authChecked,
    canHostClasses,
    isAdminUser,
    apiNotice,
    clearNotice,
    updateUser,
    addClass,
    deleteClass,
    registerClass,
    cancelClassRegistration,
    isRegistered,
    classes,
    registeredClassIds,
    requestClass,
    language,
    preferences,
    updatePreferences,
  } = usePencily();

  const isVi = language === "vi";

  const [activeTab, setActiveTab] = useState<DashboardTab>(resolvedQueryTab);
  const isCollapsed = preferences.sidebarCollapsed;
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Modals & Popovers
  const [isRequestClassOpen, setIsRequestClassOpen] = useState(false);
  const [isCreateClassOpen, setIsCreateClassOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isPointsMenuOpen, setIsPointsMenuOpen] = useState(false);
  const [isExchangeShopOpen, setIsExchangeShopOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isReferModalOpen, setIsReferModalOpen] = useState(false);
  const [isBugModalOpen, setIsBugModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isSafetyModalOpen, setIsSafetyModalOpen] = useState(false);
  const [isApplyTutorOpen, setIsApplyTutorOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pointsMenuRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (pointsMenuRef.current && !pointsMenuRef.current.contains(e.target as Node)) {
        setIsPointsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!backendAuthenticated || !preferences.emailReminders || registeredClassIds.length === 0) {
      return;
    }

    const checkUpcomingReminders = () => {
      const now = Date.now();
      const hasDueSoon = classes.some((cls) => {
        if (!registeredClassIds.includes(cls.id)) return false;
        const startMs = Date.parse(cls.schedule || "");
        if (!Number.isFinite(startMs)) return false;
        const diff = startMs - now;
        return diff >= -2 * 60_000 && diff <= 20 * 60_000;
      });
      if (!hasDueSoon) return;

      void api<{ sentCount: number; sentTitles: string[] }>("/api/reminders", {
        method: "POST",
        body: JSON.stringify({ mode: "check_upcoming" }),
      })
        .then((res) => {
          if (res.sentCount > 0) {
            showToast(
              isVi
                ? `Đã gửi email nhắc lịch học (${res.sentTitles[0] || ""}) từ thepencily@gmail.com.`
                : `Reminder email sent (${res.sentTitles[0] || ""}) from thepencily@gmail.com.`
            );
          }
        })
        .catch(() => {
          // Silent background check if SMTP is not yet configured
        });
    };

    checkUpcomingReminders();
    const timer = window.setInterval(checkUpcomingReminders, 5 * 60_000);
    return () => window.clearInterval(timer);
  }, [backendAuthenticated, preferences.emailReminders, registeredClassIds, classes, isVi]);

  const handleSelectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState(null, "", url.toString());
    }
  };

  useEffect(() => {
    if (authChecked && !backendAuthenticated) {
      const targetTab = normalizeTab(rawQueryTab, defaultTab);
      const redirectPath =
        targetTab === "calendar"
          ? "/dashboard"
          : `/dashboard?tab=${encodeURIComponent(targetTab)}`;
      router.replace(`/signin?redirect=${encodeURIComponent(redirectPath)}`);
    }
  }, [authChecked, backendAuthenticated, rawQueryTab, defaultTab, router]);

  useEffect(() => {
    if (rawQueryTab) {
      const next = normalizeTab(rawQueryTab, defaultTab);
      const restricted = !isAdminUser && (next === "videos" || next === "shop");
      if (restricted && !authChecked) return;
      const targetTab = restricted ? "calendar" : next;
      queueMicrotask(() => {
        setActiveTab((curr) => (curr === targetTab ? curr : targetTab));
      });
    } else if (authChecked && !isAdminUser && (activeTab === "videos" || activeTab === "shop")) {
      queueMicrotask(() => {
        setActiveTab("calendar");
      });
    }
  }, [rawQueryTab, defaultTab, authChecked, isAdminUser, activeTab]);

  const handleBooking = (classId: string, classTitle: string) => {
    if (!backendAuthenticated) {
      showToast(
        isVi
          ? "Vui lòng đăng nhập để giữ chỗ lớp học và tích lũy điểm PP."
          : "Please sign in to enroll and earn Pencily Points."
      );
      return;
    }

    if (isRegistered(classId)) {
      cancelClassRegistration(classId);
      showToast(isVi ? `Đã hủy đăng ký: ${classTitle}` : `Canceled booking: ${classTitle}`);
    } else {
      registerClass(classId);
      showToast(
        isVi
          ? `Đã giữ chỗ thành công (+10 PP): ${classTitle}`
          : `Seat reserved (+10 PP): ${classTitle}`
      );
    }
  };

  const canDeleteRoom = (tutorId?: string | null, tutorName?: string) => {
    if (!backendAuthenticated) return false;
    if (user.platformRole === "admin" || user.platformRole === "academic") return true;
    if (tutorId && user.id && tutorId === user.id) return true;
    if (tutorName && (tutorName === user.name || tutorName === user.realName)) return true;
    return false;
  };

  const tabHeadingMap: Record<DashboardTab, { vi: string; en: string }> = {
    calendar: { vi: "Lịch học tuần", en: "Weekly Schedule" },
    classes: { vi: "Phòng học trực tuyến", en: "Live Study Rooms" },
    videos: { vi: "Thư viện video", en: "Video Library" },
    leaderboard: { vi: "Bảng xếp hạng", en: "Leaderboard" },
    shop: { vi: "Cửa hàng PP", en: "PP Shop" },
    "become-tutor": { vi: "Đăng ký Peer Tutor", en: "Apply as Peer Tutor" },
    "tutor-hub": { vi: "Kênh Peer Tutor", en: "Tutor Studio" },
    academic: { vi: "Thẩm định Academic", en: "Academic Review" },
    profile: { vi: "Hồ sơ học tập", en: "Student Profile" },
    settings: { vi: "Cài đặt", en: "Settings" },
  };

  const displayName = user.realName || user.name || (isVi ? "Học viên Pencily" : "Pencily Student");
  const nameParts = displayName.split(/\s+/).filter(Boolean);
  const avatarInitials =
    (nameParts.length > 1
      ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`
      : nameParts[0]?.slice(0, 2) || "TP"
    ).toUpperCase();

  if (!authChecked || !backendAuthenticated) {
    return (
      <div
        aria-busy="true"
        className="min-h-screen bg-[#FAF7EE] dark:bg-[#0B1320] bg-stationery-grid flex flex-col items-center justify-center p-6 text-center text-[#0F2747] dark:text-[#F4F1EA]"
      >
        <div className="space-y-3">
          <div className="mx-auto w-9 h-9 rounded-full border-2 border-[#0F2747]/15 dark:border-white/15 border-t-[#0F2747] dark:border-t-[#FFC83D] animate-spin" />
          <p className="text-sm font-medium text-[#5A6C82] dark:text-[#94A3B8]">
            {isVi ? "Đang chuyển đến trang đăng nhập Google..." : "Redirecting to Google Sign-In..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FAF7EE] dark:bg-[#0B1320] text-[#0F2747] dark:text-[#F4F1EA] transition-colors">
      <DashboardSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isCollapsed={isCollapsed}
        onToggleCollapse={() =>
          updatePreferences({ sidebarCollapsed: !isCollapsed })
        }
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#FAF7EE]/92 dark:bg-[#0B1320]/92 backdrop-blur-md border-b border-[#0F2747]/10 dark:border-[#24344D] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1.5 rounded-lg text-[#0F2747] dark:text-[#F4F1EA] hover:bg-[#FFF3D1]/70 dark:hover:bg-[#162338] cursor-pointer"
              aria-label={isVi ? "Mở menu điều hướng" : "Open sidebar"}
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#0F2747] dark:text-[#F4F1EA] truncate">
              {isVi ? tabHeadingMap[activeTab].vi : tabHeadingMap[activeTab].en}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Single Clean PP Balance Trigger */}
            <div ref={pointsMenuRef} className="relative" id="tour-points-pill">
              <button
                type="button"
                onClick={() => setIsPointsMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF9EF] dark:bg-[#132036] hover:bg-[#FFF3D1] dark:hover:bg-[#1B2B45] border border-[#0F2747]/12 dark:border-[#24344D] text-xs font-semibold text-[#0F2747] dark:text-[#F4F1EA] transition-colors cursor-pointer"
                aria-expanded={isPointsMenuOpen}
              >
                <span className="font-mono tabular-nums text-[#0F2747] dark:text-[#F4F1EA]">{user.points}</span>
                <span className="text-[#B45309] dark:text-[#FFC83D] font-bold">PP</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5A6C82] dark:text-[#94A3B8]" />
              </button>

              {isPointsMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-[#121F33] border border-[#E6E1D6] dark:border-[#24344D] shadow-xl p-4 space-y-3.5 z-50 animate-fadeIn">
                  <div className="flex items-baseline justify-between pb-3 border-b border-[#EFECE4] dark:border-[#24344D]">
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {isVi ? "Số dư hiện tại" : "Current balance"}
                      </p>
                      <p className="font-mono text-2xl font-semibold text-[#0F2747] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                        {user.points} <span className="text-sm text-[#B45309] dark:text-[#FFC83D]">PP</span>
                      </p>
                    </div>
                    <Gift className="w-5 h-5 text-[#B45309] dark:text-[#FFC83D]" />
                  </div>

                  <div className="space-y-1.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                    <div className="flex justify-between">
                      <span>{isVi ? "Tham dự 1 buổi học" : "Attend a session"}</span>
                      <span className="font-mono font-semibold text-[#15803D] dark:text-[#4ADE80]">+10 PP</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isVi ? "Đề xuất chủ đề mới" : "Request a topic"}</span>
                      <span className="font-mono font-semibold text-[#15803D] dark:text-[#4ADE80]">+5 PP</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isVi ? "Đứng lớp Peer Tutor" : "Host as Peer Tutor"}</span>
                      <span className="font-mono font-semibold text-[#15803D] dark:text-[#4ADE80]">+30 PP</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPointsMenuOpen(false);
                      handleSelectTab(isAdminUser ? "shop" : "profile");
                    }}
                    className="w-full py-2 rounded-xl bg-[#0F2747] dark:bg-[#FFC83D] hover:bg-[#1B3A63] dark:hover:bg-[#FFD363] text-white dark:text-[#0F2747] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {isAdminUser
                      ? isVi
                        ? "Mở Cửa hàng đổi đặc quyền"
                        : "Open PP Rewards Shop"
                      : isVi
                      ? "Xem hồ sơ & huy hiệu"
                      : "View Profile & Badges"}
                  </button>
                </div>
              )}
            </div>

            <SchoolhouseHeaderMenu
              onOpenTour={() => setIsTourOpen(true)}
              onOpenReferModal={() => setIsReferModalOpen(true)}
              onOpenBugModal={() => setIsBugModalOpen(true)}
              onOpenHelpModal={() => setIsHelpModalOpen(true)}
              onOpenSafetyModal={() => setIsSafetyModalOpen(true)}
            />
          </div>
        </header>

        {/* Main Workspace Container */}
        <main id="tour-workspace" className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="max-w-6xl mx-auto space-y-5">
            {/* Inline Feedback Toasts & API Notice */}
            {toastMessage && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#121F33] border border-[#D5CEC0] dark:border-[#24344D] shadow-xs text-sm text-[#0F2747] dark:text-[#F4F1EA] animate-fadeIn"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                  <span>{toastMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setToastMessage(null)}
                  className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] cursor-pointer"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {apiNotice && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FEF9EC] dark:bg-[#2B2210] border border-[#F3DC9B] dark:border-[#6B4F12] text-xs sm:text-sm text-[#78350F] dark:text-[#FCD34D]"
              >
                <span>{apiNotice}</span>
                <button
                  type="button"
                  onClick={clearNotice}
                  className="text-[#92400E] dark:text-[#FBBF24] hover:text-[#451A03] dark:hover:text-white cursor-pointer shrink-0"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB: CALENDAR (Lịch học tuần & chọn tiết học hợp nhất) */}
            {/* ============================================================ */}
            {activeTab === "calendar" && (
              <SchoolhouseDashboard
                onOpenCreateClass={canHostClasses ? () => setIsCreateClassOpen(true) : undefined}
                onOpenRequestClass={() => setIsRequestClassOpen(true)}
                onToggleBooking={handleBooking}
                canDeleteClass={canDeleteRoom}
                onDeleteClass={async (id) => {
                  await deleteClass(id);
                  showToast(isVi ? "Đã xóa tiết học." : "Session deleted.");
                }}
              />
            )}

            {/* ============================================================ */}
            {/* TAB: TUTOR HUB (Kênh Peer Tutor) */}
            {/* ============================================================ */}
            {activeTab === "tutor-hub" && (
              <TutorWorkspace
                onOpenClassStudio={canHostClasses ? () => setIsCreateClassOpen(true) : undefined}
              />
            )}

            {/* ============================================================ */}
            {/* TAB: PROFILE (Single Consolidated Identity + Credentials) */}
            {/* ============================================================ */}
            {activeTab === "profile" && (
              <div className="space-y-6 animate-fadeIn">
                <div className="rounded-2xl bg-white dark:bg-[#121F33] border border-[#E6E1D6] dark:border-[#24344D] p-6 sm:p-8 space-y-6">
                  {/* Single Unified Header (No duplicate banner + identity card, single Edit button) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-[#EFECE4] dark:border-[#24344D]">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 h-16 rounded-2xl bg-[#0F2747] dark:bg-[#FFC83D] text-[#FFC83D] dark:text-[#0F2747] font-editorial font-semibold text-2xl flex items-center justify-center shrink-0">
                        {avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-editorial text-2xl font-semibold text-[#0F2747] dark:text-[#F4F1EA] truncate">
                          {displayName}
                        </h2>
                        <p className="text-sm text-[#475569] dark:text-[#94A3B8] mt-0.5 truncate">
                          {user.role} · {user.school} · {user.grade}
                        </p>
                        {(user.discord || (user.handle && user.handle !== "@pencily_student")) && (
                          <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] mt-1">
                            {user.discord || user.handle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsEditProfileOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#162338] hover:bg-[#FAF8F4] dark:hover:bg-[#1E2E47] border border-[#E6E1D6] dark:border-[#2B3D59] hover:border-[#C9C1B0] text-xs sm:text-sm font-medium text-[#0F2747] dark:text-[#F4F1EA] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" />
                        <span>{isVi ? "Chỉnh sửa hồ sơ" : "Edit Profile"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void downloadPencilyCertificatePdf(
                            user,
                            language as "vi" | "en"
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2747] dark:bg-[#FFC83D] hover:bg-[#1B3A63] dark:hover:bg-[#FFD363] text-white dark:text-[#0F2747] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-[#FFC83D] dark:text-[#0F2747]" />
                        <span>{isVi ? "Tải chứng nhận PDF" : "Download PDF"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Clean Tabular Stats Row */}
                  <div className="grid grid-cols-3 gap-4 sm:gap-6">
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Pencily Points</p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F2747] dark:text-[#F4F1EA] tabular-nums mt-1">
                        {user.points}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {isVi ? "Phút học tích lũy" : "Study minutes"}
                      </p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F2747] dark:text-[#F4F1EA] tabular-nums mt-1">
                        {user.learningMinutes}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {isVi ? "Buổi đã tham gia" : "Sessions attended"}
                      </p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F2747] dark:text-[#F4F1EA] tabular-nums mt-1">
                        {user.sessionsAttended}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Badges & Achievements */}
                <div className="rounded-2xl bg-white dark:bg-[#121F33] border border-[#E6E1D6] dark:border-[#24344D] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                      {isVi ? "Huy hiệu & Ghi nhận" : "Badges & Recognition"}
                    </h3>
                    <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {user.badges.length}
                    </span>
                  </div>

                  {user.badges.length === 0 ? (
                    <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                      {isVi
                        ? "Tham gia buổi học đầu tiên hoặc hoàn tất hồ sơ để mở khóa huy hiệu cộng đồng."
                        : "Attend your first session or complete onboarding to unlock community badges."}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {user.badges.map((b, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#162338] border border-[#E6E1D6] dark:border-[#24344D] flex items-center gap-2.5 text-sm font-medium text-[#0F2747] dark:text-[#F4F1EA]"
                        >
                          <Award className="w-4 h-4 text-[#B45309] dark:text-[#FFC83D] shrink-0" />
                          <span className="truncate">{b.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB: BECOME TUTOR (Clean 2-Column Application View) */}
            {/* ============================================================ */}
            {activeTab === "become-tutor" && (
              <div className="space-y-6 animate-fadeIn">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                      {isVi ? "Đăng ký trở thành Peer Tutor" : "Become a Peer Tutor"}
                    </h2>
                    <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
                      {isVi
                        ? "Đơn ứng tuyển trực tuyến dành cho học sinh THPT yêu thích chia sẻ kiến thức."
                        : "Application form for high school students excited to teach peers."}
                    </p>
                  </div>

                  <a
                    href="https://forms.gle/y7143v1g2qCMjPZU8"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#162338] hover:bg-[#FAF8F4] dark:hover:bg-[#1E2E47] text-[#0F2747] dark:text-[#F4F1EA] border border-[#E6E1D6] dark:border-[#24344D] hover:border-[#C9C1B0] text-xs sm:text-sm font-medium transition-colors shrink-0 self-start sm:self-auto"
                  >
                    <span>{isVi ? "Mở biểu mẫu ở tab mới" : "Open in Google Forms"}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />
                  </a>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 xl:col-span-8 bg-white dark:bg-[#121F33] rounded-2xl border border-[#E6E1D6] dark:border-[#24344D] overflow-hidden">
                    <div className="px-4 py-3 bg-[#FCFBF8] dark:bg-[#162338] border-b border-[#EFECE4] dark:border-[#24344D] flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                      <span>
                        {isVi ? "Biểu mẫu đăng ký trực tuyến" : "Online Application Form"}
                      </span>
                      <span className="font-mono text-[#94A3B8] dark:text-[#64748B]">Google Forms</span>
                    </div>
                    <iframe
                      src="https://docs.google.com/forms/d/e/1FAIpQLSfNSYz6QjgEi_C_yx2TAFdtYkus8_ncFT-SKnk_-4IargrFTg/viewform?embedded=true"
                      width="100%"
                      height="900"
                      className="w-full min-h-[860px] border-0 bg-white"
                      title="Đơn đăng ký Peer Tutor The Pencily"
                    >
                      {isVi ? "Đang tải biểu mẫu..." : "Loading form..."}
                    </iframe>
                  </div>

                  <div className="lg:col-span-5 xl:col-span-4 space-y-4">
                    <div className="p-5 rounded-2xl bg-white dark:bg-[#121F33] border border-[#E6E1D6] dark:border-[#24344D] space-y-4">
                      <h3 className="text-sm font-semibold text-[#0F2747] dark:text-[#F4F1EA] flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#B45309] dark:text-[#FFC83D]" />
                        <span>{isVi ? "Quyền lợi Peer Tutor" : "Tutor Benefits"}</span>
                      </h3>
                      <div className="space-y-3 text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        <div>
                          <p className="font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                            {isVi ? "Chứng nhận giờ hoạt động Verified" : "Verified Service Certificate"}
                          </p>
                          <p className="mt-0.5">
                            {isVi
                              ? "Hồ sơ PDF tổng hợp số giờ đứng lớp cho học bổng và xét tuyển đại học."
                              : "Exportable PDF record documenting verified teaching hours."}
                          </p>
                        </div>
                        <div className="pt-3 border-t border-[#EFECE4] dark:border-[#24344D]">
                          <p className="font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                            {isVi ? "+30 PP cho mỗi giờ đứng lớp" : "+30 PP per teaching hour"}
                          </p>
                          <p className="mt-0.5">
                            {isVi
                              ? "Tích lũy Pencily Points để đổi tài liệu và đặc quyền cộng đồng."
                              : "Earn PP to unlock curated study vaults and perks."}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-white dark:bg-[#121F33] border border-[#0F2747]/12 dark:border-[#24344D] space-y-4">
                      <h3 className="text-sm font-semibold text-[#0F2747] dark:text-[#F4F1EA] flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#4F7ECB] dark:text-[#7FA8EC]" />
                        <span>{isVi ? "Lộ trình 4 bước" : "4-Step Onboarding"}</span>
                      </h3>
                      <ol className="space-y-3 text-xs text-[#384A61] dark:text-[#CBD5E1]">
                        {[
                          {
                            vi: "Nộp đơn đăng ký trực tuyến",
                            en: "Submit the application form",
                          },
                          {
                            vi: "Ban Academic xem hồ sơ SAT / IELTS",
                            en: "Ban Academic reviews SAT / IELTS background",
                          },
                          {
                            vi: "Buổi tập giảng thử 15 phút",
                            en: "15-minute dry-run mock session",
                          },
                          {
                            vi: "Cấp quyền Tutor & mở lớp đầu tiên",
                            en: "Certification & hosting your first session",
                          },
                        ].map((s, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#FFC83D]/35 dark:bg-[#FFC83D]/20 text-[#0F2747] dark:text-[#FFC83D] tabular-nums">
                              0{i + 1}
                            </span>
                            <span className="text-[#334155] dark:text-[#CBD5E1] font-medium pt-0.5">
                              {isVi ? s.vi : s.en}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "academic" && <AcademicWorkspace />}

            {activeTab === "videos" && isAdminUser && (
              <ClassVideoLibrary
                onGoToProfile={() => handleSelectTab("profile")}
                onOpenExchangeShop={() => setIsExchangeShopOpen(true)}
                onGoToClasses={() => handleSelectTab("calendar")}
              />
            )}

            {activeTab === "leaderboard" && (
              <DashboardLeaderboard
                onGoToClasses={() => handleSelectTab("calendar")}
                onGoToVideos={isAdminUser ? () => handleSelectTab("videos") : undefined}
              />
            )}

            {activeTab === "shop" && isAdminUser && <DashboardShop onSelectTab={handleSelectTab} />}

            {activeTab === "settings" && (
              <DashboardSettings
                onOpenEditProfile={() => setIsEditProfileOpen(true)}
                onStartTour={() => setIsTourOpen(true)}
                onOpenReferModal={() => setIsReferModalOpen(true)}
              />
            )}
          </div>
        </main>
      </div>

      {/* Unified Modals */}
      {isAdminUser && (
        <PPExchangeShopModal
          isOpen={isExchangeShopOpen}
          onClose={() => setIsExchangeShopOpen(false)}
          onGoToVideos={() => handleSelectTab("videos")}
        />
      )}

      <TutorApplicationModal
        isOpen={isApplyTutorOpen}
        onClose={() => setIsApplyTutorOpen(false)}
      />

      <RequestClassModal
        isOpen={isRequestClassOpen}
        onClose={() => setIsRequestClassOpen(false)}
        onSubmitRequest={(data) => {
          requestClass(data);
          showToast(
            isVi
              ? "Đã gửi đề xuất chuyên đề (+5 PP) thành công!"
              : "Topic request submitted (+5 PP)!"
          );
        }}
      />

      {canHostClasses && (
        <TutorClassStudioDrawer
          isOpen={isCreateClassOpen}
          onClose={() => setIsCreateClassOpen(false)}
          tutorName={user.name}
          tutorSchool={user.school}
          onSubmitCreate={async (data) => {
            await addClass(data);
            showToast(
              isVi
                ? `Đã mở phòng "${data.title}" thành công!`
                : `Room "${data.title}" created successfully!`
            );
          }}
        />
      )}

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        initialData={{
          name: user.realName || user.name,
          school: user.school === "Chưa cập nhật" ? "" : user.school,
          grade: user.grade,
          discord:
            user.discord ||
            (user.handle && user.handle !== "@pencily_student" ? user.handle : ""),
        }}
        onSave={async (data) => {
          await updateUser({
            name: data.name,
            realName: data.name,
            school: data.school,
            grade: data.grade,
            discord: data.discord,
            handle: data.discord,
          });
          showToast(
            isVi ? "Đã cập nhật hồ sơ thành công!" : "Profile updated successfully!"
          );
        }}
      />

      <OnboardingTourModal
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        onEnsureCalendarVisible={() => {
          if (activeTab !== "calendar") {
            handleSelectTab("calendar");
          }
        }}
        onCompleteProfileSuccess={() => {
          showToast(
            isVi
              ? "Hoàn tất thiết lập hồ sơ! Bạn nhận được +20 PP."
              : "Onboarding complete! You earned +20 PP."
          );
        }}
      />

      <ReferFriendModal
        isOpen={isReferModalOpen}
        onClose={() => setIsReferModalOpen(false)}
      />

      <ReportBugModal
        isOpen={isBugModalOpen}
        onClose={() => setIsBugModalOpen(false)}
        onSubmitSuccess={() => {
          showToast(
            isVi
              ? "Đã ghi nhận báo cáo sự cố. Cảm ơn bạn!"
              : "Bug report recorded. Thank you!"
          );
        }}
      />

      <HelpCenterModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
      />

      <SafetyReportModal
        isOpen={isSafetyModalOpen}
        onClose={() => setIsSafetyModalOpen(false)}
      />
    </div>
  );
}