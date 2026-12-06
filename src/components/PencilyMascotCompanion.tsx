"use client";

import React, { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Compass,
  GraduationCap,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import {
  PENCILY_ASSISTANT_SYNC_EVENT,
  clearSyncedAssistantMessages,
  createAssistantMessageId,
  getAssistantAuthHeaders,
  loadSyncedAssistantMessages,
  saveSyncedAssistantMessages,
  type SyncedAssistantMessage,
} from "@/utils/pencilyAssistantSync";

export function PencilyMascotCompanion() {
  const pathname = usePathname();
  const { language } = usePencily();
  const isVi = language === "vi";

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [messages, setMessages] = useState<SyncedAssistantMessage[]>([]);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Sync shared conversation history with SAT Assistant Drawer (general thread)
  useEffect(() => {
    const syncFromStorage = () => {
      setMessages(loadSyncedAssistantMessages());
    };
    syncFromStorage();
    window.addEventListener(PENCILY_ASSISTANT_SYNC_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener(PENCILY_ASSISTANT_SYNC_EVENT, syncFromStorage);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [messages.length, isOpen]);

  // Hide inside SAT exam studio and live video rooms (SAT Studio renders its own synced drawer)
  if (pathname?.startsWith("/sat") || pathname?.startsWith("/room/")) {
    return null;
  }

  const quickActions = isVi
    ? [
        {
          label: "Lộ trình Digital SAT (1300+)",
          sub: "2 lớp Math 700+ & RW 600+",
          prompt:
            "Cho mình biết chi tiết cấu trúc 2 lớp Digital SAT (Math 700+, RW 600+, aim tổng 1300+) và cách luyện đề trên SAT Studio.",
          icon: BookOpen,
        },
        {
          label: "Lộ trình IELTS 4 kỹ năng (6.5+)",
          sub: "4 lớp riêng × 4 buổi",
          prompt:
            "Chương trình IELTS của The Pencily chia 4 lớp kỹ năng (4 buổi/lớp) với mục tiêu Reading/Listening 7.0+ và Speaking/Writing 6.0+ như thế nào?",
          icon: Compass,
        },
        {
          label: "Đăng ký Peer Tutor",
          sub: "Giáo án soạn sẵn & Ban Academic",
          prompt:
            "Hướng dẫn mình quy trình đăng ký làm Peer Tutor SAT/IELTS và Ban Academic duyệt hồ sơ như thế nào?",
          icon: GraduationCap,
        },
        {
          label: "Chiến thuật SAT & Desmos",
          sub: "Quản lý thời gian 2 module",
          prompt:
            "Chia sẻ giúp mình chiến thuật phân bổ thời gian Digital SAT và mẹo dùng Desmos hiệu quả cho mục tiêu 1300+.",
          icon: Lightbulb,
        },
      ]
    : [
        {
          label: "Digital SAT Track (1300+)",
          sub: "2 classes: Math 700+ & RW 600+",
          prompt:
            "Explain The Pencily's 2 Digital SAT classes (Math 700+, RW 600+, overall 1300+) and how to practice in SAT Studio.",
          icon: BookOpen,
        },
        {
          label: "IELTS 4-Skill Classes (6.5+)",
          sub: "4 separate 4-session classes",
          prompt:
            "How do The Pencily's 4 separate 4-session IELTS skill classes (R/L 7.0+, S/W 6.0+, overall 6.5+) work?",
          icon: Compass,
        },
        {
          label: "Become a Peer Tutor",
          sub: "Prepared slides & Ban Academic",
          prompt:
            "How do I apply to become a SAT/IELTS Peer Tutor and get approved by Ban Academic?",
          icon: GraduationCap,
        },
        {
          label: "SAT Pacing & Desmos Tips",
          sub: "2-module adaptive strategy",
          prompt:
            "Give me a concise Digital SAT pacing strategy and high-leverage Desmos shortcuts to reach 1300+.",
          icon: Lightbulb,
        },
      ];

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || isSending) return;

    setErrorText("");
    const userMsg: SyncedAssistantMessage = {
      id: createAssistantMessageId("u"),
      role: "user",
      text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    saveSyncedAssistantMessages(nextHistory);
    setInput("");
    setIsSending(true);

    try {
      const headers = await getAssistantAuthHeaders();
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: "platform",
          language,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        answer?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error ||
            (isVi
              ? "Không thể kết nối tới Trợ lý AI Pencily lúc này."
              : "Unable to reach Pencily AI Assistant right now.")
        );
      }

      const replyText = (data.reply || data.answer || "").trim();
      if (!replyText) {
        throw new Error(
          isVi
            ? "Trợ lý AI chưa trả về nội dung. Vui lòng thử lại."
            : "Assistant returned an empty response. Please try again."
        );
      }

      const updated: SyncedAssistantMessage[] = [
        ...nextHistory,
        {
          id: createAssistantMessageId("m"),
          role: "model",
          text: replyText,
        },
      ];
      setMessages(updated);
      saveSyncedAssistantMessages(updated);
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : isVi
          ? "Không thể kết nối tới Trợ lý AI Pencily."
          : "Unable to reach Pencily AI Assistant."
      );
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-2xl bg-[#142B44] hover:bg-[#1C3B5E] text-white border border-[#F5BC38]/60 shadow-lg text-xs font-bold transition-all hover:-translate-y-0.5 cursor-pointer"
          aria-label={isVi ? "Mở Trợ lý AI Pencily" : "Open Pencily AI Assistant"}
        >
          <span className="w-8 h-8 rounded-xl bg-[#FAF6EE] border border-[#F5BC38]/70 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src="/assets/pencily/owl-eureka.png"
              alt="Pencily AI Owl"
              referrerPolicy="no-referrer"
              className="w-6 h-6 object-contain"
            />
          </span>
          <span className="hidden sm:inline">
            {isVi ? "Trợ lý AI Pencily" : "Pencily AI"}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={isVi ? "Trợ lý AI Pencily" : "Pencily AI Assistant"}
      className="fixed inset-y-0 right-0 z-[70] w-full max-w-[440px] bg-[#FAF6EE] border-l border-[#D8CBB6] shadow-2xl flex flex-col animate-drawer"
    >
      {/* Signature Unified Mascot Header (Synced with SATAssistantDrawer) */}
      <div className="px-4 py-3.5 bg-[#142B44] text-white flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#FAF6EE] border border-[#F5BC38]/70 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
            <img
              src="/assets/pencily/owl-eureka.png"
              alt="The Pencily Study Owl"
              referrerPolicy="no-referrer"
              className="w-9 h-9 object-contain"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight truncate text-white leading-tight">
              {isVi ? "Trợ lý AI Pencily" : "Pencily AI Assistant"}
            </h2>
            <p className="text-[11px] text-[#EBDAC1] truncate mt-0.5">
              {isVi
                ? "Digital SAT · IELTS · Đồng bộ cùng SAT Studio"
                : "Digital SAT · IELTS · Synced with SAT Studio"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              title={isVi ? "Xóa cuộc trò chuyện" : "Clear conversation"}
              aria-label={isVi ? "Xóa cuộc trò chuyện" : "Clear conversation"}
              onClick={() => {
                setMessages([]);
                clearSyncedAssistantMessages();
                setErrorText("");
              }}
              className="p-2 text-[#EBDAC1] hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            aria-label={isVi ? "Đóng Trợ lý AI Pencily" : "Close Pencily AI Assistant"}
            onClick={() => setIsOpen(false)}
            className="p-2 text-[#EBDAC1] hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="pencily-stripe shrink-0" aria-hidden="true" />

      {/* Scrollable Studio Canvas / Conversation Thread */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pencily-studio-bg">
        {messages.length === 0 ? (
          <div className="space-y-5">
            {/* Warm Notebook Welcome Note */}
            <div className="pencily-lined-paper border border-[#E2D5BF] rounded-xl p-4 shadow-[0_2px_0_0_#E7DAC4] flex items-start gap-3">
              <img
                src="/assets/pencily/owl-waving.png"
                alt="The Pencily Owl Tutor"
                referrerPolicy="no-referrer"
                className="w-12 h-auto shrink-0 mt-0.5"
              />
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#142B44]">
                    {isVi
                      ? "Chào bạn! Mình là Cú Pencily"
                      : "Hi! I'm Pencily AI"}
                  </span>
                  <img
                    src="/assets/pencily/sparkles-gold.png"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-5 h-auto shrink-0"
                  />
                </div>
                <p className="text-xs text-[#5C5349] leading-relaxed">
                  {isVi
                    ? "Trợ lý AI hợp nhất cho toàn bộ nền tảng & SAT Studio. Hỏi mình về lộ trình Digital SAT (1300+), 4 lớp kỹ năng IELTS (6.5+), Ban Academic hoặc bài tập bạn đang ôn."
                    : "Unified AI assistant synced across the platform & SAT Studio. Ask about Digital SAT (1300+), 4 IELTS skill classes (6.5+), Ban Academic, or study strategies."}
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-[#142B44]">
                {isVi ? "Gợi ý hỏi nhanh" : "Quick Topics"}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quickActions.map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <button
                      key={qa.label}
                      type="button"
                      disabled={isSending}
                      onClick={() => void handleSend(qa.prompt)}
                      className="pencily-card group p-3.5 text-left rounded-xl hover:border-[#142B44] hover:-translate-y-0.5 transition-all disabled:opacity-50 space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[#FEF6DC] border border-[#F5BC38]/60 flex items-center justify-center text-[#142B44]">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#142B44] group-hover:text-[#D97836] transition-colors">
                        {qa.label}
                      </div>
                      <div className="text-[11px] text-[#5C5349] leading-snug">
                        {qa.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editorial Paper-Plane Flourish */}
            <div className="pt-2 flex justify-center opacity-80 pointer-events-none select-none">
              <img
                src="/assets/pencily/wave-navy-plane.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-40 h-auto"
              />
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`flex items-start gap-2 max-w-[94%] ${
                  msg.role === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                {msg.role === "model" && (
                  <img
                    src="/assets/pencily/owl-eureka.png"
                    alt="Pencily Owl"
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 object-contain shrink-0 mt-1"
                  />
                )}
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-[#142B44] text-white rounded-tr-xs"
                      : "pencily-card text-[#142B44] rounded-tl-xs"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div className="flex items-center gap-2.5 text-xs text-[#5C5349] px-1">
            <img
              src="/assets/pencily/owl-eureka.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-6 h-6 object-contain"
            />
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D97836]" />
            <span className="font-medium">
              {isVi ? "Đang suy nghĩ…" : "Thinking…"}
            </span>
          </div>
        )}

        {errorText && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorText}</span>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="p-3.5 border-t border-[#E2D5BF] bg-[#FFFDF9] space-y-1.5 shrink-0"
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={
              isVi
                ? "Hỏi về Digital SAT, IELTS hoặc cách dùng The Pencily…"
                : "Ask about Digital SAT, IELTS, or The Pencily…"
            }
            className="flex-1 resize-none px-3.5 py-2.5 text-xs bg-[#FAF6EE] border border-[#D8CBB6] rounded-xl focus:outline-none focus:border-[#142B44] focus:bg-white text-[#142B44] placeholder:text-[#8C7D6B]"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label={isVi ? "Gửi tin nhắn" : "Send message"}
            className="h-10 w-10 rounded-xl bg-[#D97836] text-white hover:bg-[#C26323] disabled:bg-[#C7BDB1] transition-colors flex items-center justify-center shrink-0 shadow-[0_2px_0_0_rgba(20,43,68,0.18)] cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="text-[10px] text-[#8C7D6B] px-1">
          {isVi
            ? "Nhấn Enter để gửi · Shift+Enter để xuống dòng"
            : "Press Enter to send · Shift+Enter for new line"}
        </div>
      </form>
    </div>
  );
}
