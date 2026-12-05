import { authenticate, body, fail, dbError, rateLimit } from "@/lib/server/backend";
import { asObject, text, httpsUrl, PlatformError } from "@/lib/platform";

export async function GET(request: Request) {
  try {
    const { db, user } = await authenticate(request);
    const result = await db.from("tutor_applications").select("*").eq("user_id", user.id).maybeSingle();
    dbError(result.error);
    return Response.json({ application: result.data });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const { db, user, profile } = await authenticate(request);
    await rateLimit(`tutor:${user.id}`, 5);

    const input = asObject(await body(request));
    const fullName = text(input.fullName || profile.real_name || profile.name, "Họ và tên", 120);
    const subjects = text(input.subjects, "Môn đăng ký dạy (SAT / IELTS)", 200);
    const motivation = text(input.motivation ?? "", "Kinh nghiệm & điểm số", 2000, false);

    let credentials = "";
    if (typeof input.credentialsUrl === "string" && input.credentialsUrl.trim()) {
      credentials = httpsUrl(input.credentialsUrl, "Link chứng chỉ / minh chứng");
    }

    const existing = await db.from("tutor_applications").select("status").eq("user_id", user.id).maybeSingle();
    dbError(existing.error);
    if (existing.data?.status === "approved") {
      throw new PlatformError("Hồ sơ của bạn đã được duyệt quyền Peer Tutor.", 409);
    }

    const result = await db
      .from("tutor_applications")
      .upsert(
        {
          user_id: user.id,
          full_name: fullName,
          subjects,
          motivation,
          credentials_url: credentials,
          programs: ["flagship"],
          status: "pending",
          feedback: "",
          reviewed_at: null,
          reviewed_by: null,
        },
        { onConflict: "user_id" }
      )
      .select("*")
      .single();
    dbError(result.error);

    return Response.json({ application: result.data });
  } catch (error) {
    return fail(error);
  }
}
