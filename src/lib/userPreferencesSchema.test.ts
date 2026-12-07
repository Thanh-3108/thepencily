import test from "node:test";
import assert from "node:assert/strict";
import {
  BUILTIN_NOTIFICATIONS,
  DEFAULT_USER_PREFERENCES,
  applyReadStateToNotifications,
  mergeUserPreferences,
  parseUserPreferences,
} from "./userPreferencesSchema";

test("parseUserPreferences sanitizes malformed fields safely", () => {
  const parsed = parseUserPreferences({
    readNotificationIds: ["welcome", "bad id with spaces", 123, "tutor-invite"],
    hasSeenTour: "yes",
    language: "fr",
    emailReminders: false,
    compactCalendar: true,
    sidebarCollapsed: true,
    autoPauseAtMilestone: false,
    practiceLockdownEnabled: true,
    satLockdownEnabled: true,
    assistantMessages: [
      { id: "m1", role: "user", text: "  Xin chao  " },
      { id: "m2", role: "system", text: "ignored" },
      { id: "", role: "model", text: "ignored" },
    ],
    solvedMilestones: ["m-1", "bad milestone"],
    claimedLessons: ["lesson-1"],
  });

  assert.deepEqual(parsed.readNotificationIds, ["welcome", "tutor-invite"]);
  assert.equal(parsed.hasSeenTour, false);
  assert.equal(parsed.language, undefined);
  assert.equal(parsed.emailReminders, false);
  assert.equal(parsed.compactCalendar, true);
  assert.equal(parsed.sidebarCollapsed, true);
  assert.equal(parsed.autoPauseAtMilestone, false);
  assert.equal(parsed.practiceLockdownEnabled, true);
  assert.equal(parsed.satLockdownEnabled, true);
  assert.equal(parsed.assistantMessages.length, 1);
  assert.equal(parsed.assistantMessages[0].text, "Xin chao");
  assert.deepEqual(parsed.solvedMilestones, ["m-1"]);
  assert.deepEqual(parsed.claimedLessons, ["lesson-1"]);
});

test("mergeUserPreferences preserves read notification ids and toggles across updates", () => {
  const start = parseUserPreferences({
    readNotificationIds: ["welcome"],
    hasSeenTour: false,
    language: "vi",
    emailReminders: true,
    compactCalendar: false,
  });

  const updated = mergeUserPreferences(start, {
    markReadIds: ["tutor-invite", "welcome"],
    hasSeenTour: true,
    theme: "dark",
    handle: "  @congthanh  ",
    emailReminders: false,
    compactCalendar: true,
    sidebarCollapsed: true,
    autoPauseAtMilestone: false,
    practiceLockdownEnabled: true,
    satLockdownEnabled: true,
    addSolvedMilestones: ["m-2"],
  });

  assert.deepEqual(updated.readNotificationIds, ["welcome", "tutor-invite"]);
  assert.equal(updated.hasSeenTour, true);
  assert.equal(updated.language, "vi");
  assert.equal(updated.theme, "dark");
  assert.equal(updated.handle, "@congthanh");
  assert.equal(updated.emailReminders, false);
  assert.equal(updated.compactCalendar, true);
  assert.equal(updated.sidebarCollapsed, true);
  assert.equal(updated.autoPauseAtMilestone, false);
  assert.equal(updated.practiceLockdownEnabled, true);
  assert.equal(updated.satLockdownEnabled, true);
  assert.deepEqual(updated.solvedMilestones, ["m-2"]);

  // Partial update leaves untouched boolean toggles, theme, and handle intact
  const partial = mergeUserPreferences(updated, { emailReminders: true });
  assert.equal(partial.emailReminders, true);
  assert.equal(partial.theme, "dark");
  assert.equal(partial.handle, "@congthanh");
  assert.equal(partial.compactCalendar, true);
  assert.equal(partial.sidebarCollapsed, true);
  assert.equal(DEFAULT_USER_PREFERENCES.emailReminders, true);
});

test("applyReadStateToNotifications reflects mark-as-read across reloads", () => {
  const initial = applyReadStateToNotifications(BUILTIN_NOTIFICATIONS, []);
  assert.equal(initial.find((n) => n.id === "welcome")?.read, false);
  assert.equal(initial.find((n) => n.id === "tutor-invite")?.read, true);

  const afterMarkRead = applyReadStateToNotifications(BUILTIN_NOTIFICATIONS, [
    "welcome",
  ]);
  assert.equal(afterMarkRead.every((n) => n.read), true);
});
