import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_GEMINI_MODEL,
  buildPencilySystemPrompt,
  isGemini4Model,
  resolveGeminiModel,
  sanitizeChatTurns,
} from "./pencilyAssistantPrompt";

test("buildPencilySystemPrompt includes Ban Academic and updated SAT & IELTS track structure", () => {
  const prompt = buildPencilySystemPrompt({ mode: "platform", language: "vi" });

  assert.match(prompt, /Ban Academic/);
  assert.doesNotMatch(prompt, /ban học vụ/i);
  assert.doesNotMatch(prompt, /Cửa hàng PP/i);

  // Digital SAT 2-class structure
  assert.match(prompt, /1300\+/);
  assert.match(prompt, /SAT Math.*700\+/);
  assert.match(prompt, /Reading & Writing \(RW\).*600\+/);

  // IELTS 4 separate 4-session skill classes
  assert.match(prompt, /4 buổi/);
  assert.match(prompt, /IELTS Reading.*7\.0\+/);
  assert.match(prompt, /IELTS Listening.*7\.0\+/);
  assert.match(prompt, /IELTS Speaking.*6\.0\+/);
  assert.match(prompt, /IELTS Writing.*6\.0\+/);
  assert.match(prompt, /6\.5\+/);

  // Voice chat links only
  assert.match(prompt, /Discord/);
  assert.match(prompt, /Google Meet/);
  assert.match(prompt, /Zoom/);
});

test("buildPencilySystemPrompt strips correctAnswer and rationale when hideAnswerKey is true", () => {
  const examPrompt = buildPencilySystemPrompt({
    mode: "sat",
    hideAnswerKey: true,
    question: {
      id: "q-123",
      section: "Math",
      stem: "Solve 2x + 3 = 11",
      correctAnswer: "B",
      rationale: "Subtract 3 then divide by 2 to get x = 4.",
    },
  });

  assert.match(examPrompt, /EXAM MODE ACTIVE/);
  assert.doesNotMatch(examPrompt, /Subtract 3 then divide by 2/);
  assert.doesNotMatch(examPrompt, /"correctAnswer":"B"/);

  const reviewPrompt = buildPencilySystemPrompt({
    mode: "sat",
    hideAnswerKey: false,
    question: {
      id: "q-123",
      section: "Math",
      stem: "Solve 2x + 3 = 11",
      correctAnswer: "B",
      rationale: "Subtract 3 then divide by 2 to get x = 4.",
    },
  });

  assert.match(reviewPrompt, /PRACTICE\/REVIEW MODE/);
  assert.match(reviewPrompt, /"correctAnswer":"B"/);
  assert.match(reviewPrompt, /Subtract 3 then divide by 2/);
});

test("resolveGeminiModel defaults to gemini-4-hydrogen and rejects deprecated models", () => {
  assert.equal(resolveGeminiModel(undefined), DEFAULT_GEMINI_MODEL);
  assert.equal(resolveGeminiModel(""), DEFAULT_GEMINI_MODEL);
  assert.equal(resolveGeminiModel("gemini-1.5-flash"), DEFAULT_GEMINI_MODEL);
  assert.equal(resolveGeminiModel("gemini-2.0-flash"), DEFAULT_GEMINI_MODEL);
  assert.equal(resolveGeminiModel("gemini-2.5-flash"), "gemini-2.5-flash");
  assert.equal(resolveGeminiModel("invalid model name!"), DEFAULT_GEMINI_MODEL);
  assert.equal(isGemini4Model("gemini-4-hydrogen"), true);
  assert.equal(isGemini4Model("gemini-2.5-flash"), false);
});

test("sanitizeChatTurns normalizes roles, trims text, and caps history length", () => {
  const turns = sanitizeChatTurns(
    [
      { role: "user", text: "  Hello  " },
      { role: "assistant", text: "Hi there" },
      { role: "model", text: "   " },
      { role: "model", text: "Follow-up" },
    ],
    2
  );

  assert.deepEqual(turns, [
    { role: "model", text: "Hi there" },
    { role: "model", text: "Follow-up" },
  ]);
});
