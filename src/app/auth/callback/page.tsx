"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
let exchange: { code: string; result: ReturnType<NonNullable<typeof supabase>["auth"]["exchangeCodeForSession"]> } | null = null;
export default function AuthCallback() {
  const [error, setError] = useState(""); const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!supabase) { queueMicrotask(() => setError("Supabase chưa sẵn sàng.")); return; }
    const url = new URL(window.location.href);
    const code = url.searchParams.get("code");
    const nextParam = url.searchParams.get("next");
    const safeNext =
      nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
        ? nextParam
        : "/onboarding";
    const isRecovery = url.searchParams.get("recovery") === "1";

    let active = true;
    if (code) {
      if (exchange?.code !== code) exchange = { code, result: supabase.auth.exchangeCodeForSession(code) };
      void exchange.result.then(({ error: result }) => {
        if (!active) return;
        if (result) setError(result.message);
        else if (isRecovery) setRecovery(true);
        else window.location.replace(safeNext);
      });
    } else {
      void supabase.auth.getSession().then(({ data, error: sessionErr }) => {
        if (!active) return;
        if (sessionErr) setError(sessionErr.message);
        else if (data.session) {
          if (isRecovery) setRecovery(true);
          else window.location.replace(safeNext);
        } else {
          setError("Liên kết đăng nhập không hợp lệ hoặc đã hết hạn.");
        }
      });
    }
    return () => { active = false; };
  }, []);
  async function reset(event: React.FormEvent) {
    event.preventDefault(); if (!supabase) return; setBusy(true);
    const { error: result } = await supabase.auth.updateUser({ password });
    if (result) { setError(result.message); setBusy(false); } else window.location.replace("/dashboard");
  }
  return <main className="min-h-screen bg-[#FFF9EF] p-8 text-[#0F2747]"><div className="max-w-lg mx-auto space-y-5"><h1 className="text-2xl font-bold">{recovery ? "Đặt mật khẩu mới" : "Hoàn tất đăng nhập"}</h1>{error ? <p role="alert">{error}</p> : !recovery && <p>Đang xác thực phiên đăng nhập…</p>}{recovery && <form onSubmit={reset} className="space-y-4"><label className="block">Mật khẩu mới<input type="password" minLength={8} autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="block w-full border-2 border-slate-300 p-3"/></label><button disabled={busy} className="bg-[#0F2747] text-white p-3">Lưu mật khẩu</button></form>}<Link href="/signin" className="underline">Quay lại đăng nhập</Link></div></main>;
}
