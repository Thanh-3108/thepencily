"use client";

import React, { useState } from "react";
import { X, AlertCircle, Check, Sparkles } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import {
  validateVoiceLink,
  type ClassDraft,
  type VoicePlatform,
} from "@/lib/platform";

interface TutorClassStudioDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tutorName: string;
  tutorSchool: string;
  onSubmitCreate: (data: ClassDraft) => Promise<void>;
}

function defaultFutureDatetimeLocal(daysAhead = 1, hour = 20): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TutorClassStudioDrawer({
  isOpen,
  onClose,
  tutorName,
  tutorSchool,
  onSubmitCreate,
}: TutorClassStudioDrawerProps) {
  const { language, canHostClasses } = usePencily();
  const isVi = language === "vi";

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"sat" | "ielts">("sat");
  const [platform, setPlatform] = useState<VoicePlatform>("discord");
  const [meetUrl, setMeetUrl] = useState("");
  const [maxSeats, setMaxSeats] = useState(15);
  const [scheduledTime, setScheduledTime] = useState(() => defaultFutureDatetimeLocal(1, 20));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !canHostClasses) return null;

  const placeholderByPlatform: Record<VoicePlatform, string> = {
    discord: "https://discord.gg/...",
    meet: "https://meet.google.com/abc-defg-hij",
    zoom: "https://zoom.us/j/1234567890",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError(isVi ? "Vui lòng nhập tên buổi học." : "Please enter a session title.");
      return;
    }

    const liveTs = new Date(scheduledTime).getTime();
    if (!Number.isFinite(liveTs) || liveTs <= Date.now()) {
      setError(isVi ? "Vui lòng chọn thời gian buổi học ở tương lai." : "Please choose a future session time.");
      return;
    }

    let validatedUrl = "";
    try {
      validatedUrl = validateVoiceLink(platform, meetUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? "Link phòng học chưa hợp lệ." : "Invalid voice chat link.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitCreate({
        title: title.trim(),
        category,
        programType: "flagship",
        objectives: note.trim(),
        platform,
        meetUrl: validatedUrl,
        scheduledTime: new Date(scheduledTime).toISOString(),
        maxSeats: Math.min(100, Math.max(2, Number(maxSeats) || 15)),
      });
      setTitle("");
      setMeetUrl("");
      setNote("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isVi
          ? "Không thể mở phòng học lúc này. Vui lòng thử lại."
          : "Unable to create study room right now."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0F2747]/45 backdrop-blur-[2px]">
      <div className="w-full max-w-lg bg-[#FFFDF8] h-full border-l border-[#0F2747]/15 shadow-2xl flex flex-col animate-drawer">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#0F2747]/10 flex items-center justify-between gap-3 shrink-0 bg-[#FFF9EF]">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#0F2747]">
              {isVi ? "Mở phòng học SAT / IELTS" : "Open SAT / IELTS Room"}
            </h3>
            <p className="text-xs text-[#5A6C82] mt-0.5">
              {tutorName} {tutorSchool ? `· ${tutorSchool}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#5A6C82] hover:text-[#0F2747] hover:bg-[#FFF3D1] cursor-pointer transition-colors"
            aria-label={isVi ? "Đóng" : "Close"}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF7EE] border border-[#0F2747]/10 text-xs text-[#384A61] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#B45309] shrink-0" />
            <span>
              {isVi
                ? "Giáo án và slide chuẩn đã được The Pencily soạn sẵn — bạn chỉ cần chọn môn, giờ học và dán link voice."
                : "Lesson slides are pre-prepared by The Pencily — simply choose subject, time, and paste your voice room link."}
            </span>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Title */}
          <div>
            <label className="block text-xs font-semibold text-[#0F2747] mb-1.5">
              {isVi ? "Tên buổi học *" : "Session Title *"}
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === "sat"
                  ? isVi
                    ? "VD: SAT Math (Aim 700+) hoặc SAT RW (Aim 600+)"
                    : "e.g. SAT Math (Aim 700+) or SAT RW (Aim 600+)"
                  : isVi
                  ? "VD: IELTS Reading (Buổi 1/4 · Aim 7.0+) hoặc IELTS Speaking (Aim 6.0+)"
                  : "e.g. IELTS Reading (Session 1/4 · Aim 7.0+) or IELTS Speaking (Aim 6.0+)"
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#0F2747]/15 focus:border-[#4F7ECB] focus:outline-none text-sm text-[#0F2747]"
            />
          </div>

          {/* 2. Subject (Strictly SAT / IELTS) + Max Seats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0F2747] mb-1.5">
                {isVi ? "Môn học *" : "Subject *"}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "sat" as const, label: "Digital SAT" },
                    { id: "ielts" as const, label: "IELTS" },
                  ]
                ).map((item) => {
                  const active = category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? "bg-[#0F2747] text-white border-[#0F2747]"
                          : "bg-white text-[#384A61] border-[#0F2747]/15 hover:border-[#0F2747]/40"
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[#FFC83D]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2747] mb-1.5">
                {isVi ? "Sĩ số tối đa" : "Max Seats"}
              </label>
              <input
                type="number"
                min={2}
                max={100}
                value={maxSeats}
                onChange={(e) => setMaxSeats(Number(e.target.value) || 15)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#0F2747]/15 focus:border-[#4F7ECB] focus:outline-none text-sm font-mono tabular-nums text-[#0F2747]"
              />
            </div>
          </div>

          {/* 3. Voice Chat Platform (Discord / Google Meet / Zoom ONLY) */}
          <div>
            <label className="block text-xs font-semibold text-[#0F2747] mb-1.5">
              {isVi ? "Kênh Voice Chat *" : "Voice Chat Platform *"}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "discord" as const, label: "Discord" },
                  { id: "meet" as const, label: "Google Meet" },
                  { id: "zoom" as const, label: "Zoom" },
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlatform(opt.id)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    platform === opt.id
                      ? "bg-[#FFF3D1] text-[#0F2747] border-[#0F2747]"
                      : "bg-white text-[#5A6C82] border-[#0F2747]/15 hover:border-[#0F2747]/35"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <label className="block text-xs font-medium text-[#5A6C82] mb-1">
                {isVi ? "Link phòng Voice Chat (HTTPS) *" : "Voice Room Link (HTTPS) *"}
              </label>
              <input
                type="url"
                required
                value={meetUrl}
                onChange={(e) => setMeetUrl(e.target.value)}
                placeholder={placeholderByPlatform[platform]}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#0F2747]/15 focus:border-[#4F7ECB] focus:outline-none text-xs font-mono text-[#0F2747]"
              />
            </div>
          </div>

          {/* 4. Session Time */}
          <div>
            <label className="block text-xs font-semibold text-[#0F2747] mb-1.5">
              {isVi ? "Thời gian diễn ra *" : "Session Time *"}
            </label>
            <input
              type="datetime-local"
              required
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#0F2747]/15 focus:border-[#4F7ECB] focus:outline-none text-xs font-mono text-[#0F2747]"
            />
          </div>

          {/* 5. Optional Short Note */}
          <div>
            <label className="block text-xs font-semibold text-[#0F2747] mb-1.5">
              {isVi ? "Ghi chú ngắn cho học viên (tùy chọn)" : "Short Note (optional)"}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isVi
                  ? "VD: Mục tiêu SAT tổng 1300+ (Math 700+ / RW 600+) hoặc IELTS 4 buổi (tổng 6.5+)"
                  : "e.g. Target SAT 1300+ (Math 700+ / RW 600+) or 4-session IELTS skill class (6.5+)"
              }
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#0F2747]/15 focus:border-[#4F7ECB] focus:outline-none text-sm text-[#0F2747] resize-none"
            />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-[#0F2747]/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF7EE] border border-[#0F2747]/15 text-xs font-semibold text-[#384A61] cursor-pointer"
            >
              {isVi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {submitting
                ? isVi
                  ? "Đang mở phòng..."
                  : "Creating..."
                : isVi
                ? "Mở phòng học"
                : "Open Study Room"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
