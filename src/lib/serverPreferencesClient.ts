"use client";

import { api } from "./api";
import { isSupabaseConfigured, supabase } from "./supabaseClient";
import {
  DEFAULT_USER_PREFERENCES,
  mergeUserPreferences,
  parseUserPreferences,
  type ServerNotificationItem,
  type UserPreferencesPatch,
  type UserPreferencesState,
} from "./userPreferencesSchema";

export const PENCILY_NOTIF_SYNC_EVENT = "pencily:notifications-updated";
export const PENCILY_PREFS_SYNC_EVENT = "pencily:preferences-updated";

function scopedKey(prefix: string, userId?: string): string {
  const safeId =
    userId && userId !== "user-new"
      ? userId.replace(/[^a-zA-Z0-9._:-]/g, "_")
      : "guest";
  return `${prefix}${safeId}`;
}

export function loadLocalReadNotificationIds(userId?: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(
      scopedKey("pencily_read_notif_ids_", userId)
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveLocalReadNotificationIds(
  ids: string[],
  userId?: string
): void {
  if (typeof window === "undefined") return;
  const deduped = Array.from(new Set(ids)).slice(-120);
  try {
    window.localStorage.setItem(
      scopedKey("pencily_read_notif_ids_", userId),
      JSON.stringify(deduped)
    );
    window.dispatchEvent(new CustomEvent(PENCILY_NOTIF_SYNC_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalUserPreferences(userId?: string): UserPreferencesState {
  if (typeof window === "undefined") return { ...DEFAULT_USER_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(scopedKey("pencily_prefs_", userId));
    if (!raw) return { ...DEFAULT_USER_PREFERENCES };
    return parseUserPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_USER_PREFERENCES };
  }
}

export function saveLocalUserPreferences(
  prefs: UserPreferencesState,
  userId?: string
): UserPreferencesState {
  const normalized = mergeUserPreferences(prefs, {});
  if (typeof window === "undefined") return normalized;
  try {
    window.localStorage.setItem(
      scopedKey("pencily_prefs_", userId),
      JSON.stringify(normalized)
    );
    window.dispatchEvent(new CustomEvent(PENCILY_PREFS_SYNC_EVENT));
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

async function hasActiveSupabaseSession(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const { data } = await supabase.auth.getSession();
    return Boolean(data.session?.access_token);
  } catch {
    return false;
  }
}

export async function pullServerPreferences(): Promise<UserPreferencesState | null> {
  if (!(await hasActiveSupabaseSession())) return null;
  try {
    const res = await api<{ preferences: UserPreferencesState }>("/api/preferences");
    return parseUserPreferences(res.preferences);
  } catch {
    return null;
  }
}

export async function pushServerPreferences(
  patch: UserPreferencesPatch
): Promise<UserPreferencesState | null> {
  if (!(await hasActiveSupabaseSession())) return null;
  try {
    const res = await api<{ preferences: UserPreferencesState }>("/api/preferences", {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    return parseUserPreferences(res.preferences);
  } catch {
    return null;
  }
}

export async function pullServerNotifications(): Promise<{
  notifications: ServerNotificationItem[];
  readIds: string[];
} | null> {
  if (!(await hasActiveSupabaseSession())) return null;
  try {
    return await api<{
      notifications: ServerNotificationItem[];
      readIds: string[];
    }>("/api/notifications");
  } catch {
    return null;
  }
}

export async function pushServerNotificationsRead(input: {
  ids?: string[];
  markAll?: boolean;
}): Promise<{
  notifications: ServerNotificationItem[];
  readIds: string[];
} | null> {
  if (!(await hasActiveSupabaseSession())) return null;
  try {
    return await api<{
      notifications: ServerNotificationItem[];
      readIds: string[];
    }>("/api/notifications", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  } catch {
    return null;
  }
}
