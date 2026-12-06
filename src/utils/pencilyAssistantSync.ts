import { supabase } from "@/lib/supabaseClient";
import { pushServerPreferences } from "@/lib/serverPreferencesClient";

export interface SyncedAssistantMessage {
  id: string;
  role: "user" | "model";
  text: string;
  fixApplied?: {
    fixSummary: string;
    updatedFields: string[];
  };
}

export const PENCILY_ASSISTANT_STORAGE_KEY = "pencily_synced_assistant_thread_v1";
export const PENCILY_ASSISTANT_SYNC_EVENT = "pencily:assistant-thread-updated";

let msgCounter = 0;

export function createAssistantMessageId(prefix: "u" | "m"): string {
  msgCounter += 1;
  return `${prefix}-${Date.now()}-${msgCounter}`;
}

function parseThreadJson(raw: string | null): SyncedAssistantMessage[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SyncedAssistantMessage =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as SyncedAssistantMessage).id === "string" &&
          ((item as SyncedAssistantMessage).role === "user" ||
            (item as SyncedAssistantMessage).role === "model") &&
          typeof (item as SyncedAssistantMessage).text === "string"
      )
      .slice(-24);
  } catch {
    return [];
  }
}

export function loadSyncedAssistantMessages(): SyncedAssistantMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const fromLocal = parseThreadJson(
      window.localStorage.getItem(PENCILY_ASSISTANT_STORAGE_KEY)
    );
    if (fromLocal.length > 0) return fromLocal;

    const fromSession = parseThreadJson(
      window.sessionStorage.getItem(PENCILY_ASSISTANT_STORAGE_KEY)
    );
    if (fromSession.length > 0) {
      window.localStorage.setItem(
        PENCILY_ASSISTANT_STORAGE_KEY,
        JSON.stringify(fromSession)
      );
      return fromSession;
    }
    return [];
  } catch {
    try {
      return parseThreadJson(
        window.sessionStorage.getItem(PENCILY_ASSISTANT_STORAGE_KEY)
      );
    } catch {
      return [];
    }
  }
}

export function saveSyncedAssistantMessages(
  messages: SyncedAssistantMessage[],
  options?: { skipServerPush?: boolean }
): void {
  if (typeof window === "undefined") return;
  const trimmed = messages.slice(-24);
  const serialized = JSON.stringify(trimmed);
  try {
    window.localStorage.setItem(PENCILY_ASSISTANT_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota or private-mode errors
  }
  try {
    window.sessionStorage.setItem(PENCILY_ASSISTANT_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota or private-mode errors
  }
  try {
    window.dispatchEvent(new CustomEvent(PENCILY_ASSISTANT_SYNC_EVENT));
  } catch {
    // Ignore dispatch errors
  }
  if (!options?.skipServerPush) {
    void pushServerPreferences({
      replaceAssistantMessages: trimmed.slice(-16).map((m) => ({
        id: m.id,
        role: m.role,
        text: m.text,
      })),
    });
  }
}

export function clearSyncedAssistantMessages(options?: {
  skipServerPush?: boolean;
}): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PENCILY_ASSISTANT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    window.sessionStorage.removeItem(PENCILY_ASSISTANT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    window.dispatchEvent(new CustomEvent(PENCILY_ASSISTANT_SYNC_EVENT));
  } catch {
    // Ignore dispatch errors
  }
  if (!options?.skipServerPush) {
    void pushServerPreferences({ replaceAssistantMessages: [] });
  }
}

export async function getAssistantAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  try {
    const session = supabase
      ? (await supabase.auth.getSession()).data.session
      : null;
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
  } catch {
    // Proceed as guest session if auth client is unavailable
  }
  return headers;
}
