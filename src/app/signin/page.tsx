"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { usePencily } from "@/context/PencilyContext";
import { supabase } from "@/lib/supabaseClient";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoggedIn, language } = usePencily();
  const isVi = language === "vi";

  const modeParam = searchParams.get("mode");
  const redirectParam = searchParams.get("redirect");

  const [authMode, setAuthMode] = useState<"signin" | "register">(
    modeParam === "register" || modeParam === "signup" ? "register" : "signin"
  );

  useEffect(() => {
    if (modeParam === "register" || modeParam === "signup") {
      setAuthMode("register");
    } else if (modeParam === "signin") {
      setAuthMode("signin");
    }
  }, [modeParam]);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoggedIn) {
    return (
      <div className="h-[100dvh] bg-[#FFF9EF] flex flex-col items-center justify-center p-4 text-center">
        <div className="max-w-md w-full bg-white rounded-3xl p-7 sm:p-9 border border-[#E6DEC8] shadow-pencily-soft space-y-4 animate-fade-quick">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0F2747]">
            {isVi ? "Bạn đã đăng nhập!" : "Already Signed In!"}
          </h2>
          <p className="text-xs sm:text-sm text-[#526277]">
            {isVi
              ? "Tài khoản The Pencily của bạn hiện đang hoạt động."
              : "Your The Pencily account is active."}
          </p>
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              onClick={() => router.push(redirectParam || "/dashboard")}
              className="w-full py-3 px-5 rounded-full bg-[#0F2747] hover:bg-[#193B6B] text-white font-semibold text-xs sm:text-sm shadow-tactile-navy transition cursor-pointer"
            >
              {isVi ? "Vào Dashboard ngay →" : "Go to Dashboard →"}
            </button>
            <Link
              href="/"
              className="w-full py-2.5 px-5 rounded-full border border-[#E6DEC8] text-[#0F2747] hover:bg-[#FAF7EE] font-semibold text-xs sm:text-sm transition cursor-pointer"
            >
              {isVi ? "Về Trang chủ" : "Back to Home"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleGoogleAuth = async () => {
    setErrorMessage(null);
    if (!supabase) {
      setErrorMessage(
        isVi
          ? "Hệ thống xác thực Google chưa sẵn sàng trên môi trường này."
          : "Google authentication is not configured in this environment."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const nextTarget = redirectParam || "/onboarding";
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextTarget)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setErrorMessage(error.message);
        setIsSubmitting(false);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : isVi
          ? "Không thể kết nối Google Sign-In. Vui lòng thử lại."
          : "Could not start Google Sign-In. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-[100dvh] max-h-[100dvh] bg-[#FFF9EF] flex flex-col justify-between overflow-y-auto selection:bg-[#FFC83D] selection:text-[#0F2747]">
      {/* Top Header */}
      <header className="w-full py-3 px-4 sm:px-8 max-w-6xl mx-auto flex items-center justify-between shrink-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2747] hover:text-[#4F7ECB] transition group cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
          <span>{isVi ? "Trang chủ" : "Home"}</span>
        </Link>
        <Link href="/" title="The Pencily">
          <Logo variant="nav" size="sm" />
        </Link>
      </header>

      {/* Main Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[460px] bg-white rounded-3xl border border-[#E6DEC8] shadow-pencily-soft p-6 sm:p-8 space-y-5">
          {/* Header titles */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFF6DC] text-amber-800 text-[11px] font-semibold">
              <span>{isVi ? "Cổng Học Sinh The Pencily" : "The Pencily Portal"}</span>
            </div>
            <h1 className="text-2xl sm:text-[26px] font-bold text-[#0F2747] tracking-tight">
              {authMode === "signin"
                ? isVi
                  ? "Chào mừng bạn quay lại"
                  : "Welcome Back"
                : isVi
                ? "Tạo tài khoản miễn phí"
                : "Create Free Account"}
            </h1>
            <p className="text-xs sm:text-sm text-[#526277] leading-relaxed">
              {authMode === "signin"
                ? isVi
                  ? "Đăng nhập nhanh chỉ với 1 chạm bằng tài khoản Google."
                  : "Sign in in one tap with your Google account."
                : isVi
                ? "Không cần nhớ mật khẩu — đăng ký bằng Google rồi cập nhật họ tên, trường và khối lớp ngay sau đó."
                : "No password required — continue with Google and set up your name, school, and grade next."}
            </p>
          </div>

          {/* Capsule Tabs */}
          <div className="grid grid-cols-2 p-1 bg-[#FAF7EE] rounded-full border border-[#E6DEC8] gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("signin");
                setErrorMessage(null);
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-full transition cursor-pointer text-center ${
                authMode === "signin"
                  ? "bg-[#0F2747] text-white shadow-xs"
                  : "text-[#526277] hover:text-[#0F2747]"
              }`}
            >
              {isVi ? "Đăng nhập" : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setErrorMessage(null);
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-full transition cursor-pointer text-center ${
                authMode === "register"
                  ? "bg-[#0F2747] text-white shadow-xs"
                  : "text-[#526277] hover:text-[#0F2747]"
              }`}
            >
              {isVi ? "Tạo tài khoản mới" : "Create Account"}
            </button>
          </div>

          {/* Error alert */}
          {errorMessage && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-fade-quick">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>{errorMessage}</div>
            </div>
          )}

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={() => void handleGoogleAuth()}
            disabled={isSubmitting}
            className="w-full py-3.5 px-5 rounded-full bg-white hover:bg-[#FAF7EE] text-[#0F2747] font-bold text-sm border-2 border-[#0F2747]/15 hover:border-[#0F2747] shadow-pencily-soft transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-3 active:scale-[0.99]"
          >
            <GoogleIcon />
            <span>
              {isSubmitting
                ? isVi
                  ? "Đang chuyển hướng tới Google..."
                  : "Redirecting to Google..."
                : authMode === "signin"
                ? isVi
                  ? "Tiếp tục với Google"
                  : "Continue with Google"
                : isVi
                ? "Đăng ký nhanh với Google"
                : "Sign up with Google"}
            </span>
          </button>

          {/* Onboarding info */}
          <div className="p-3.5 rounded-2xl bg-[#FAF7EE] border border-[#E6DEC8] text-xs text-[#526277] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              {isVi
                ? "Lần đầu tham gia, bạn sẽ được chuyển tới bước hoàn thiện hồ sơ (Họ tên, Trường học, Khối lớp & Môn quan tâm) trong 30 giây."
                : "First-time learners will be guided through a quick 30-second profile setup (Name, School, Grade & Focus Subjects)."}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-2.5 text-center text-[11px] text-[#687280] shrink-0">
        The Pencily: Built by Students, For Students.
      </footer>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[100dvh] bg-[#FFF9EF] flex items-center justify-center p-4 text-[#0F2747]">
          <div className="text-xs font-bold font-mono">Loading The Pencily Portal...</div>
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
