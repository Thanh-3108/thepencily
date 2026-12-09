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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildLocalPlatformFallback(
  input: ChatAssistantRequest,
  lastUserText: string
): string | null {
  if (input.question) return null;
  const q = lastUserText.toLowerCase();
  const isEn = input.language === "en" && !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(q);

  if (/(pencily point|points|\bpp\b|đổi quà|đổi thưởng|shop|tích điểm|kiếm điểm)/i.test(q)) {
    return isEn
      ? `You can earn **Pencily Points (PP)** and redeem them at [PP Shop](/shop):\n- **How to earn PP**:\n  * Join Study Rooms / group classes (**+10 PP** per verified session, plus verified study time).\n  * Host sessions as a **Peer Tutor** (**+30 PP/hour**).\n  * Practice on [Digital SAT Studio](/sat) and stay active in [Community](/community).\n- **Redeem at [PP Shop](/shop)**:\n  * **20 PP**: Featured Student Profile Frame\n  * **25 PP**: Active Scholar Community Role\n  * **30 PP**: Curated Formula & Concept Handbook (PDF)\n  * **40 PP**: Annotated Practice Exam Pack (PDF)\n  * **50 PP**: 30-min 1-on-1 Mentoring or Essay Review with a Peer Tutor`
      : `Bạn có thể tích lũy **Pencily Points (PP)** và đổi thưởng tại [PP Shop](/shop):\n- **Cách kiếm thêm PP**:\n  * Tham gia lớp học nhóm / Study Rooms (**+10 PP** mỗi buổi học được xác nhận).\n  * Đứng lớp với vai trò **Peer Tutor** (**+30 PP/giờ** giảng dạy).\n  * Luyện đề tại [Digital SAT Studio](/sat) và đóng góp trên [Cộng đồng](/community).\n- **Đổi đặc quyền tại [PP Shop](/shop)**:\n  * **20 PP**: Huy hiệu & Khung học viên tiêu biểu\n  * **25 PP**: Danh hiệu Thành viên Tích cực\n  * **30 PP**: Sổ tay công thức & Ghi chú trọng tâm (PDF)\n  * **40 PP**: Bộ đề ôn tập có phân tích lời giải (PDF)\n  * **50 PP**: Buổi cố vấn 1-1 / góp ý bài luận 30 phút cùng Peer Tutor`;
  }

  if (/(tutor|giảng|dạy|ứng tuyển|tình nguyện|form|đăng ký dạy|apply)/i.test(q)) {
    return isEn
      ? `To become a **Peer Tutor** at The Pencily:\n1. Submit your application at [Peer Tutor Application Form](https://forms.gle/y7143v1g2qCMjPZU8) (or click **Apply as a Peer Tutor** on [thepencily.studio](https://thepencily.studio)).\n2. Ban Academic reviews your profile and gives feedback on the standardized slides/lesson plan.\n3. Complete a 15-minute dry-run teaching session.\n4. Once approved, you can host classes on [/classes](/classes) via [Discord](https://discord.gg/6hpEf4wC4z), Google Meet, or Zoom and earn a Certificate of Completion.`
      : `Để đăng ký làm **Peer Tutor** tại The Pencily:\n1. Điền [Đơn đăng ký Peer Tutor](https://forms.gle/y7143v1g2qCMjPZU8) (hoặc bấm nút **Đăng ký trở thành Peer Tutor** ngay trên [thepencily.studio](https://thepencily.studio)), chọn môn muốn dạy (SAT Math, SAT RW hoặc IELTS).\n2. Ban Academic thẩm định hồ sơ và góp ý dựa trên giáo án/slide chuẩn của dự án.\n3. Tập giảng thử 15 phút để nhận góp ý chuyên môn.\n4. Sau khi được duyệt, bạn có thể mở lớp tại [/classes](/classes), dạy online qua [Discord The Pencily](https://discord.gg/6hpEf4wC4z), Google Meet hoặc Zoom và nhận chứng nhận giờ phụng sự.`;
  }

  if (/(pencily|chương trình|lớp|học phí|miễn phí|discord|liên hệ|contact|chào|hello|hi|xin chào)/i.test(q)) {
    return isEn
      ? `**The Pencily** is a 100% free, student-led nonprofit learning community for **Digital SAT** and **IELTS Academic**:\n- **Digital SAT (aim 1300+)**: Separate SAT Math (700+) and SAT Reading & Writing (600+) classes + full Bluebook-style adaptive simulator at [Digital SAT Studio](/sat).\n- **IELTS Academic (aim 6.5+)**: 4 skill-specific tracks (Reading 7.0+, Listening 7.0+, Speaking 6.0+, Writing 6.0+), 4 sessions each at [Classes](/classes).\n- **Community & Support**: Join [The Pencily Discord](https://discord.gg/6hpEf4wC4z), apply as a tutor via [Tutor Form](https://forms.gle/y7143v1g2qCMjPZU8), or email \`contact@thepencily.com\`.`
      : `**The Pencily** là cộng đồng học tập phi lợi nhuận, 100% miễn phí do học sinh vận hành với 2 chương trình chính:\n- **Digital SAT (mục tiêu 1300+)**: Gồm lớp **SAT Math (700+)**, **SAT Reading & Writing (600+)** và phòng thi thử chuẩn Bluebook tại [Digital SAT Studio](/sat).\n- **IELTS Academic (mục tiêu 6.5+)**: Chia 4 lớp kỹ năng riêng (Reading 7.0+, Listening 7.0+, Speaking 6.0+, Writing 6.0+), mỗi lớp 4 buổi tại [Thư viện lớp học](/classes).\n- **Kết nối & Đăng ký**: Tham gia [Discord The Pencily](https://discord.gg/6hpEf4wC4z), đăng ký làm [Peer Tutor](https://forms.gle/y7143v1g2qCMjPZU8), hoặc liên hệ \`contact@thepencily.com\`.`;
  }

  return null;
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
    delayBeforeMs?: number;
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

  // Priority 2: Pollinations.ai (zero-key free fallback, with alternate model & cooldown retry)
  providers.push({
    name: "pollinations-openai",
    run: () =>
      callOpenAiCompatible({
        url: "https://text.pollinations.ai/openai",
        model: (process.env.POLLINATIONS_MODEL || "openai").trim(),
        timeoutMs: 20_000,
      }),
  });
  providers.push({
    name: "pollinations-fast-retry",
    delayBeforeMs: 2200,
    run: () =>
      callOpenAiCompatible({
        url: "https://text.pollinations.ai/openai",
        model: "openai-fast",
        timeoutMs: 20_000,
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
      if (provider.delayBeforeMs) {
        await sleep(provider.delayBeforeMs);
      }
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

  const lastUserText = turns[turns.length - 1]?.text || "";
  const localFallback = buildLocalPlatformFallback(input, lastUserText);
  if (localFallback) {
    return localFallback;
  }

  if (sawRateLimit) {
    throw new PlatformError(
      "Trợ lý AI đang tạm quá tải lượt truy cập (giãn cách ~5–10 giây giữa các câu hỏi). Vui lòng thử gửi lại nhé.",
      429
    );
  }
  throw new PlatformError(
    "Không thể kết nối tới các máy chủ AI lúc này. Vui lòng thử lại sau vài giây.",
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
