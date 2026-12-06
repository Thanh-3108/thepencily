"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  CheckCircle2,
  Plus,
  ExternalLink,
  Clock,
  FileText,
  GraduationCap,
} from "lucide-react";
import { api } from "@/lib/api";
import { usePencily } from "@/context/PencilyContext";
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  VOICE_PLATFORM_LABELS,
  detectVoicePlatform,
  type PlatformClass,
  type TutorApplication,
} from "@/lib/platform";

interface TutorWorkspaceProps {
  onOpenClassStudio?: () => void;
}

interface TutorData {
  application: TutorApplication | null;
  classes: PlatformClass[];
}

export function TutorWorkspace({ onOpenClassStudio }: TutorWorkspaceProps) {
  const { user, language, backendAuthenticated, canHostClasses } = usePencily();
  const isVi = language === "vi";

  const [data, setData] = useState<TutorData>({ application: null, classes: [] });
  const [fullName, setFullName] = useState(user.realName || user.name || "");
  const [selectedSubjects, setSelectedSubjects] = useState<Array<"Digital SAT" | "IELTS">>(["Digital SAT"]);
  const [motivation, setMotivation] = useState("");
  const [credentialsUrl, setCredentialsUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!backendAuthenticated) return;
    try {
      const [appRes, classesRes] = await Promise.all([
        api<{ application: TutorApplication | null }>("/api/tutors"),
        api<{ classes: PlatformClass[] }>("/api/classes?scope=mine"),
      ]);
      setData({
        application: appRes.application ?? null,
        classes: classesRes.classes ?? [],
      });
    } catch {
      // Quiet fallback when backend is not configured
    }
  }, [backendAuthenticated]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, [loadData]);

  const toggleSubject = (subj: "Digital SAT" | "IELTS") => {
    setSelectedSubjects((prev) =>
      prev.includes(subj)
        ? prev.length > 1
          ? prev.filter((item) => item !== subj)
          : prev
        : [...prev, subj]
    );
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backendAuthenticated) {
      setFeedback(
        isVi
          ? "Vui lòng đăng nhập để nộp hồ sơ Peer Tutor trực tiếp trên hệ thống."
          : "Please sign in to submit your Peer Tutor application."
      );
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await api("/api/tutors", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          subjects: selectedSubjects.join(", "),
          motivation: motivation.trim(),
          credentialsUrl: credentialsUrl.trim() || undefined,
        }),
      });
      setFeedback(
        isVi
          ? "Đã gửi hồ sơ Peer Tutor thành công! Ban Academic sẽ phản hồi sớm."
          : "Application submitted! Ban Academic will review it shortly."
      );
      await loadData();
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? err.message
          : isVi
          ? "Không thể gửi hồ sơ lúc này."
          : "Unable to submit application right now."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isApprovedTutor = canHostClasses || data.application?.status === "approved";

  const hasSubmittedApp = Boolean(data.application);
  const hasHostedClass = data.classes.length > 0;

  const steps = [
    {
      num: "01",
      labelVi: "Gửi đăng ký",
      labelEn: "Apply",
      done: hasSubmittedApp || isApprovedTutor,
    },
    {
      num: "02",
      labelVi: "Duyệt Tutor",
      labelEn: "Verified",
      done: isApprovedTutor,
    },
    {
      num: "03",
      labelVi: "Nhận giáo án",
      labelEn: "Curriculum",
      done: isApprovedTutor,
    },
    {
      num: "04",
      labelVi: "Mở phòng Voice",
      labelEn: "Open Room",
      done: hasHostedClass,
    },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
            {isVi ? "Kênh Peer Tutor" : "Peer Tutor Studio"}
          </h2>
          <p className="text-sm text-[#5A6C82] mt-1">
            {isVi
              ? "Đăng ký đứng lớp Digital SAT / IELTS với giáo án có sẵn từ The Pencily và mở phòng voice Discord, Meet hoặc Zoom."
              : "Host Digital SAT or IELTS rooms using pre-prepared Pencily slides on Discord, Meet, or Zoom."}
          </p>
        </div>

        {isApprovedTutor && onOpenClassStudio && (
          <button
            type="button"
            onClick={onOpenClassStudio}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] text-xs sm:text-sm font-bold transition-all cursor-pointer self-start sm:self-auto shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#0B1F3A]" />
            <span>{isVi ? "Mở phòng học" : "Open Study Room"}</span>
          </button>
        )}
      </div>

      {/* 4-Step Journey Bar */}
      <div className="rounded-2xl bg-white border border-[#0F2747]/12 p-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {steps.map((s) => (
            <div
              key={s.num}
              className={`p-3 rounded-xl border transition-colors ${
                s.done
                  ? "bg-[#FAF7EE] border-[#0F2747]/30"
                  : "bg-white border-[#EFECE4]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums">
                  {s.num}
                </span>
                {s.done && <CheckCircle2 className="w-4 h-4 text-[#15803D]" />}
              </div>
              <p
                className={`text-xs font-semibold mt-2 ${
                  s.done ? "text-[#0F2747]" : "text-[#64748B]"
                }`}
              >
                {isVi ? s.labelVi : s.labelEn}
              </p>
            </div>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-white border border-[#D5CEC0] text-sm text-[#0F2747]"
        >
          {feedback}
        </div>
      )}

      {/* Main Split: Tutor Application Status / Simplified Form + My Hosted Classes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#0F2747]/12 p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#EFECE4]">
            <GraduationCap className="w-5 h-5 text-[#0F2747]" />
            <h3 className="text-base font-semibold text-[#0F2747]">
              {isVi ? "Trạng thái hồ sơ Tutor" : "Tutor Application Status"}
            </h3>
          </div>

          {isApprovedTutor ? (
            <div className="space-y-3 text-sm text-[#475569]">
              <p className="font-semibold text-[#15803D] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isVi ? "Bạn có quyền mở phòng học trên The Pencily" : "Verified Host Permissions Active"}
                </span>
              </p>
              <p className="leading-relaxed">
                {isVi
                  ? "Giáo án Digital SAT & IELTS đã được đội ngũ dự án chuẩn bị sẵn. Nhấn Mở phòng học để lên lịch và dán link Discord, Google Meet hoặc Zoom."
                  : "Slides are prepared by The Pencily. Click Open Study Room to schedule a session and attach your Discord, Meet, or Zoom link."}
              </p>
            </div>
          ) : data.application ? (
            <div className="space-y-3 text-sm">
              <div className="p-4 rounded-xl bg-[#FAF7EE] border border-[#E6E1D6] space-y-1.5">
                <p className="font-semibold text-[#0F2747]">{data.application.full_name}</p>
                <p className="text-xs text-[#64748B]">{data.application.subjects}</p>
                <p className="text-xs font-medium text-[#2563EB] pt-1">
                  {data.application.status === "pending"
                    ? isVi
                      ? "Đang chờ Ban Academic xác nhận"
                      : "Pending Ban Academic confirmation"
                    : isVi
                    ? "Cần bổ sung thêm thông tin"
                    : "Revision requested"}
                </p>
                {data.application.feedback && (
                  <p className="text-xs text-[#475569] pt-2 border-t border-[#E6E1D6]">
                    {data.application.feedback}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {isVi ? "Họ và tên *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  {isVi ? "Môn bạn muốn dạy *" : "Subjects *"}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Digital SAT", "IELTS"] as const).map((subj) => {
                    const active = selectedSubjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => toggleSubject(subj)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? "bg-[#0F2747] text-white border-[#0F2747]"
                            : "bg-white text-[#384A61] border-[#0F2747]/15 hover:border-[#0F2747]"
                        }`}
                      >
                        {subj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {isVi ? "Điểm số / Kinh nghiệm ngắn (tùy chọn)" : "Score / Short Bio (optional)"}
                </label>
                <textarea
                  rows={2}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder={isVi ? "VD: SAT 1520 hoặc IELTS 8.0, thích kèm các bạn..." : "e.g. SAT 1520 or IELTS 8.0..."}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {isVi ? "Link chứng chỉ nếu có (tùy chọn)" : "Score Certificate URL (optional)"}
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={credentialsUrl}
                  onChange={(e) => setCredentialsUrl(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? isVi
                    ? "Đang gửi..."
                    : "Submitting..."
                  : isVi
                  ? "Gửi đăng ký Peer Tutor"
                  : "Submit Application"}
              </button>
            </form>
          )}
        </div>

        {/* Right: Classes Hosted by this Tutor */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#0F2747]/12 p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-[#EFECE4]">
            <h3 className="text-base font-semibold text-[#0F2747] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#64748B]" />
              <span>{isVi ? "Các phòng học của bạn" : "Your Scheduled Rooms"}</span>
            </h3>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {data.classes.length}
            </span>
          </div>

          {data.classes.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#0F2747]">
                {isVi ? "Chưa có phòng học nào được tạo" : "No study rooms created yet"}
              </p>
              <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                {isApprovedTutor
                  ? isVi
                    ? "Nhấn nút Mở phòng học ở góc trên để tạo buổi học SAT / IELTS với link Discord, Google Meet hoặc Zoom."
                    : "Click Open Study Room above to schedule a SAT / IELTS session via Discord, Meet, or Zoom."
                  : isVi
                  ? "Chỉ Peer Tutor hoặc Admin được xác nhận mới có thể mở phòng học."
                  : "Room hosting is available once your Peer Tutor application is approved."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.classes.map((cls) => {
                const voicePlatform = detectVoicePlatform(cls.meet_url, cls.platform);
                const platformName = VOICE_PLATFORM_LABELS[voicePlatform];
                const subjectName = CATEGORY_LABELS[cls.category] || cls.category.toUpperCase();

                return (
                  <div
                    key={cls.id}
                    className="p-4 rounded-xl bg-[#FAF7EE] border border-[#E6E1D6] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#4F7ECB]">
                          {subjectName} · {STATUS_LABELS[cls.status]}
                        </p>
                        <h4 className="text-sm font-semibold text-[#0F2747] mt-0.5">
                          {cls.title}
                        </h4>
                      </div>

                      {cls.meet_url && (
                        <a
                          href={cls.meet_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2747] hover:text-[#4F7ECB] shrink-0"
                        >
                          <span>{platformName}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(cls.scheduled_time || cls.schedule).toLocaleString("vi-VN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </span>
                      <span>
                        {cls.enrolled_count}/{cls.max_seats} {isVi ? "bạn" : "seats"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
