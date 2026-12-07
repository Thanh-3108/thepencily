"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  HelpCircle,
  Bug,
  ShieldAlert,
  UserPlus,
  LogOut,
  Shield,
  Compass,
  CheckCheck,
  Languages,
  Moon,
  Sun,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import {
  BUILTIN_NOTIFICATIONS,
  applyReadStateToNotifications,
  type ServerNotificationItem,
} from "@/lib/userPreferencesSchema";
import {
  PENCILY_NOTIF_SYNC_EVENT,
  loadLocalReadNotificationIds,
  pullServerNotifications,
  pushServerNotificationsRead,
  saveLocalReadNotificationIds,
} from "@/lib/serverPreferencesClient";

interface SchoolhouseHeaderMenuProps {
  onOpenTour?: () => void;
  onOpenReferModal?: () => void;
  onOpenBugModal?: () => void;
  onOpenHelpModal?: () => void;
  onOpenSafetyModal?: () => void;
}

export function SchoolhouseHeaderMenu({
  onOpenTour,
  onOpenReferModal,
  onOpenBugModal,
  onOpenHelpModal,
  onOpenSafetyModal,
}: SchoolhouseHeaderMenuProps) {
  const {
    user,
    language,
    setLanguage,
    theme,
    toggleTheme,
    backendAuthenticated,
    loginWithGoogle,
    logout,
    setUnreadNotifCount,
  } = usePencily();

  const router = useRouter();
  const isVi = language === "vi";
  const isDark = theme === "dark";
  const isAdmin =
    user.platformRole === "admin" || user.platformRole === "academic";

  const [notifications, setNotifications] = useState<ServerNotificationItem[]>(
    () => applyReadStateToNotifications(BUILTIN_NOTIFICATIONS, [])
  );
  const [openPopover, setOpenPopover] = useState<
    "notifications" | "account" | null
  >(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const userIdRef = useRef<string | undefined>(user.id);

  useEffect(() => {
    userIdRef.current = user.id;
  }, [user.id]);

  // Apply cached read state immediately for this user/guest, then pull/reconcile from server
  const syncNotifications = useCallback(async () => {
    const cachedReadIds = loadLocalReadNotificationIds(user.id);
    setNotifications((prev) => {
      const base =
        prev.length > 0
          ? prev
          : applyReadStateToNotifications(BUILTIN_NOTIFICATIONS, []);
      const cachedSet = new Set(cachedReadIds);
      return base.map((item) => ({
        ...item,
        read: item.read || cachedSet.has(item.id),
      }));
    });

    if (!backendAuthenticated) {
      setNotifications(
        applyReadStateToNotifications(BUILTIN_NOTIFICATIONS, cachedReadIds)
      );
      return;
    }

    const remote = await pullServerNotifications();
    if (!remote) return;

    const serverReadSet = new Set(remote.readIds);
    const localOnlyReadIds = cachedReadIds.filter(
      (id) => !serverReadSet.has(id)
    );

    if (localOnlyReadIds.length > 0) {
      // Push any optimistic local reads that happened before server pull completed
      const merged = await pushServerNotificationsRead({
        ids: localOnlyReadIds,
      });
      if (merged) {
        saveLocalReadNotificationIds(merged.readIds, user.id);
        setNotifications(merged.notifications);
        return;
      }
    }

    const unionReadIds = Array.from(
      new Set([...remote.readIds, ...cachedReadIds])
    );
    saveLocalReadNotificationIds(unionReadIds, user.id);
    setNotifications(
      remote.notifications.map((n) => ({
        ...n,
        read: n.read || unionReadIds.includes(n.id),
      }))
    );
  }, [backendAuthenticated, user.id]);

  useEffect(() => {
    queueMicrotask(() => {
      void syncNotifications();
    });
  }, [syncNotifications]);

  useEffect(() => {
    const handleSyncEvent = () => {
      const cached = loadLocalReadNotificationIds(userIdRef.current);
      const cachedSet = new Set(cached);
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: n.read || cachedSet.has(n.id) }))
      );
    };
    window.addEventListener(PENCILY_NOTIF_SYNC_EVENT, handleSyncEvent);
    window.addEventListener("storage", handleSyncEvent);
    return () => {
      window.removeEventListener(PENCILY_NOTIF_SYNC_EVENT, handleSyncEvent);
      window.removeEventListener("storage", handleSyncEvent);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    setUnreadNotifCount(unreadCount);
  }, [unreadCount, setUnreadNotifCount]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenPopover(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const displayName =
    user.realName || user.name || (isVi ? "Học viên" : "Student");
  const nameParts = displayName.split(/\s+/).filter(Boolean);
  const initials = (
    nameParts.length > 1
      ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`
      : nameParts[0]?.slice(0, 2) || "TP"
  ).toUpperCase();

  const handleMarkAllRead = async () => {
    const allIds = notifications.map((n) => n.id);
    const mergedLocal = Array.from(
      new Set([...loadLocalReadNotificationIds(user.id), ...allIds])
    );
    saveLocalReadNotificationIds(mergedLocal, user.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

    if (backendAuthenticated) {
      const res = await pushServerNotificationsRead({
        markAll: true,
        ids: allIds,
      });
      if (res) {
        saveLocalReadNotificationIds(res.readIds, user.id);
        setNotifications(res.notifications);
      }
    }
  };

  const handleNotificationClick = (item: ServerNotificationItem) => {
    if (!item.read) {
      const mergedLocal = Array.from(
        new Set([...loadLocalReadNotificationIds(user.id), item.id])
      );
      saveLocalReadNotificationIds(mergedLocal, user.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
      );
      if (backendAuthenticated) {
        void pushServerNotificationsRead({ ids: [item.id] }).then((res) => {
          if (res) {
            saveLocalReadNotificationIds(res.readIds, user.id);
            setNotifications(res.notifications);
          }
        });
      }
    }

    setOpenPopover(null);
    if (item.link) {
      router.push(item.link);
    }
  };

  const handleSignOut = () => {
    setOpenPopover(null);
    logout();
    router.push("/");
  };

  return (
    <div
      id="tour-header-menu"
      ref={containerRef}
      className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative"
    >
      {/* Dark Mode Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={
          isDark
            ? isVi
              ? "Chuyển sang chế độ sáng"
              : "Switch to light mode"
            : isVi
            ? "Chuyển sang chế độ tối"
            : "Switch to dark mode"
        }
        aria-pressed={isDark}
        title={
          isDark
            ? isVi
              ? "Chế độ sáng"
              : "Light mode"
            : isVi
            ? "Chế độ tối"
            : "Dark mode"
        }
        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#384A61] dark:text-[#CBD5E1] hover:text-[#0F2747] dark:hover:text-[#F7C644] hover:bg-[#FFF3D1]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
      >
        {isDark ? <Sun className="w-[17px] h-[17px] text-[#F7C644]" /> : <Moon className="w-[17px] h-[17px]" />}
      </button>

      {/* Clean Language Toggle */}
      <button
        type="button"
        onClick={() => setLanguage(isVi ? "en" : "vi")}
        className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#384A61] dark:text-[#CBD5E1] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#FFF3D1]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
        title={isVi ? "Switch to English" : "Chuyển sang Tiếng Việt"}
      >
        <Languages className="w-3.5 h-3.5 text-[#5A6C82] dark:text-[#94A3B8]" />
        <span>{isVi ? "VI" : "EN"}</span>
      </button>

      {/* Notifications Popover Trigger (Zero dots; crisp numeric count only when unread > 0) */}
      <div className="relative">
        <button
          type="button"
          onClick={() =>
            setOpenPopover((prev) =>
              prev === "notifications" ? null : "notifications"
            )
          }
          className={`relative inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg transition-colors cursor-pointer ${
            openPopover === "notifications"
              ? "bg-[#FFF3D1]/80 dark:bg-white/15 text-[#0F2747] dark:text-[#F4F1EA]"
              : "text-[#384A61] dark:text-[#CBD5E1] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#FFF3D1]/60 dark:hover:bg-white/10"
          }`}
          aria-label={isVi ? "Thông báo" : "Notifications"}
          aria-expanded={openPopover === "notifications"}
        >
          <Bell className="w-[18px] h-[18px]" />
          {unreadCount > 0 && (
            <span className="font-mono text-[11px] font-bold text-[#0F2747] bg-[#FFC83D] px-1.5 rounded-md tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>

        {openPopover === "notifications" && (
          <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#111C2E] border border-[#0F2747]/12 dark:border-white/12 shadow-xl overflow-hidden z-50 animate-fadeIn">
            <div className="px-4 py-3 border-b border-[#0F2747]/10 dark:border-white/10 flex items-center justify-between gap-2 bg-[#FFF9EF] dark:bg-[#162236]">
              <h3 className="text-sm font-semibold text-[#0F2747] dark:text-[#F4F1EA]">
                {isVi ? "Thông báo" : "Notifications"}
              </h3>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F7ECB] dark:text-[#7DA4E6] hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{isVi ? "Đánh dấu đã đọc" : "Mark all read"}</span>
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-[#F1EDE5] dark:divide-white/8">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {isVi ? "Chưa có thông báo mới." : "No new notifications."}
                </div>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      item.read
                        ? "bg-white dark:bg-[#111C2E] hover:bg-[#FAF8F4] dark:hover:bg-white/5"
                        : "bg-[#FAF8F4] dark:bg-[#162236] hover:bg-[#F3EFE6] dark:hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-xs leading-snug ${
                          item.read
                            ? "font-medium text-[#334155] dark:text-[#CBD5E1]"
                            : "font-semibold text-[#0F2747] dark:text-[#F4F1EA]"
                        }`}
                      >
                        {isVi ? item.titleVi : item.titleEn}
                      </span>
                      <span className="text-[11px] text-[#94A3B8] shrink-0">
                        {isVi ? item.timeVi : item.timeEn}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 leading-relaxed">
                      {isVi ? item.messageVi : item.messageEn}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Account Menu OR Single Sign-In CTA */}
      {!backendAuthenticated ? (
        <button
          type="button"
          onClick={() => void loginWithGoogle()}
          className="inline-flex items-center px-4 py-2 rounded-full bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] text-xs sm:text-sm font-bold whitespace-nowrap transition-all shadow-xs cursor-pointer"
        >
          {isVi ? "Đăng nhập" : "Sign In"}
        </button>
      ) : (
        <div className="relative">
          <button
            type="button"
            onClick={() =>
              setOpenPopover((prev) => (prev === "account" ? null : "account"))
            }
            className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#E6E1D6] dark:border-white/12 bg-white dark:bg-[#111C2E] hover:border-[#C9C1B0] dark:hover:border-white/25 transition-colors cursor-pointer"
            aria-expanded={openPopover === "account"}
          >
            <span className="w-7 h-7 rounded-lg bg-[#0F2747] dark:bg-[#F7C644] text-white dark:text-[#0B1320] text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </span>
            <span className="hidden sm:inline text-xs font-medium text-[#0F2747] dark:text-[#F4F1EA] max-w-[110px] truncate">
              {displayName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />
          </button>

          {openPopover === "account" && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-white/12 shadow-xl overflow-hidden z-50 animate-fadeIn">
              <div className="px-4 py-3.5 border-b border-[#EFECE4] dark:border-white/10 bg-[#FCFBF8] dark:bg-[#162236]">
                <p className="text-sm font-semibold text-[#0F2747] dark:text-[#F4F1EA] truncate">
                  {displayName}
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                  {user.school ||
                    (isVi ? "Học viên The Pencily" : "The Pencily Student")}
                </p>
              </div>

              <div className="p-1.5 space-y-0.5">
                {onOpenReferModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover(null);
                      onOpenReferModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#FAF8F4] dark:hover:bg-white/10 hover:text-[#0F2747] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer text-left"
                  >
                    <UserPlus className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" />
                    <span>
                      {isVi
                        ? "Mời bạn học cùng (+10 PP)"
                        : "Refer a Friend (+10 PP)"}
                    </span>
                  </button>
                )}

                {onOpenTour && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover(null);
                      onOpenTour();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#FAF8F4] dark:hover:bg-white/10 hover:text-[#0F2747] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer text-left"
                  >
                    <Compass className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" />
                    <span>
                      {isVi ? "Hướng dẫn sử dụng" : "Guided Tour"}
                    </span>
                  </button>
                )}

                {onOpenHelpModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover(null);
                      onOpenHelpModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#FAF8F4] dark:hover:bg-white/10 hover:text-[#0F2747] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer text-left"
                  >
                    <HelpCircle className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" />
                    <span>{isVi ? "Trung tâm trợ giúp" : "Help Desk"}</span>
                  </button>
                )}

                {onOpenBugModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover(null);
                      onOpenBugModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#FAF8F4] dark:hover:bg-white/10 hover:text-[#0F2747] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer text-left"
                  >
                    <Bug className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" />
                    <span>{isVi ? "Báo cáo lỗi" : "Report a Bug"}</span>
                  </button>
                )}

                {onOpenSafetyModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPopover(null);
                      onOpenSafetyModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-[#FAF8F4] dark:hover:bg-white/10 hover:text-[#0F2747] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer text-left"
                  >
                    <ShieldAlert className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" />
                    <span>
                      {isVi ? "Báo cáo an toàn" : "Safety Concern"}
                    </span>
                  </button>
                )}

                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setOpenPopover(null)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#4F7ECB] dark:text-[#7DA4E6] hover:bg-[#FAF7EE] dark:hover:bg-white/10 transition-colors"
                  >
                    <Shield className="w-4 h-4" />
                    <span>{isVi ? "Trang Quản trị" : "Admin Console"}</span>
                  </Link>
                )}
              </div>

              <div className="p-1.5 border-t border-[#EFECE4] dark:border-white/10">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isVi ? "Đăng xuất" : "Sign Out"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
