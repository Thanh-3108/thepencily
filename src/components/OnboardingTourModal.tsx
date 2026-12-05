"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle2,
  Check,
  Edit3,
} from "lucide-react";
import { OwlMascot } from "./Logo";
import { usePencily } from "@/context/PencilyContext";
import SchoolSelectDropdown from "@/components/SchoolSelectDropdown";

interface OnboardingTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleteProfileSuccess?: () => void;
}

interface TourStepConfig {
  id: number;
  targetId: string;
  titleVi: string;
  titleEn: string;
  dialogueVi: string;
  dialogueEn: string;
  preferredPlacement: "right" | "bottom" | "center";
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    id: 1,
    targetId: "tour-sidebar",
    titleVi: "Thanh điều hướng",
    titleEn: "Navigation Sidebar",
    dialogueVi:
      "Truy cập nhanh lịch học tuần, phòng học trực tuyến, thư viện video và phòng luyện Digital SAT.",
    dialogueEn:
      "Quick access to your weekly schedule, study rooms, video archive, and Digital SAT Studio.",
    preferredPlacement: "right",
  },
  {
    id: 2,
    targetId: "tour-workspace",
    titleVi: "Không gian học tập",
    titleEn: "Study Workspace",
    dialogueVi:
      "Xem các buổi học nhóm nhỏ miễn phí do Peer Tutor tổ chức và đăng ký giữ chỗ chỉ với một chạm.",
    dialogueEn:
      "Browse free small-group sessions led by Peer Tutors and reserve your seat in one click.",
    preferredPlacement: "bottom",
  },
  {
    id: 3,
    targetId: "tour-points-pill",
    titleVi: "Pencily Points (PP)",
    titleEn: "Pencily Points (PP)",
    dialogueVi:
      "Tích lũy điểm Pencily Points khi tham dự buổi học hoặc đề xuất chuyên đề để ghi nhận thành tích trên bảng xếp hạng.",
    dialogueEn:
      "Earn Pencily Points as you attend sessions and suggest study topics to climb the community leaderboard.",
    preferredPlacement: "bottom",
  },
  {
    id: 4,
    targetId: "center",
    titleVi: "Hoàn tất hồ sơ (+20 PP)",
    titleEn: "Complete Profile (+20 PP)",
    dialogueVi:
      "Cập nhật trường và môn bạn quan tâm để nhận ngay +20 PP khởi đầu.",
    dialogueEn:
      "Add your school and target subjects to claim your +20 PP welcome bonus.",
    preferredPlacement: "center",
  },
];

const GRADES = [
  { value: "Lớp 10", labelVi: "Lớp 10", labelEn: "Grade 10" },
  { value: "Lớp 11", labelVi: "Lớp 11", labelEn: "Grade 11" },
  { value: "Lớp 12", labelVi: "Lớp 12", labelEn: "Grade 12" },
  { value: "Đại học / Khác", labelVi: "Đại học / Khác", labelEn: "College / Other" },
];

const INTEREST_TAGS = ["Digital SAT", "IELTS"];

function getElementRect(targetId: string): DOMRect | null {
  if (typeof document === "undefined" || targetId === "center") return null;
  const el = document.getElementById(targetId);
  return el ? el.getBoundingClientRect() : null;
}

