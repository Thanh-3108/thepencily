"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { usePencily } from "@/context/PencilyContext";
import { supabase } from "@/lib/supabaseClient";
import { ArrowLeft, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";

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

  const rawRedirectParam = searchParams.get("redirect");
  const redirectParam =
    rawRedirectParam && rawRedirectParam.startsWith("/") && !rawRedirectParam.startsWith("//")
      ? rawRedirectParam
      : null;
  const isTutorRedirect = Boolean(redirectParam?.includes("tab=become-tutor"));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoggedIn) {
    return (
      <div className="min-h-[100dvh] bg-[#FAF7EE] bg-stationery-grid flex flex-col items-center justify-center p-4 text-center">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-[#0F2747]/12 shadow-pencily-soft space-y-5 animate-fadeIn">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 text-[#15803D] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-editorial text-2xl font-semibold text-[#0F2747]">
              {isVi ? "Bạn đã đăng nhập" : "You are signed in"}
            </h2>
            <p className="text-sm text-[#64748B]">
              {isVi
                ? "Tài khoản The Pencily của bạn hiện đang hoạt động."
                : "Your The Pencily account is active."}
            </p>
          </div>
          <div className="pt-1 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => router.push(redirectParam || "/dashboard")}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <span>{isVi ? "Vào Dashboard" : "Open Dashboard"}</span>
              <ArrowRight className="w-4 h-4 text-[#FFC83D]" />
            </button>
            <Link
              href="/"
              className="w-full py-2.5 px-5 rounded-xl border border-[#E6E1D6] text-[#475569] hover:text-[#0F2747] hover:bg-[#FAF8F4] font-medium text-sm transition-colors"
            >
              {isVi ? "Về trang chủ" : "Back to Home"}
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
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextTarget
      )}`;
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
    <div className="min-h-[100dvh] bg-[#FAF7EE] bg-stationery-grid flex flex-col justify-between text-[#0F2747]">
      <header className="w-full py-5 px-5 sm:px-8 max-w-6xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#384A61] hover:text-[#0F2747] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isVi ? "Trang chủ" : "Home"}</span>
        </Link>
        <Link href="/" aria-label="The Pencily">
          <Logo variant="nav" size="sm" />
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-8">
        <div className="w-full max-w-[440px] bg-white rounded-3xl border border-[#0F2747]/12 shadow-pencily-soft overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#FFC83D] via-[#F7C644] to-[#4F7ECB]" />
          <div className="p-7 sm:p-9 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#4F7ECB]">
              {isTutorRedirect
                ? isVi
                  ? "Ứng tuyển Peer Tutor · The Pencily"
                  : "Peer Tutor Application · The Pencily"
                : isVi
                ? "Cổng học sinh The Pencily"
                : "The Pencily Student Portal"}
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
              {isTutorRedirect
                ? isVi
                  ? "Đăng nhập để đăng ký Peer Tutor"
                  : "Sign in to apply as a Peer Tutor"
                : isVi
                ? "Đăng nhập để bắt đầu học"
                : "Sign in to start learning"}
            </h1>
            <p className="text-sm text-[#5A6C82] leading-relaxed">
              {isTutorRedirect
                ? isVi
                  ? "Đăng nhập nhanh với Google để vào trang đăng ký Peer Tutor trong Dashboard và nộp hồ sơ trực tuyến."
                  : "Sign in with Google to open the Peer Tutor registration workspace inside your Dashboard."
                : isVi
                ? "Một chạm với tài khoản Google để tham gia phòng học Digital SAT & IELTS, tích lũy PP và xuất chứng nhận miễn phí."
                : "One tap with Google to join Digital SAT & IELTS study rooms, earn PP, and export certificates — always free."}
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void handleGoogleAuth()}
              disabled={isSubmitting}
              className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-[#FAF8F4] text-[#0F2747] font-semibold text-sm border border-[#D8D1C4] hover:border-[#0F2747] transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-3 shadow-2xs"
            >
              <GoogleIcon />
              <span>
                {isSubmitting
                  ? isVi
                    ? "Đang chuyển hướng tới Google..."
                    : "Redirecting to Google..."
                  : isVi
                  ? "Tiếp tục với Google"
                  : "Continue with Google"}
              </span>
            </button>
          </div>

          <p className="text-[11px] text-[#94A3B8] leading-relaxed pt-4 border-t border-[#EFECE4]">
            {isVi ? "Bằng việc tiếp tục, bạn đồng ý với " : "By continuing, you agree to our "}
            <Link href="/terms" className="text-[#475569] hover:underline">
              {isVi ? "Điều khoản" : "Terms"}
            </Link>
            {isVi ? " và " : " and "}
            <Link href="/privacy" className="text-[#475569] hover:underline">
              {isVi ? "Chính sách bảo mật" : "Privacy Policy"}
            </Link>
            .
          </p>
          </div>
        </div>
      </main>

      <footer className="w-full py-4 text-center text-xs text-[#94A3B8]">
        The Pencily · Digital SAT &amp; IELTS · 100% phi lợi nhuận
      </footer>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-[#FAF8F4] flex items-center justify-center p-4 text-sm text-[#64748B]">
          Đang tải...
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
