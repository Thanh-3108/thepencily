"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  FileText,
  Gift,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import type { DashboardTab } from "./DashboardSidebar";

export interface ShopItem {
  id: string;
  category: "materials" | "mentoring" | "community";
  categoryLabelVi: string;
  categoryLabelEn: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  cost: number;
  deliveryVi: string;
  deliveryEn: string;
}

type RewardItem = ShopItem;

// IDs and costs strictly aligned with backend REWARD_COSTS in src/lib/platform.ts
export const SHOP_ITEMS: ShopItem[] = [
  {
    id: "item-placeholder-avatar-frame",
    category: "community",
    categoryLabelVi: "Hồ sơ cộng đồng",
    categoryLabelEn: "Profile Perk",
    titleVi: "Huy hiệu & Khung học viên tiêu biểu",
    titleEn: "Featured Student Profile Frame",
    descVi: "Ghi nhận sự kiên trì học tập của bạn bằng huy hiệu hiển thị trên hồ sơ và bảng xếp hạng The Pencily.",
    descEn: "Highlight your consistent study streak with a verified badge on your profile and community leaderboard.",
    cost: 20,
    deliveryVi: "Kích hoạt tức thì",
    deliveryEn: "Instant unlock",
  },
  {
    id: "item-placeholder-discord-role",
    category: "community",
    categoryLabelVi: "Cộng đồng",
    categoryLabelEn: "Community",
    titleVi: "Danh hiệu Thành viên Tích cực",
    titleEn: "Active Scholar Community Role",
    descVi: "Mở quyền ưu tiên đề xuất chuyên đề học mới và tham gia sớm các đợt tuyển Peer Tutor.",
    descEn: "Priority topic voting and early access to upcoming Peer Tutor cohorts and study sprints.",
    cost: 25,
    deliveryVi: "Kích hoạt tức thì",
    deliveryEn: "Instant unlock",
  },
  {
    id: "item-placeholder-materials",
    category: "materials",
    categoryLabelVi: "Tài liệu chọn lọc",
    categoryLabelEn: "Study Vault",
    titleVi: "Sổ tay công thức & Ghi chú trọng tâm",
    titleEn: "Curated Formula & Concept Handbook",
    descVi: "Bộ ghi chú cô đọng Toán, Khoa học và Tiếng Anh do các Peer Tutor khóa trước biên soạn.",
    descEn: "Concise Math, Science, and English revision sheets compiled by senior Peer Tutors.",
    cost: 30,
    deliveryVi: "Tải PDF tức thì",
    deliveryEn: "Instant PDF",
  },
  {
    id: "item-placeholder-exams",
    category: "materials",
    categoryLabelVi: "Tài liệu chọn lọc",
    categoryLabelEn: "Exam Prep",
    titleVi: "Bộ đề ôn tập có phân tích lời giải",
    titleEn: "Annotated Practice Exam Pack",
    descVi: "Tuyển tập đề thi mẫu kèm giải thích bẫy thường gặp và hướng dẫn phân bổ thời gian.",
    descEn: "Curated mock exam sets with step-by-step error breakdowns and pacing tips.",
    cost: 40,
    deliveryVi: "Tải PDF tức thì",
    deliveryEn: "Instant PDF",
  },
  {
    id: "item-placeholder-mentoring",
    category: "mentoring",
    categoryLabelVi: "Cố vấn 1-1",
    categoryLabelEn: "1-on-1 Review",
    titleVi: "Buổi cố vấn 1-1 hoặc góp ý bài luận",
    titleEn: "1-on-1 Mentoring or Essay Review",
    descVi: "Gặp trực tiếp Peer Tutor 30 phút để tháo gỡ bài khó, luyện IELTS Speaking hoặc nhận góp ý bài luận.",
    descEn: "Book a 30-minute 1-on-1 session for tough homework, IELTS Speaking drills, or essay feedback.",
    cost: 50,
    deliveryVi: "Phòng voice trực tuyến",
    deliveryEn: "Live Voice Session",
  },
];

interface DashboardShopProps {
  onSelectTab?: (tab: DashboardTab) => void;
}

