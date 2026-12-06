import crypto from "node:crypto";
import {
  authenticate,
  backend,
  body,
  fail,
  rateLimit,
  requireReviewer,
} from "@/lib/server/backend";
import { PlatformError, asObject } from "@/lib/platform";
import { readPreferencesFromAuthUser } from "@/lib/server/userPreferences";
import {
  getGmailSenderConfig,
  sendSessionReminderViaGmail,
} from "@/lib/server/gmailMailer";
import {
  dispatchAllDueClassReminders,
  dispatchUpcomingRemindersForUser,
  formatReminderScheduleVi,
  listUpcomingClassesForUser,
} from "@/lib/server/sessionReminders";

function hasValidCronSecret(request: Request): boolean {
  const configured = process.env.REMINDER_CRON_SECRET?.trim();
  if (!configured) return false;
  const headerToken =
    request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1] || "";
  if (!headerToken) return false;
  const a = Buffer.from(headerToken);
  const b = Buffer.from(configured);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  try {
    const { db, user } = await authenticate(request);
    const prefs = readPreferencesFromAuthUser(user);
    const sender = getGmailSenderConfig();
    const upcoming = await listUpcomingClassesForUser(db, user.id);

    return Response.json({
      configured: sender.configured,
      senderEmail: sender.senderEmail,
      recipientEmail: user.email || null,
      emailReminders: prefs.emailReminders,
      upcomingCount: upcoming.length,
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    // Scheduled cron trigger path (no interactive user session)
    if (hasValidCronSecret(request)) {
      const db = backend();
      const result = await dispatchAllDueClassReminders(db);
      return Response.json({ mode: "cron", ...result });
    }

    const { db, user, profile } = await authenticate(request);
    const input = asObject(await body(request));
    const mode = typeof input.mode === "string" ? input.mode : "check_upcoming";

    if (mode === "dispatch_due") {
      requireReviewer(profile);
      try {
        await rateLimit(`reminders:admin:${user.id}`, 10);
      } catch (err) {
        if (err instanceof PlatformError && err.status === 429) throw err;
      }
      const result = await dispatchAllDueClassReminders(db);
      return Response.json({
        mode: "dispatch_due",
        senderEmail: getGmailSenderConfig().senderEmail,
        ...result,
      });
    }

    const prefs = readPreferencesFromAuthUser(user);
    const recipientName =
      profile.real_name || profile.name || user.email?.split("@")[0] || "Học viên";

    if (mode === "send_test") {
      if (!user.email) {
        throw new PlatformError(
          "Tài khoản hiện chưa có địa chỉ email để nhận nhắc lịch.",
          400
        );
      }
      try {
        await rateLimit(`reminders:test:${user.id}`, 5);
      } catch (err) {
        if (err instanceof PlatformError && err.status === 429) throw err;
      }

      const upcoming = await listUpcomingClassesForUser(db, user.id);
      const nextClass = upcoming[0];

      const sent = await sendSessionReminderViaGmail({
        to: user.email,
        recipientName,
        classTitle:
          nextClass?.title || "Digital SAT & IELTS Peer Study (Thử nghiệm)",
        tutorName: nextClass?.tutor_name || "Ban Academic The Pencily",
        scheduleLabel: nextClass?.scheduled_time
          ? formatReminderScheduleVi(nextClass.scheduled_time)
          : "Sau 15 phút nữa (Email kiểm tra)",
        meetUrl: nextClass?.meet_url || undefined,
        isTest: true,
      });

      return Response.json({
        mode: "send_test",
        sent: true,
        senderEmail: sent.senderEmail,
        recipientEmail: user.email,
      });
    }

    if (!prefs.emailReminders) {
      return Response.json({
        mode: "check_upcoming",
        sentCount: 0,
        sentTitles: [],
        skipped: "disabled",
      });
    }

    try {
      await rateLimit(`reminders:check:${user.id}`, 30);
    } catch (err) {
      if (err instanceof PlatformError && err.status === 429) throw err;
    }

    const result = await dispatchUpcomingRemindersForUser(
      db,
      user,
      recipientName
    );
    return Response.json({
      mode: "check_upcoming",
      senderEmail: getGmailSenderConfig().senderEmail,
      ...result,
    });
  } catch (error) {
    return fail(error);
  }
}
