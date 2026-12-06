import { supabase } from "@/lib/supabaseClient";

export interface SyncedAssistantMessage {
  id: string;
  role: "user" | "model";
  text: string;
  fixApplied?: {
    fixSummary: string;
    updatedFields: string[];
  };
}

const STORAGE_KEY = "pencily_synced_assistant_thread_v1";
export const PENCILY_ASSISTANT_SYNC_EVENT = "pencily:assistant-thread-updated";

let msgCounter = 0;

export function createAssistantMessageId(prefix: "u" | "m"): string {
  msgCounter += 1;
  return `${prefix}-${Date.now()}-${msgCounter}`;
}

export function loadSyncedAssistantMessages(): SyncedAssistantMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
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

export function saveSyncedAssistantMessages(
  messages: SyncedAssistantMessage[]
): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = messages.slice(-24);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new CustomEvent(PENCILY_ASSISTANT_SYNC_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearSyncedAssistantMessages(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(PENCILY_ASSISTANT_SYNC_EVENT));
  } catch {
    // Ignore storage errors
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
