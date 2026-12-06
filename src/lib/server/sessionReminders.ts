import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { parseUserPreferences } from "@/lib/userPreferencesSchema";
import {
  formatReminderScheduleVi,
  isClassStartingSoon,
} from "@/lib/sessionReminderTemplate";
import { sendSessionReminderViaGmail } from "./gmailMailer";

export { formatReminderScheduleVi, isClassStartingSoon };

export interface ReminderClassRow {
  id: string;
  title: string;
  tutor_name: string;
  scheduled_time: string;
  meet_url?: string | null;
  status: string;
}

function readSentReminderKeys(user: User): string[] {
  const meta =
    user.user_metadata && typeof user.user_metadata === "object"
      ? (user.user_metadata as Record<string, unknown>)
      : {};
  const raw = meta.pencily_sent_reminders;
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === "string").slice(-100);
}

async function recordSentReminderKey(
  db: SupabaseClient,
  user: User,
  reminderKey: string
): Promise<void> {
  const { data } = await db.auth.admin.getUserById(user.id);
  const latestUser = data?.user || user;
  const meta =
    latestUser.user_metadata && typeof latestUser.user_metadata === "object"
      ? (latestUser.user_metadata as Record<string, unknown>)
      : {};
  const existing = readSentReminderKeys(latestUser);
  if (existing.includes(reminderKey)) return;
  const next = [...existing, reminderKey].slice(-100);
  await db.auth.admin.updateUserById(user.id, {
    user_metadata: {
      ...meta,
      pencily_sent_reminders: next,
    },
  });
}

export async function listUpcomingClassesForUser(
  db: SupabaseClient,
  userId: string
): Promise<ReminderClassRow[]> {
  const enrRes = await db
    .from("enrollments")
    .select("class_id")
    .eq("user_id", userId)
    .limit(30);
  if (enrRes.error || !Array.isArray(enrRes.data) || enrRes.data.length === 0) {
    return [];
  }
  const classIds = enrRes.data
    .map((r) => (r as { class_id?: string }).class_id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  if (classIds.length === 0) return [];

  const clsRes = await db
    .from("classes")
    .select("id,title,tutor_name,scheduled_time,meet_url,status")
    .in("id", classIds)
    .in("status", ["approved", "live"])
    .order("scheduled_time", { ascending: true });

  if (clsRes.error || !Array.isArray(clsRes.data)) return [];
  return clsRes.data as ReminderClassRow[];
}

export async function dispatchUpcomingRemindersForUser(
  db: SupabaseClient,
  user: User,
  recipientName: string
): Promise<{ sentCount: number; sentTitles: string[] }> {
  if (!user.email) return { sentCount: 0, sentTitles: [] };
  const meta =
    user.user_metadata && typeof user.user_metadata === "object"
      ? (user.user_metadata as Record<string, unknown>)
      : {};
  const prefs = parseUserPreferences(meta.pencily_prefs);
  if (!prefs.emailReminders) {
    return { sentCount: 0, sentTitles: [] };
  }

  const booked = await listUpcomingClassesForUser(db, user.id);
  const dueClasses = booked.filter((cls) =>
    isClassStartingSoon(cls.scheduled_time)
  );
  if (dueClasses.length === 0) {
    return { sentCount: 0, sentTitles: [] };
  }

  const alreadySent = new Set(readSentReminderKeys(user));
  const sentTitles: string[] = [];

  for (const cls of dueClasses) {
    const key = `${cls.id}:${cls.scheduled_time}`;
    if (alreadySent.has(key)) continue;

    await sendSessionReminderViaGmail({
      to: user.email,
      recipientName,
      classTitle: cls.title,
      tutorName: cls.tutor_name,
      scheduleLabel: formatReminderScheduleVi(cls.scheduled_time),
      meetUrl: cls.meet_url || undefined,
    });
    await recordSentReminderKey(db, user, key);
    alreadySent.add(key);
    sentTitles.push(cls.title);
  }

  return { sentCount: sentTitles.length, sentTitles };
}

export async function dispatchAllDueClassReminders(
  db: SupabaseClient
): Promise<{ checkedClasses: number; sentCount: number }> {
  const clsRes = await db
    .from("classes")
    .select("id,title,tutor_name,scheduled_time,meet_url,status")
    .in("status", ["approved", "live"])
    .limit(60);

  if (clsRes.error || !Array.isArray(clsRes.data)) {
    return { checkedClasses: 0, sentCount: 0 };
  }

  const dueClasses = (clsRes.data as ReminderClassRow[]).filter((cls) =>
    isClassStartingSoon(cls.scheduled_time)
  );
  if (dueClasses.length === 0) {
    return { checkedClasses: clsRes.data.length, sentCount: 0 };
  }

  let sentCount = 0;

  for (const cls of dueClasses) {
    const enrRes = await db
      .from("enrollments")
      .select("user_id")
      .eq("class_id", cls.id)
      .limit(200);
    if (enrRes.error || !Array.isArray(enrRes.data)) continue;

    const key = `${cls.id}:${cls.scheduled_time}`;
    for (const row of enrRes.data as Array<{ user_id?: string }>) {
      if (!row.user_id) continue;
      const { data: userData } = await db.auth.admin.getUserById(row.user_id);
      const student = userData?.user;
      if (!student?.email) continue;

      const meta =
        student.user_metadata && typeof student.user_metadata === "object"
          ? (student.user_metadata as Record<string, unknown>)
          : {};
      const prefs = parseUserPreferences(meta.pencily_prefs);
      if (!prefs.emailReminders) continue;

      const sentKeys = readSentReminderKeys(student);
      if (sentKeys.includes(key)) continue;

      const profileRes = await db
        .from("users")
        .select("real_name,name")
        .eq("id", student.id)
        .maybeSingle();
      const recipientName =
        (profileRes.data as { real_name?: string; name?: string } | null)
          ?.real_name ||
        (profileRes.data as { real_name?: string; name?: string } | null)
          ?.name ||
        student.email.split("@")[0];

      await sendSessionReminderViaGmail({
        to: student.email,
        recipientName,
        classTitle: cls.title,
        tutorName: cls.tutor_name,
        scheduleLabel: formatReminderScheduleVi(cls.scheduled_time),
        meetUrl: cls.meet_url || undefined,
      });
      await recordSentReminderKey(db, student, key);
      sentCount += 1;
    }
  }

  return { checkedClasses: clsRes.data.length, sentCount };
}
