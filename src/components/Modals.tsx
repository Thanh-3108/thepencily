"use client";

import React, { useState } from "react";
import {
  X,
  CheckCircle2,
  BookOpen,
  Plus,
  Edit3,
  ExternalLink,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import SchoolSelectDropdown from "./SchoolSelectDropdown";

export function TutorApplicationModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { language } = usePencily();
  const isVi = language === "vi";
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-white border border-[#E6E1D6] rounded-2xl shadow-2xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto flex flex-col space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">
              {isVi ? "Đơn ứng tuyển Peer Tutor" : "Peer Tutor Application"}
            </p>
            <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0F2747] mt-0.5">
              {isVi ? "Trở thành Peer Tutor" : "Become a Peer Tutor"}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://forms.gle/y7143v1g2qCMjPZU8"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F4] hover:bg-[#F3EFE6] text-[#0F2747] border border-[#E6E1D6] text-xs font-medium transition-colors shrink-0"
            >
              <span>{isVi ? "Mở Google Forms" : "Open Google Forms"}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E6E1D6] overflow-hidden">
          <iframe
            src="https://docs.google.com/forms/d/e/1FAIpQLSfNSYz6QjgEi_C_yx2TAFdtYkus8_ncFT-SKnk_-4IargrFTg/viewform?embedded=true"
            width="100%"
            height="780"
            className="w-full min-h-[720px] border-0"
            title="Đơn đăng ký Peer Tutor The Pencily"
          >
            {isVi ? "Đang tải biểu mẫu ứng tuyển..." : "Loading application form..."}
          </iframe>
        </div>
      </div>
    </div>
  );
}

