"use client";

import React, { useCallback, useEffect, useState } from "react";
import { X, RefreshCw, ExternalLink, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { usePencily } from "@/context/PencilyContext";
import {
  isReviewer,
  STATUS_LABELS,
  CATEGORY_LABELS,
  type TutorApplication,
  type PlatformClass,
} from "@/lib/platform";

type Application = TutorApplication & { users?: { age: number | null; school: string } };
interface Queue {
  classes: PlatformClass[];
  applications: Application[];
  pendingNotifications: { id: string; last_error: string | null }[];
}

export function AcademicWorkspace() {
  const { user } = usePencily();
  const [queue, setQueue] = useState<Queue>({
    classes: [],
    applications: [],
    pendingNotifications: [],
  });
  const [selected, setSelected] = useState<
    { kind: "tutor"; value: Application } | { kind: "class"; value: PlatformClass } | null
  >(null);
  const [feedback, setFeedback] = useState("");
  const [verified, setVerified] = useState(false);
  const [demo, setDemo] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setQueue(await api<Queue>("/api/academic"));
  }, []);

  useEffect(() => {
    if (!isReviewer(user.platformRole)) return;
    let active = true;
    void api<Queue>("/api/academic")
      .then((result) => {
        if (active) setQueue(result);
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      });
    return () => {
      active = false;
    };
  }, [user.platformRole, user.id]);

  async function review(action: string) {
    if (!selected) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await api<{ notification?: { pending: boolean } }>("/api/academic", {
        method: "POST",
        body: JSON.stringify({
          target: selected.kind,
          id: selected.value.id,
          action,
          feedback,
          verifiedIdentity: verified,
          observedDemo: verified,
          demoDate: demo ? new Date(demo).toISOString() : undefined,
        }),
      });
      setSelected(null);
      await load();
      setMessage(
        result.notification?.pending
          ? "Đã duyệt lớp. Thông báo tự động đang chờ gửi."
          : "Đã lưu quyết định và nhật ký kiểm duyệt."
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Không thể lưu quyết định."
      );
    } finally {
      setBusy(false);
    }
  }

  function open(value: NonNullable<typeof selected>) {
    setSelected(value);
    setFeedback("");
    setVerified(false);
    setDemo("");
  }

  if (!isReviewer(user.platformRole)) {
    return (
      <div className="rounded-2xl bg-white border border-[#E6E1D6] p-6 text-sm text-[#475569] flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-[#B45309] shrink-0" />
        <span>
          Khu vực dành cho ban Academic. Quyền được cấp từ hệ thống quản trị.
        </span>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
            Academic · Thẩm định & Duyệt lớp
          </h2>
          <p className="text-sm text-[#64748B] mt-1">
            Kiểm duyệt hồ sơ Peer Tutor, đề cương bài giảng và lịch dự giờ demo.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] text-[#0F2747] border border-[#E6E1D6] text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
          onClick={() => {
            void load().catch((error) => setMessage(error.message));
          }}
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#64748B]" />
          <span>Tải lại hàng đợi</span>
        </button>
      </div>

      {message && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-white border border-[#D5CEC0] text-sm text-[#0F2747]"
        >
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white border border-[#E6E1D6] p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[#EFECE4]">
            <h3 className="text-base font-semibold text-[#0F2747]">Hồ sơ Tutor</h3>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {queue.applications.length}
            </span>
          </div>
          {queue.applications.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4">Không có hồ sơ chờ duyệt.</p>
          ) : (
            <div className="space-y-2.5">
              {queue.applications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => open({ kind: "tutor", value: item })}
                  className="block w-full rounded-xl bg-[#FAF8F4] hover:bg-[#F3EFE6] border border-[#E6E1D6] p-4 text-left transition-colors cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[#0F2747]">{item.full_name}</p>
                  <p className="text-xs text-[#64748B] mt-1">
                    {item.subjects} · {item.users?.age ?? "Chưa có"} tuổi · {item.users?.school}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white border border-[#E6E1D6] p-5 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[#EFECE4]">
            <h3 className="text-base font-semibold text-[#0F2747]">Đề cương / Demo</h3>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {queue.classes.length}
            </span>
          </div>
          {queue.classes.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4">Không có đề cương chờ duyệt.</p>
          ) : (
            <div className="space-y-2.5">
              {queue.classes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => open({ kind: "class", value: item })}
                  className="block w-full rounded-xl bg-[#FAF8F4] hover:bg-[#F3EFE6] border border-[#E6E1D6] p-4 text-left transition-colors cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[#0F2747]">{item.title}</p>
                  <p className="text-xs text-[#64748B] mt-1">
                    {item.tutor_name} · {STATUS_LABELS[item.status]}
                  </p>
                  <p className="text-xs font-mono text-[#64748B] mt-1">
                    {item.demo_date
                      ? `Demo: ${new Date(item.demo_date).toLocaleString("vi-VN")}`
                      : `Lịch học: ${new Date(item.scheduled_time).toLocaleString("vi-VN")}`}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {queue.pendingNotifications.length > 0 && (
        <section className="rounded-2xl bg-white border border-[#E6E1D6] p-5 flex items-center justify-between gap-4">
          <div className="text-sm text-[#0F2747]">
            Hàng đợi thông báo lớp học:{" "}
            <strong className="font-mono tabular-nums">
              {queue.pendingNotifications.length}
            </strong>
          </div>
          <button
            type="button"
            className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            onClick={() => {
              void api("/api/academic", {
                method: "POST",
                body: JSON.stringify({ target: "notifications" }),
              })
                .then(() => load())
                .catch((error) => setMessage(error.message));
            }}
          >
            Thử gửi lại thông báo
          </button>
        </section>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F2747]/45 backdrop-blur-[2px]">
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Kiểm duyệt Academic"
            className="w-full max-w-2xl overflow-y-auto bg-white border-l border-[#E6E1D6] shadow-2xl p-6 space-y-5 animate-drawer"
          >
            <header className="flex items-start justify-between gap-3 pb-4 border-b border-[#EFECE4]">
              <h3 className="font-editorial text-xl font-semibold text-[#0F2747]">
                {selected.kind === "tutor" ? selected.value.full_name : selected.value.title}
              </h3>
              <button
                type="button"
                aria-label="Đóng kiểm duyệt"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            {selected.kind === "tutor" ? (
              <div className="space-y-3 text-sm text-[#475569]">
                <p className="font-semibold text-[#0F2747]">{selected.value.subjects}</p>
                <p className="whitespace-pre-wrap leading-relaxed">{selected.value.motivation}</p>
                <p className="text-xs text-[#64748B]">
                  {selected.value.users?.age ? `Tuổi: ${selected.value.users.age}` : "Hồ sơ Peer Tutor"}
                </p>
                {selected.value.credentials_url && (
                  <a
                    href={selected.value.credentials_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>Mở minh chứng học thuật</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <div className="space-y-4 text-sm text-[#475569]">
                {(
                  [
                    ["objectives", "Mục tiêu"],
                    ["main_topics", "Nội dung chính"],
                    ["interactive_activities", "Hoạt động tương tác"],
                    ["practice_exercises", "Bài tập"],
                    ["reference_sources", "Nguồn tham khảo"],
                  ] as const
                ).map(([key, label]) => (
                  <section key={key}>
                    <h4 className="text-xs font-semibold text-[#0F2747]">{label}</h4>
                    <p className="whitespace-pre-wrap mt-1 text-sm leading-relaxed">
                      {selected.value[key] || "Không có"}
                    </p>
                  </section>
                ))}
                <div className="flex flex-wrap gap-4 pt-2">
                  {selected.value.materials_url && (
                    <a
                      href={selected.value.materials_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      <span>Mở tài liệu / slide</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {selected.value.meet_url && (
                    <a
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2747] hover:underline"
                      href={selected.value.meet_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>Mở phòng Voice</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <p className="text-xs font-mono text-[#64748B]">
                  {CATEGORY_LABELS[selected.value.category] || selected.value.category.toUpperCase()} ·{" "}
                  {new Date(selected.value.scheduled_time).toLocaleString("vi-VN")}
                </p>
              </div>
            )}

            <div className="space-y-3 pt-4 border-t border-[#EFECE4]">
              <label className="block text-xs font-medium text-[#334155]">
                Nhận xét bắt buộc
                <textarea
                  required
                  maxLength={4000}
                  rows={4}
                  className="block w-full rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none p-3 mt-1.5 text-sm text-[#0F2747]"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={(e) => setVerified(e.target.checked)}
                  className="rounded border-[#D8D1C4]"
                />
                <span>
                  {selected.kind === "tutor"
                    ? "Đã kiểm tra danh tính, tuổi và minh chứng chuyên môn"
                    : "Đã dự giờ demo và kiểm tra giáo án"}
                </span>
              </label>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={busy || !feedback.trim() || !verified}
                  className="px-4 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  onClick={() => review("approve")}
                >
                  Phê duyệt
                </button>
                <button
                  type="button"
                  disabled={busy || !feedback.trim()}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] text-[#0F2747] text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  onClick={() => review(selected.kind === "tutor" ? "reject" : "revise")}
                >
                  Yêu cầu bổ sung
                </button>
              </div>
            </div>

            {selected.kind === "class" && (
              <section className="border-t border-[#EFECE4] pt-4 space-y-3">
                <label className="block text-xs font-medium text-[#334155]">
                  Đề xuất đổi lịch demo
                  <input
                    type="datetime-local"
                    value={demo}
                    onChange={(e) => setDemo(e.target.value)}
                    className="block rounded-xl border border-[#D8D1C4] focus:border-[#0F2747] focus:outline-none p-2.5 mt-1.5 w-full text-xs font-mono"
                  />
                </label>
                <button
                  type="button"
                  disabled={busy || !demo || !feedback.trim()}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] text-xs font-semibold text-[#0F2747] disabled:opacity-50 cursor-pointer"
                  onClick={() => review("reschedule")}
                >
                  Yêu cầu đổi lịch
                </button>
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
