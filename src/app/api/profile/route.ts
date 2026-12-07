import { authenticate, body, fail, dbError } from "@/lib/server/backend";
import { asObject, text, PlatformError } from "@/lib/platform";
import {
  readPreferencesFromAuthUser,
  savePreferencesToAuthUser,
} from "@/lib/server/userPreferences";

export async function GET(request: Request) {
  try {
    const { user, profile } = await authenticate(request);
    const prefs = readPreferencesFromAuthUser(user);
    return Response.json({ profile, handle: prefs.handle ?? "" });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { db, user, profile } = await authenticate(request);
    const input = asObject(await body(request));

    const hasAgeInput =
      input.age !== undefined && input.age !== null && input.age !== "";
    let age: number | null = profile.age ?? null;
    if (hasAgeInput) {
      const parsedAge = Number(input.age);
      if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
        throw new PlatformError("Độ tuổi không hợp lệ.");
      }
      age = parsedAge;
    }

    const nextRealName =
      typeof input.realName === "string" && input.realName.trim()
        ? text(input.realName, "Họ tên", 150)
        : typeof input.name === "string" && input.name.trim()
        ? text(input.name, "Họ tên", 150)
        : profile.real_name || profile.name;

    const nextName =
      typeof input.name === "string" && input.name.trim()
        ? text(input.name, "Tên hiển thị", 100)
        : profile.name || nextRealName.slice(0, 100);

    const nextSchool =
      typeof input.school === "string"
        ? text(input.school, "Trường học", 200, false)
        : profile.school;

    const nextGrade =
      typeof input.grade === "string"
        ? text(input.grade, "Khối lớp", 80, false)
        : profile.grade;

    const nextInterests = Array.isArray(input.interests)
      ? input.interests
          .filter(
            (item): item is string =>
              typeof item === "string" && item.length < 100
          )
          .slice(0, 15)
      : profile.interests || [];

    const result = await db
      .from("users")
      .update({
        name: nextName,
        real_name: nextRealName,
        age,
        school: nextSchool,
        grade: nextGrade,
        interests: nextInterests,
        has_completed_profile:
          profile.has_completed_profile ||
          Boolean(nextSchool.trim() && nextRealName.trim()),
      })
      .eq("id", user.id)
      .select("*")
      .single();
    dbError(result.error);

    let savedHandle = readPreferencesFromAuthUser(user).handle ?? "";
    const rawHandle =
      typeof input.handle === "string"
        ? input.handle
        : typeof input.discord === "string"
        ? input.discord
        : undefined;
    if (rawHandle !== undefined) {
      const savedPrefs = await savePreferencesToAuthUser(db, user, {
        handle: rawHandle.trim().slice(0, 48),
      });
      savedHandle = savedPrefs.handle ?? "";
    }

    return Response.json({ profile: result.data, handle: savedHandle });
  } catch (error) {
    return fail(error);
  }
}
