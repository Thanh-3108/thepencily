"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Gift,
  Sparkles,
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

function ShopGiftBannerSvg() {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-24 h-20 sm:w-28 sm:h-22 shrink-0"
      aria-hidden="true"
    >
      <circle cx="62" cy="48" r="38" fill="#FCE8A6" fillOpacity="0.65" />
      <path d="M90 14 A34 34 0 0 1 110 44" stroke="#4F7ECB" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
      {/* Gift box */}
      <rect x="34" y="42" width="52" height="36" rx="6" fill="#FFFFFF" stroke="#0F2747" strokeWidth="2.2" />
      <rect x="30" y="32" width="60" height="12" rx="4" fill="#F7C644" stroke="#0F2747" strokeWidth="2.2" />
      <path d="M60 32 V78" stroke="#0F2747" strokeWidth="2.2" />
      <path d="M51 32 C44 22, 54 18, 60 30 C66 18, 76 22, 69 32" fill="#FFFDF7" stroke="#0F2747" strokeWidth="2" strokeLinejoin="round" />
      {/* Sparkles */}
      <path d="M22 24 L24 28 L28 30 L24 32 L22 36 L20 32 L16 30 L20 28 Z" fill="#F7C644" stroke="#0F2747" strokeWidth="1.3" />
      <path d="M98 60 L99.5 63.5 L103 65 L99.5 66.5 L98 70 L96.5 66.5 L93 65 L96.5 63.5 Z" fill="#4F7ECB" />
    </svg>
  );
}

