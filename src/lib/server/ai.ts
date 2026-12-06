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

  const ai = getGeminiClient();
  const model = resolveGeminiModel(process.env.GEMINI_MODEL);
  const systemInstruction = buildPencilySystemPrompt(input);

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

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model,
      contents,
      config,
    });

    const answer = (response.text ?? "").trim();
    if (!answer) {
      throw new PlatformError(
        "AI chưa thể tạo phản hồi cho câu hỏi này. Hãy thử diễn đạt lại nhé.",
        502
      );
    }
    return answer;
  } catch (error) {
    if (error instanceof PlatformError) throw error;
    const message = error instanceof Error ? error.message : String(error);
    if (/429|RESOURCE_EXHAUSTED|quota/i.test(message)) {
      throw new PlatformError(
        "Trợ lý AI đang tạm hết hạn mức. Vui lòng thử lại sau ít phút.",
        429
      );
    }
    if (/403|PERMISSION_DENIED|API_KEY_INVALID|401/i.test(message)) {
      throw new PlatformError(
        "Không thể xác thực khóa Gemini API trên server.",
        503
      );
    }
    if (/404|NOT_FOUND/i.test(message)) {
      throw new PlatformError(
        "Cấu hình model AI trên server không hợp lệ.",
        502
      );
    }
    throw new PlatformError(
      "Không thể kết nối tới dịch vụ AI lúc này. Vui lòng thử lại sau.",
      502
    );
  }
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
