"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePencily } from "@/context/PencilyContext";
import { Logo, OwlMascot } from "@/components/Logo";
import {
  User,
  GraduationCap,
  Building2,
  ArrowRight,
  CheckCircle2,
  Award,
  ChevronLeft,
  Languages,
  Check,
} from "lucide-react";

const GRADES_VI = ["Lớp 10", "Lớp 11", "Lớp 12", "Đại học / Khác"];
const GRADES_EN = ["Grade 10", "Grade 11", "Grade 12", "College / Other"];

const SUBJECT_OPTIONS = [
  { id: "toan", nameVi: "Toán học", nameEn: "Mathematics" },
  { id: "ly", nameVi: "Vật lý", nameEn: "Physics" },
  { id: "hoa", nameVi: "Hóa học", nameEn: "Chemistry" },
  { id: "sinh", nameVi: "Sinh học", nameEn: "Biology" },
  { id: "van", nameVi: "Ngữ văn", nameEn: "Literature" },
  { id: "anh", nameVi: "IELTS & Digital SAT", nameEn: "IELTS & Digital SAT" },
  { id: "dgnl", nameVi: "ĐGNL ĐHQG", nameEn: "Competency Exam" },
  { id: "tin", nameVi: "Tin học / Lập trình", nameEn: "Computer Science" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, completeProfile, updateUser, language, setLanguage, backendAuthenticated } =
    usePencily();
  const isVi = language === "vi";

  const initialHydratedName =
    user.realName ||
    (user.name !== "Học sinh Pencily" && !user.name.includes("#") ? user.name : "");
  const initialHasSchool = Boolean(user.school && user.school !== "Chưa cập nhật");

  const [step, setStep] = useState<1 | 2 | 3 | 4>(
    initialHydratedName && initialHasSchool ? 3 : 1
  );
  const [realName, setRealName] = useState(initialHydratedName);
  const [customDisplayName, setCustomDisplayName] = useState("");
  const [age, setAge] = useState(user.age ? String(user.age) : "17");
  const [school, setSchool] = useState(initialHasSchool ? user.school : "");
  const [grade, setGrade] = useState(user.grade !== "Học sinh" ? user.grade : "Lớp 11");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(["toan", "anh"]);
  const [roleIntent, setRoleIntent] = useState<"learner" | "tutor_candidate">("learner");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentUserKey = `${user.realName ?? ""}|${user.name}|${user.school}|${user.grade}`;
  const [syncedUserKey, setSyncedUserKey] = useState(currentUserKey);
  if (currentUserKey !== syncedUserKey) {
    setSyncedUserKey(currentUserKey);
    const hydratedName =
      user.realName ||
      (user.name !== "Học sinh Pencily" && !user.name.includes("#") ? user.name : "");
    if (hydratedName) setRealName(hydratedName);
    if (user.school && user.school !== "Chưa cập nhật") setSchool(user.school);
    if (user.grade && user.grade !== "Học sinh") setGrade(user.grade);
    if (user.school && user.school !== "Chưa cập nhật" && hydratedName) {
      setStep((prev) => (prev < 3 ? 3 : prev));
    }
  }

  const getGivenName = (fullName: string) => {
    if (!fullName) return "";
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    return parts.length > 0 ? parts[parts.length - 1] : "";
  };

  const defaultDisplayName = getGivenName(realName);
  const effectiveDisplayName = (customDisplayName.trim() || defaultDisplayName).slice(0, 9);

  const toggleSubject = (id: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleNextStep = () => {
    setErrorMessage(null);
    if (step === 1) {
      if (!realName.trim() || realName.trim().length < 2) {
        setErrorMessage(
          isVi
            ? "Vui lòng nhập Họ và tên của bạn để tiếp tục."
            : "Please enter your full name to proceed."
        );
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!school.trim()) {
        setErrorMessage(
          isVi
            ? "Vui lòng nhập tên trường bạn đang theo học."
            : "Please enter your school name."
        );
        return;
      }
      setStep(3);
    } else if (step === 3) {
      completeProfile({
        realName: realName.trim(),
        displayName: effectiveDisplayName || undefined,
        age: age ? Number(age) : 17,
        school: school.trim(),
        grade,
      });

      if (roleIntent === "tutor_candidate") {
        updateUser({
          role: isVi ? "Ứng viên Peer Tutor" : "Peer Tutor Candidate",
        });
      }
      setStep(4);
    }
  };

  const gradesList = isVi ? GRADES_VI : GRADES_EN;

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#0F2747] flex flex-col justify-between">
      <header className="max-w-3xl w-full mx-auto px-5 py-6 flex items-center justify-between">
        <Link href="/" title={isVi ? "Về trang chủ" : "Back to Home"}>
          <Logo variant="nav" size="sm" />
        </Link>

        <div className="flex items-center gap-3">
          {step <= 3 && (
            <span className="font-mono text-xs font-medium text-[#64748B] tabular-nums">
              {isVi ? `Bước ${step} / 3` : `Step ${step} / 3`}
            </span>
          )}
          <button
            type="button"
            onClick={() => setLanguage(isVi ? "en" : "vi")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F3EFE6] border border-[#E6E1D6] text-xs font-medium text-[#475569] cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{isVi ? "EN" : "VI"}</span>
          </button>
        </div>
      </header>

      <main className="max-w-2xl w-full mx-auto px-5 py-4 flex-1 flex flex-col justify-center">
        <div className="bg-white rounded-2xl p-6 sm:p-9 border border-[#E6E1D6] shadow-pencily-soft space-y-6">
          {/* Progress Bar */}
          {step <= 3 && (
            <div className="w-full h-1 bg-[#EFECE4] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F2747] transition-all duration-300"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          )}

          {!backendAuthenticated && step < 4 && (
            <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#475569]">
              <span>
                {isVi
                  ? "Bạn đang thiết lập ở chế độ khách. Đăng nhập để lưu hồ sơ và chứng nhận lâu dài."
                  : "Guest mode active. Sign in to permanently save your profile and certificates."}
              </span>
              <Link
                href="/signin"
                className="font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
              >
                {isVi ? "Đăng nhập" : "Sign in"}
              </Link>
            </div>
          )}

          {/* Header with Owl */}
          <div className="flex items-start gap-4 pb-5 border-b border-[#EFECE4]">
            <OwlMascot size="sm" />
            <div className="space-y-1">
              <h1 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0F2747]">
                {step === 1 && (isVi ? "Chào bạn mới, chúng mình xưng hô thế nào?" : "Welcome! How should we address you?")}
                {step === 2 && (isVi ? "Bạn đang học trường nào và khối mấy?" : "Which school & grade are you in?")}
                {step === 3 && (isVi ? "Môn học quan tâm & mục tiêu của bạn" : "Subjects & learning goal")}
                {step === 4 && (isVi ? "Hồ sơ của bạn đã sẵn sàng" : "Your profile is ready")}
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B]">
                {step === 1 && (isVi ? "Giúp bạn học và Peer Tutor dễ nhận diện bạn trong phòng học." : "Helps peers and tutors recognize you in live rooms.")}
                {step === 2 && (isVi ? "Kết nối học sinh khắp các trường THPT cùng chung mục tiêu." : "Connect with students across schools sharing your goals.")}
                {step === 3 && (isVi ? "Ưu tiên hiển thị các lớp học và bài giảng phù hợp với bạn." : "We tailor class recommendations to your interests.")}
                {step === 4 && (isVi ? "Chào mừng bạn gia nhập cộng đồng học tập The Pencily." : "Welcome to The Pencily peer-learning community.")}
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {errorMessage}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  {isVi ? "Họ và tên *" : "Full Name *"}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder={isVi ? "VD: Nguyễn Hoàng Minh" : "e.g. Alex Nguyen"}
                    value={realName}
                    onChange={(e) => setRealName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    {isVi ? "Tên gọi ngắn trong phòng (tối đa 9 ký tự)" : "Short Room Name (max 9 chars)"}
                  </label>
                  <input
                    type="text"
                    maxLength={9}
                    placeholder={defaultDisplayName || (isVi ? "VD: Minh" : "e.g. Alex")}
                    value={customDisplayName}
                    onChange={(e) => setCustomDisplayName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    {isVi ? "Độ tuổi" : "Age"}
                  </label>
                  <input
                    type="number"
                    min={12}
                    max={25}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm font-mono text-[#0F2747]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  {isVi ? "Trường bạn đang học *" : "School *"}
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder={isVi ? "VD: THPT Gia Định, THPT Chuyên Lê Hồng Phong..." : "e.g. Le Hong Phong High School"}
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none text-sm text-[#0F2747]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-2">
                  {isVi ? "Khối lớp" : "Grade Level"}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {gradesList.map((g) => {
                    const active = grade === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGrade(g)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#0F2747] text-white border-[#0F2747]"
                            : "bg-white text-[#475569] border-[#E6E1D6] hover:border-[#0F2747]"
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-2">
                  {isVi ? "Môn học bạn quan tâm" : "Subjects of Interest"}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SUBJECT_OPTIONS.map((sub) => {
                    const active = selectedSubjects.includes(sub.id);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => toggleSubject(sub.id)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-medium border text-left flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#0F2747] text-white border-[#0F2747]"
                            : "bg-white text-[#475569] border-[#E6E1D6] hover:border-[#0F2747]"
                        }`}
                      >
                        <span className="truncate">{isVi ? sub.nameVi : sub.nameEn}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#FFC83D] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-2">
                  {isVi ? "Vai trò ban đầu" : "Initial Role"}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRoleIntent("learner")}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                      roleIntent === "learner"
                        ? "bg-[#FAF8F4] border-[#0F2747]"
                        : "bg-white border-[#E6E1D6] hover:border-[#C9C1B0]"
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm text-[#0F2747] mb-1">
                      <GraduationCap className="w-4 h-4 text-[#2563EB]" />
                      <span>{isVi ? "Học viên" : "Learner"}</span>
                    </div>
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      {isVi
                        ? "Tham gia lớp học nhóm nhỏ, luyện Digital SAT và ôn tài liệu."
                        : "Join small-group rooms, practice Digital SAT, and review notes."}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRoleIntent("tutor_candidate")}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                      roleIntent === "tutor_candidate"
                        ? "bg-[#FAF8F4] border-[#0F2747]"
                        : "bg-white border-[#E6E1D6] hover:border-[#C9C1B0]"
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm text-[#0F2747] mb-1">
                      <Award className="w-4 h-4 text-[#B45309]" />
                      <span>{isVi ? "Thử sức làm Peer Tutor" : "Peer Tutor Candidate"}</span>
                    </div>
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      {isVi
                        ? "Chia sẻ môn học thế mạnh và tích lũy hồ sơ giờ hoạt động."
                        : "Teach your strengths and build a verified service portfolio."}
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#15803D] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="font-editorial text-2xl font-semibold text-[#0F2747]">
                  {isVi ? `Chào mừng ${effectiveDisplayName}!` : `Welcome, ${effectiveDisplayName}!`}
                </h2>
                <p className="text-sm text-[#64748B]">
                  {school} · {grade}
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-sm font-semibold cursor-pointer"
              >
                <span>{isVi ? "Vào Dashboard học tập" : "Open Study Dashboard"}</span>
                <ArrowRight className="w-4 h-4 text-[#FFC83D]" />
              </button>
            </div>
          )}

          {step < 4 && (
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#EFECE4]">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4) : 1));
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-[#E6E1D6] text-xs font-medium text-[#475569] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{isVi ? "Quay lại" : "Back"}</span>
                </button>
              ) : (
                <Link
                  href="/dashboard"
                  className="text-xs font-medium text-[#64748B] hover:text-[#0F2747]"
                >
                  {isVi ? "Bỏ qua lúc này" : "Skip for now"}
                </Link>
              )}

              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-sm font-semibold cursor-pointer"
              >
                <span>
                  {step === 3
                    ? isVi
                      ? "Hoàn tất hồ sơ"
                      : "Complete Profile"
                    : isVi
                    ? "Tiếp tục"
                    : "Continue"}
                </span>
                <ArrowRight className="w-4 h-4 text-[#FFC83D]" />
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="max-w-3xl w-full mx-auto px-5 py-5 text-center text-xs text-[#94A3B8]">
        The Pencily · 100% phi lợi nhuận
      </footer>
    </div>
  );
}
