export interface SyncedAssistantTurn {
  id: string;
  role: "user" | "model";
  text: string;
  fixApplied?: {
    fixSummary: string;
    updatedFields: string[];
  };
}

export interface UserPreferencesState {
  readNotificationIds: string[];
  hasSeenTour: boolean;
  language?: "vi" | "en";
  theme?: "light" | "dark";
  handle?: string;
  emailReminders: boolean;
  compactCalendar: boolean;
  sidebarCollapsed: boolean;
  autoPauseAtMilestone: boolean;
  practiceLockdownEnabled: boolean;
  satLockdownEnabled: boolean;
  assistantMessages: SyncedAssistantTurn[];
  solvedMilestones: string[];
  claimedLessons: string[];
  updatedAt?: string;
}

export interface UserPreferencesPatch {
  markReadIds?: string[];
  hasSeenTour?: boolean;
  language?: "vi" | "en";
  theme?: "light" | "dark";
  handle?: string;
  emailReminders?: boolean;
  compactCalendar?: boolean;
  sidebarCollapsed?: boolean;
  autoPauseAtMilestone?: boolean;
  practiceLockdownEnabled?: boolean;
  satLockdownEnabled?: boolean;
  replaceAssistantMessages?: SyncedAssistantTurn[];
  addSolvedMilestones?: string[];
  addClaimedLessons?: string[];
}

export const DEFAULT_USER_PREFERENCES: UserPreferencesState = {
  readNotificationIds: [],
  hasSeenTour: false,
  emailReminders: true,
  compactCalendar: false,
  sidebarCollapsed: false,
  autoPauseAtMilestone: true,
  practiceLockdownEnabled: false,
  satLockdownEnabled: false,
  assistantMessages: [],
  solvedMilestones: [],
  claimedLessons: [],
};

export interface ServerNotificationItem {
  id: string;
  titleVi: string;
  titleEn: string;
  messageVi: string;
  messageEn: string;
  timeVi: string;
  timeEn: string;
  read: boolean;
  link?: string;
}

export const BUILTIN_NOTIFICATIONS: Array<
  Omit<ServerNotificationItem, "read"> & { defaultRead: boolean }
> = [
  {
    id: "welcome",
    titleVi: "Chào mừng đến với The Pencily",
    titleEn: "Welcome to The Pencily",
    messageVi:
      "Khám phá các phòng học nhóm nhỏ Digital SAT & IELTS miễn phí hoặc luyện đề ngay tại Digital SAT Studio.",
    messageEn:
      "Explore free Digital SAT & IELTS study rooms or practice in Digital SAT Studio.",
    timeVi: "Hôm nay",
    timeEn: "Today",
    link: "/dashboard?tab=calendar",
    defaultRead: false,
  },
  {
    id: "tutor-invite",
    titleVi: "Mở đơn Peer Tutor đợt mới",
    titleEn: "Peer Tutor Applications Open",
    messageVi:
      "Chia sẻ kinh nghiệm luyện Digital SAT hoặc IELTS và nhận chứng nhận giờ hoạt động ngoại khóa.",
    messageEn:
      "Teach Digital SAT or IELTS peers and earn verified community service hours.",
    timeVi: "Gợi ý",
    timeEn: "Tip",
    link: "/dashboard?tab=become-tutor",
    defaultRead: true,
  },
];

const SAFE_ID_RE = /^[a-zA-Z0-9._:-]{1,96}$/;

