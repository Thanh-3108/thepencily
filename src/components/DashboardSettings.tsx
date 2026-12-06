"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, LogOut, Compass, UserPlus, Bell, Mail, Send } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { api } from "@/lib/api";

interface DashboardSettingsProps {
  onOpenEditProfile?: () => void;
  onStartTour?: () => void;
  onOpenReferModal?: () => void;
}

export function DashboardSettings({
  onOpenEditProfile,
  onStartTour,
  onOpenReferModal,
}: DashboardSettingsProps) {
  const {
    user,
    language,
    setLanguage,
    preferences,
    updatePreferences,
    logout,
    backendAuthenticated,
  } = usePencily();
  const router = useRouter();
  const isVi = language === "vi";

  const emailReminders = preferences.emailReminders;
  const compactCalendar = preferences.compactCalendar;

  const [reminderMeta, setReminderMeta] = useState<{
    configured: boolean;
    senderEmail: string;
    recipientEmail: string | null;
  } | null>(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [reminderFeedback, setReminderFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!backendAuthenticated) return;
    let active = true;
    void api<{
      configured: boolean;
      senderEmail: string;
      recipientEmail: string | null;
    }>("/api/reminders")
      .then((res) => {
        if (active) setReminderMeta(res);
      })
      .catch(() => {
        if (active) setReminderMeta(null);
      });
    return () => {
      active = false;
    };
  }, [backendAuthenticated]);

  const activeReminderMeta = backendAuthenticated ? reminderMeta : null;

  const handleSendTestReminder = async () => {
    setSendingTest(true);
    setReminderFeedback(null);
    try {
      const res = await api<{
        senderEmail: string;
        recipientEmail: string;
      }>("/api/reminders", {
        method: "POST",
        body: JSON.stringify({ mode: "send_test" }),
      });
      setReminderFeedback({
        ok: true,
        text: isVi
          ? `Đã gửi email thử nghiệm từ ${res.senderEmail} đến ${res.recipientEmail}.`
          : `Test reminder sent from ${res.senderEmail} to ${res.recipientEmail}.`,
      });
    } catch (err) {
      setReminderFeedback({
        ok: false,
        text:
          err instanceof Error
            ? err.message
            : isVi
            ? "Không thể gửi email thử nghiệm."
            : "Unable to send test reminder.",
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleSignOut = () => {
    logout();
    router.push("/");
  };

  return (
    <div className="space-y-6 max-w-3xl animate-fadeIn">
      <div>
        <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
          {isVi ? "Cài đặt tài khoản" : "Account Settings"}
        </h2>
        <p className="text-sm text-[#64748B] mt-1">
          {isVi
            ? "Tùy chỉnh ngôn ngữ, thông báo nhắc lịch và thông tin hiển thị của bạn."
            : "Manage language preferences, session reminders, and display information."}
        </p>
      </div>

      {/* Section 1: Display & Language Preferences */}
      <section className="rounded-2xl bg-white border border-[#E6E1D6] divide-y divide-[#EFECE4]">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0F2747]">
              {isVi ? "Ngôn ngữ giao diện" : "Interface Language"}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isVi
                ? "Chuyển đổi tức thì giữa Tiếng Việt và Tiếng Anh."
                : "Switch immediately between Vietnamese and English."}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setLanguage("vi")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                isVi
                  ? "bg-white text-[#0F2747] shadow-2xs font-semibold"
                  : "text-[#64748B] hover:text-[#0F2747]"
              }`}
            >
              Tiếng Việt
            </button>
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                !isVi
                  ? "bg-white text-[#0F2747] shadow-2xs font-semibold"
                  : "text-[#64748B] hover:text-[#0F2747]"
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0F2747] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#64748B]" />
                <span>{isVi ? "Nhắc lịch trước buổi học" : "Session Reminders"}</span>
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isVi
                  ? "Nhắc nhở 15 phút trước khi lớp học bắt đầu qua Gmail của The Pencily (thepencily@gmail.com)."
                  : "Send an email reminder from The Pencily Gmail (thepencily@gmail.com) 15 minutes before booked sessions begin."}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={emailReminders}
              onClick={() => updatePreferences({ emailReminders: !emailReminders })}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                emailReminders ? "bg-[#0F2747]" : "bg-[#D5CEC0]"
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  emailReminders ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {backendAuthenticated && emailReminders && (
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center gap-2 text-[#475569] min-w-0">
                <Mail className="w-3.5 h-3.5 text-[#4F7ECB] shrink-0" />
                <span className="truncate">
                  {activeReminderMeta?.senderEmail || "thepencily@gmail.com"} →{" "}
                  <strong className="text-[#0F2747]">
                    {activeReminderMeta?.recipientEmail || user.email || (isVi ? "Email tài khoản" : "Your email")}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                disabled={sendingTest}
                onClick={() => void handleSendTestReminder()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#FFF9EF] border border-[#E6E1D6] hover:border-[#0F2747]/30 text-xs font-semibold text-[#0F2747] disabled:opacity-50 transition-colors cursor-pointer self-start sm:self-auto shrink-0"
              >
                <Send className="w-3 h-3 text-[#4F7ECB]" />
                <span>
                  {sendingTest
                    ? isVi
                      ? "Đang gửi..."
                      : "Sending..."
                    : isVi
                    ? "Gửi email thử"
                    : "Send test email"}
                </span>
              </button>
            </div>
          )}

          {reminderFeedback && (
            <p
              role="status"
              className={`text-xs px-3 py-2 rounded-lg border ${
                reminderFeedback.ok
                  ? "bg-[#EEF6EE] border-[#86EFAC] text-[#15803D]"
                  : "bg-[#FEF9EC] border-[#F3DC9B] text-[#92400E]"
              }`}
            >
              {reminderFeedback.text}
            </p>
          )}
        </div>

        <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#0F2747]">
              {isVi ? "Chế độ lịch gọn nhẹ" : "Compact Schedule View"}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isVi
                ? "Ưu tiên hiển thị nhiều khung giờ hơn trên màn hình nhỏ."
                : "Show denser time slots on smaller laptop screens."}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={compactCalendar}
            onClick={() => updatePreferences({ compactCalendar: !compactCalendar })}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
              compactCalendar ? "bg-[#0F2747]" : "bg-[#D5CEC0]"
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                compactCalendar ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </section>

      {/* Section 2: Quick Account Actions */}
      <section className="rounded-2xl bg-white border border-[#E6E1D6] divide-y divide-[#EFECE4]">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#0F2747]">
              {isVi ? "Thông tin học sinh" : "Student Identity"}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {user.realName || user.name} · {user.school} ({user.grade})
            </p>
          </div>

          {onOpenEditProfile && (
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F4] hover:bg-[#F3EFE6] border border-[#E6E1D6] text-xs font-semibold text-[#0F2747] cursor-pointer self-start sm:self-auto"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#64748B]" />
              <span>{isVi ? "Cập nhật thông tin" : "Update Info"}</span>
            </button>
          )}
        </div>

        {(onStartTour || onOpenReferModal) && (
          <div className="p-5 sm:p-6 flex flex-wrap items-center gap-3">
            {onStartTour && (
              <button
                type="button"
                onClick={onStartTour}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] text-xs font-medium text-[#0F2747] cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#64748B]" />
                <span>{isVi ? "Xem lại hướng dẫn tân thủ" : "Replay Guided Tour"}</span>
              </button>
            )}
            {onOpenReferModal && (
              <button
                type="button"
                onClick={onOpenReferModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] text-xs font-medium text-[#0F2747] cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#64748B]" />
                <span>{isVi ? "Lấy mã mời bạn bè (+10 PP)" : "Get Referral Code (+10 PP)"}</span>
              </button>
            )}
          </div>
        )}

        {backendAuthenticated && (
          <div className="p-5 sm:p-6 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-rose-700">
                {isVi ? "Đăng xuất khỏi thiết bị này" : "Sign out of this device"}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isVi
                  ? "Dữ liệu hồ sơ và điểm PP của bạn vẫn được lưu an toàn."
                  : "Your profile and Pencily Points remain safely stored."}
              </p>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-rose-700 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isVi ? "Đăng xuất" : "Sign Out"}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