export function OnboardingTourModal({
  isOpen,
  onClose,
  onCompleteProfileSuccess,
}: OnboardingTourModalProps) {
  const { user, completeProfile, addPoints, language } = usePencily();
  const isVi = language === "vi";

  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [realName, setRealName] = useState(
    user.realName || (user.name !== "Học sinh Pencily" ? user.name : "")
  );
  const [school, setSchool] = useState(
    user.school && user.school !== "Chưa cập nhật" ? user.school : ""
  );
  const [grade, setGrade] = useState(
    user.grade && user.grade !== "Học sinh" ? user.grade : "Lớp 11"
  );
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    "Digital SAT",
    "IELTS",
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const step = TOUR_STEPS[stepIdx];
  const totalSteps = TOUR_STEPS.length;

  const hasExistingProfile = Boolean(
    (user.realName || (user.name && user.name !== "Học sinh Pencily")) &&
      user.school &&
      user.school !== "Chưa cập nhật"
  );

  const updateSpotlight = useCallback(() => {
    if (!step || step.targetId === "center") {
      setTargetRect(null);
      return;
    }
    setTargetRect(getElementRect(step.targetId));
  }, [step]);

  useEffect(() => {
    if (!isOpen) {
      queueMicrotask(() => {
        setStepIdx(0);
        setTargetRect(null);
      });
      return;
    }
    queueMicrotask(updateSpotlight);
    window.addEventListener("resize", updateSpotlight);
    return () => window.removeEventListener("resize", updateSpotlight);
  }, [isOpen, stepIdx, updateSpotlight]);

  if (!isOpen) return null;

  const handleClose = () => {
    try {
      localStorage.setItem("pencily_has_seen_tour", "true");
    } catch {}
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = realName.trim() || user.realName || user.name || "Học sinh Pencily";
    const finalSchool = school.trim() || (user.school !== "Chưa cập nhật" ? user.school : "");
    if (!finalSchool) {
      setErrorMsg(isVi ? "Vui lòng chọn hoặc nhập trường học." : "Please enter your school.");
      return;
    }
    setErrorMsg(null);
    completeProfile({
      realName: finalName,
      school: finalSchool,
      grade,
      interests: selectedInterests,
    });
    addPoints(20, isVi ? "Hoàn tất hướng dẫn tân thủ" : "Completed starter guide");
    try {
      localStorage.setItem("pencily_has_seen_tour", "true");
    } catch {}
    onCompleteProfileSuccess?.();
    onClose();
  };

  const toggleInterest = (tag: string) => {
    setSelectedInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-[2px] animate-fadeIn">
      {targetRect && step.targetId !== "center" && (
        <div
          className="fixed pointer-events-none rounded-xl border-2 border-[#FFC83D] transition-all duration-300"
          style={{
            top: `${Math.max(4, targetRect.top - 4)}px`,
            left: `${Math.max(4, targetRect.left - 4)}px`,
            width: `${targetRect.width + 8}px`,
            height: `${targetRect.height + 8}px`,
          }}
        />
      )}

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#E6E1D6] shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFECE4]">
          <span className="font-mono text-xs font-medium text-[#64748B] tabular-nums">
            0{stepIdx + 1} / 0{totalSteps}
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F2747] cursor-pointer"
          >
            <span>{isVi ? "Bỏ qua" : "Skip"}</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-start gap-3.5">
          <OwlMascot size="sm" />
          <div className="space-y-1">
            <h3 className="font-editorial text-lg font-semibold text-[#0F2747]">
              {isVi ? step.titleVi : step.titleEn}
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              {isVi ? step.dialogueVi : step.dialogueEn}
            </p>
          </div>
        </div>

        {step.id === 4 ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {errorMsg}
              </div>
            )}

            {hasExistingProfile && !isEditing ? (
              <div className="p-3.5 rounded-xl bg-[#FFF9EF] border border-[#0F2747]/12 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#15803D] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isVi ? "Hồ sơ đã đồng bộ" : "Profile synced"}</span>
                  </p>
                  <p className="text-sm font-semibold text-[#0F2747] truncate mt-0.5">
                    {user.realName || user.name}
                  </p>
                  <p className="text-xs text-[#64748B] truncate">
                    {user.school} · {user.grade}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F7ECB] hover:underline shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isVi ? "Sửa" : "Edit"}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder={isVi ? "Họ & tên" : "Full Name"}
                    value={realName}
                    onChange={(e) => setRealName(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-xs"
                  />
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none bg-white text-xs"
                  >
                    {GRADES.map((g) => (
                      <option key={g.value} value={g.value}>
                        {isVi ? g.labelVi : g.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <SchoolSelectDropdown
                  value={school}
                  onChange={setSchool}
                  language={isVi ? "vi" : "en"}
                />
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {INTEREST_TAGS.map((tag) => {
                const active = selectedInterests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? "bg-[#0F2747] text-white border-[#0F2747]"
                        : "bg-white text-[#475569] border-[#E6E1D6] hover:border-[#0F2747]"
                    }`}
                  >
                    {active && <Check className="w-3 h-3 text-[#FFC83D]" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              {isVi ? "Lưu hồ sơ & nhận +20 PP" : "Save Profile & Claim +20 PP"}
            </button>
          </form>
        ) : (
          <div className="flex items-center justify-between pt-2">
            {stepIdx > 0 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#E6E1D6] text-xs font-medium text-[#475569] hover:text-[#0F2747] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isVi ? "Trước" : "Back"}</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(totalSteps - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold cursor-pointer"
            >
              <span>{isVi ? "Tiếp theo" : "Next"}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#FFC83D]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