export function sanitizeIdList(raw: unknown, maxItems = 120): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== "string") continue;
    const trimmed = entry.trim();
    if (!SAFE_ID_RE.test(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function sanitizeAssistantTurns(
  raw: unknown,
  maxItems = 16
): SyncedAssistantTurn[] {
  if (!Array.isArray(raw)) return [];
  const out: SyncedAssistantTurn[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const id =
      typeof rec.id === "string" && rec.id.trim().length > 0
        ? rec.id.trim().slice(0, 64)
        : "";
    const role = rec.role === "user" || rec.role === "model" ? rec.role : null;
    const text = typeof rec.text === "string" ? rec.text.trim().slice(0, 2000) : "";
    if (!id || !role || !text) continue;
    out.push({ id, role, text });
  }
  return out.slice(-maxItems);
}

export function sanitizeHandle(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim().slice(0, 48);
  return trimmed.length > 0 ? trimmed : "";
}

export function parseUserPreferences(raw: unknown): UserPreferencesState {
  const rec =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const language =
    rec.language === "vi" || rec.language === "en" ? rec.language : undefined;
  const theme =
    rec.theme === "light" || rec.theme === "dark" ? rec.theme : undefined;
  const handle = sanitizeHandle(rec.handle);

  return {
    readNotificationIds: sanitizeIdList(rec.readNotificationIds, 120),
    hasSeenTour: rec.hasSeenTour === true,
    ...(language ? { language } : {}),
    ...(theme ? { theme } : {}),
    ...(handle !== undefined ? { handle } : {}),
    emailReminders:
      typeof rec.emailReminders === "boolean"
        ? rec.emailReminders
        : DEFAULT_USER_PREFERENCES.emailReminders,
    compactCalendar:
      typeof rec.compactCalendar === "boolean"
        ? rec.compactCalendar
        : DEFAULT_USER_PREFERENCES.compactCalendar,
    sidebarCollapsed:
      typeof rec.sidebarCollapsed === "boolean"
        ? rec.sidebarCollapsed
        : DEFAULT_USER_PREFERENCES.sidebarCollapsed,
    autoPauseAtMilestone:
      typeof rec.autoPauseAtMilestone === "boolean"
        ? rec.autoPauseAtMilestone
        : DEFAULT_USER_PREFERENCES.autoPauseAtMilestone,
    practiceLockdownEnabled:
      typeof rec.practiceLockdownEnabled === "boolean"
        ? rec.practiceLockdownEnabled
        : DEFAULT_USER_PREFERENCES.practiceLockdownEnabled,
    satLockdownEnabled:
      typeof rec.satLockdownEnabled === "boolean"
        ? rec.satLockdownEnabled
        : DEFAULT_USER_PREFERENCES.satLockdownEnabled,
    assistantMessages: sanitizeAssistantTurns(rec.assistantMessages, 16),
    solvedMilestones: sanitizeIdList(rec.solvedMilestones, 200),
    claimedLessons: sanitizeIdList(rec.claimedLessons, 200),
    ...(typeof rec.updatedAt === "string" ? { updatedAt: rec.updatedAt } : {}),
  };
}

export function mergeUserPreferences(
  current: UserPreferencesState,
  patchInput: unknown
): UserPreferencesState {
  const rec =
    patchInput && typeof patchInput === "object"
      ? (patchInput as Record<string, unknown>)
      : {};

  const addReadIds = sanitizeIdList(rec.markReadIds, 120);
  const readNotificationIds = Array.from(
    new Set([...current.readNotificationIds, ...addReadIds])
  ).slice(-120);

  const addSolved = sanitizeIdList(rec.addSolvedMilestones, 200);
  const solvedMilestones = Array.from(
    new Set([...current.solvedMilestones, ...addSolved])
  ).slice(-200);

  const addClaimed = sanitizeIdList(rec.addClaimedLessons, 200);
  const claimedLessons = Array.from(
    new Set([...current.claimedLessons, ...addClaimed])
  ).slice(-200);

  const language =
    rec.language === "vi" || rec.language === "en"
      ? rec.language
      : current.language;

  const theme =
    rec.theme === "light" || rec.theme === "dark" ? rec.theme : current.theme;

  const handlePatch = sanitizeHandle(rec.handle);
  const handle = handlePatch !== undefined ? handlePatch : current.handle;

  const hasSeenTour =
    typeof rec.hasSeenTour === "boolean"
      ? current.hasSeenTour || rec.hasSeenTour
      : current.hasSeenTour;

  const emailReminders =
    typeof rec.emailReminders === "boolean"
      ? rec.emailReminders
      : current.emailReminders;

  const compactCalendar =
    typeof rec.compactCalendar === "boolean"
      ? rec.compactCalendar
      : current.compactCalendar;

  const sidebarCollapsed =
    typeof rec.sidebarCollapsed === "boolean"
      ? rec.sidebarCollapsed
      : current.sidebarCollapsed;

  const autoPauseAtMilestone =
    typeof rec.autoPauseAtMilestone === "boolean"
      ? rec.autoPauseAtMilestone
      : current.autoPauseAtMilestone;

  const practiceLockdownEnabled =
    typeof rec.practiceLockdownEnabled === "boolean"
      ? rec.practiceLockdownEnabled
      : current.practiceLockdownEnabled;

  const satLockdownEnabled =
    typeof rec.satLockdownEnabled === "boolean"
      ? rec.satLockdownEnabled
      : current.satLockdownEnabled;

  const assistantMessages =
    rec.replaceAssistantMessages !== undefined
      ? sanitizeAssistantTurns(rec.replaceAssistantMessages, 16)
      : current.assistantMessages;

  return {
    readNotificationIds,
    hasSeenTour,
    ...(language ? { language } : {}),
    ...(theme ? { theme } : {}),
    ...(handle !== undefined ? { handle } : {}),
    emailReminders,
    compactCalendar,
    sidebarCollapsed,
    autoPauseAtMilestone,
    practiceLockdownEnabled,
    satLockdownEnabled,
    assistantMessages,
    solvedMilestones,
    claimedLessons,
    updatedAt: new Date().toISOString(),
  };
}

export function applyReadStateToNotifications(
  items: Array<Omit<ServerNotificationItem, "read"> & { defaultRead?: boolean }>,
  readNotificationIds: string[]
): ServerNotificationItem[] {
  const readSet = new Set(readNotificationIds);
  return items.map(({ defaultRead = false, ...rest }) => ({
    ...rest,
    read: defaultRead || readSet.has(rest.id),
  }));
}
