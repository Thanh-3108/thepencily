"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle2,
  Check,
  Edit3,
  LayoutGrid,
  CalendarDays,
  Coins,
  Sparkles,
} from "lucide-react";
import { OwlMascot } from "./Logo";
import { usePencily } from "@/context/PencilyContext";
import SchoolSelectDropdown from "@/components/SchoolSelectDropdown";
import { pushServerPreferences } from "@/lib/serverPreferencesClient";

interface OnboardingTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleteProfileSuccess?: () => void;
  onEnsureCalendarVisible?: () => void;
}

type TourPlacement = "right" | "workspace" | "pill" | "center";

interface TourStepConfig {
  id: number;
  targetId: string;
  placement: TourPlacement;
  icon: React.ComponentType<{ className?: string }>;
  badgeVi: string;
  badgeEn: string;
  titleVi: string;
  titleEn: string;
  dialogueVi: string;
  dialogueEn: string;
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    id: 1,
    targetId: "tour-sidebar",
    placement: "right",
    icon: LayoutGrid,
    badgeVi: "Điều hướng chính",
    badgeEn: "Sidebar",
    titleVi: "Thanh điều hướng",
    titleEn: "Navigation Sidebar",
    dialogueVi:
      "Chuyển nhanh giữa Lịch học tuần, phòng luyện Digital SAT, Bảng xếp hạng, Đăng ký Tutor và Hồ sơ cá nhân.",
    dialogueEn:
      "Switch smoothly between Weekly Schedule, Digital SAT Studio, Leaderboard, Tutor Application, and your Profile.",
  },
  {
    id: 2,
    targetId: "tour-workspace",
    placement: "workspace",
    icon: CalendarDays,
    badgeVi: "Lịch học tuần",
    badgeEn: "Weekly Schedule",
    titleVi: "Chọn tiết học & giữ chỗ",
    titleEn: "Pick Classes & Reserve Seats",
    dialogueVi:
      "Lọc nhanh Tất cả / Đã chọn / Chưa chọn và bấm thẳng vào tiết học trên lịch tuần để giữ chỗ miễn phí với Peer Tutor.",
    dialogueEn:
      "Filter All / Enrolled / Open slots and click any class session on the weekly grid to reserve your free seat.",
  },
  {
    id: 3,
    targetId: "tour-points-pill",
    placement: "pill",
    icon: Coins,
    badgeVi: "Điểm Pencily Points",
    badgeEn: "Pencily Points",
    titleVi: "Tích lũy PP tự động",
    titleEn: "Track Your PP Balance",
    dialogueVi:
      "Theo dõi số dư Pencily Points (PP) — tự động cộng khi bạn tham dự buổi học nhóm, đề xuất chủ đề hoặc luyện SAT.",
    dialogueEn:
      "Track your Pencily Points balance — earned automatically whenever you attend group sessions, request topics, or practice SAT.",
  },
  {
    id: 4,
    targetId: "center",
    placement: "center",
    icon: Sparkles,
    badgeVi: "Thưởng tân thủ",
    badgeEn: "Welcome Bonus",
    titleVi: "Hoàn tất hồ sơ (+20 PP)",
    titleEn: "Complete Your Profile (+20 PP)",
    dialogueVi:
      "Cập nhật trường học và môn quan tâm để đồng bộ chứng nhận và nhận ngay +20 PP khởi đầu.",
    dialogueEn:
      "Add your school and target subjects to personalize recommendations and claim +20 PP.",
  },
];

const GRADES = [
  { value: "Lớp 10", labelVi: "Lớp 10", labelEn: "Grade 10" },
  { value: "Lớp 11", labelVi: "Lớp 11", labelEn: "Grade 11" },
  { value: "Lớp 12", labelVi: "Lớp 12", labelEn: "Grade 12" },
  { value: "Đại học / Khác", labelVi: "Đại học / Khác", labelEn: "College / Other" },
];

const INTEREST_TAGS = ["Digital SAT", "IELTS"];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

function measureVisibleElement(targetId: string): RectBox | null {
  if (typeof document === "undefined" || targetId === "center") return null;
  const el = document.getElementById(targetId);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) return null;
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    right: rect.right,
    bottom: rect.bottom,
  };
}

