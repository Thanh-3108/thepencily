import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PENCILY_GMAIL,
  buildSessionReminderMessage,
  escapeEmailHtml,
  isClassStartingSoon,
} from "./sessionReminderTemplate";

test("isClassStartingSoon triggers inside 15-minute window and skips far sessions", () => {
  const now = Date.parse("2026-12-06T12:00:00.000Z");
  assert.equal(isClassStartingSoon("2026-12-06T12:15:00.000Z", now), true);
  assert.equal(isClassStartingSoon("2026-12-06T12:19:00.000Z", now), true);
  assert.equal(isClassStartingSoon("2026-12-06T11:59:00.000Z", now), true);
  assert.equal(isClassStartingSoon("2026-12-06T13:00:00.000Z", now), false);
  assert.equal(isClassStartingSoon("2026-12-06T11:45:00.000Z", now), false);
  assert.equal(isClassStartingSoon("invalid-date", now), false);
});

test("buildSessionReminderMessage escapes HTML and blocks javascript URLs", () => {
  const msg = buildSessionReminderMessage({
    to: "student@example.com",
    recipientName: '<script>alert(1)</script>',
    classTitle: 'SAT Math & RW',
    tutorName: 'Minh',
    scheduleLabel: 'CN, 06/12 19:30',
    meetUrl: 'javascript:alert(1)',
    senderEmail: DEFAULT_PENCILY_GMAIL,
    appOrigin: "https://thepencily.org",
  });

  assert.equal(msg.subject, "[The Pencily] Nhắc lịch học sau 15 phút: SAT Math & RW");
  assert.ok(!msg.html.includes("<script>"));
  assert.ok(msg.html.includes(escapeEmailHtml("<script>alert(1)</script>")));
  assert.ok(!msg.html.includes("javascript:alert(1)"));
  assert.ok(msg.html.includes("https://thepencily.org/dashboard?tab=calendar"));
});
