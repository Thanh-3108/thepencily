"use client";

import React, { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { X, Send } from "lucide-react";
import { OwlMascot } from "./Logo";
import { usePencily } from "@/context/PencilyContext";

interface Message {
  id: string;
  role: "assistant" | "user";
  text: string;
}

function getLocalAnswer(query: string, isVi: boolean): string {
  const q = query.toLowerCase();
  if (q.includes("sat") || q.includes("bluebook")) {
    return isVi
      ? "Bạn có thể vào mục Digital SAT trên thanh điều hướng để làm đề mô phỏng Bluebook hoàn chỉnh, đầy đủ đồng hồ và bảng công thức."
      : "Head to Digital SAT in the navigation bar to practice full Bluebook-style modules with timers and math tools.";
  }
  if (q.includes("tutor") || q.includes("dạy") || q.includes("đăng ký")) {
    return isVi
      ? "Để trở thành Peer Tutor, bạn vào Dashboard → Đăng ký Tutor hoặc Kênh Peer Tutor để nộp hồ sơ và chọn môn thế mạnh."
      : "Open Dashboard → Apply as Tutor or Tutor Studio to submit your application and pick the subjects you want to teach.";
  }
  if (q.includes("pp") || q.includes("điểm") || q.includes("quà") || q.includes("shop")) {
    return isVi
      ? "Bạn tích lũy Pencily Points (PP) khi tham gia buổi học (+10 PP), đề xuất chuyên đề (+5 PP) hoặc đứng lớp Tutor (+30 PP/giờ), sau đó đổi sổ tay và buổi cố vấn 1-1 tại Cửa hàng PP."
      : "Earn Pencily Points (PP) by attending rooms (+10 PP), requesting topics (+5 PP), or hosting as a tutor (+30 PP/hr), then redeem them in the PP Shop.";
  }
  if (q.includes("phí") || q.includes("tiền") || q.includes("free")) {
    return isVi
      ? "The Pencily là cộng đồng học tập phi lợi nhuận 100% — tất cả các buổi học nhóm, bài giảng và chứng nhận đều miễn phí."
      : "The Pencily is 100% non-profit — every study session, archive, and certificate is completely free.";
  }
  return isVi
    ? "Mình có thể hướng dẫn bạn cách tham gia lớp học, luyện thi Digital SAT, tích điểm PP hoặc ứng tuyển Peer Tutor. Bạn muốn tìm hiểu phần nào?"
    : "I can help with joining study rooms, Digital SAT practice, earning Pencily Points, or applying as a Peer Tutor. What would you like to know?";
}

export function PencilyMascotCompanion() {
  const pathname = usePathname();
  const { language, backendAuthenticated } = usePencily();
  const isVi = language === "vi";

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: isVi
        ? "Chào bạn, mình là Cú Pencily. Bạn cần hướng dẫn tìm lớp học, luyện Digital SAT hay đăng ký Peer Tutor?"
        : "Hi! I'm Pencily Owl. Need help finding a study room, practicing Digital SAT, or applying as a Peer Tutor?",
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  // Hide inside SAT exam studio and live video rooms so it never distracts
  if (pathname?.startsWith("/sat") || pathname?.startsWith("/room/")) {
    return null;
  }

  const quickPrompts = isVi
    ? [
        "Lớp học có miễn phí không?",
        "Cách tích điểm PP",
        "Đăng ký làm Peer Tutor",
        "Luyện thi Digital SAT ở đâu?",
      ]
    : [
        "Are classes really free?",
        "How do Pencily Points work?",
        "How to become a Peer Tutor",
        "Where is Digital SAT practice?",
      ];

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg: Message = { id: `u-${Date.now()}`, role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      if (backendAuthenticated) {
        const res = await fetch("/api/ai/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: text, language }),
        });
        if (res.ok) {
          const data = (await res.json()) as { answer?: string; reply?: string };
          const answer = data.answer || data.reply;
          if (answer) {
            setMessages((prev) => [
              ...prev,
              { id: `a-${Date.now()}`, role: "assistant", text: answer },
            ]);
            setLoading(false);
            return;
          }
        }
      }
    } catch {
      // Fallback cleanly to built-in FAQ helper
    }

    const fallback = getLocalAnswer(text, isVi);
    setMessages((prev) => [
      ...prev,
      { id: `a-${Date.now()}`, role: "assistant", text: fallback },
    ]);
    setLoading(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen ? (
        <div className="w-[340px] sm:w-[370px] rounded-2xl bg-white border border-[#E6E1D6] shadow-2xl overflow-hidden flex flex-col max-h-[520px] animate-fadeIn">
          {/* Header */}
          <div className="px-4 py-3 border-b border-[#EFECE4] bg-[#FCFBF8] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <OwlMascot size="sm" />
              <div>
                <p className="text-sm font-semibold text-[#0F2747]">
                  {isVi ? "Hỏi đáp The Pencily" : "The Pencily Guide"}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {isVi ? "Hướng dẫn nhanh về lớp học & PP" : "Quick help for rooms & PP"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#F3EFE6] cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF8F4]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#0F2747] text-white"
                      : "bg-white border border-[#E6E1D6] text-[#334155]"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-[#94A3B8] px-1">
                {isVi ? "Đang trả lời..." : "Thinking..."}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Clean Quick Prompts (Zero emoji spam) */}
          <div className="px-3.5 py-2 border-t border-[#EFECE4] bg-white flex flex-wrap gap-1.5">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                className="px-2.5 py-1 rounded-lg bg-[#FAF8F4] hover:bg-[#F3EFE6] border border-[#E6E1D6] text-[11px] font-medium text-[#334155] transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-3 border-t border-[#EFECE4] bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isVi ? "Nhập câu hỏi của bạn..." : "Ask a question..."}
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] focus:border-[#0F2747] focus:bg-white focus:outline-none text-xs sm:text-sm text-[#0F2747]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white disabled:opacity-40 cursor-pointer transition-colors"
              aria-label={isVi ? "Gửi" : "Send"}
            >
              <Send className="w-4 h-4 text-[#FFC83D]" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-2xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] shadow-lg text-xs font-semibold text-[#0F2747] transition-all hover:-translate-y-0.5 cursor-pointer"
          aria-label={isVi ? "Mở hướng dẫn The Pencily" : "Open The Pencily guide"}
        >
          <OwlMascot size="sm" />
          <span className="hidden sm:inline">{isVi ? "Hỏi đáp nhanh" : "Quick Help"}</span>
        </button>
      )}
    </div>
  );
}