export function ContributeResourceModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { language } = usePencily();
  const isVi = language === "vi";
  const [formData, setFormData] = useState({
    title: "",
    subject: "Toán học",
    authorName: "",
    resourceType: "Ghi chú & Tóm tắt",
    driveLink: "",
  });
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white border border-[#E6E1D6] rounded-2xl shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] transition-colors cursor-pointer"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" />
        </button>

        {!isSubmitted ? (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#2563EB]">
                {isVi ? "Kho tài nguyên mở" : "Open Study Resources"}
              </p>
              <h3 className="font-editorial text-2xl font-semibold text-[#0F2747] mt-0.5">
                {isVi ? "Đóng góp tài liệu học tập" : "Contribute Study Materials"}
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                {isVi
                  ? "Chia sẻ ghi chú, bảng công thức hoặc lời giải mẫu của bạn tới bạn bè đồng trang lứa."
                  : "Share neat notes, formula sheets, or walkthroughs with fellow high schoolers."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {isVi ? "Tiêu đề tài liệu *" : "Resource Title *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isVi ? "VD: Tổng hợp công thức Hình không gian 12" : "e.g. Solid Geometry Formula Sheet"}
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    {isVi ? "Môn học *" : "Subject *"}
                  </label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none bg-white text-sm text-[#0F2747]"
                  >
                    <option value="Toán học">Toán học / Math</option>
                    <option value="Lập trình & CNTT">Tin học / Computer Science</option>
                    <option value="Tiếng Anh">Tiếng Anh (IELTS/SAT)</option>
                    <option value="Vật lý">Vật lý / Physics</option>
                    <option value="Hóa học">Hóa học / Chemistry</option>
                    <option value="Phương pháp tự học">Phương pháp tự học</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    {isVi ? "Định dạng *" : "Format *"}
                  </label>
                  <select
                    value={formData.resourceType}
                    onChange={(e) => setFormData({ ...formData, resourceType: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none bg-white text-sm text-[#0F2747]"
                  >
                    <option value="Ghi chú & Tóm tắt">Ghi chú & Tóm tắt</option>
                    <option value="Cheat sheet công thức">Cheat sheet công thức</option>
                    <option value="Bộ đề ôn tập có lời giải">Bộ đề & Lời giải</option>
                    <option value="Slide bài giảng">Slide bài giảng</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    {isVi ? "Người đóng góp *" : "Contributor *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={isVi ? "Tên hoặc bút danh" : "Your name"}
                    value={formData.authorName}
                    onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    {isVi ? "Link Google Drive / PDF *" : "Drive / PDF URL *"}
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://drive.google.com/..."
                    value={formData.driveLink}
                    onChange={(e) => setFormData({ ...formData, driveLink: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-[#E6E1D6] text-xs font-medium text-[#475569] hover:bg-[#FAF8F4] cursor-pointer"
                >
                  {isVi ? "Hủy" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#FFC83D]" />
                  <span>{isVi ? "Gửi tài liệu" : "Submit Material"}</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-[#15803D]">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-editorial text-xl font-semibold text-[#0F2747]">
              {isVi ? "Cảm ơn đóng góp của bạn" : "Thank you for contributing"}
            </h3>
            <p className="text-xs text-[#64748B] max-w-sm mx-auto leading-relaxed">
              {isVi
                ? `Tài liệu "${formData.title}" đã được chuyển tới Ban Học vụ để kiểm duyệt và công bố.`
                : `"${formData.title}" has been queued for Academic review before release.`}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                onClose();
              }}
              className="px-6 py-2.5 rounded-xl bg-[#0F2747] text-white text-xs font-semibold cursor-pointer"
            >
              {isVi ? "Đóng" : "Close"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function RequestClassModal({
  isOpen,
  onClose,
  onSubmitRequest,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmitRequest: (data: { topic: string; subject: string }) => void;
}) {
  const { language } = usePencily();
  const isVi = language === "vi";
  const [subject, setSubject] = useState("Toán 12");
  const [topic, setTopic] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    onSubmitRequest({ topic: topic.trim(), subject });
    setTopic("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white border border-[#E6E1D6] rounded-2xl shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">
              {isVi ? "Cộng đồng học sinh" : "Student Community"}
            </p>
            <h3 className="font-editorial text-2xl font-semibold text-[#0F2747] mt-0.5">
              {isVi ? "Đề xuất chuyên đề mới" : "Request a Study Topic"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              {isVi ? "Môn học *" : "Subject *"}
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none bg-white text-sm text-[#0F2747]"
            >
              <option value="Toán 12">Toán THPT & Ôn thi tốt nghiệp</option>
              <option value="Digital SAT">Digital SAT (RW / Math)</option>
              <option value="IELTS Speaking">Tiếng Anh & IELTS</option>
              <option value="Vật Lý 12">Vật lý & Hóa học</option>
              <option value="Tin học & DSA">Tin học & Lập trình</option>
              <option value="Khác">Chuyên đề khác</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              {isVi ? "Chủ đề cụ thể bạn cần học *" : "Specific Topic *"}
            </label>
            <textarea
              rows={3}
              required
              autoFocus
              placeholder={
                isVi
                  ? "VD: Ôn cực trị hàm số chứa trị tuyệt đối hoặc luyện IELTS Speaking Part 2..."
                  : "e.g. SAT Math systems of equations or IELTS Speaking Part 2..."
              }
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747] resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#E6E1D6] text-xs font-medium text-[#475569] hover:bg-[#FAF8F4] cursor-pointer"
            >
              {isVi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#FFC83D]" />
              <span>{isVi ? "Gửi đề xuất (+5 PP)" : "Submit (+5 PP)"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditProfileModal({
  isOpen,
  onClose,
  initialData,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  initialData: { name: string; school: string; grade: string; discord: string };
  onSave: (data: { name: string; school: string; grade: string; discord: string }) => void;
}) {
  const { language } = usePencily();
  const isVi = language === "vi";
  const [name, setName] = useState(initialData.name);
  const [school, setSchool] = useState(initialData.school);
  const [grade, setGrade] = useState(initialData.grade);
  const [discord, setDiscord] = useState(initialData.discord);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      school: school.trim(),
      grade: grade.trim(),
      discord: discord.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2747]/50 backdrop-blur-xs animate-fadeIn">
      <div className="relative w-full max-w-md bg-white border border-[#E6E1D6] rounded-2xl shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">
              {isVi ? "Tài khoản" : "Account"}
            </p>
            <h3 className="font-editorial text-2xl font-semibold text-[#0F2747] mt-0.5">
              {isVi ? "Chỉnh sửa hồ sơ" : "Edit Profile"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              {isVi ? "Họ và tên *" : "Full Name *"}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
            />
          </div>

          <SchoolSelectDropdown
            value={school}
            onChange={setSchool}
            label={isVi ? "Trường học" : "School"}
            language={language as "vi" | "en"}
            placeholder={isVi ? "VD: THPT Chuyên Lê Hồng Phong" : "e.g. Le Hong Phong High School"}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                {isVi ? "Khối lớp" : "Grade"}
              </label>
              <input
                type="text"
                placeholder={isVi ? "Lớp 11 / 12" : "Grade 11 / 12"}
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                {isVi ? "Biệt danh / Handle" : "Handle"}
              </label>
              <input
                type="text"
                placeholder="@username"
                value={discord}
                onChange={(e) => setDiscord(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#E6E1D6] text-xs font-medium text-[#475569] hover:bg-[#FAF8F4] cursor-pointer"
            >
              {isVi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#FFC83D]" />
              <span>{isVi ? "Lưu thay đổi" : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
