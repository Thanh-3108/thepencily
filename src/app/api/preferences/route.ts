import { authenticate, body, fail } from "@/lib/server/backend";
import { asObject } from "@/lib/platform";
import {
  readPreferencesFromAuthUser,
  savePreferencesToAuthUser,
} from "@/lib/server/userPreferences";

export async function GET(request: Request) {
  try {
    const { user } = await authenticate(request);
    const preferences = readPreferencesFromAuthUser(user);
    return Response.json({ preferences });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { db, user } = await authenticate(request);
    const input = asObject(await body(request));
    const preferences = await savePreferencesToAuthUser(db, user, input);
    return Response.json({ preferences });
  } catch (error) {
    return fail(error);
  }
}
