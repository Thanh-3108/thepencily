import "server-only";
import { GoogleGenAI, type GenerateContentResponse } from "@google/genai";
import { PlatformError } from "@/lib/platform";
import {
  PENCILY_CORE_KNOWLEDGE,
  buildPencilySystemPrompt,
  isGemini4Model,
  resolveGeminiModel,
  sanitizeChatTurns,
  type PencilyChatTurn,
  type PencilyPromptOptions,
} from "@/lib/pencilyAssistantPrompt";

export const PENCILY_SYSTEM_PROMPT = PENCILY_CORE_KNOWLEDGE;

let cachedClient: { key: string; client: GoogleGenAI } | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new PlatformError(
      "Trợ lý AI chưa được cấu hình GEMINI_API_KEY trên server.",
      503
    );
  }
  if (!cachedClient || cachedClient.key !== apiKey) {
    cachedClient = {
      key: apiKey,
      client: new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      }),
    };
  }
  return cachedClient.client;
}

export interface ChatAssistantRequest extends PencilyPromptOptions {
  messages: PencilyChatTurn[];
}

export async function chatWithPencilyAssistant(
  input: ChatAssistantRequest
): Promise<string> {
  const turns = sanitizeChatTurns(input.messages, 12);
  if (turns.length === 0) {
    throw new PlatformError("Vui lòng nhập câu hỏi trước khi gửi.", 400);
  }

  const systemInstruction = buildPencilySystemPrompt(input);
  const openAiMessages = [
    { role: "system" as const, content: systemInstruction },
    ...turns.map((turn) => ({
      role: turn.role === "model" ? ("assistant" as const) : ("user" as const),
      content: turn.text,
    })),
  ];

  const groqKey = (process.env.GROQ_API_KEY || "").trim();
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();

  type ProviderAttempt = {
    name: string;
    run: () => Promise<string>;
  };

  const callOpenAiCompatible = async ({
    url,
    apiKey,
    model,
    timeoutMs,
  }: {
    url: string;
    apiKey?: string;
    model: string;
    timeoutMs: number;
  }): Promise<string> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        messages: openAiMessages,
        temperature: 0.3,
        max_tokens: 1400,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    const rawText = await res.text();
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${rawText.slice(0, 200)}`);
    }

    try {
      const data = JSON.parse(rawText) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = (data.choices?.[0]?.message?.content ?? "").trim();
      if (content) return content;
    } catch {
      // Pollinations may occasionally return plain text directly
      const trimmed = rawText.trim();
      if (trimmed && !trimmed.startsWith("<")) return trimmed;
    }

    throw new Error("Empty response from AI provider");
  };

  const providers: ProviderAttempt[] = [];

  // Priority 1: Groq Free Tier (fast Llama 3.3 70B)
  if (groqKey) {
    const groqModel = (process.env.GROQ_MODEL || "llama-3.3-70b-versatile").trim();
    providers.push({
      name: "groq",
      run: () =>
        callOpenAiCompatible({
          url: "https://api.groq.com/openai/v1/chat/completions",
          apiKey: groqKey,
          model: groqModel,
          timeoutMs: 20_000,
        }),
    });
  }

  // Priority 2: Pollinations.ai (zero-key free fallback)
  providers.push({
    name: "pollinations",
    run: () =>
      callOpenAiCompatible({
        url: "https://text.pollinations.ai/openai",
        model: (process.env.POLLINATIONS_MODEL || "openai").trim(),
        timeoutMs: 25_000,
      }),
  });

  // Priority 3: Gemini (optional backup if GEMINI_API_KEY is configured)
  if (geminiKey) {
    providers.push({
      name: "gemini",
      run: async () => {
        const ai = getGeminiClient();
        const model = resolveGeminiModel(process.env.GEMINI_MODEL);
        const contents = turns.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        }));
        const config: Record<string, unknown> = {
          systemInstruction,
        };
        if (!isGemini4Model(model)) {
          config.temperature = 0.3;
          config.maxOutputTokens = 1400;
        }
        const response: GenerateContentResponse = await ai.models.generateContent({
          model,
          contents,
          config,
        });
        const answer = (response.text ?? "").trim();
        if (!answer) {
          throw new Error("Empty response from Gemini");
        }
        return answer;
      },
    });
  }

  let sawRateLimit = false;
  for (const provider of providers) {
    try {
      const answer = await provider.run();
      if (answer) return answer;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/429|RESOURCE_EXHAUSTED|quota|rate/i.test(message)) {
        sawRateLimit = true;
      }
      console.warn(`[AI failover] ${provider.name} failed, trying next:`, message);
    }
  }

  if (sawRateLimit) {
    throw new PlatformError(
      "Trợ lý AI đang tạm quá tải lượt truy cập. Vui lòng thử lại sau ít phút.",
      429
    );
  }
  throw new PlatformError(
    "Không thể kết nối tới các máy chủ AI lúc này. Vui lòng thử lại sau.",
    502
  );
}

export async function askPencily(
  question: string,
  language?: "vi" | "en"
): Promise<string> {
  return chatWithPencilyAssistant({
    mode: "platform",
    language,
    messages: [{ role: "user", text: question }],
  });
}