export function OnboardingTourModal({
  isOpen,
  onClose,
  onCompleteProfileSuccess,
  onEnsureCalendarVisible,
}: OnboardingTourModalProps) {
  const { user, completeProfile, addPoints, language } = usePencily();
  const isVi = language === "vi";

  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: 1280,
    h: 800,
  });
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

  const ensureCalendarRef = useRef(onEnsureCalendarVisible);
  useEffect(() => {
    ensureCalendarRef.current = onEnsureCalendarVisible;
  }, [onEnsureCalendarVisible]);

  const step = TOUR_STEPS[stepIdx];
  const totalSteps = TOUR_STEPS.length;

  const hasExistingProfile = Boolean(
    (user.realName || (user.name && user.name !== "Học sinh Pencily")) &&
      user.school &&
      user.school !== "Chưa cập nhật"
  );

  const updateSpotlight = useCallback(() => {
    if (typeof window !== "undefined") {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    }
    if (!step || step.targetId === "center") {
      setTargetRect(null);
      return;
    }
    setTargetRect(measureVisibleElement(step.targetId));
  }, [step]);

  useEffect(() => {
    if (!isOpen) {
      queueMicrotask(() => {
        setStepIdx(0);
        setTargetRect(null);
      });
      return;
    }

    if (step?.id === 2) {
      ensureCalendarRef.current?.();
    }

    const rafId = window.requestAnimationFrame(() => {
      updateSpotlight();
    });
    const timerId = window.setTimeout(updateSpotlight, 120);

    window.addEventListener("resize", updateSpotlight);
    window.addEventListener("scroll", updateSpotlight, true);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener("resize", updateSpotlight);
      window.removeEventListener("scroll", updateSpotlight, true);
    };
  }, [isOpen, stepIdx, step?.id, updateSpotlight]);

  const handleClose = useCallback(() => {
    try {
      localStorage.setItem("pencily_has_seen_tour", "true");
    } catch {}
    void pushServerPreferences({ hasSeenTour: true });
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === "INPUT" || targetTag === "SELECT" || targetTag === "TEXTAREA") {
        if (e.key === "Escape") handleClose();
        return;
      }
      if (e.key === "Escape") {
        handleClose();
      } else if (e.key === "ArrowRight" && stepIdx < totalSteps - 1) {
        setStepIdx((i) => Math.min(totalSteps - 1, i + 1));
      } else if (e.key === "ArrowLeft" && stepIdx > 0) {
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, stepIdx, totalSteps, handleClose]);

  if (!isOpen) return null;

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
    void pushServerPreferences({ hasSeenTour: true });
    onCompleteProfileSuccess?.();
    onClose();
  };

  const toggleInterest = (tag: string) => {
    setSelectedInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Compute crisp inset-safe spotlight cutout coordinates
  const spotlightBox: RectBox | null = targetRect
    ? (() => {
        if (step.placement === "right") {
          const inset = 6;
          return {
            top: Math.max(inset, targetRect.top + inset),
            left: Math.max(inset, targetRect.left + inset),
            width: Math.max(40, targetRect.width - inset * 2),
            height: Math.max(40, Math.min(targetRect.height, viewport.h) - inset * 2),
            right: targetRect.right - inset,
            bottom: Math.min(targetRect.bottom, viewport.h) - inset,
          };
        }
        if (step.placement === "workspace") {
          const inset = 8;
          const clampedHeight = Math.max(180, Math.min(targetRect.height, viewport.h - targetRect.top - inset));
          return {
            top: Math.max(inset, targetRect.top + inset),
            left: Math.max(inset, targetRect.left + inset),
            width: Math.max(120, Math.min(targetRect.width, viewport.w - targetRect.left) - inset * 2),
            height: clampedHeight,
            right: Math.min(targetRect.right, viewport.w) - inset,
            bottom: targetRect.top + inset + clampedHeight,
          };
        }
        const pad = 6;
        const left = Math.max(6, targetRect.left - pad);
        const top = Math.max(6, targetRect.top - pad);
        const width = Math.min(viewport.w - left - 6, targetRect.width + pad * 2);
        const height = targetRect.height + pad * 2;
        return {
          top,
          left,
          width,
          height,
          right: left + width,
          bottom: top + height,
        };
      })()
    : null;

  // Smart anchored card positioning (viewport-clamped, centered fallback on mobile/Step 4)
  const isDesktop = viewport.w >= 768;
  const cardWidth =
    step.placement === "center"
      ? Math.min(440, viewport.w - 32)
      : Math.min(372, viewport.w - 32);

  let cardStyle: React.CSSProperties;
  let pointerDirection: "left" | "top" | "none" = "none";
  let pointerTopPx = 40;
  let pointerLeftPx = 28;

  if (!isDesktop || !spotlightBox || step.placement === "center") {
    cardStyle = {
      top: "50%",
      left: "50%",
      width: `${cardWidth}px`,
      transform: "translate(-50%, -50%)",
    };
  } else if (step.placement === "right") {
    const left = Math.min(spotlightBox.right + 20, viewport.w - cardWidth - 20);
    const top = Math.max(24, Math.min(spotlightBox.top + 88, viewport.h - 320));
    cardStyle = { top: `${top}px`, left: `${left}px`, width: `${cardWidth}px` };
    pointerDirection = "left";
    pointerTopPx = 42;
  } else if (step.placement === "pill") {
    const left = Math.max(
      16,
      Math.min(spotlightBox.right - cardWidth + 16, viewport.w - cardWidth - 16)
    );
    const top = Math.min(spotlightBox.bottom + 16, viewport.h - 300);
    cardStyle = { top: `${top}px`, left: `${left}px`, width: `${cardWidth}px` };
    pointerDirection = "top";
    const pillCenter = spotlightBox.left + spotlightBox.width / 2;
    pointerLeftPx = Math.max(24, Math.min(cardWidth - 36, pillCenter - left - 8));
  } else {
    // Workspace step: sit cleanly near top-center/right of the crisp bright workspace
    const left = Math.max(
      spotlightBox.left + 20,
      Math.min(
        spotlightBox.left + (spotlightBox.width - cardWidth) / 2,
        viewport.w - cardWidth - 20
      )
    );
    const top = Math.max(spotlightBox.top + 24, Math.min(spotlightBox.top + 48, viewport.h - 320));
    cardStyle = { top: `${top}px`, left: `${left}px`, width: `${cardWidth}px` };
  }

  const StepIcon = step.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? step.titleVi : step.titleEn}
      className="fixed inset-0 z-50 pointer-events-auto"
    >
      {/* Click-blocker veil + true unblurred spotlight cutout */}
      {spotlightBox ? (
        <>
          <div className="fixed inset-0 bg-transparent" aria-hidden="true" />
          <div
            aria-hidden="true"
            className="fixed pointer-events-none rounded-2xl ring-2 ring-[#FFC83D] transition-all duration-300 ease-out"
            style={{
              top: `${spotlightBox.top}px`,
              left: `${spotlightBox.left}px`,
              width: `${spotlightBox.width}px`,
              height: `${spotlightBox.height}px`,
              boxShadow: "0 0 0 9999px rgba(15, 39, 71, 0.56)",
            }}
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-[#0F2747]/56 transition-opacity duration-300"
        />
      )}

      {/* Anchored Tour Popover Card */}
      <div
        style={cardStyle}
        className="fixed z-20 rounded-2xl bg-white border border-[#E6E1D6] shadow-2xl transition-all duration-300 ease-out"
      >
        {pointerDirection === "left" && (
          <div
            aria-hidden="true"
            style={{ top: `${pointerTopPx}px` }}
            className="absolute -left-2 w-4 h-4 rotate-45 bg-white border-l border-b border-[#E6E1D6]"
          />
        )}
        {pointerDirection === "top" && (
          <div
            aria-hidden="true"
            style={{ left: `${pointerLeftPx}px` }}
            className="absolute -top-2 w-4 h-4 rotate-45 bg-white border-l border-t border-[#E6E1D6]"
          />
        )}

        <div className="h-1 w-full rounded-t-2xl bg-gradient-to-r from-[#FFC83D] via-[#F7C644] to-[#4F7ECB]" />

        <div className="p-5 sm:p-6 space-y-4">
          {/* Header Row: Segmented Progress + Skip */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-1" aria-hidden="true">
                {TOUR_STEPS.map((s, idx) => (
                  <span
                    key={s.id}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === stepIdx
                        ? "w-6 bg-[#0F2747]"
                        : idx < stepIdx
                        ? "w-3 bg-[#F7C644]"
                        : "w-2 bg-[#E6E1D6]"
                    }`}
                  />
                ))}
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums">
                {stepIdx + 1}/{totalSteps}
              </span>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF7EE] transition-colors cursor-pointer"
            >
              <span>{isVi ? "Bỏ qua" : "Skip"}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Step Body */}
          <div className="flex items-start gap-3.5">
            {step.id === 4 ? (
              <OwlMascot size="sm" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#FFF6DC] border border-[#F2E2B0] text-[#0F2747] flex items-center justify-center shrink-0">
                <StepIcon className="w-5 h-5" />
              </div>
            )}
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4F7ECB]">
                {isVi ? step.badgeVi : step.badgeEn}
              </p>
              <h3 className="font-editorial text-lg font-semibold text-[#0F2747] leading-snug">
                {isVi ? step.titleVi : step.titleEn}
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {isVi ? step.dialogueVi : step.dialogueEn}
              </p>
            </div>
          </div>

          {/* Step 4 Quick Profile Form OR Navigation Buttons */}
          {step.id === 4 ? (
            <form onSubmit={handleSubmit} className="space-y-4 pt-1 border-t border-[#EFECE4]">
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

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl border border-[#E6E1D6] text-xs font-medium text-[#475569] hover:text-[#0F2747] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isVi ? "Trước" : "Back"}</span>
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {isVi ? "Lưu hồ sơ & nhận +20 PP" : "Save Profile & Claim +20 PP"}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-between pt-2 border-t border-[#EFECE4]">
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
                <span className="text-[11px] text-[#94A3B8]">
                  {isVi ? "Phím ← → để chuyển bước" : "Use ← → keys"}
                </span>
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
    </div>
  );
}
