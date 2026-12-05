"use client";

import { useState } from "react";
import { usePencily } from "@/context/PencilyContext";
import { detectVoicePlatform, VOICE_PLATFORM_LABELS } from "@/lib/platform";

export function ClassCatalog({ onCreate }: { onCreate: () => void }) {
  const {
    classes,
    backendAuthenticated,
    canHostClasses,
    registeredClassIds,
    registerClass,
    cancelClassRegistration,
    refreshClasses,
  } = usePencily();
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold">Phòng học SAT & IELTS</h2>
          <p className="text-sm mt-2">
            Học trực tuyến miễn phí qua Discord, Google Meet hoặc Zoom cùng Peer Tutor.
          </p>
        </div>
        {canHostClasses && (
          <button
            type="button"
            onClick={onCreate}
            className="border-2 border-slate-300 bg-white p-3 cursor-pointer"
          >
            Mở phòng học
          </button>
        )}
      </header>
      <div className="flex gap-3">
        <label className="flex-1">
          Tìm lớp
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block mt-1 w-full bg-white border-2 border-slate-300 p-3"
          />
        </label>
        <button
          type="button"
          className="underline cursor-pointer"
          onClick={() => {
            void refreshClasses().catch((reason) => setError(reason.message));
          }}
        >
          Tải lại
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!classes.length && (
        <p className="border-2 border-slate-300 bg-white p-8">
          Chưa có phòng học nào đang mở.
        </p>
      )}
      <div className="grid md:grid-cols-2 gap-4">
        {classes
          .filter(
            (item) =>
              ["approved", "live"].includes(item.status || "") &&
              (item.title + " " + item.tutorName)
                .toLowerCase()
                .includes(search.toLowerCase())
          )
          .map((item) => {
            const voiceName = VOICE_PLATFORM_LABELS[detectVoicePlatform(item.meetUrl, item.platform)];
            return (
              <article
                key={item.id}
                className="border-2 border-slate-300 bg-white p-5 space-y-3"
              >
                <p className="text-xs font-bold">
                  {item.status === "live" ? "Đang học" : "Đang mở"} · {voiceName}
                </p>
                <h3 className="text-xl font-bold">{item.title}</h3>
                {item.description && <p className="text-sm">{item.description}</p>}
                <p className="text-sm">
                  Tutor: {item.tutorName} ·{" "}
                  {new Date(item.schedule).toLocaleString("vi-VN")}
                </p>
                <p className="text-xs">
                  {item.enrolledCount} lượt ghi danh · Sĩ số tối đa {item.maxSeats}
                </p>
                <div className="flex flex-wrap gap-3">
                  {item.meetUrl && (
                    <a
                      className="bg-[#0F2747] text-white px-4 py-2"
                      href={item.meetUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Vào {voiceName}
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={!backendAuthenticated}
                    className="border-2 border-slate-300 p-2 disabled:opacity-50"
                    onClick={() => {
                      if (registeredClassIds.includes(item.id))
                        void cancelClassRegistration(item.id);
                      else void registerClass(item.id);
                    }}
                  >
                    {registeredClassIds.includes(item.id) ? "Hủy ghi danh" : "Ghi danh"}
                  </button>
                </div>
              </article>
            );
          })}
      </div>
    </section>
  );
}