function getRewardIllustration(id: string) {
  switch (id) {
    case "item-placeholder-avatar-frame":
      return (
        <svg viewBox="0 0 96 80" fill="none" className="w-20 h-16" aria-hidden="true">
          <path d="M36 16 L40 8 L48 13 L56 8 L60 16 Z" fill="#F7C644" stroke="#0F2747" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="48" cy="44" r="21" fill="#FFFFFF" stroke="#0F2747" strokeWidth="2.2" />
          <circle cx="41" cy="41" r="4.5" fill="#FFF9EF" stroke="#0F2747" strokeWidth="1.8" />
          <circle cx="55" cy="41" r="4.5" fill="#FFF9EF" stroke="#0F2747" strokeWidth="1.8" />
          <circle cx="41" cy="41" r="1.6" fill="#0F2747" />
          <circle cx="55" cy="41" r="1.6" fill="#0F2747" />
          <path d="M46 47 L48 50 L50 47 Z" fill="#F59E0B" stroke="#0F2747" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M20 28 L22 32 L26 34 L22 36 L20 40 L18 36 L14 34 L18 32 Z" fill="#F7C644" />
        </svg>
      );
    case "item-placeholder-discord-role":
      return (
        <svg viewBox="0 0 96 80" fill="none" className="w-20 h-16" aria-hidden="true">
          <circle cx="48" cy="36" r="20" fill="#DBEAFE" stroke="#0F2747" strokeWidth="2.2" />
          <path d="M48 22 L51.5 31 L61 31.5 L53.5 37.5 L56 47 L48 41.5 L40 47 L42.5 37.5 L35 31.5 L44.5 31 Z" fill="#F7C644" stroke="#0F2747" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M38 54 L34 70 L43 64 L48 71" fill="#4F7ECB" stroke="#0F2747" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M58 54 L62 70 L53 64 L48 71" fill="#4F7ECB" stroke="#0F2747" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case "item-placeholder-materials":
      return (
        <svg viewBox="0 0 96 80" fill="none" className="w-20 h-16" aria-hidden="true">
          <rect x="24" y="16" width="42" height="50" rx="5" fill="#FFFFFF" stroke="#0F2747" strokeWidth="2.2" />
          <path d="M32 28 H58 M32 36 H58 M32 44 H50" stroke="#4F7ECB" strokeWidth="2" strokeLinecap="round" />
          <rect x="32" y="52" width="16" height="6" rx="2" fill="#FCE8A6" stroke="#0F2747" strokeWidth="1.4" />
          {/* Pencil */}
          <path d="M62 56 L76 26 L82 29 L68 59 L61 62 Z" fill="#F7C644" stroke="#0F2747" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case "item-placeholder-exams":
      return (
        <svg viewBox="0 0 96 80" fill="none" className="w-20 h-16" aria-hidden="true">
          <circle cx="48" cy="40" r="22" fill="#FEF3C7" stroke="#0F2747" strokeWidth="2.2" />
          <circle cx="48" cy="40" r="15" fill="#FFFFFF" stroke="#0F2747" strokeWidth="1.6" strokeDasharray="3 2" />
          <path d="M48 29 L51 36 L58 36.5 L52.5 41 L54.5 48 L48 44 L41.5 48 L43.5 41 L38 36.5 L45 36 Z" fill="#F7C644" stroke="#0F2747" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case "item-placeholder-mentoring":
      return (
        <svg viewBox="0 0 96 80" fill="none" className="w-20 h-16" aria-hidden="true">
          <rect x="20" y="20" width="44" height="32" rx="8" fill="#E1ECFA" stroke="#0F2747" strokeWidth="2.2" />
          <path d="M32 52 L28 62 L40 52" fill="#E1ECFA" stroke="#0F2747" strokeWidth="2" strokeLinejoin="round" />
          <path d="M31 32 H53 M31 40 H47" stroke="#0F2747" strokeWidth="2" strokeLinecap="round" />
          <circle cx="68" cy="46" r="14" fill="#FCE8A6" stroke="#0F2747" strokeWidth="2" />
          <path d="M63 46 L67 50 L74 42" stroke="#0F2747" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return <Gift className="w-10 h-10 text-[#0F2747]" />;
  }
}

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Boutique Header Banner */}
      <div className="rounded-2xl bg-[#FFFDF7] border border-[#E6E1D6] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0F2747]">
            PP Shop
          </h2>
          <p className="text-sm text-[#5C5349]">
            {isVi
              ? "Biến nỗ lực học tập thành phần thưởng học thuật!"
              : "Turn your effort into rewards!"}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-[#FCE8A6]/75 border border-[#0F2747]/15 text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5C5349]">
              {isVi ? "Điểm hiện có" : "Your Points"}
            </div>
            <div className="font-mono text-base font-bold text-[#0F2747] tabular-nums">
              {user.points.toLocaleString()} P
            </div>
          </div>
          <ShopGiftBannerSvg />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", vi: "Tất cả", en: "All" },
            { id: "materials", vi: "Tài liệu", en: "Study Tools" },
            { id: "mentoring", vi: "Cố vấn 1-1", en: "1-on-1" },
            { id: "community", vi: "Huy hiệu & Vai trò", en: "Customization" },
          ] as const
        ).map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                active
                  ? "bg-[#0F2747] text-white border-[#0F2747]"
                  : "bg-white text-[#475569] border-[#E6E1D6] hover:border-[#0F2747]/35 hover:text-[#0F2747]"
              }`}
            >
              {isVi ? tab.vi : tab.en}
            </button>
          );
        })}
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

      {/* 4-Column Boutique Reward Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {visibleRewards.map((item) => {
          const canAfford = user.points >= item.cost;
          return (
            <article
              key={item.id}
              className="rounded-2xl bg-white border border-[#E6E1D6] hover:border-[#0F2747]/35 p-4 flex flex-col justify-between gap-4 shadow-xs transition-all hover:-translate-y-0.5"
            >
              <div className="space-y-3 text-center">
                <div className="h-24 rounded-xl bg-[#FFFBF0] border border-[#0F2747]/8 flex items-center justify-center">
                  {getRewardIllustration(item.id)}
                </div>

                <div className="space-y-1 px-1">
                  <h3 className="text-sm font-bold text-[#0F2747] leading-snug line-clamp-2">
                    {isVi ? item.titleVi : item.titleEn}
                  </h3>
                  <div className="font-mono text-xs font-bold text-[#B45309] tabular-nums">
                    {item.cost.toLocaleString()} P
                  </div>
                  <p className="text-[11px] text-[#64748B] line-clamp-2 leading-relaxed pt-0.5">
                    {isVi ? item.descVi : item.descEn}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReward(item)}
                disabled={!canAfford}
                className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors ${
                  canAfford
                    ? "bg-[#FCE8A6] hover:bg-[#F7C644] text-[#0F2747] cursor-pointer"
                    : "bg-[#FAF8F4] text-[#94A3B8] border border-[#E6E1D6] cursor-not-allowed"
                }`}
              >
                <span>
                  {canAfford
                    ? isVi
                      ? "Đổi ngay"
                      : "Redeem"
                    : isVi
                    ? `Thiếu ${item.cost - user.points} P`
                    : `Need ${item.cost - user.points} P`}
                </span>
                {canAfford && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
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
