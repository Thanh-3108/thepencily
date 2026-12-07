"use client";

import React, { useEffect, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  Flag,
  GraduationCap,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  Wrench,
  X,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import type {
  SATChoice,
  SATDifficulty,
  SATDomain,
  SATQuestion,
} from "@/types/sat";
import {
  PENCILY_ASSISTANT_STORAGE_KEY,
  PENCILY_ASSISTANT_SYNC_EVENT,
  clearSyncedAssistantMessages,
  createAssistantMessageId,
  getAssistantAuthHeaders,
  loadSyncedAssistantMessages,
  saveSyncedAssistantMessages,
  type SyncedAssistantMessage,
} from "@/utils/pencilyAssistantSync";

export interface QuestionFixPayload {
  questionId: string;
  issueSummary: string;
  fixSummary: string;
  updatedFields: string[];
  patch: {
    passage?: string;
    stem?: string;
    choices?: SATChoice[];
    correctAnswer?: string;
    rationale?: string;
    difficulty?: SATDifficulty;
    domain?: SATDomain;
    skill?: string;
  };
}

export interface PencilyAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Optional SAT Studio / Bluebook active question context. */
  activeQuestion?: SATQuestion | null;
  onDetachQuestion?: () => void;
  userSelectedAnswer?: string;
  hideAnswerKey?: boolean;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  isAdmin?: boolean;
  /** Restricts the drawer to question-quality reporting inside a live timed test. */
  repairOnly?: boolean;
  /** Defaults to "sat" when mounted in SAT Studio or with an active question, otherwise "platform". */
  mode?: "platform" | "sat";
  onApplyQuestionFix?: (
    updatedQuestion: SATQuestion,
    fixMeta: {
      issueSummary: string;
      resolutionSummary: string;
      previousAnswer: string;
      newAnswer: string;
      updatedFields: string[];
    }
  ) => void;
}