export function DashboardShop({ onSelectTab }: DashboardShopProps) {
  const { user, language, redeemReward, backendAuthenticated } = usePencily();
  const isVi = language === "vi";

  const [category, setCategory] = useState<"all" | "materials" | "mentoring" | "community">("all");
  const [selectedReward, setSelectedReward] = useState<RewardItem | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [redeemFeedback, setRedeemFeedback] = useState<string | null>(null);

  const visibleRewards =
    category === "all" ? SHOP_ITEMS : SHOP_ITEMS.filter((r) => r.category === category);

  const handleConfirmRedeem = async () => {
    if (!selectedReward) return;
    if (!backendAuthenticated) {
      setRedeemFeedback(
        isVi
          ? "Vui lòng đăng nhập tài khoản học sinh để đổi đặc quyền bằng Pencily Points."
          : "Please sign in to redeem rewards with your Pencily Points."
      );
      return;
    }
    setRedeeming(true);
    try {
      const ok = await redeemReward(selectedReward.id);
      if (ok) {
        setRedeemFeedback(
          isVi
            ? `Đã đổi "${selectedReward.titleVi}" thành công!`
            : `Redeemed "${selectedReward.titleEn}" successfully!`
        );
        setSelectedReward(null);
      } else {
        setRedeemFeedback(
          isVi
            ? "Số dư PP chưa đủ hoặc không thể hoàn tất lúc này."
            : "Insufficient PP balance or unable to complete redemption."
        );
      }
    } finally {
      setRedeeming(false);
    }
  };

function getRewardVisual(id: string) {
  switch (id) {
    case "item-placeholder-avatar-frame":
      return {
        bg: "bg-[#FEF3C7]/60",
        icon: <Award className="w-8 h-8 text-[#D97706]" />,
      };
    case "item-placeholder-discord-role":
      return {
        bg: "bg-[#DBEAFE]/60",
        icon: <Sparkles className="w-8 h-8 text-[#2563EB]" />,
      };
    case "item-placeholder-materials":
      return {
        bg: "bg-[#FCE8A6]/55",
        icon: <BookOpen className="w-8 h-8 text-[#0F2747]" />,
      };
    case "item-placeholder-exams":
      return {
        bg: "bg-[#E0E7FF]/60",
        icon: <FileText className="w-8 h-8 text-[#3730A3]" />,
      };
    case "item-placeholder-mentoring":
      return {
        bg: "bg-[#DCFCE7]/65",
        icon: <Users className="w-8 h-8 text-[#15803D]" />,
      };
    default:
      return {
        bg: "bg-[#FAF7EE]",
        icon: <Gift className="w-8 h-8 text-[#0F2747]" />,
      };
  }
}

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Boutique Header Banner */}
      <div className="rounded-2xl bg-[#FFFDF7] border border-[#E6E1D6] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B45309]">
            PP SHOP · REWARDS STORE
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0F2747]">
            {isVi ? "Đổi điểm Pencily Points" : "PP Shop"}
          </h2>
          <p className="text-sm text-[#5C5349]">
            {isVi
              ? "Biến nỗ lực học tập thành tài liệu chọn lọc, huy hiệu và buổi cố vấn 1-1."
              : "Turn your study effort into guides, badges, and 1-on-1 mentoring."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2.5 rounded-xl bg-[#FCE8A6]/75 border border-[#0F2747]/15 flex items-center gap-2.5">
            <Gift className="w-4 h-4 text-[#0F2747]" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5C5349]">
                {isVi ? "Điểm của bạn" : "Your Points"}
              </div>
              <div className="font-mono text-base font-bold text-[#0F2747] tabular-nums leading-tight">
                {user.points.toLocaleString()} PP
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-[#E6E1D6]">
          {(
            [
              { id: "all", vi: "Tất cả", en: "All" },
              { id: "materials", vi: "Tài liệu", en: "Study Tools" },
              { id: "mentoring", vi: "Cố vấn 1-1", en: "1-on-1" },
              { id: "community", vi: "Cộng đồng", en: "Badges & Roles" },
            ] as const
          ).map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0F2747] text-white"
                    : "text-[#475569] hover:text-[#0F2747]"
                }`}
              >
                {isVi ? tab.vi : tab.en}
              </button>
            );
          })}
        </div>
      </div>

      {redeemFeedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white border border-[#D5CEC0] text-sm text-[#0F2747]"
        >
          <span>{redeemFeedback}</span>
          <button
            type="button"
            onClick={() => setRedeemFeedback(null)}
            className="text-[#64748B] hover:text-[#0F2747] cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Boutique Reward Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleRewards.map((item) => {
          const canAfford = user.points >= item.cost;
          const visual = getRewardVisual(item.id);
          return (
            <article
              key={item.id}
              className="rounded-2xl bg-white border border-[#E6E1D6] hover:border-[#0F2747]/35 p-4 flex flex-col justify-between gap-4 shadow-xs transition-all hover:-translate-y-0.5"
            >
              <div className="space-y-3.5">
                <div
                  className={`h-28 rounded-xl border border-[#0F2747]/8 flex items-center justify-center ${visual.bg}`}
                >
                  {visual.icon}
                </div>

                <div className="space-y-1.5 px-1">
                  <p className="text-[11px] font-medium text-[#64748B]">
                    <span className="text-[#2563EB] font-semibold">
                      {isVi ? item.categoryLabelVi : item.categoryLabelEn}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{isVi ? item.deliveryVi : item.deliveryEn}</span>
                  </p>

                  <h3 className="text-base font-bold text-[#0F2747] leading-snug">
                    {isVi ? item.titleVi : item.titleEn}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {isVi ? item.descVi : item.descEn}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-3 px-1">
                <div className="font-mono text-base font-bold text-[#0F2747] tabular-nums">
                  {item.cost} <span className="text-xs text-[#B45309]">PP</span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedReward(item)}
                  disabled={!canAfford}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                    canAfford
                      ? "bg-[#F7C644] hover:bg-[#F2B924] text-[#0F2747] cursor-pointer"
                      : "bg-[#FAF8F4] text-[#94A3B8] border border-[#E6E1D6] cursor-not-allowed"
                  }`}
                >
                  <span>
                    {canAfford
                      ? isVi
                        ? "Đổi ngay"
                        : "Redeem"
                      : isVi
                      ? `Thiếu ${item.cost - user.points} PP`
                      : `Need ${item.cost - user.points} PP`}
                  </span>
                  {canAfford && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {onSelectTab && (
        <div className="rounded-2xl bg-[#FCFBF8] border border-[#E6E1D6] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[#475569]">
            <Sparkles className="w-4 h-4 text-[#B45309] shrink-0" />
            <span>
              {isVi
                ? "Muốn tích thêm PP? Tham gia lớp học nhóm (+10 PP) hoặc đăng ký đứng lớp Peer Tutor (+30 PP/giờ)."
                : "Need more PP? Join a study room (+10 PP) or host a session as a Peer Tutor (+30 PP/hr)."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab("calendar")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isVi ? "Xem lớp học" : "Browse classes"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {selectedReward && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E6E1D6] shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] flex items-center justify-center text-[#B45309]">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0F2747]">
                    {isVi ? "Xác nhận đổi đặc quyền" : "Confirm Redemption"}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {isVi ? selectedReward.deliveryVi : selectedReward.deliveryEn}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReward(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] space-y-1.5">
              <p className="text-sm font-semibold text-[#0F2747]">
                {isVi ? selectedReward.titleVi : selectedReward.titleEn}
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                {isVi ? selectedReward.descVi : selectedReward.descEn}
              </p>
              <div className="pt-2 flex items-center justify-between text-xs border-t border-[#E6E1D6] mt-2">
                <span className="text-[#64748B]">{isVi ? "Điểm cần trừ" : "Cost"}</span>
                <span className="font-mono font-semibold text-[#0F2747] tabular-nums">
                  {selectedReward.cost} PP
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedReward(null)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] text-xs font-medium text-[#475569] cursor-pointer"
              >
                {isVi ? "Hủy" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={redeeming}
                onClick={handleConfirmRedeem}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5 text-[#FFC83D]" />
                <span>
                  {redeeming
                    ? isVi
                      ? "Đang xử lý..."
                      : "Redeeming..."
                    : isVi
                    ? "Xác nhận đổi"
                    : "Confirm"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
