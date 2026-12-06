import { authenticate, body, fail, rateLimit } from "@/lib/server/backend";
import { asObject } from "@/lib/platform";
import { chatWithPencilyAssistant } from "@/lib/server/ai";
import {
  sanitizeChatTurns,
  type PencilyQuestionContext,
} from "@/lib/pencilyAssistantPrompt";

// Lightweight in-memory fallback rate limiter for unauthenticated/guest sessions
const guestRateWindow = new Map<string, { count: number; resetAt: number }>();

function checkGuestRateLimit(request: Request, maxPerMinute = 15): boolean {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim() || "local-guest";
  const now = Date.now();
  const entry = guestRateWindow.get(ip);

  if (!entry || now > entry.resetAt) {
    guestRateWindow.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }

  if (entry.count >= maxPerMinute) {
    return false;
  }

  entry.count += 1;
  return true;
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (authHeader && /^Bearer\s+.+/i.test(authHeader)) {
      try {
        const { user } = await authenticate(request);
        await rateLimit(`ai-chat:${user.id}`, 20);
      } catch {
        if (!checkGuestRateLimit(request, 15)) {
          return Response.json(
            { error: "Bạn thao tác quá nhanh. Vui lòng chờ một phút." },
            { status: 429 }
          );
        }
      }
    } else if (!checkGuestRateLimit(request, 15)) {
      return Response.json(
        { error: "Bạn thao tác quá nhanh. Vui lòng chờ một phút." },
        { status: 429 }
      );
    }

    const input = asObject(await body(request));
    const messages = sanitizeChatTurns(input.messages, 12);
    const question =
      input.question && typeof input.question === "object"
        ? (input.question as PencilyQuestionContext)
        : undefined;
    const mode =
      input.mode === "platform" || input.mode === "sat"
        ? input.mode
        : question
        ? "sat"
        : "platform";
    const language =
      input.language === "vi" || input.language === "en"
        ? input.language
        : undefined;
    const userSelectedAnswer =
      typeof input.userSelectedAnswer === "string" ? input.userSelectedAnswer : "";
    const hideAnswerKey = Boolean(input.hideAnswerKey);

    const reply = await chatWithPencilyAssistant({
      mode,
      language,
      messages,
      question,
      userSelectedAnswer,
      hideAnswerKey,
    });

    return Response.json({ reply, answer: reply, appliedFix: null });
  } catch (error) {
    return fail(error);
  }
}
