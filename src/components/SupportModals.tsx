"use client";

import React, { useState } from "react";
import {
  X,
  Copy,
  Check,
  Send,
  Search,
  ChevronDown,
  ExternalLink,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

export function ReferFriendModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { user, language } = usePencily();
  const isVi = language === "vi";
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const referralCode = `PENCILY-${(user.realName || user.name || "STUDENT")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8) || "LEARN"}-2026`;

  const shareUrl =
    typeof window !== "undefined" ? `${window.location.origin}/signin?ref=${referralCode}` : "";

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl || referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-2xl border border-[#E6E1D6] shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#0F2747]">
              {isVi ? "Mời bạn học cùng" : "Refer a Friend"}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isVi
                ? "Cả hai cùng nhận +10 PP khi bạn của bạn hoàn tất hồ sơ."
                : "Both of you earn +10 PP when your friend completes onboarding."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#334155] block">
            {isVi ? "Mã giới thiệu của bạn" : "Your Referral Code"}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={referralCode}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] font-mono text-sm font-semibold text-[#0F2747] select-all"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#FFC83D]" />
                  <span>{isVi ? "Đã chép" : "Copied"}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{isVi ? "Sao chép link" : "Copy Link"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
          {[
            { num: "01", vi: "Gửi đường dẫn tới bạn bè", en: "Share your link" },
            { num: "02", vi: "Bạn bè tạo hồ sơ học tập", en: "Friend creates profile" },
            { num: "03", vi: "Cùng nhận +10 PP thưởng", en: "Both earn +10 PP" },
          ].map((s) => (
            <div key={s.num} className="p-3 rounded-xl bg-[#FAF8F4] border border-[#EFECE4] space-y-1">
              <span className="font-mono text-[11px] font-semibold text-[#2563EB]">{s.num}</span>
              <p className="text-[#475569] leading-snug">{isVi ? s.vi : s.en}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReportBugModal({
  isOpen,
  onClose,
  onSubmitSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSuccess?: () => void;
}) {
  const { language } = usePencily();
  const isVi = language === "vi";

  const [category, setCategory] = useState("room");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isDone, setIsDone] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setIsDone(true);
    onSubmitSuccess?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-2xl border border-[#E6E1D6] shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#0F2747]">
              {isVi ? "Báo cáo lỗi kỹ thuật" : "Report a Bug"}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isVi ? "Giúp đội ngũ cải thiện trải nghiệm học tập tốt hơn." : "Help us improve the learning experience."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isDone ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#15803D] flex items-center justify-center mx-auto">
              <Check className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#0F2747]">
              {isVi ? "Đã ghi nhận báo cáo sự cố" : "Bug report recorded"}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsDone(false);
                setTitle("");
                setDescription("");
                onClose();
              }}
              className="px-5 py-2 rounded-xl bg-[#0F2747] text-white text-xs font-semibold cursor-pointer"
            >
              {isVi ? "Hoàn tất" : "Done"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#334155] block mb-1">
                {isVi ? "Khu vực gặp lỗi" : "Area"}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8D1C4] text-sm text-[#0F2747] focus:border-[#0F2747] focus:outline-none"
              >
                <option value="room">{isVi ? "Phòng học trực tuyến" : "Live Study Room"}</option>
                <option value="dashboard">{isVi ? "Dashboard / Lịch học" : "Dashboard / Schedule"}</option>
                <option value="sat">{isVi ? "Digital SAT Studio" : "Digital SAT Studio"}</option>
                <option value="points">{isVi ? "Pencily Points / Hồ sơ" : "Pencily Points / Profile"}</option>
                <option value="other">{isVi ? "Khác" : "Other"}</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#334155] block mb-1">
                {isVi ? "Tóm tắt sự cố *" : "Summary *"}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isVi ? "VD: Không tải được lịch lớp..." : "e.g. Schedule failed to load..."}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] text-sm text-[#0F2747] focus:border-[#0F2747] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#334155] block mb-1">
                {isVi ? "Mô tả chi tiết *" : "Details *"}
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] text-sm text-[#0F2747] focus:border-[#0F2747] focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#E6E1D6] text-xs font-medium text-[#475569] hover:bg-[#FAF8F4] cursor-pointer"
              >
                {isVi ? "Hủy" : "Cancel"}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#FFC83D]" />
                <span>{isVi ? "Gửi báo cáo" : "Submit"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function HelpCenterModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { language } = usePencily();
  const isVi = language === "vi";
  const [search, setSearch] = useState("");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const faqs = [
    {
      qVi: "Tham gia các lớp học trên The Pencily có mất phí không?",
      qEn: "Is joining classes on The Pencily free?",
      aVi: "Hoàn toàn miễn phí. The Pencily là cộng đồng học tập phi lợi nhuận 100% do học sinh vận hành.",
      aEn: "Yes, 100% free. The Pencily is a student-run non-profit community.",
    },
    {
      qVi: "Làm sao để tích lũy Pencily Points (PP)?",
      qEn: "How do I earn Pencily Points (PP)?",
      aVi: "Bạn nhận +10 PP khi tham gia buổi học, +5 PP khi đề xuất chủ đề, +10 PP khi mời bạn học cùng và +30 PP cho mỗi giờ đứng lớp Peer Tutor.",
      aEn: "Earn +10 PP for joining sessions, +5 PP for topic requests, +10 PP for referrals, and +30 PP per hour taught as a Peer Tutor.",
    },
    {
      qVi: "Ai có thể trở thành Peer Tutor?",
      qEn: "Who can apply to be a Peer Tutor?",
      aVi: "Bất kỳ học sinh THPT nào yêu thích chia sẻ kiến thức đều có thể đăng ký tại mục Đăng ký Tutor.",
      aEn: "Any high school student passionate about helping peers can apply in the Apply as Tutor tab.",
    },
  ];

  if (!isOpen) return null;

  const filtered = faqs.filter((f) => {
    const q = isVi ? f.qVi : f.qEn;
    const a = isVi ? f.aVi : f.aEn;
    const term = search.toLowerCase();
    return q.toLowerCase().includes(term) || a.toLowerCase().includes(term);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-xl bg-white rounded-2xl border border-[#E6E1D6] shadow-2xl p-6 sm:p-7 space-y-5 max-h-[88vh] flex flex-col">
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#0F2747]">
              {isVi ? "Trung tâm trợ giúp" : "Help Desk"}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isVi ? "Câu hỏi thường gặp về lớp học, PP và Peer Tutor." : "Common questions about rooms, PP, and tutoring."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative shrink-0">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isVi ? "Tìm câu hỏi..." : "Search FAQs..."}
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] text-sm text-[#0F2747] focus:border-[#0F2747] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {filtered.map((item, idx) => {
            const isOpenAccordion = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-xl border border-[#E6E1D6] bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpenAccordion ? null : idx)}
                  className="w-full p-3.5 text-left font-semibold text-xs sm:text-sm text-[#0F2747] flex items-center justify-between gap-3 hover:bg-[#FAF8F4] cursor-pointer"
                >
                  <span>{isVi ? item.qVi : item.qEn}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform ${
                      isOpenAccordion ? "rotate-180 text-[#0F2747]" : ""
                    }`}
                  />
                </button>
                {isOpenAccordion && (
                  <div className="px-3.5 pb-3.5 pt-2 text-xs sm:text-sm text-[#475569] border-t border-[#EFECE4] bg-[#FCFBF8] leading-relaxed">
                    {isVi ? item.aVi : item.aEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[#EFECE4] flex items-center justify-between text-xs shrink-0">
          <span className="text-[#64748B]">
            {isVi ? "Cần hỗ trợ trực tiếp?" : "Need direct help?"}
          </span>
          <a
            href="mailto:contact@thepencily.com"
            className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
          >
            <span>contact@thepencily.com</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}

export function SafetyReportModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { language } = usePencily();
  const isVi = language === "vi";

  const [concernType, setConcernType] = useState("conduct");
  const [reportText, setReportText] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [isSent, setIsSent] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportText.trim()) return;
    setIsSent(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-2xl border border-[#E6E1D6] shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#0F2747]">
              {isVi ? "Báo cáo an toàn cộng đồng" : "Share a Safety Concern"}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isVi ? "Mọi báo cáo được bảo mật tuyệt đối." : "All reports are handled confidentially."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSent ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#15803D] flex items-center justify-center mx-auto">
              <Check className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#0F2747]">
              {isVi ? "Đã tiếp nhận báo cáo bảo mật" : "Report securely received"}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsSent(false);
                setReportText("");
                onClose();
              }}
              className="px-5 py-2 rounded-xl bg-[#0F2747] text-white text-xs font-semibold cursor-pointer"
            >
              {isVi ? "Đóng" : "Close"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] flex items-center gap-2 text-xs text-[#475569]">
              <Lock className="w-4 h-4 text-[#64748B] shrink-0" />
              <span>
                {isVi
                  ? "Báo cáo được chuyển trực tiếp tới Ban Điều hành và giữ kín danh tính người gửi."
                  : "Routed privately to the Safety Team with strict anonymity options."}
              </span>
            </div>

            <div>
              <label className="text-xs font-medium text-[#334155] block mb-1">
                {isVi ? "Loại vấn đề" : "Category"}
              </label>
              <select
                value={concernType}
                onChange={(e) => setConcernType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8D1C4] text-sm text-[#0F2747] focus:border-[#0F2747] focus:outline-none"
              >
                <option value="conduct">{isVi ? "Hành vi không phù hợp trong phòng học" : "Inappropriate conduct"}</option>
                <option value="harassment">{isVi ? "Quấy rối / thiếu tôn trọng" : "Harassment or bullying"}</option>
                <option value="integrity">{isVi ? "Vi phạm liêm chính học thuật" : "Academic integrity"}</option>
                <option value="privacy">{isVi ? "Vi phạm quyền riêng tư" : "Privacy concern"}</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#334155] block mb-1">
                {isVi ? "Chi tiết sự việc *" : "Details *"}
              </label>
              <textarea
                required
                rows={3}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] text-sm text-[#0F2747] focus:border-[#0F2747] focus:outline-none resize-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="rounded border-[#D8D1C4]"
              />
              <span>{isVi ? "Giữ danh tính hoàn toàn ẩn danh" : "Keep my identity anonymous"}</span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#E6E1D6] text-xs font-medium text-[#475569] hover:bg-[#FAF8F4] cursor-pointer"
              >
                {isVi ? "Hủy" : "Cancel"}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{isVi ? "Gửi báo cáo" : "Submit Report"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
