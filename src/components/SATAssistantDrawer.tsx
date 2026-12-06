import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Flag,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  Wrench,
  X,
} from 'lucide-react';
import { SATChoice, SATDifficulty, SATDomain, SATQuestion } from '../types/sat';
import {
  PENCILY_ASSISTANT_SYNC_EVENT,
  clearSyncedAssistantMessages,
  getAssistantAuthHeaders,
  loadSyncedAssistantMessages,
  saveSyncedAssistantMessages,
} from '../utils/pencilyAssistantSync';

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

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  fixApplied?: {
    fixSummary: string;
    updatedFields: string[];
  };
}

interface SATAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeQuestion?: SATQuestion | null;
  userSelectedAnswer?: string;
  hideAnswerKey?: boolean;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  isAdmin?: boolean;
  /** Restricts the drawer to question-quality reporting inside an active test. */
  repairOnly?: boolean;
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

export const SATAssistantDrawer: React.FC<SATAssistantDrawerProps> = ({
  isOpen,
  onClose,
  activeQuestion,
  userSelectedAnswer,
  hideAnswerKey = false,
  initialPrompt,
  onClearInitialPrompt,
  isAdmin = false,
  repairOnly = false,
  onApplyQuestionFix,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState<string>('');
  const lastQuestionIdRef = useRef<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Reset or sync thread smoothly when switching active question vs general thread
  useEffect(() => {
    const qId = activeQuestion?.id ?? null;
    if (qId !== lastQuestionIdRef.current) {
      lastQuestionIdRef.current = qId;
      setMessages(qId ? [] : loadSyncedAssistantMessages());
      setErrorText('');
    }
  }, [activeQuestion?.id]);

  // Keep general (non-question) thread synced with Platform AI Assistant
  useEffect(() => {
    if (activeQuestion?.id) return;
    const syncFromStorage = () => {
      setMessages(loadSyncedAssistantMessages());
    };
    syncFromStorage();
    window.addEventListener(PENCILY_ASSISTANT_SYNC_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener(PENCILY_ASSISTANT_SYNC_EVENT, syncFromStorage);
    };
  }, [activeQuestion?.id]);

  useEffect(() => {
    if (isOpen) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen, messages.length]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) return;

    setErrorText('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!activeQuestion) {
      saveSyncedAssistantMessages(nextHistory);
    }
    setInput('');
    setIsSending(true);

    try {
      const headers = await getAssistantAuthHeaders();
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: 'sat',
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
        appliedFix?: QuestionFixPayload | null;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || 'Assistant request failed.');
      }

      let appliedBadge: ChatMessage['fixApplied'] | undefined;

      if (data.appliedFix && activeQuestion && onApplyQuestionFix) {
        const { patch, issueSummary, fixSummary, updatedFields } = data.appliedFix;
        const previousAnswer = activeQuestion.correctAnswer;
        const patchedQuestion: SATQuestion = {
          ...activeQuestion,
          ...(patch.passage !== undefined ? { passage: patch.passage } : {}),
          ...(patch.stem !== undefined ? { stem: patch.stem } : {}),
          ...(patch.choices !== undefined
            ? {
                choices: patch.choices.map((c) => {
                  const orig = activeQuestion.choices.find((oc) => oc.label === c.label);
                  return {
                    ...orig,
                    label: c.label,
                    text: c.text,
                  };
                }),
              }
            : {}),
          ...(patch.correctAnswer !== undefined ? { correctAnswer: patch.correctAnswer } : {}),
          ...(patch.rationale !== undefined ? { rationale: patch.rationale } : {}),
          ...(patch.difficulty !== undefined ? { difficulty: patch.difficulty } : {}),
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

      const updatedThread: ChatMessage[] = [
        ...nextHistory,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply || 'Done.',
          fixApplied: appliedBadge,
        },
      ];
      setMessages(updatedThread);
      if (!activeQuestion) {
        saveSyncedAssistantMessages(updatedThread);
      }
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Unable to reach SAT Assistant.');
    } finally {
      setIsSending(false);
    }
  };

  // Auto-trigger quick prompt when requested externally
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

  const studyActions = activeQuestion
    ? [
        {
          label: 'Give me a hint',
          sub: 'Nudge without spoiling the answer',
          prompt:
            'Give me a concise hint to solve this question without spoiling the final answer.',
          icon: Lightbulb,
        },
        {
          label: 'Explain step by step',
          sub: 'Walkthrough & choice breakdown',
          prompt: 'Walk me through how to solve this question step by step.',
          icon: BookOpen,
        },
      ]
    : [
        {
          label: 'Digital SAT pacing strategy',
          sub: 'Time splits for RW & Math modules',
          prompt:
            'Give me a concise Digital SAT pacing strategy for Reading & Writing and Math.',
          icon: BookOpen,
        },
        {
          label: 'Hard Math shortcuts',
          sub: 'Desmos, plugging in & algebra traps',
          prompt:
            'What are the highest-leverage shortcuts for Hard Digital SAT Math questions?',
          icon: Lightbulb,
        },
      ];

  const repairActions = activeQuestion
    ? [
        {
          label: 'Report wrong answer key',
          sub: 'Re-solve independently & patch live',
          prompt:
            'I think the stored answer key for this question might be wrong. Please solve it independently, verify the answer key, and fix it on the spot if it is incorrect.',
          icon: Flag,
        },
        {
          label: 'Fix broken text / typo',
          sub: 'Repair wording, choices, or rationale',
          prompt:
            'Check this question for any typos, missing text, broken choices, or rationale errors, and fix any confirmed issues on the spot.',
          icon: Wrench,
        },
      ]
    : [];

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={repairOnly ? 'Report and fix question' : 'SAT Study Assistant'}
      className="fixed inset-y-0 right-0 z-[70] w-full max-w-[440px] bg-[#FAF6EE] border-l border-[#D8CBB6] shadow-2xl flex flex-col"
    >
      {/* Signature Mascot Header */}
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
              {repairOnly ? 'Report & Fix Question' : 'Pencily AI · SAT Studio'}
            </h2>
            {activeQuestion ? (
              <p className="text-[11px] text-[#EBDAC1] truncate mt-0.5 font-mono">
                {activeQuestion.externalId} · {activeQuestion.section} · {activeQuestion.difficulty}
              </p>
            ) : (
              <p className="text-[11px] text-[#EBDAC1] mt-0.5">
                Synced with Platform AI · SAT Tutor &amp; Fixer
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              title="Clear conversation"
              aria-label="Clear conversation"
              onClick={() => {
                setMessages([]);
                if (!activeQuestion) {
                  clearSyncedAssistantMessages();
                }
                setErrorText('');
              }}
              className="p-2 text-[#EBDAC1] hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            aria-label={repairOnly ? 'Close report and fix' : 'Close SAT Assistant'}
            onClick={onClose}
            className="p-2 text-[#EBDAC1] hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="pencily-stripe shrink-0" aria-hidden="true" />

      {/* Active Question Context Preview Strip */}
      {activeQuestion && (
        <div className="px-4 py-2.5 bg-[#F4ECDC] border-b border-[#E2D5BF] flex items-start justify-between gap-3 shrink-0">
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
                    ? '/assets/pencily/owl-reading.png'
                    : '/assets/pencily/owl-waving.png'
                }
                alt="The Pencily Owl Tutor"
                referrerPolicy="no-referrer"
                className="w-12 h-auto shrink-0 mt-0.5"
              />
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#142B44]">
                    {repairOnly ? 'Report a question issue' : activeQuestion ? `Ready to help with ${activeQuestion.externalId}` : 'Ask anything about the Digital SAT'}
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
                    ? 'Choose the issue you found. The question will be checked and repaired if the problem is confirmed.'
                    : activeQuestion
                    ? 'Get hints without spoilers, walk through every answer choice, or report a wrong key or typo to patch it live right now.'
                    : 'Ask strategy or concept questions here, or open any question inside a drill or the Question Bank Inspector for live fixes.'}
                </p>
              </div>
            </div>

            {/* Study & Explanations Actions */}
            {!repairOnly && <div className="space-y-2.5">
              <div className="text-xs font-bold text-[#142B44]">
                Study &amp; Explanations
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {studyActions.map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <button
                      key={qa.label}
                      type="button"
                      disabled={isSending}
                      onClick={() => void sendMessage(qa.prompt)}
                      className="pencily-card group p-3.5 text-left rounded-xl hover:border-[#142B44] hover:-translate-y-0.5 transition-all disabled:opacity-50 space-y-1.5"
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
            </div>}

            {/* On-The-Spot Question Repair Actions */}
            {repairActions.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#142B44]">
                    Report &amp; Fix On The Spot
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
                        className="w-full p-3 text-left rounded-xl bg-[#FFF7EC] border border-[#E7C29E] hover:border-[#D97836] hover:bg-[#FEF1DE] transition-colors disabled:opacity-50 flex items-center gap-3 shadow-[0_2px_0_0_#EED5B9]"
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
                    ? 'Admin mode: verified fixes immediately publish live to the shared Public Question Bank.'
                    : 'Verified fixes patch your current session immediately. Admin sign-in is required to update the shared database.'}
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
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`flex items-start gap-2 max-w-[94%] ${
                  msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {msg.role === 'model' && (
                  <img
                    src="/assets/pencily/owl-eureka.png"
                    alt="Pencily Owl"
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 object-contain shrink-0 mt-1"
                  />
                )}
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#142B44] text-white rounded-tr-xs'
                      : 'pencily-card text-[#142B44] rounded-tl-xs'
                  }`}
                >
                  {msg.text}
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
                        {isAdmin ? 'Fixed & Published to Shared Bank' : 'Patched for This Session'}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug">{msg.fixApplied.fixSummary}</p>
                    <p className="font-mono text-[10px] text-[#15803D]">
                      Patched: {msg.fixApplied.updatedFields.join(' · ')}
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
            <span className="font-medium">Verifying &amp; thinking…</span>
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

      {/* Quick Repair Strip once conversation is underway */}
      {activeQuestion && messages.length > 0 && (
        <div className="px-4 py-2 border-t border-[#E2D5BF] bg-[#F4ECDC] flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            disabled={isSending}
            onClick={() =>
              void sendMessage(
                'Please double-check the answer key for this question and fix it on the spot if it is wrong.'
              )
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#DFD0B7] hover:border-[#D97836] rounded-lg whitespace-nowrap shrink-0 transition-colors"
          >
            <Flag className="w-3 h-3 text-[#D97836]" />
            Verify &amp; Fix Key
          </button>
          <button
            type="button"
            disabled={isSending}
            onClick={() =>
              void sendMessage(
                'Fix any typos, formatting bugs, or incorrect rationale in this question on the spot.'
              )
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#DFD0B7] hover:border-[#142B44] rounded-lg whitespace-nowrap shrink-0 transition-colors"
          >
            <Wrench className="w-3 h-3 text-[#142B44]" />
            Fix Wording / Rationale
          </button>
        </div>
      )}

      {/* Free-form tutoring is unavailable during a live practice test. */}
      {!repairOnly && <form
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
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder={
              activeQuestion
                ? 'Ask for help or describe an error to fix on the spot…'
                : 'Ask a Digital SAT question…'
            }
            className="flex-1 resize-none px-3.5 py-2.5 text-xs bg-[#FAF6EE] border border-[#D8CBB6] rounded-xl focus:outline-none focus:border-[#142B44] focus:bg-white text-[#142B44] placeholder:text-[#8C7D6B]"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
            className="h-10 w-10 rounded-xl bg-[#D97836] text-white hover:bg-[#C26323] disabled:bg-[#C7BDB1] transition-colors flex items-center justify-center shrink-0 shadow-[0_2px_0_0_rgba(20,43,68,0.18)]"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="text-[10px] text-[#8C7D6B] px-1">
          Press Enter to send · Shift+Enter for new line
        </div>
      </form>}
    </div>
  );
};
