import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { dbError } from "./backend";
import {
  BUILTIN_NOTIFICATIONS,
  applyReadStateToNotifications,
  mergeUserPreferences,
  parseUserPreferences,
  type ServerNotificationItem,
  type UserPreferencesState,
} from "@/lib/userPreferencesSchema";

export function readPreferencesFromAuthUser(user: User): UserPreferencesState {
  const meta =
    user.user_metadata && typeof user.user_metadata === "object"
      ? (user.user_metadata as Record<string, unknown>)
      : {};
  return parseUserPreferences(meta.pencily_prefs);
}

export async function savePreferencesToAuthUser(
  db: SupabaseClient,
  user: User,
  patchInput: unknown
): Promise<UserPreferencesState> {
  // Re-fetch latest auth user metadata to avoid clobbering concurrent updates
  const { data: latestData, error: fetchError } =
    await db.auth.admin.getUserById(user.id);
  const activeUser = !fetchError && latestData?.user ? latestData.user : user;
  const existingMeta =
    activeUser.user_metadata && typeof activeUser.user_metadata === "object"
      ? (activeUser.user_metadata as Record<string, unknown>)
      : {};

  const currentPrefs = parseUserPreferences(existingMeta.pencily_prefs);
  const nextPrefs = mergeUserPreferences(currentPrefs, patchInput);

  const { error: updateError } = await db.auth.admin.updateUserById(user.id, {
    user_metadata: {
      ...existingMeta,
      pencily_prefs: nextPrefs,
    },
  });
  dbError(updateError);
  return nextPrefs;
}

export async function buildNotificationsForUser(
  db: SupabaseClient,
  user: User,
  readNotificationIds: string[]
): Promise<ServerNotificationItem[]> {
  const items: Array<Omit<ServerNotificationItem, "read"> & { defaultRead?: boolean }> = [];

  try {
    const appRes = await db
      .from("tutor_applications")
      .select("id,status,feedback,updated_at,created_at")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!appRes.error && appRes.data) {
      const app = appRes.data as {
        id: string;
        status: string;
        feedback?: string;
      };
      if (app.status === "approved") {
        items.push({
          id: `tutor-app-${app.id}-approved`,
          titleVi: "Hồ sơ Peer Tutor đã được duyệt",
          titleEn: "Peer Tutor Application Approved",
          messageVi:
            "Chúc mừng! Ban Academic đã phê duyệt hồ sơ Peer Tutor của bạn. Bạn có thể mở lớp học ngay.",
          messageEn:
            "Congratulations! Ban Academic approved your Peer Tutor application. You can now host classes.",
          timeVi: "Cập nhật",
          timeEn: "Update",
          link: "/dashboard?tab=tutor",
        });
      } else if (app.status === "rejected") {
        items.push({
          id: `tutor-app-${app.id}-rejected`,
          titleVi: "Phản hồi hồ sơ Peer Tutor",
          titleEn: "Peer Tutor Application Feedback",
          messageVi:
            app.feedback?.trim() ||
            "Ban Academic đã gửi góp ý cho hồ sơ Peer Tutor của bạn. Hãy xem chi tiết để cập nhật.",
          messageEn:
            app.feedback?.trim() ||
            "Ban Academic left feedback on your Peer Tutor application.",
          timeVi: "Cập nhật",
          timeEn: "Update",
          link: "/dashboard?tab=become-tutor",
        });
      } else if (app.status === "pending") {
        items.push({
          id: `tutor-app-${app.id}-pending`,
          titleVi: "Đã tiếp nhận hồ sơ Peer Tutor",
          titleEn: "Tutor Application Received",
          messageVi:
            "Ban Academic đang xem xét hồ sơ đăng ký Peer Tutor của bạn.",
          messageEn:
            "Ban Academic is reviewing your Peer Tutor application.",
          timeVi: "Đang chờ",
          timeEn: "Pending",
          link: "/dashboard?tab=become-tutor",
          defaultRead: true,
        });
      }
    }
  } catch {
    // Non-critical query — fall back cleanly
  }

  try {
    const enrRes = await db
      .from("enrollments")
      .select("class_id")
      .eq("user_id", user.id)
      .limit(10);

    if (!enrRes.error && Array.isArray(enrRes.data) && enrRes.data.length > 0) {
      const classIds = enrRes.data
        .map((r) => (r as { class_id?: string }).class_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0);
      if (classIds.length > 0) {
        const clsRes = await db
          .from("classes")
          .select("id,title,status,scheduled_time")
          .in("id", classIds)
          .in("status", ["approved", "live"])
          .order("scheduled_time", { ascending: true })
          .limit(3);

        if (!clsRes.error && Array.isArray(clsRes.data)) {
          for (const cls of clsRes.data as Array<{
            id: string;
            title: string;
            status: string;
          }>) {
            items.push({
              id: `class-${cls.id}-${cls.status}`,
              titleVi:
                cls.status === "live"
                  ? `Phòng học đang diễn ra: ${cls.title}`
                  : `Lớp học đã giữ chỗ: ${cls.title}`,
              titleEn:
                cls.status === "live"
                  ? `Session Live Now: ${cls.title}`
                  : `Booked Class: ${cls.title}`,
              messageVi:
                cls.status === "live"
                  ? "Phòng học đã mở — bấm để vào liên kết voice chat ngay."
                  : "Xem lịch buổi học và liên kết vào phòng trên Dashboard.",
              messageEn:
                cls.status === "live"
                  ? "Your session is live now — click to open the voice link."
                  : "Check session details and voice room link on your Dashboard.",
              timeVi: cls.status === "live" ? "Đang diễn ra" : "Đã giữ chỗ",
              timeEn: cls.status === "live" ? "Live" : "Booked",
              link: "/dashboard?tab=calendar",
              defaultRead: cls.status !== "live",
            });
          }
        }
      }
    }
  } catch {
    // Non-critical query — fall back cleanly
  }

  items.push(...BUILTIN_NOTIFICATIONS);
  return applyReadStateToNotifications(items, readNotificationIds);
}