function renderLatexHtml(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return expr;
  }
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern =
    /(\$\$[^$]+\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+\$|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\[[^\]]+\]\((?:https?:\/\/|\/)[^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("$$") && token.endsWith("$$")) {
      const html = renderLatexHtml(token.slice(2, -2), true);
      tokens.push(
        <span
          key={`md-${keyIdx++}`}
          className="block my-1.5 overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith("\\[") && token.endsWith("\\]")) {
      const html = renderLatexHtml(token.slice(2, -2), true);
      tokens.push(
        <span
          key={`md-${keyIdx++}`}
          className="block my-1.5 overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith("\\(") && token.endsWith("\\)")) {
      const html = renderLatexHtml(token.slice(2, -2), false);
      tokens.push(
        <span
          key={`md-${keyIdx++}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith("$") && token.endsWith("$")) {
      const html = renderLatexHtml(token.slice(1, -1), false);
      tokens.push(
        <span
          key={`md-${keyIdx++}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(
        <strong key={`md-${keyIdx++}`} className="font-semibold text-[#0F172A]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code
          key={`md-${keyIdx++}`}
          className="px-1 py-0.5 rounded bg-[#142B44]/8 font-mono text-[11px] text-[#0F2747]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      tokens.push(
        <em key={`md-${keyIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)$/.exec(token);
      if (linkMatch) {
        const isExternal = linkMatch[2].startsWith("http");
        tokens.push(
          <a
            key={`md-${keyIdx++}`}
            href={linkMatch[2]}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="underline font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(token);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function renderAssistantMarkdown(text: string): React.ReactNode {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let blockKey = 0;

  const flushList = () => {
    if (!listType || listItems.length === 0) return;
    const Tag = listType;
    blocks.push(
      <Tag
        key={`blk-${blockKey++}`}
        className={`${listType === "ul" ? "list-disc" : "list-decimal"} pl-4 space-y-1 my-1`}
      >
        {listItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {renderInlineMarkdown(item)}
          </li>
        ))}
      </Tag>
    );
    listItems = [];
    listType = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const headingMatch = /^#{1,4}\s+(.+)$/.exec(line);
    if (headingMatch) {
      flushList();
      blocks.push(
        <h4
          key={`blk-${blockKey++}`}
          className="font-bold text-[#0F172A] text-[13px] pt-1.5 pb-0.5 first:pt-0"
        >
          {renderInlineMarkdown(headingMatch[1])}
        </h4>
      );
      continue;
    }

    const ulMatch = /^[-*•]\s+(.+)$/.exec(line);
    if (ulMatch) {
      if (listType !== "ul") {
        flushList();
        listType = "ul";
      }
      listItems.push(ulMatch[1]);
      continue;
    }

    const olMatch = /^\d+[.)]\s+(.+)$/.exec(line);
    if (olMatch) {
      if (listType !== "ol") {
        flushList();
        listType = "ol";
      }
      listItems.push(olMatch[1]);
      continue;
    }

    flushList();
    blocks.push(
      <p key={`blk-${blockKey++}`} className="leading-relaxed">
        {renderInlineMarkdown(line)}
      </p>
    );
  }

  flushList();
  return <div className="space-y-1.5">{blocks}</div>;
}

export function PencilyAssistantLauncher({
  onClick,
}: {
  onClick: () => void;
}) {
  const { language } = usePencily();
  const isVi = language === "vi";

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <button
        type="button"
        onClick={onClick}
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

export const PencilyAssistantDrawer: React.FC<PencilyAssistantDrawerProps> = ({
  isOpen,
  onClose,
  activeQuestion = null,
  onDetachQuestion,
  userSelectedAnswer,
  hideAnswerKey = false,
  initialPrompt,
  onClearInitialPrompt,
  isAdmin = false,
  repairOnly = false,
  mode,
  onApplyQuestionFix,
}) => {
  const { language } = usePencily();
  const isVi = language === "vi";

  const [messages, setMessages] = useState<SyncedAssistantMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState("");

  const lastQuestionIdRef = useRef<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Switch seamlessly between shared general Pencily thread and question-specific thread
  useEffect(() => {
    const qId = activeQuestion?.id ?? null;
    if (qId !== lastQuestionIdRef.current) {
      lastQuestionIdRef.current = qId;
      setMessages(qId ? [] : loadSyncedAssistantMessages());
      setErrorText("");
    }
  }, [activeQuestion?.id]);

  // Keep general thread synchronized across routes and tabs
  useEffect(() => {
    if (activeQuestion?.id) return;
    const syncFromStorage = () => {
      setMessages(loadSyncedAssistantMessages());
    };
    syncFromStorage();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === PENCILY_ASSISTANT_STORAGE_KEY || event.key === null) {
        syncFromStorage();
      }
    };
    window.addEventListener(PENCILY_ASSISTANT_SYNC_EVENT, syncFromStorage);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(PENCILY_ASSISTANT_SYNC_EVENT, syncFromStorage);
      window.removeEventListener("storage", handleStorage);
    };
  }, [activeQuestion?.id]);

  useEffect(() => {
    if (isOpen) {
      threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen, messages.length]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) return;

    setErrorText("");
    const userMsg: SyncedAssistantMessage = {
      id: createAssistantMessageId("u"),
      role: "user",
      text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!activeQuestion) {
      saveSyncedAssistantMessages(nextHistory);
    }
    setInput("");
    setIsSending(true);

    try {
      const headers = await getAssistantAuthHeaders();
      const resolvedMode = mode ?? (activeQuestion ? "sat" : "platform");
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: resolvedMode,
          language,
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          question: activeQuestion
            ? {
                id: activeQuestion.id,
                externalId: activeQuestion.externalId,
                section: activeQuestion.section,
                domain: activeQuestion.domain,
                skill: activeQuestion.skill,
                difficulty: activeQuestion.difficulty,
                format: activeQuestion.format,
                passage: activeQuestion.passage,
                stem: activeQuestion.stem,
                choices: activeQuestion.choices.map((c) => ({
                  label: c.label,
                  text: c.text,
                })),
                correctAnswer: activeQuestion.correctAnswer,
                rationale: activeQuestion.rationale,
                hasVisualFigure: Boolean(
                  activeQuestion.imageUrl ||
                    activeQuestion.figureRegion ||
                    activeQuestion.promptRegions?.length
                ),
              }
            : undefined,
          userSelectedAnswer,
          hideAnswerKey,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        answer?: string;
        appliedFix?: QuestionFixPayload | null;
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

      let appliedBadge: SyncedAssistantMessage["fixApplied"] | undefined;

      if (data.appliedFix && activeQuestion && onApplyQuestionFix) {
        const { patch, issueSummary, fixSummary, updatedFields } =
          data.appliedFix;
        const previousAnswer = activeQuestion.correctAnswer;
        const patchedQuestion: SATQuestion = {
          ...activeQuestion,
          ...(patch.passage !== undefined ? { passage: patch.passage } : {}),
          ...(patch.stem !== undefined ? { stem: patch.stem } : {}),
          ...(patch.choices !== undefined
            ? {
                choices: patch.choices.map((c) => {
                  const orig = activeQuestion.choices.find(
                    (oc) => oc.label === c.label
                  );
                  return {
                    ...orig,
                    label: c.label,
                    text: c.text,
                  };
                }),
              }
            : {}),
          ...(patch.correctAnswer !== undefined
            ? { correctAnswer: patch.correctAnswer }
            : {}),
          ...(patch.rationale !== undefined
            ? { rationale: patch.rationale }
            : {}),
          ...(patch.difficulty !== undefined
            ? { difficulty: patch.difficulty }
            : {}),
          ...(patch.domain !== undefined ? { domain: patch.domain } : {}),
          ...(patch.skill !== undefined ? { skill: patch.skill } : {}),
        };

        onApplyQuestionFix(patchedQuestion, {
          issueSummary,
          resolutionSummary: fixSummary,
          previousAnswer,
          newAnswer: patchedQuestion.correctAnswer,
          updatedFields,
        });

        appliedBadge = {
          fixSummary,
          updatedFields,
        };
      }

      const replyText = (data.reply || data.answer || "").trim();
      if (!replyText && !appliedBadge) {
        throw new Error(
          isVi
            ? "Trợ lý AI chưa trả về nội dung. Vui lòng thử lại."
            : "Assistant returned an empty response. Please try again."
        );
      }

      const updatedThread: SyncedAssistantMessage[] = [
        ...nextHistory,
        {
          id: createAssistantMessageId("m"),
          role: "model",
          text: replyText || (isVi ? "Đã hoàn tất." : "Done."),
          fixApplied: appliedBadge,
        },
      ];
      setMessages(updatedThread);
      if (!activeQuestion) {
        saveSyncedAssistantMessages(updatedThread);
      }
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

  useEffect(() => {
    if (isOpen && initialPrompt && !isSending) {
      const promptToSend = initialPrompt;
      onClearInitialPrompt?.();
      queueMicrotask(() => {
        void sendMessage(promptToSend);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPrompt]);

  if (!isOpen) return null;

  const generalQuickActions = isVi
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

  const questionStudyActions = isVi
    ? [
        {
          label: "Gợi ý hướng giải",
          sub: "Gợi ý ngắn không lộ đáp án",
          prompt:
            "Cho mình một gợi ý ngắn gọn để tự giải câu hỏi này mà chưa cần nói ngay đáp án cuối cùng.",
          icon: Lightbulb,
        },
        {
          label: "Giải thích từng bước",
          sub: "Phân tích đáp án & bẫy nhiễu",
          prompt:
            "Giải thích chi tiết từng bước cách làm câu hỏi này và lý do các phương án nhiễu sai.",
          icon: BookOpen,
        },
      ]
    : [
        {
          label: "Give me a hint",
          sub: "Nudge without spoiling the answer",
          prompt:
            "Give me a concise hint to solve this question without spoiling the final answer.",
          icon: Lightbulb,
        },
        {
          label: "Explain step by step",
          sub: "Walkthrough & choice breakdown",
          prompt: "Walk me through how to solve this question step by step.",
          icon: BookOpen,
        },
      ];

  const repairActions = activeQuestion
    ? isVi
      ? [
          {
            label: "Báo sai đáp án",
            sub: "Tự giải kiểm chứng & sửa trực tiếp",
            prompt:
              "Mình nghi đáp án lưu trong câu này có thể bị sai. Hãy tự giải độc lập để kiểm chứng lại và sửa trực tiếp nếu phát hiện sai.",
            icon: Flag,
          },
          {
            label: "Sửa lỗi đề / diễn đạt",
            sub: "Chỉnh typo, lựa chọn hoặc lời giải",
            prompt:
              "Kiểm tra câu hỏi này xem có lỗi chính tả, thiếu chữ, sai phương án hay sai lời giải không và sửa ngay nếu xác nhận có lỗi.",
            icon: Wrench,
          },
        ]
      : [
          {
            label: "Report wrong answer key",
            sub: "Re-solve independently & patch live",
            prompt:
              "I think the stored answer key for this question might be wrong. Please solve it independently, verify the answer key, and fix it on the spot if it is incorrect.",
            icon: Flag,
          },
          {
            label: "Fix broken text / typo",
            sub: "Repair wording, choices, or rationale",
            prompt:
              "Check this question for any typos, missing text, broken choices, or rationale errors, and fix any confirmed issues on the spot.",
            icon: Wrench,
          },
        ]
    : [];

  const displayActions = activeQuestion
    ? questionStudyActions
    : generalQuickActions;

  const headerTitle = repairOnly
    ? isVi
      ? "Báo lỗi & Sửa câu hỏi"
      : "Report & Fix Question"
    : isVi
    ? "Trợ lý AI Pencily"
    : "Pencily AI Assistant";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={headerTitle}
      className="fixed inset-y-0 right-0 z-[70] w-full max-w-[440px] bg-[#FAF6EE] border-l border-[#D8CBB6] shadow-2xl flex flex-col animate-drawer"
    >
      {/* Unified Mascot Header across Platform & SAT Studio */}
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
              {headerTitle}
            </h2>
            {activeQuestion ? (
              <p className="text-[11px] text-[#EBDAC1] truncate mt-0.5 font-mono">
                {activeQuestion.externalId} · {activeQuestion.section} ·{" "}
                {activeQuestion.difficulty}
              </p>
            ) : (
              <p className="text-[11px] text-[#EBDAC1] truncate mt-0.5">
                {isVi
                  ? "Digital SAT · IELTS · Cố vấn học tập The Pencily"
                  : "Digital SAT · IELTS · Unified Study Companion"}
              </p>
            )}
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
                if (!activeQuestion) {
                  clearSyncedAssistantMessages();
                }
                setErrorText("");
              }}
              className="p-2 text-[#EBDAC1] hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            aria-label={
              isVi ? "Đóng Trợ lý AI Pencily" : "Close Pencily AI Assistant"
            }
            onClick={onClose}
            className="p-2 text-[#EBDAC1] hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="pencily-stripe shrink-0" aria-hidden="true" />

      {/* Active SAT Question Context Banner (with quick return to unified general chat) */}
      {activeQuestion && (
        <div className="px-4 py-2.5 bg-[#F4ECDC] border-b border-[#E2D5BF] space-y-2 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-semibold text-[#5C5349] truncate">
                {activeQuestion.domain} · {activeQuestion.skill}
              </div>
              <p className="text-xs text-[#142B44] line-clamp-2 leading-snug">
                {activeQuestion.stem}
              </p>
            </div>
            <img
              src="/assets/pencily/pencil-scribble.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain shrink-0 opacity-90"
            />
          </div>
          {!repairOnly && onDetachQuestion && (
            <button
              type="button"
              onClick={onDetachQuestion}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#D8CBB6] hover:border-[#142B44] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              {isVi
                ? "Quay lại cuộc trò chuyện chung"
                : "Back to unified chat"}
            </button>
          )}
        </div>
      )}

      {/* Scrollable Studio Canvas / Conversation Thread */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pencily-studio-bg">
        {messages.length === 0 ? (
          <div className="space-y-5">
            {/* Warm Notebook Welcome Note */}
            <div className="pencily-lined-paper border border-[#E2D5BF] rounded-xl p-4 shadow-[0_2px_0_0_#E7DAC4] flex items-start gap-3">
              <img
                src={
                  activeQuestion
                    ? "/assets/pencily/owl-reading.png"
                    : "/assets/pencily/owl-waving.png"
                }
                alt="The Pencily Owl Tutor"
                referrerPolicy="no-referrer"
                className="w-12 h-auto shrink-0 mt-0.5"
              />
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#142B44]">
                    {repairOnly
                      ? isVi
                        ? "Báo lỗi câu hỏi này"
                        : "Report a question issue"
                      : activeQuestion
                      ? isVi
                        ? `Đang hỗ trợ câu ${activeQuestion.externalId}`
                        : `Ready to help with ${activeQuestion.externalId}`
                      : isVi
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
                  {repairOnly
                    ? isVi
                      ? "Chọn loại lỗi bạn gặp. Câu hỏi sẽ được kiểm chứng và cập nhật ngay nếu xác nhận có sai sót."
                      : "Choose the issue you found. The question will be verified and repaired if confirmed."
                    : activeQuestion
                    ? isVi
                      ? "Xem gợi ý không lộ đáp án, phân tích từng bước hoặc báo lỗi đáp án/chính tả để sửa ngay tại chỗ."
                      : "Get hints without spoilers, walk through every choice, or report a wrong key or typo to patch live."
                    : isVi
                    ? "Trợ lý AI duy nhất cho toàn bộ The Pencily & SAT Studio. Hỏi mình về Digital SAT (1300+), 4 lớp kỹ năng IELTS (6.5+), Ban Academic hoặc bài tập bạn đang ôn."
                    : "One unified AI assistant across The Pencily & SAT Studio. Ask about Digital SAT (1300+), 4 IELTS skill classes (6.5+), Ban Academic, or study strategies."}
                </p>
              </div>
            </div>

            {/* Study & Quick Topics */}
            {!repairOnly && (
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#142B44]">
                  {activeQuestion
                    ? isVi
                      ? "Hỗ trợ câu hỏi"
                      : "Study & Explanations"
                    : isVi
                    ? "Gợi ý hỏi nhanh"
                    : "Quick Topics"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {displayActions.map((qa) => {
                    const Icon = qa.icon;
                    return (
                      <button
                        key={qa.label}
                        type="button"
                        disabled={isSending}
                        onClick={() => void sendMessage(qa.prompt)}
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
            )}

            {/* On-The-Spot Question Repair Actions */}
            {repairActions.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#142B44]">
                    {isVi
                      ? "Báo lỗi & Sửa trực tiếp"
                      : "Report & Fix On The Spot"}
                  </span>
                  <img
                    src="/assets/pencily/eraser-sharpener.png"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="h-6 w-auto opacity-90"
                  />
                </div>
                <div className="space-y-2">
                  {repairActions.map((qa) => {
                    const Icon = qa.icon;
                    return (
                      <button
                        key={qa.label}
                        type="button"
                        disabled={isSending}
                        onClick={() => void sendMessage(qa.prompt)}
                        className="w-full p-3 text-left rounded-xl bg-[#FFF7EC] border border-[#E7C29E] hover:border-[#D97836] hover:bg-[#FEF1DE] transition-colors disabled:opacity-50 flex items-center gap-3 shadow-[0_2px_0_0_#EED5B9] cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#D97836]/15 text-[#B45309] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#142B44]">
                            {qa.label}
                          </div>
                          <div className="text-[11px] text-[#5C5349] truncate">
                            {qa.sub}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#7A6F62] leading-relaxed px-1">
                  {isAdmin
                    ? isVi
                      ? "Quyền Admin: bản sửa đã kiểm chứng sẽ được cập nhật thẳng lên ngân hàng đề chung."
                      : "Admin mode: verified fixes immediately publish live to the shared Question Bank."
                    : isVi
                    ? "Bản sửa đã kiểm chứng áp dụng ngay cho phiên luyện tập của bạn."
                    : "Verified fixes patch your current session immediately."}
                </p>
              </div>
            )}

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
                  className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#142B44] text-white rounded-tr-xs whitespace-pre-wrap"
                      : "pencily-card text-[#142B44] rounded-tl-xs"
                  }`}
                >
                  {msg.role === "model" ? renderAssistantMarkdown(msg.text) : msg.text}
                </div>
              </div>

              {msg.fixApplied && (
                <div className="mt-2 ml-9 max-w-[88%] p-3 rounded-xl bg-[#F0FDF4] border border-[#86EFAC] text-xs text-[#166534] flex items-start gap-2.5 shadow-[0_2px_0_0_#BBF7D0]">
                  <img
                    src="/assets/pencily/award-ribbon.png"
                    alt="Verified Fix Stamp"
                    referrerPolicy="no-referrer"
                    className="w-7 h-auto shrink-0 mt-0.5"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isAdmin
                          ? isVi
                            ? "Đã sửa & cập nhật lên ngân hàng chung"
                            : "Fixed & Published to Shared Bank"
                          : isVi
                          ? "Đã cập nhật cho phiên hiện tại"
                          : "Patched for This Session"}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug">
                      {msg.fixApplied.fixSummary}
                    </p>
                    <p className="font-mono text-[10px] text-[#15803D]">
                      {isVi ? "Đã sửa:" : "Patched:"}{" "}
                      {msg.fixApplied.updatedFields.join(" · ")}
                    </p>
                  </div>
                </div>
              )}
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

        <div ref={threadEndRef} />
      </div>

      {/* Quick Repair Strip once question conversation is underway */}
      {activeQuestion && messages.length > 0 && (
        <div className="px-4 py-2 border-t border-[#E2D5BF] bg-[#F4ECDC] flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            disabled={isSending}
            onClick={() =>
              void sendMessage(
                isVi
                  ? "Hãy kiểm tra lại đáp án của câu này và sửa trực tiếp nếu phát hiện đáp án bị sai."
                  : "Please double-check the answer key for this question and fix it on the spot if it is wrong."
              )
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#DFD0B7] hover:border-[#D97836] rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Flag className="w-3 h-3 text-[#D97836]" />
            {isVi ? "Kiểm tra & Sửa đáp án" : "Verify & Fix Key"}
          </button>
          <button
            type="button"
            disabled={isSending}
            onClick={() =>
              void sendMessage(
                isVi
                  ? "Kiểm tra và sửa lỗi chính tả, định dạng hoặc lời giải chưa chính xác trong câu này."
                  : "Fix any typos, formatting bugs, or incorrect rationale in this question on the spot."
              )
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#DFD0B7] hover:border-[#142B44] rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Wrench className="w-3 h-3 text-[#142B44]" />
            {isVi ? "Sửa đề / Lời giải" : "Fix Wording / Rationale"}
          </button>
        </div>
      )}

      {/* Input Form (hidden during repairOnly timed test checks) */}
      {!repairOnly && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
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
                  void sendMessage(input);
                }
              }}
              placeholder={
                activeQuestion
                  ? isVi
                    ? "Hỏi gợi ý giải câu này hoặc mô tả lỗi cần sửa…"
                    : "Ask for help or describe an error to fix on the spot…"
                  : isVi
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
      )}
    </div>
  );
};
