"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Plus,
  ExternalLink,
  Clock,
  FileText,
  ArrowUpRight,
  GraduationCap,
} from "lucide-react";
import { api } from "@/lib/api";
import { usePencily } from "@/context/PencilyContext";
import {
  PROGRAM_LABELS,
  STATUS_LABELS,
  type PlatformClass,
  type ProgramType,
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
  const { user, language, backendAuthenticated } = usePencily();
  const isVi = language === "vi";

  const [data, setData] = useState<TutorData>({ application: null, classes: [] });
  const [fullName, setFullName] = useState(user.realName || user.name || "");
  const [subjects, setSubjects] = useState("");
  const [motivation, setMotivation] = useState("");
  const [credentialsUrl, setCredentialsUrl] = useState("");
  const [programs, setPrograms] = useState<ProgramType[]>(["flagship"]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!backendAuthenticated) return;
    try {
      const res = await api<TutorData>("/api/tutor/applications");
      setData({
        application: res.application ?? null,
        classes: res.classes ?? [],
      });
    } catch {
      // Quiet fallback when backend is not configured
    }
  }, [backendAuthenticated]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleProgram = (prog: ProgramType) => {
    setPrograms((prev) =>
      prev.includes(prog)
        ? prev.length > 1
          ? prev.filter((p) => p !== prog)
          : prev
        : [...prev, prog]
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
      await api("/api/tutor/applications", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          subjects: subjects.trim(),
          motivation: motivation.trim(),
          credentialsUrl: credentialsUrl.trim() || undefined,
          programs,
        }),
      });
      setFeedback(
        isVi
          ? "Đã gửi hồ sơ Peer Tutor thành công! Ban Học vụ sẽ phản hồi sớm."
          : "Application submitted! The Academic team will review it shortly."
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

  const isApprovedTutor =
    user.platformRole === "tutor" ||
    user.platformRole === "academic" ||
    user.platformRole === "admin" ||
    data.application?.status === "approved";

  const hasSubmittedApp = Boolean(data.application);
  const hasSubmittedClass = data.classes.length > 0;
  const hasApprovedClass = data.classes.some(
    (c) => c.status === "approved" || c.status === "live" || c.status === "completed"
  );

  const steps = [
    {
      num: "01",
      labelVi: "Hồ sơ đăng ký",
      labelEn: "Apply",
      done: hasSubmittedApp || isApprovedTutor,
    },
    {
      num: "02",
      labelVi: "Xác nhận Tutor",
      labelEn: "Approved",
      done: isApprovedTutor,
    },
    {
      num: "03",
      labelVi: "Gửi đề cương lớp",
      labelEn: "Draft Syllabus",
      done: hasSubmittedClass,
    },
    {
      num: "04",
      labelVi: "Dự giờ Demo",
      labelEn: "15m Demo",
      done: hasApprovedClass,
    },
    {
      num: "05",
      labelVi: "Khai giảng",
      labelEn: "Go Live",
      done: hasApprovedClass,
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
          <p className="text-sm text-[#64748B] mt-1">
            {isVi
              ? "Quản lý hồ sơ giảng dạy, gửi đề cương giáo án và theo dõi các buổi học bạn phụ trách."
              : "Manage your tutor onboarding, submit session outlines, and track classes you host."}
          </p>
        </div>

        {onOpenClassStudio && (
          <button
            type="button"
            onClick={onOpenClassStudio}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] text-xs sm:text-sm font-bold transition-all cursor-pointer self-start sm:self-auto shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#0B1F3A]" />
            <span>{isVi ? "Soạn đề cương & mở lớp" : "Draft New Class"}</span>
          </button>
        )}
      </div>

      {/* 5-Step Journey Bar */}
      <div className="rounded-2xl bg-white border border-[#E6E1D6] p-5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {steps.map((s) => (
            <div
              key={s.num}
              className={`p-3 rounded-xl border transition-colors ${
                s.done
                  ? "bg-[#FAF8F4] border-[#0F2747]/30"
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

      {/* Main Split: Tutor Application Status / Form + My Hosted Classes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Application Status or Clean Form */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E6E1D6] p-6 space-y-5">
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
                  {isVi ? "Bạn đã được cấp quyền Peer Tutor" : "Verified Peer Tutor"}
                </span>
              </p>
              <p className="leading-relaxed">
                {isVi
                  ? "Bạn có thể soạn đề cương giáo án và đặt lịch dự giờ demo bất cứ lúc nào bằng nút Soạn đề cương & mở lớp."
                  : "You can submit a new class outline and schedule a 15-minute demo anytime."}
              </p>
            </div>
          ) : data.application ? (
            <div className="space-y-3 text-sm">
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] space-y-1.5">
                <p className="font-semibold text-[#0F2747]">
                  {data.application.full_name}
                </p>
                <p className="text-xs text-[#64748B]">
                  {data.application.subjects}
                </p>
                <p className="text-xs font-medium text-[#2563EB] pt-1">
                  {data.application.status === "pending"
                    ? isVi
                      ? "Đang chờ Ban Học vụ thẩm định"
                      : "Pending Academic review"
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
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {isVi ? "Môn học thế mạnh (SAT / IELTS) *" : "Subjects You Can Teach (SAT / IELTS) *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isVi ? "VD: Digital SAT (Math / RW), IELTS (Speaking / Writing)" : "e.g. Digital SAT Math/RW, IELTS Speaking/Writing"}
                  value={subjects}
                  onChange={(e) => setSubjects(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  {isVi ? "Hình thức lớp mong muốn" : "Preferred Format"}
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
                    const active = programs.includes(prog.id);
                    return (
                      <button
                        key={prog.id}
                        type="button"
                        onClick={() => toggleProgram(prog.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                          active
                            ? "bg-[#0F2747] text-white border-[#0F2747]"
                            : "bg-white text-[#384A61] border-[#0F2747]/15 hover:border-[#0F2747]"
                        }`}
                      >
                        {isVi ? prog.labelVi : prog.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {isVi ? "Chia sẻ ngắn về lý do bạn muốn làm Tutor *" : "Why do you want to tutor? *"}
                </label>
                <textarea
                  rows={3}
                  required
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder={isVi ? "Kinh nghiệm tự học hoặc điểm mạnh khi giảng bài cho bạn bè..." : "Your learning approach or experience helping peers..."}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {isVi ? "Link minh chứng thành tích (tùy chọn)" : "Credentials Link (optional)"}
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
                className="w-full py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? isVi
                    ? "Đang gửi hồ sơ..."
                    : "Submitting..."
                  : isVi
                  ? "Gửi hồ sơ ứng tuyển"
                  : "Submit Application"}
              </button>
            </form>
          )}
        </div>

        {/* Right: Classes Submitted / Hosted by this Tutor */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E6E1D6] p-6 space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-[#EFECE4]">
            <h3 className="text-base font-semibold text-[#0F2747] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#64748B]" />
              <span>{isVi ? "Các lớp học của bạn" : "Your Proposed & Live Classes"}</span>
            </h3>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {data.classes.length}
            </span>
          </div>

          {data.classes.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#0F2747]">
                {isVi ? "Chưa có đề cương lớp nào được tạo" : "No class outlines submitted yet"}
              </p>
              <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                {isVi
                  ? "Nhấn nút Soạn đề cương & mở lớp ở góc trên để tạo buổi học mẫu và gửi Ban Học vụ góp ý."
                  : "Use Draft New Class above to prepare your session outline and book a demo slot."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.classes.map((cls) => (
                <div
                  key={cls.id}
                  className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#2563EB]">
                        {PROGRAM_LABELS[cls.program_type]} · {STATUS_LABELS[cls.status]}
                      </p>
                      <h4 className="text-sm font-semibold text-[#0F2747] mt-0.5">
                        {cls.title}
                      </h4>
                    </div>

                    {cls.meet_url && (
                      cls.meet_url.startsWith("/room/") ? (
                        <Link
                          href={cls.meet_url}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2747] hover:text-[#2563EB] shrink-0"
                        >
                          <span>{isVi ? "Vào phòng" : "Open room"}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      ) : (
                        <a
                          href={cls.meet_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2747] hover:text-[#2563EB] shrink-0"
                        >
                          <span>Meet</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {isVi ? "Demo:" : "Demo:"}{" "}
                      {new Date(cls.demo_date).toLocaleDateString("vi-VN")}
                    </span>
                    <span>
                      {isVi ? "Chính thức:" : "Live:"}{" "}
                      {new Date(cls.scheduled_time).toLocaleDateString("vi-VN")}
                    </span>
                  </div>

                  {cls.academic_feedback && (
                    <p className="text-xs text-[#475569] pt-2 border-t border-[#E6E1D6]">
                      <strong className="text-[#0F2747]">
                        {isVi ? "Góp ý Academic: " : "Academic feedback: "}
                      </strong>
                      {cls.academic_feedback}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
