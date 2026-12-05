import { authenticate, backend, body, fail, dbError, rateLimit } from "@/lib/server/backend";
import { validateClassDraft, canCreateStudyRoom, PlatformError } from "@/lib/platform";

export async function GET(request: Request) {
  try {
    const scope = new URL(request.url).searchParams.get("scope");
    const auth = request.headers.has("authorization") ? await authenticate(request) : null;
    const db = auth?.db || backend();
    let query = db.from("classes").select("*").order("scheduled_time", { ascending: true });
    if (scope === "mine") {
      if (!auth) throw new PlatformError("Hãy đăng nhập để xem lớp của bạn.", 401);
      query = query.eq("tutor_id", auth.user.id);
    } else {
      query = query.in("status", ["approved", "live"]);
    }
    const result = await query;
    dbError(result.error);
    return Response.json({ classes: result.data || [] });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const { db, user, profile } = await authenticate(request);
    await rateLimit(`classes:${user.id}`, 10);

    const hasRolePermission = canCreateStudyRoom(profile.role);
    if (!hasRolePermission) {
      const application = await db
        .from("tutor_applications")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();
      dbError(application.error);
      if (application.data?.status !== "approved") {
        throw new PlatformError("Chỉ Peer Tutor hoặc Admin mới có quyền tạo phòng học.", 403);
      }
    }

    const draft = validateClassDraft(await body(request), profile.age);
    const id = crypto.randomUUID();
    const note = draft.objectives || "";

    const result = await db
      .from("classes")
      .insert({
        id,
        tutor_id: user.id,
        title: draft.title,
        category: draft.category,
        tutor_name: profile.name,
        tutor_avatar: profile.avatar,
        tutor_school: profile.school,
        schedule: draft.scheduledTime,
        meet_url: draft.meetUrl,
        max_seats: draft.maxSeats,
        enrolled_count: 0,
        description: note,
        program_type: "flagship",
        objectives: note,
        main_topics: "",
        materials_url: "",
        interactive_activities: "",
        practice_exercises: "",
        reference_sources: "",
        platform: draft.platform,
        scheduled_time: draft.scheduledTime,
        demo_date: null,
        status: "approved",
      })
      .select("*")
      .single();
    dbError(result.error);

    return Response.json({ classSession: result.data }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
