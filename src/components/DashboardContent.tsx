"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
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
  Search,
  Plus,
  Users,
  Clock,
  ExternalLink,
  Award,
  Download,
  Edit3,
  ThumbsUp,
  Trash2,
  Gift,
  ChevronDown,
  X,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { SchoolhouseHeaderMenu } from "./SchoolhouseHeaderMenu";
import { downloadPencilyCertificatePdf } from "@/lib/certificatePdf";
import { detectVoicePlatform, VOICE_PLATFORM_LABELS } from "@/lib/platform";

const VALID_TABS: DashboardTab[] = [
  "calendar",
  "classes",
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
  if (raw === "schedule") return "calendar";
  if ((VALID_TABS as string[]).includes(raw)) return raw as DashboardTab;
  return fallback;
}

const CLASS_CATEGORIES = [
  { id: "all", vi: "Tất cả", en: "All" },
  { id: "sat", vi: "Digital SAT", en: "Digital SAT" },
  { id: "ielts", vi: "IELTS", en: "IELTS" },
] as const;

export function DashboardContent({ defaultTab = "calendar" }: { defaultTab?: DashboardTab }) {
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
    classes,
    addClass,
    deleteClass,
    registerClass,
    cancelClassRegistration,
    isRegistered,
    classRequests,
    requestClass,
    voteClassRequest,
    language,
  } = usePencily();

  const isVi = language === "vi";

  const [activeTab, setActiveTab] = useState<DashboardTab>(resolvedQueryTab);
  const [isCollapsed, setIsCollapsed] = useState(false);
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

  // Classes tab search, filter & inline delete confirmation (zero window.confirm)
  const [classSearch, setClassSearch] = useState("");
  const [classCategory, setClassCategory] = useState<string>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [dismissedGuestNotice, setDismissedGuestNotice] = useState(false);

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

  const handleSelectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState(null, "", url.toString());
    }
  };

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

  const filteredClasses = classes.filter((cls) => {
    const matchesCat = classCategory === "all" || cls.category === classCategory;
    const q = classSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      cls.title.toLowerCase().includes(q) ||
      cls.tutorName.toLowerCase().includes(q) ||
      (cls.description || "").toLowerCase().includes(q) ||
      (cls.categoryLabel || "").toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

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

  return (
    <div className="min-h-screen flex bg-[#FAF7EE] text-[#0F2747]">
      <DashboardSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#FAF7EE]/92 backdrop-blur-md border-b border-[#0F2747]/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1.5 rounded-lg text-[#0F2747] hover:bg-[#FFF3D1]/70 cursor-pointer"
              aria-label={isVi ? "Mở menu điều hướng" : "Open sidebar"}
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#0F2747] truncate">
              {isVi ? tabHeadingMap[activeTab].vi : tabHeadingMap[activeTab].en}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Single Clean PP Balance Trigger */}
            <div ref={pointsMenuRef} className="relative" id="tour-points-pill">
              <button
                type="button"
                onClick={() => setIsPointsMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF9EF] hover:bg-[#FFF3D1] border border-[#0F2747]/12 text-xs font-semibold text-[#0F2747] transition-colors cursor-pointer"
                aria-expanded={isPointsMenuOpen}
              >
                <span className="font-mono tabular-nums text-[#0F2747]">{user.points}</span>
                <span className="text-[#B45309] font-bold">PP</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5A6C82]" />
              </button>

              {isPointsMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-[#E6E1D6] shadow-xl p-4 space-y-3.5 z-50 animate-fadeIn">
                  <div className="flex items-baseline justify-between pb-3 border-b border-[#EFECE4]">
                    <div>
                      <p className="text-xs text-[#64748B]">
                        {isVi ? "Số dư hiện tại" : "Current balance"}
                      </p>
                      <p className="font-mono text-2xl font-semibold text-[#0F2747] tabular-nums mt-0.5">
                        {user.points} <span className="text-sm text-[#B45309]">PP</span>
                      </p>
                    </div>
                    <Gift className="w-5 h-5 text-[#B45309]" />
                  </div>

                  <div className="space-y-1.5 text-xs text-[#475569]">
                    <div className="flex justify-between">
                      <span>{isVi ? "Tham dự 1 buổi học" : "Attend a session"}</span>
                      <span className="font-mono font-semibold text-[#15803D]">+10 PP</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isVi ? "Đề xuất chủ đề mới" : "Request a topic"}</span>
                      <span className="font-mono font-semibold text-[#15803D]">+5 PP</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isVi ? "Đứng lớp Peer Tutor" : "Host as Peer Tutor"}</span>
                      <span className="font-mono font-semibold text-[#15803D]">+30 PP</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPointsMenuOpen(false);
                      handleSelectTab(isAdminUser ? "shop" : "profile");
                    }}
                    className="w-full py-2 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold transition-colors cursor-pointer"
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
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white border border-[#D5CEC0] shadow-xs text-sm text-[#0F2747] animate-fadeIn"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                  <span>{toastMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setToastMessage(null)}
                  className="text-[#64748B] hover:text-[#0F2747] cursor-pointer"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {apiNotice && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FEF9EC] border border-[#F3DC9B] text-xs sm:text-sm text-[#78350F]"
              >
                <span>{apiNotice}</span>
                <button
                  type="button"
                  onClick={clearNotice}
                  className="text-[#92400E] hover:text-[#451A03] cursor-pointer shrink-0"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Quiet Dismissible Guest Mode Info (No duplicate Sign-In CTA; header already has Sign In) */}
            {!backendAuthenticated && !dismissedGuestNotice && activeTab !== "become-tutor" && (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white border border-[#E6E1D6] text-xs sm:text-sm text-[#475569]">
                <span>
                  {isVi
                    ? "Bạn đang xem ở chế độ khách — đăng nhập bằng nút ở góc trên để lưu lịch học, tích PP và xuất chứng nhận PDF."
                    : "Browsing in guest mode — sign in from the top bar to save bookings, earn PP, and export PDF certificates."}
                </span>
                <button
                  type="button"
                  onClick={() => setDismissedGuestNotice(true)}
                  className="text-[#94A3B8] hover:text-[#0F2747] p-1 rounded-lg transition-colors cursor-pointer shrink-0"
                  aria-label={isVi ? "Ẩn thông báo" : "Dismiss notice"}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB: CALENDAR (Lịch học tuần) */}
            {/* ============================================================ */}
            {activeTab === "calendar" && (
              <SchoolhouseDashboard
                onNavigateTab={handleSelectTab}
                onOpenCreateClass={canHostClasses ? () => setIsCreateClassOpen(true) : undefined}
                onOpenRequestClass={() => setIsRequestClassOpen(true)}
              />
            )}

            {/* ============================================================ */}
            {/* TAB: CLASSES (Phòng học trực tuyến — Search & Filter wired!) */}
            {/* ============================================================ */}
            {activeTab === "classes" && (
              <div className="space-y-6 animate-fadeIn">
                {/* Action Header (Single primary CTA, single secondary CTA) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
                      {isVi ? "Phòng học SAT & IELTS đang mở" : "Open SAT & IELTS Rooms"}
                    </h2>
                    <p className="text-sm text-[#5A6C82] mt-1">
                      {canHostClasses
                        ? isVi
                          ? "Chọn một buổi học nhóm nhỏ Digital SAT / IELTS cùng Peer Tutor hoặc mở phòng voice mới."
                          : "Join a peer-led Digital SAT or IELTS session, or open a new voice room."
                        : isVi
                        ? "Chọn một buổi học nhóm nhỏ Digital SAT / IELTS qua Discord, Google Meet hoặc Zoom cùng Peer Tutor."
                        : "Join a peer-led Digital SAT or IELTS voice session on Discord, Google Meet, or Zoom."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsRequestClassOpen(true)}
                      className="px-4 py-2.5 rounded-full bg-white hover:bg-[#FFF9EF] text-[#0F2747] border border-[#0F2747]/15 hover:border-[#0F2747]/30 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isVi ? "Đề xuất chuyên đề" : "Request Topic"}
                    </button>
                    {canHostClasses && (
                      <button
                        type="button"
                        onClick={() => setIsCreateClassOpen(true)}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap shadow-xs"
                      >
                        <Plus className="w-4 h-4 text-[#0B1F3A]" />
                        <span>{isVi ? "Mở phòng học" : "Host Room"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Wired Search & Category Filter Bar */}
                <div className="rounded-2xl bg-white border border-[#0F2747]/12 p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-pencily-soft">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={classSearch}
                      onChange={(e) => setClassSearch(e.target.value)}
                      placeholder={
                        isVi
                          ? "Tìm lớp Digital SAT, IELTS hoặc tên Peer Tutor..."
                          : "Search Digital SAT, IELTS rooms, or tutor..."
                      }
                      className="w-full pl-10 pr-8 py-2 rounded-xl bg-[#FAF7EE] border border-[#0F2747]/12 focus:border-[#4F7ECB] focus:bg-white focus:outline-none text-sm text-[#0F2747] placeholder:text-[#94A3B8] transition-colors"
                    />
                    {classSearch && (
                      <button
                        type="button"
                        onClick={() => setClassSearch("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F2747] cursor-pointer"
                        aria-label="Xóa tìm kiếm"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 md:pb-0">
                    {CLASS_CATEGORIES.map((cat) => {
                      const active = classCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setClassCategory(cat.id)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? "bg-[#0F2747] text-white"
                              : "bg-[#FFF9EF] text-[#384A61] hover:bg-[#FFF3D1] hover:text-[#0F2747]"
                          }`}
                        >
                          {isVi ? cat.vi : cat.en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Classes Grid or Clean Empty State (No duplicate Create Room button) */}
                {filteredClasses.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-[#E6E1D6] p-10 sm:p-12 text-center space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] flex items-center justify-center mx-auto text-[#64748B]">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-semibold text-[#0F2747]">
                      {classes.length === 0
                        ? isVi
                          ? "Chưa có phòng học nào đang mở"
                          : "No study rooms open right now"
                        : isVi
                        ? "Không tìm thấy lớp học phù hợp"
                        : "No classes match your filter"}
                    </h3>
                    <p className="text-sm text-[#64748B] max-w-md mx-auto">
                      {classes.length === 0
                        ? canHostClasses
                          ? isVi
                            ? "Bạn có thể dùng nút Mở phòng học ở góc trên để tạo buổi học nhóm đầu tiên hoặc đề xuất môn bạn đang cần ôn."
                            : "Use Host Room above to start the first session or request a topic you need help with."
                          : isVi
                          ? "Các Peer Tutor sẽ sớm mở phòng mới. Bạn có thể nhấn Đề xuất chuyên đề để gửi chủ đề cần ôn."
                          : "Peer Tutors will post new sessions soon. Use Request Topic above to suggest what you want to learn."
                        : isVi
                        ? "Thử đổi từ khóa hoặc chọn lại bộ lọc môn học."
                        : "Try clearing your search or switching subject filters."}
                    </p>
                    {(classSearch || classCategory !== "all") && (
                      <button
                        type="button"
                        onClick={() => {
                          setClassSearch("");
                          setClassCategory("all");
                        }}
                        className="mt-2 inline-flex items-center px-4 py-2 rounded-xl bg-[#FAF8F4] hover:bg-[#F3EFE6] border border-[#E6E1D6] text-xs font-semibold text-[#0F2747] cursor-pointer"
                      >
                        {isVi ? "Đặt lại bộ lọc" : "Reset filters"}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredClasses.map((cls) => {
                      const registered = isRegistered(cls.id);
                      const showDelete = canDeleteRoom(cls.tutorId, cls.tutorName);
                      const isConfirmingDelete = confirmDeleteId === cls.id;

                      return (
                        <article
                          key={cls.id}
                          className="rounded-2xl bg-white border border-[#E6E1D6] hover:border-[#C9C1B0] p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="text-xs font-medium text-[#5A6C82]">
                                <span className="text-[#4F7ECB] font-bold">
                                  {cls.categoryLabel || cls.category}
                                </span>
                                <span className="mx-1.5">·</span>
                                <span>{cls.schedule}</span>
                              </div>

                              {showDelete && !isConfirmingDelete && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(cls.id)}
                                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                                  aria-label={isVi ? "Xóa phòng học" : "Delete room"}
                                  title={isVi ? "Xóa phòng học" : "Delete room"}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            {isConfirmingDelete && (
                              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs">
                                <span className="text-rose-900 font-medium">
                                  {isVi ? "Xóa phòng học này?" : "Remove this room?"}
                                </span>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E1D6] text-[#334155] font-medium cursor-pointer"
                                  >
                                    {isVi ? "Hủy" : "Cancel"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      setConfirmDeleteId(null);
                                      await deleteClass(cls.id);
                                      showToast(isVi ? "Đã xóa phòng học." : "Room deleted.");
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-rose-700 text-white font-semibold cursor-pointer"
                                  >
                                    {isVi ? "Xóa" : "Delete"}
                                  </button>
                                </div>
                              </div>
                            )}

                            <div>
                              <h3 className="text-base sm:text-lg font-semibold text-[#0F2747] leading-snug">
                                {cls.title}
                              </h3>
                              <p className="text-sm text-[#475569] mt-1.5 leading-relaxed line-clamp-2">
                                {cls.description}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B] pt-1">
                              <span>
                                <strong className="font-medium text-[#0F2747]">{cls.tutorName}</strong>
                                {cls.tutorSchool ? ` · ${cls.tutorSchool}` : ""}
                              </span>
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Users className="w-3.5 h-3.5" />
                                {cls.enrolledCount}/{cls.maxSeats}
                              </span>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-[#EFECE4] flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => handleBooking(cls.id, cls.title)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                registered
                                  ? "bg-[#FAF8F4] text-[#475569] border border-[#E6E1D6] hover:border-rose-300 hover:text-rose-700"
                                  : "bg-[#FAF8F4] text-[#0F2747] border border-[#E6E1D6] hover:bg-[#F3EFE6]"
                              }`}
                            >
                              {registered
                                ? isVi
                                  ? "Đã giữ chỗ · Hủy"
                                  : "Enrolled · Cancel"
                                : isVi
                                ? "Giữ chỗ (+10 PP)"
                                : "Reserve Seat (+10 PP)"}
                            </button>

                            {cls.meetUrl ? (
                              <a
                                href={cls.meetUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold transition-colors"
                              >
                                <span>
                                  {isVi
                                    ? `Vào ${VOICE_PLATFORM_LABELS[detectVoicePlatform(cls.meetUrl, cls.platform)]}`
                                    : `Join ${VOICE_PLATFORM_LABELS[detectVoicePlatform(cls.meetUrl, cls.platform)]}`}
                                </span>
                                <ExternalLink className="w-3.5 h-3.5 text-[#FFC83D]" />
                              </a>
                            ) : (
                              <span className="text-xs font-medium text-[#64748B]">
                                {isVi ? "Chưa có link voice" : "Link pending"}
                              </span>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {/* Community Topic Requests */}
                {classRequests.length > 0 && (
                  <section className="rounded-2xl bg-white border border-[#E6E1D6] p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-[#0F2747]">
                          {isVi ? "Chuyên đề cộng đồng đang đề xuất" : "Community Topic Requests"}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {isVi
                            ? "Bình chọn cho chủ đề bạn muốn Peer Tutor ưu tiên mở lớp."
                            : "Upvote topics you would like a Peer Tutor to host next."}
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-[#EFECE4]">
                      {classRequests.map((req) => (
                        <div
                          key={req.id}
                          className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#0F2747] truncate">
                              {req.topic}
                            </p>
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {req.subject} · {req.requesterName}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => voteClassRequest(req.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 tabular-nums ${
                              req.hasVoted
                                ? "bg-[#0F2747] text-white border-[#0F2747]"
                                : "bg-[#FAF8F4] text-[#0F2747] border-[#E6E1D6] hover:border-[#0F2747]"
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                            <span>{req.votes}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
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
                <div className="rounded-2xl bg-white border border-[#E6E1D6] p-6 sm:p-8 space-y-6">
                  {/* Single Unified Header (No duplicate banner + identity card, single Edit button) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-[#EFECE4]">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-16 h-16 rounded-2xl bg-[#0F2747] text-[#FFC83D] font-editorial font-semibold text-2xl flex items-center justify-center shrink-0">
                        {avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-editorial text-2xl font-semibold text-[#0F2747] truncate">
                          {displayName}
                        </h2>
                        <p className="text-sm text-[#475569] mt-0.5 truncate">
                          {user.role} · {user.school} · {user.grade}
                        </p>
                        {user.discord && (
                          <p className="text-xs font-mono text-[#64748B] mt-1">
                            {user.discord}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsEditProfileOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] hover:border-[#C9C1B0] text-xs sm:text-sm font-medium text-[#0F2747] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4 text-[#64748B]" />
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
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-[#FFC83D]" />
                        <span>{isVi ? "Tải chứng nhận PDF" : "Download PDF"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Clean Tabular Stats Row */}
                  <div className="grid grid-cols-3 gap-4 sm:gap-6">
                    <div>
                      <p className="text-xs text-[#64748B]">Pencily Points</p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F2747] tabular-nums mt-1">
                        {user.points}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B]">
                        {isVi ? "Phút học tích lũy" : "Study minutes"}
                      </p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F2747] tabular-nums mt-1">
                        {user.learningMinutes}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B]">
                        {isVi ? "Buổi đã tham gia" : "Sessions attended"}
                      </p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#0F2747] tabular-nums mt-1">
                        {user.sessionsAttended}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Badges & Achievements */}
                <div className="rounded-2xl bg-white border border-[#E6E1D6] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-[#0F2747]">
                      {isVi ? "Huy hiệu & Ghi nhận" : "Badges & Recognition"}
                    </h3>
                    <span className="font-mono text-xs text-[#64748B] tabular-nums">
                      {user.badges.length}
                    </span>
                  </div>

                  {user.badges.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      {isVi
                        ? "Tham gia buổi học đầu tiên hoặc hoàn tất hồ sơ để mở khóa huy hiệu cộng đồng."
                        : "Attend your first session or complete onboarding to unlock community badges."}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {user.badges.map((b, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] flex items-center gap-2.5 text-sm font-medium text-[#0F2747]"
                        >
                          <Award className="w-4 h-4 text-[#B45309] shrink-0" />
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
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
                      {isVi ? "Đăng ký trở thành Peer Tutor" : "Become a Peer Tutor"}
                    </h2>
                    <p className="text-sm text-[#64748B] mt-1">
                      {isVi
                        ? "Đơn ứng tuyển trực tuyến dành cho học sinh THPT yêu thích chia sẻ kiến thức."
                        : "Application form for high school students excited to teach peers."}
                    </p>
                  </div>

                  <a
                    href="https://forms.gle/y7143v1g2qCMjPZU8"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] text-[#0F2747] border border-[#E6E1D6] hover:border-[#C9C1B0] text-xs sm:text-sm font-medium transition-colors shrink-0 self-start sm:self-auto"
                  >
                    <span>{isVi ? "Mở biểu mẫu ở tab mới" : "Open in Google Forms"}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
                  </a>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border border-[#E6E1D6] overflow-hidden">
                    <div className="px-4 py-3 bg-[#FCFBF8] border-b border-[#EFECE4] flex items-center justify-between text-xs font-medium text-[#475569]">
                      <span>
                        {isVi ? "Biểu mẫu đăng ký trực tuyến" : "Online Application Form"}
                      </span>
                      <span className="font-mono text-[#94A3B8]">Google Forms</span>
                    </div>
                    <iframe
                      src="https://docs.google.com/forms/d/e/1FAIpQLSfNSYz6QjgEi_C_yx2TAFdtYkus8_ncFT-SKnk_-4IargrFTg/viewform?embedded=true"
                      width="100%"
                      height="900"
                      className="w-full min-h-[860px] border-0"
                      title="Đơn đăng ký Peer Tutor The Pencily"
                    >
                      {isVi ? "Đang tải biểu mẫu..." : "Loading form..."}
                    </iframe>
                  </div>

                  <div className="lg:col-span-5 xl:col-span-4 space-y-4">
                    <div className="p-5 rounded-2xl bg-white border border-[#E6E1D6] space-y-4">
                      <h3 className="text-sm font-semibold text-[#0F2747] flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#B45309]" />
                        <span>{isVi ? "Quyền lợi Peer Tutor" : "Tutor Benefits"}</span>
                      </h3>
                      <div className="space-y-3 text-xs text-[#475569] leading-relaxed">
                        <div>
                          <p className="font-semibold text-[#0F2747]">
                            {isVi ? "Chứng nhận giờ hoạt động Verified" : "Verified Service Certificate"}
                          </p>
                          <p className="mt-0.5">
                            {isVi
                              ? "Hồ sơ PDF tổng hợp số giờ đứng lớp cho học bổng và xét tuyển đại học."
                              : "Exportable PDF record documenting verified teaching hours."}
                          </p>
                        </div>
                        <div className="pt-3 border-t border-[#EFECE4]">
                          <p className="font-semibold text-[#0F2747]">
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

                    <div className="p-5 rounded-2xl bg-white border border-[#0F2747]/12 space-y-4">
                      <h3 className="text-sm font-semibold text-[#0F2747] flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#4F7ECB]" />
                        <span>{isVi ? "Lộ trình 4 bước" : "4-Step Onboarding"}</span>
                      </h3>
                      <ol className="space-y-3 text-xs text-[#384A61]">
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
                            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#FFC83D]/35 text-[#0F2747] tabular-nums">
                              0{i + 1}
                            </span>
                            <span className="text-[#334155] font-medium pt-0.5">
                              {isVi ? s.vi : s.en}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#FFF9EF] border border-[#0F2747]/12 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2747]">
                        <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                        <span>The Pencily Honor Code</span>
                      </div>
                      <p className="text-xs text-[#384A61] leading-relaxed">
                        {isVi
                          ? "100% phi lợi nhuận. Mọi buổi học SAT & IELTS đều miễn phí và xây dựng trên sự kiên nhẫn, tôn trọng người học."
                          : "100% non-profit. Every SAT & IELTS session is free and grounded in patience and mutual respect."}
                      </p>
                      <a
                        href="mailto:contact@thepencily.com?subject=Ung%20Tuyen%20Peer%20Tutor"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4F7ECB] hover:underline"
                      >
                        <span>{isVi ? "Liên hệ Ban Academic" : "Email Ban Academic"}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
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
                onGoToClasses={() => handleSelectTab("classes")}
              />
            )}

            {activeTab === "leaderboard" && (
              <DashboardLeaderboard
                onGoToClasses={() => handleSelectTab("classes")}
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
          name: user.name,
          school: user.school,
          grade: user.grade,
          discord: user.discord,
        }}
        onSave={(data) => {
          updateUser(data);
          showToast(
            isVi ? "Đã cập nhật hồ sơ thành công!" : "Profile updated successfully!"
          );
        }}
      />

      <OnboardingTourModal
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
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