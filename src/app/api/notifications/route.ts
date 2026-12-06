import { authenticate, body, fail } from "@/lib/server/backend";
import { asObject } from "@/lib/platform";
import {
  buildNotificationsForUser,
  readPreferencesFromAuthUser,
  savePreferencesToAuthUser,
} from "@/lib/server/userPreferences";
import { sanitizeIdList } from "@/lib/userPreferencesSchema";

export async function GET(request: Request) {
  try {
    const { db, user } = await authenticate(request);
    const prefs = readPreferencesFromAuthUser(user);
    const notifications = await buildNotificationsForUser(
      db,
      user,
      prefs.readNotificationIds
    );
    return Response.json({
      notifications,
      readIds: prefs.readNotificationIds,
    });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { db, user } = await authenticate(request);
    const input = asObject(await body(request));
    const prefs = readPreferencesFromAuthUser(user);

    let markReadIds = sanitizeIdList(input.ids, 120);
    if (input.markAll === true) {
      const currentList = await buildNotificationsForUser(
        db,
        user,
        prefs.readNotificationIds
      );
      markReadIds = Array.from(
        new Set([...markReadIds, ...currentList.map((n) => n.id)])
      );
    }

    const updatedPrefs = await savePreferencesToAuthUser(db, user, {
      markReadIds,
    });
    const notifications = await buildNotificationsForUser(
      db,
      user,
      updatedPrefs.readNotificationIds
    );
    return Response.json({
      notifications,
      readIds: updatedPrefs.readNotificationIds,
    });
  } catch (error) {
    return fail(error);
  }
}
