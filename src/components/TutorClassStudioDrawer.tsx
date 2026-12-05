"use client";

import React, { useState } from "react";
import { X, AlertCircle, Check } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import {
  PROGRAM_LABELS,
  type ClassCategory,
  type ClassDraft,
  type ProgramType,
} from "@/lib/platform";

interface TutorClassStudioDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tutorName: string;
  tutorSchool: string;
  onSubmitCreate: (data: ClassDraft) => Promise<void>;
}

function defaultFutureDatetimeLocal(daysAhead: number, hour = 20): string {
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
  const { language } = usePencily();
  const isVi = language === "vi";

  const [title, setTitle] = useState("");
  const [programType, setProgramType] = useState<ProgramType>("flagship");
  const [category, setCategory] = useState<ClassCategory>("sat");
  const [platform, setPlatform] = useState<ClassDraft["platform"]>("web");
  const [meetUrl, setMeetUrl] = useState("");
  const [maxSeats, setMaxSeats] = useState(6);
  const [demoDate, setDemoDate] = useState(() => defaultFutureDatetimeLocal(3, 19));
  const [scheduledTime, setScheduledTime] = useState(() => defaultFutureDatetimeLocal(6, 20));
  const [objectives, setObjectives] = useState("");
  const [mainTopics, setMainTopics] = useState("");
  const [materialsUrl, setMaterialsUrl] = useState("");
  const [interactiveActivities, setInteractiveActivities] = useState("");
  const [practiceExercises, setPracticeExercises] = useState("");
  const [referenceSources, setReferenceSources] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handlePlatformChange = (nextPlatform: ClassDraft["platform"]) => {
    setPlatform(nextPlatform);
    if (nextPlatform === "web" && maxSeats > 6) {
      setMaxSeats(6);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError(isVi ? "Vui lòng nhập tên buổi học." : "Please enter a session title.");
      return;
    }

    const demoTs = new Date(demoDate).getTime();
    const liveTs = new Date(scheduledTime).getTime();
    if (!Number.isFinite(demoTs) || !Number.isFinite(liveTs) || liveTs - demoTs < 2 * 86400000) {
      setError(
        isVi
          ? "Lịch dự giờ demo cần cách buổi học chính thức ít nhất 2 ngày."
          : "The demo session must be at least 2 days before the live class."
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitCreate({
        title: title.trim(),
        category,
        programType,
        objectives:
          objectives.trim() ||
          (isVi ? "Giúp học viên nắm chắc trọng tâm chuyên đề và luyện giải bài mẫu." : "Help peers master key concepts through guided examples."),
        mainTopics:
          mainTopics.trim() || title.trim(),
        materialsUrl:
          materialsUrl.trim() || "https://docs.google.com/presentation",
        interactiveActivities:
          interactiveActivities.trim() ||
          (isVi ? "Thảo luận nhóm nhỏ và hỏi đáp trực tiếp trên bảng nháp." : "Small-group discussion and live problem solving."),
        practiceExercises: practiceExercises.trim(),
        referenceSources:
          referenceSources.trim() ||
          (isVi ? "College Board, Cambridge IELTS & tài liệu tự biên soạn" : "College Board, Cambridge IELTS & peer-curated notes"),
        platform,
        meetUrl: platform === "web" ? "" : meetUrl.trim(),
        scheduledTime: new Date(scheduledTime).toISOString(),
        demoDate: new Date(demoDate).toISOString(),
        maxSeats,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isVi
          ? "Không thể tạo lớp lúc này. Vui lòng kiểm tra lại thông tin."
          : "Unable to create class right now."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0F2747]/45 backdrop-blur-[2px]">
      <div className="w-full max-w-xl bg-white h-full border-l border-[#E6E1D6] shadow-2xl flex flex-col animate-drawer">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#EFECE4] flex items-center justify-between gap-3 shrink-0 bg-[#FCFBF8]">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#0F2747]">
              {isVi ? "Soạn đề cương & mở phòng học" : "Draft & Schedule Study Room"}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {tutorName} {tutorSchool ? `· ${tutorSchool}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#F3EFE6] cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">
              {isVi ? "Tên buổi học / Chuyên đề *" : "Session Title *"}
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isVi
                  ? "VD: Chữa đề Digital SAT Math — Hệ phương trình & Desmos"
                  : "e.g. Digital SAT Math — Systems & Desmos Strategies"
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
            />
          </div>

          {/* Program Tracks tailored to Digital SAT & IELTS */}
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">
              {isVi ? "Hình thức lớp học *" : "Program Track *"}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    id: "flagship" as ProgramType,
                    labelVi: "Lớp chuyên sâu SAT / IELTS",
                    labelEn: "Flagship SAT / IELTS",
                  },
                  {
                    id: "study_buddy" as ProgramType,
                    labelVi: "Nhóm học cùng tiến",
                    labelEn: "Peer Study Buddy",
                  },
                ]
              ).map((prog) => {
                const active = programType === prog.id;
                return (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => setProgramType(prog.id)}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold text-left flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? "bg-[#0F2747] text-white border-[#0F2747]"
                        : "bg-white text-[#384A61] border-[#0F2747]/15 hover:border-[#0F2747]"
                    }`}
                  >
                    <span>{isVi ? prog.labelVi : prog.labelEn}</span>
                    {active && <Check className="w-3.5 h-3.5 text-[#FFC83D]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject + Max Seats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                {isVi ? "Môn học *" : "Subject *"}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ClassCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747] bg-white"
              >
                <option value="sat">Digital SAT</option>
                <option value="ielts">IELTS</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                {isVi
                  ? `Sĩ số tối đa (${platform === "web" ? "2–6 bạn" : "2–50 bạn"})`
                  : `Max Seats (${platform === "web" ? "2–6" : "2–50"})`}
              </label>
              <input
                type="number"
                min={2}
                max={platform === "web" ? 6 : 50}
                value={maxSeats}
                onChange={(e) => setMaxSeats(Number(e.target.value) || 6)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm font-mono tabular-nums text-[#0F2747]"
              />
            </div>
          </div>

          {/* Platform Selector */}
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">
              {isVi ? "Nền tảng phòng học" : "Room Platform"}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "web", label: isVi ? "Phòng Web" : "Web Room" },
                  { id: "meet", label: "Google Meet" },
                  { id: "discord", label: "Discord" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePlatformChange(opt.id)}
                  className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    platform === opt.id
                      ? "bg-[#FAF8F4] text-[#0F2747] border-[#0F2747] font-semibold"
                      : "bg-white text-[#64748B] border-[#E6E1D6] hover:border-[#C9C1B0]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {platform !== "web" && (
              <input
                type="url"
                required
                value={meetUrl}
                onChange={(e) => setMeetUrl(e.target.value)}
                placeholder={
                  platform === "meet"
                    ? "https://meet.google.com/abc-defg-hij"
                    : "https://discord.gg/..."
                }
                className="mt-2.5 w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-xs font-mono text-[#0F2747]"
              />
            )}
          </div>

          {/* Demo Date & Official Session Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                {isVi ? "Lịch dự giờ demo *" : "Demo Review Time *"}
              </label>
              <input
                type="datetime-local"
                required
                value={demoDate}
                onChange={(e) => setDemoDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-xs font-mono text-[#0F2747]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                {isVi ? "Lịch học chính thức *" : "Official Session Time *"}
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-xs font-mono text-[#0F2747]"
              />
            </div>
          </div>

          {/* Syllabus Details */}
          <div className="space-y-4 pt-3 border-t border-[#EFECE4]">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                {isVi ? "Mục tiêu buổi học *" : "Learning Objectives *"}
              </label>
              <textarea
                rows={2}
                required
                value={objectives}
                onChange={(e) => setObjectives(e.target.value)}
                placeholder={isVi ? "Sau buổi học, học viên sẽ làm được gì?" : "What will peers walk away knowing?"}
                className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747] resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                {isVi ? "Nội dung chính *" : "Main Topics *"}
              </label>
              <textarea
                rows={2}
                required
                value={mainTopics}
                onChange={(e) => setMainTopics(e.target.value)}
                placeholder={isVi ? "Liệt kê 2–3 phần chính dự kiến trình bày..." : "List the 2–3 key sections..."}
                className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747] resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                {isVi ? "Link slide / tài liệu (HTTPS) *" : "Slides / Materials URL (HTTPS) *"}
              </label>
              <input
                type="url"
                required
                value={materialsUrl}
                onChange={(e) => setMaterialsUrl(e.target.value)}
                placeholder="https://docs.google.com/presentation/..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  {isVi ? "Hoạt động tương tác" : "Interactive Activity"}
                </label>
                <input
                  type="text"
                  value={interactiveActivities}
                  onChange={(e) => setInteractiveActivities(e.target.value)}
                  placeholder={isVi ? "Chữa bài trực tiếp, quiz ngắn..." : "Live problem walkthroughs..."}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  {isVi ? "Nguồn tham khảo" : "References"}
                </label>
                <input
                  type="text"
                  value={referenceSources}
                  onChange={(e) => setReferenceSources(e.target.value)}
                  placeholder={isVi ? "College Board, Cambridge IELTS..." : "College Board, Cambridge IELTS..."}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                {isVi ? "Bài tập thực hành (tùy chọn)" : "Practice Exercises (optional)"}
              </label>
              <textarea
                rows={2}
                value={practiceExercises}
                onChange={(e) => setPracticeExercises(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747] resize-none"
              />
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="pt-4 border-t border-[#EFECE4] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] text-xs font-medium text-[#475569] cursor-pointer"
            >
              {isVi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? isVi
                  ? "Đang gửi..."
                  : "Submitting..."
                : isVi
                ? "Gửi đề cương & tạo lớp"
                : "Submit Class"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
