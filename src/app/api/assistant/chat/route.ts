import { authenticate, body, fail, rateLimit } from "@/lib/server/backend";
import { PlatformError, asObject } from "@/lib/platform";

interface ChatTurn {
  role: "user" | "model";
  text: string;
}

export async function POST(request: Request) {
  try {
    const { user } = await authenticate(request);
    await rateLimit(`sat-ai:${user.id}`, 20);

    const input = asObject(await body(request));
    const messages = Array.isArray(input.messages)
      ? (input.messages as ChatTurn[]).slice(-10)
      : [];
    const question = input.question as Record<string, unknown> | undefined;
    const userSelectedAnswer =
      typeof input.userSelectedAnswer === "string" ? input.userSelectedAnswer : "";
    const hideAnswerKey = Boolean(input.hideAnswerKey);

    const key = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    if (!key) {
      throw new PlatformError(
        "SAT Assistant chưa được cấu hình GEMINI_API_KEY trên server.",
        503
      );
    }

    const systemPrompt = [
      "You are The Pencily Digital SAT Tutor & Question Quality Reviewer.",
      "Be concise, rigorous, and encouraging. Respond in the user's language (Vietnamese or English).",
      "Keep all help inside this chat. Never ask the student to submit, send, or contact Discord, Gmail, email, or any external service.",
      hideAnswerKey
        ? "EXAM MODE ACTIVE: Do NOT reveal the final answer key directly unless the student already submitted or explicitly asks for a step-by-step hint; guide them with Socratic hints."
        : "PRACTICE/REVIEW MODE: You may explain the solution step-by-step, why distractors are wrong, and Desmos/Bluebook strategies.",
      question
        ? `ACTIVE QUESTION CONTEXT:\n${JSON.stringify({
            id: question.id,
            section: question.section,
            domain: question.domain,
            skill: question.skill,
            difficulty: question.difficulty,
            passage: question.passage,
            stem: question.stem,
            choices: question.choices,
            ...(hideAnswerKey ? {} : { correctAnswer: question.correctAnswer, rationale: question.rationale }),
            userSelectedAnswer,
          })}`
        : "No active question selected — help the student with general Digital SAT strategy.",
    ].join("\n\n");

    const contents = messages.map((m) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: String(m.text || "").slice(0, 4000) }],
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { maxOutputTokens: 1200, temperature: 0.3 },
        }),
      }
    );

    if (!response.ok) {
      throw new PlatformError(
        response.status === 429
          ? "AI đang bận tạm thời. Hãy thử lại sau ít phút."
          : "Không thể kết nối tới dịch vụ AI.",
        response.status === 429 ? 429 : 502
      );
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "Xin lỗi, mình chưa thể tạo phản hồi lúc này.";

    return Response.json({ reply, appliedFix: null });
  } catch (error) {
    return fail(error);
  }
}
