"use client";

import React, { useState } from "react";
import { CheckCircle2, Send, ExternalLink } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { PencilyPortfolioIcon } from "./icons/PencilyIcons";

interface NativeTutorApplicationProps {
  onSuccess?: () => void;
  className?: string;
}

export function NativeTutorApplication({ onSuccess, className = "" }: NativeTutorApplicationProps) {
  const { user, language } = usePencily();
  const isVi = language === "vi";

  const [formData, setFormData] = useState({
    fullName: user.name || "",
    email: user.email || "",
    primarySubject: "Digital SAT" as "Digital SAT" | "IELTS",
    scoreOrCredential: "",
    hasAgreedHonorCode: false,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.hasAgreedHonorCode) {
      setFormError(
        isVi
          ? "Vui lòng xác nhận cam kết quy chuẩn phòng học The Pencily."
          : "Please agree to The Pencily Honor Code."
      );
      return;
    }
    setFormError(null);
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      if (onSuccess) onSuccess();
    }, 500);
  };

  if (isSubmitted) {
    return (
      <div className={`bg-white rounded-2xl border border-emerald-500 p-8 text-center space-y-5 shadow-sm ${className}`}>
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="font-poppins font-bold text-2xl text-[#0F2747]">
            {isVi ? "Đã ghi nhận đăng ký!" : "Application Submitted"}
          </h3>
          <p className="text-xs sm:text-sm text-[#475569] max-w-lg mx-auto leading-relaxed">
            {isVi
              ? `Hồ sơ môn ${formData.primarySubject} của bạn đã được ghi nhận. Ban Academic sẽ liên hệ qua Email để cấp quyền Tutor và gửi giáo án.`
              : `Your ${formData.primarySubject} application has been recorded. Ban Academic will reach out via Email with lesson slides and host access.`}
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <a
            href="/dashboard?tab=classes"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1A3E6D] text-white text-xs font-bold transition"
          >
            <span>{isVi ? "Xem phòng học" : "Explore Study Rooms"}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-2xl border border-[#0F2747]/15 shadow-sm overflow-hidden ${className}`}>
      <div className="bg-[#FFF9EF] p-5 sm:p-6 border-b border-[#0F2747]/10">
        <div className="flex items-center gap-2 text-xs font-bold text-[#4F7ECB] uppercase tracking-wider mb-1">
          <PencilyPortfolioIcon size={16} />
          <span>{isVi ? "ĐĂNG KÝ PEER TUTOR" : "PEER TUTOR APPLICATION"}</span>
        </div>
        <h3 className="font-poppins font-bold text-xl text-[#0F2747]">
          {isVi ? "Ứng tuyển Tutor SAT / IELTS" : "Apply as SAT / IELTS Tutor"}
        </h3>
        <p className="text-xs text-[#5A6C82] mt-1">
          {isVi
            ? "Giáo án & slide bài giảng được The Pencily chuẩn bị sẵn."
            : "Slides and curriculum are pre-prepared by The Pencily."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4 text-[#0F2747]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              {isVi ? "Họ và tên *" : "Full Name *"}
            </label>
            <input
              type="text"
              required
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder={isVi ? "Ví dụ: Nguyễn Minh Anh" : "e.g. Alex Nguyen"}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7EE] border border-[#0F2747]/15 focus:border-[#0F2747] text-xs font-medium focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              {isVi ? "Email liên hệ *" : "Contact Email *"}
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="student@school.edu.vn"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7EE] border border-[#0F2747]/15 focus:border-[#0F2747] text-xs font-medium focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            {isVi ? "Môn đăng ký phụ trách *" : "Subject *"}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(["Digital SAT", "IELTS"] as const).map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setFormData({ ...formData, primarySubject: subj })}
                className={`p-3 rounded-xl text-left border transition cursor-pointer flex items-center justify-between text-xs ${
                  formData.primarySubject === subj
                    ? "bg-[#FFF3D1] border-[#0F2747] font-bold text-[#0F2747]"
                    : "bg-[#FAF7EE] border-[#0F2747]/15 font-medium text-[#384A61]"
                }`}
              >
                <span>{subj}</span>
                {formData.primarySubject === subj && <CheckCircle2 className="w-4 h-4 text-[#0F2747]" />}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">
            {isVi ? "Điểm SAT / IELTS của bạn *" : "Your SAT / IELTS Score *"}
          </label>
          <input
            type="text"
            required
            value={formData.scoreOrCredential}
            onChange={(e) => setFormData({ ...formData, scoreOrCredential: e.target.value })}
            placeholder={isVi ? "Ví dụ: SAT 1520 hoặc IELTS 8.0" : "e.g. SAT 1520 or IELTS 8.0"}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7EE] border border-[#0F2747]/15 focus:border-[#0F2747] text-xs font-medium focus:outline-none"
          />
        </div>

        <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FFF9EF] border border-[#F7C644]/40 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.hasAgreedHonorCode}
            onChange={(e) => setFormData({ ...formData, hasAgreedHonorCode: e.target.checked })}
            className="mt-0.5 w-4 h-4 rounded border-[#0F2747] text-[#0F2747] cursor-pointer"
          />
          <span className="text-xs font-medium text-[#0F2747] leading-relaxed">
            {isVi
              ? "Tôi cam kết đồng hành phi lợi nhuận, tôn trọng học viên và tuân thủ quy chuẩn cộng đồng The Pencily."
              : "I commit to non-profit mentorship and upholding The Pencily Honor Code."}
          </span>
        </label>

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
            {formError}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSubmitting || !formData.hasAgreedHonorCode}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSubmitting ? (isVi ? "Đang gửi..." : "Submitting...") : (isVi ? "Gửi đơn ứng tuyển" : "Submit")}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
