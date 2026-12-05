export type ClassStatus = "draft" | "pending_demo" | "needs_revision" | "approved" | "live" | "completed" | "cancelled";
export type ProgramType = "basic_science" | "flagship" | "liberal_arts" | "study_buddy";
export type PlatformRole = "learner" | "tutor" | "academic" | "admin";
export type ClassCategory = "sat" | "ielts" | "toan" | "tin" | "ly" | "khac";
export type VoicePlatform = "discord" | "meet" | "zoom";

export interface PlatformProfile {
  id: string;
  name: string;
  real_name: string;
  age: number | null;
  school: string;
  grade: string;
  avatar: string;
  role: PlatformRole;
  points: number;
  learning_minutes: number;
  teaching_minutes: number;
  sessions_attended: number;
  interests: string[];
  has_completed_profile: boolean;
}

export interface ClassDraft {
  title: string;
  category: "sat" | "ielts";
  programType?: ProgramType;
  objectives?: string;
  mainTopics?: string;
  materialsUrl?: string;
  interactiveActivities?: string;
  practiceExercises?: string;
  referenceSources?: string;
  platform: VoicePlatform;
  meetUrl: string;
  scheduledTime: string;
  demoDate?: string;
  maxSeats: number;
}

export interface PlatformClass {
  id: string;
  tutor_id: string | null;
  title: string;
  category: ClassCategory;
  tutor_name: string;
  tutor_avatar: string;
  tutor_school: string;
  schedule: string;
  meet_url: string;
  max_seats: number;
  enrolled_count: number;
  description: string;
  program_type: ProgramType;
  objectives: string;
  main_topics: string;
  materials_url: string;
  interactive_activities: string;
  practice_exercises: string;
  reference_sources: string;
  platform: "web" | VoicePlatform;
  scheduled_time: string;
  demo_date: string | null;
  status: ClassStatus;
  academic_feedback: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface TutorApplication {
  id: string;
  user_id: string;
  full_name: string;
  subjects: string;
  motivation: string;
  credentials_url: string;
  programs: ProgramType[];
  status: "pending" | "approved" | "rejected";
  feedback: string;
  created_at: string;
}

export interface RoomMember {
  connection_id: string;
  user_id: string;
  class_id: string;
  name: string;
  avatar: string;
  is_host: boolean;
  last_seen_at: string;
}

export const STATUS_LABELS: Record<ClassStatus, string> = {
  draft: "Bản nháp",
  pending_demo: "Chờ duyệt",
  needs_revision: "Cần điều chỉnh",
  approved: "Đang mở",
  live: "Đang diễn ra",
  completed: "Đã kết thúc",
  cancelled: "Đã hủy",
};

export const PROGRAM_LABELS: Record<ProgramType, string> = {
  basic_science: "SAT / IELTS",
  flagship: "SAT / IELTS",
  liberal_arts: "SAT / IELTS",
  study_buddy: "SAT / IELTS",
};

export const CATEGORY_LABELS: Record<string, string> = {
  sat: "Digital SAT",
  ielts: "IELTS",
};

export const VOICE_PLATFORM_LABELS: Record<VoicePlatform, string> = {
  discord: "Discord",
  meet: "Google Meet",
  zoom: "Zoom",
};

export const isReviewer = (role?: string) => role === "academic" || role === "admin";

export const canCreateStudyRoom = (role?: string) =>
  role === "tutor" || role === "academic" || role === "admin";

export function detectVoicePlatform(meetUrl?: string, platform?: string): VoicePlatform {
  if (platform === "discord" || platform === "meet" || platform === "zoom") return platform;
  const lower = (meetUrl || "").toLowerCase();
  if (lower.includes("discord.gg") || lower.includes("discord.com")) return "discord";
  if (lower.includes("zoom.us")) return "zoom";
  return "meet";
}

export class PlatformError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new PlatformError("Dữ liệu không hợp lệ.");
  }
  return value as Record<string, unknown>;
}

export function text(value: unknown, label: string, max = 6000, required = true) {
  if (typeof value !== "string" || (required && !value.trim()) || value.length > max) {
    throw new PlatformError(`${label} không hợp lệ (tối đa ${max} ký tự).`);
  }
  return value.trim();
}

export function httpsUrl(value: unknown, label: string) {
  const candidate = text(value, label, 2000);
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" || url.username || url.password) throw new Error();
    return url.href;
  } catch {
    throw new PlatformError(`${label} phải là đường dẫn HTTPS hợp lệ.`);
  }
}

export function validateVoiceLink(platform: VoicePlatform, rawUrl: unknown): string {
  const meetUrl = httpsUrl(rawUrl, "Link phòng voice chat");
  const host = new URL(meetUrl).hostname.toLowerCase();

  if (platform === "discord") {
    const validDiscord = ["discord.com", "www.discord.com", "discord.gg", "ptb.discord.com", "canary.discord.com"];
    if (!validDiscord.includes(host)) {
      throw new PlatformError("Vui lòng nhập link phòng Discord hợp lệ (discord.gg hoặc discord.com).");
    }
  } else if (platform === "meet") {
    if (host !== "meet.google.com") {
      throw new PlatformError("Vui lòng nhập link Google Meet hợp lệ (meet.google.com).");
    }
  } else if (platform === "zoom") {
    if (host !== "zoom.us" && !host.endsWith(".zoom.us")) {
      throw new PlatformError("Vui lòng nhập link Zoom hợp lệ (zoom.us).");
    }
  }

  return meetUrl;
}

export function validateClassDraft(value: unknown, _age?: number | null, now = Date.now()): ClassDraft {
  const input = asObject(value);

  const category = input.category as string;
  if (category !== "sat" && category !== "ielts") {
    throw new PlatformError("Hiện tại hệ thống chỉ hỗ trợ môn Digital SAT và IELTS.");
  }

  const platform = input.platform as VoicePlatform;
  if (!["discord", "meet", "zoom"].includes(platform)) {
    throw new PlatformError("Vui lòng chọn nền tảng voice chat Discord, Google Meet hoặc Zoom.");
  }

  const scheduledTime = new Date(text(input.scheduledTime, "Thời gian buổi học", 60));
  if (!Number.isFinite(+scheduledTime) || +scheduledTime <= now) {
    throw new PlatformError("Thời gian buổi học phải ở tương lai.");
  }

  const maxSeats = Number(input.maxSeats ?? 15);
  if (!Number.isInteger(maxSeats) || maxSeats < 2 || maxSeats > 100) {
    throw new PlatformError("Sĩ số phòng học phải từ 2 đến 100.");
  }

  const meetUrl = validateVoiceLink(platform, input.meetUrl);
  const objectives = text(input.objectives ?? "", "Ghi chú buổi học", 2000, false);

  return {
    title: text(input.title, "Tên buổi học", 255),
    category,
    programType: "flagship",
    objectives,
    mainTopics: "",
    materialsUrl: "",
    interactiveActivities: "",
    practiceExercises: "",
    referenceSources: "",
    platform,
    meetUrl,
    scheduledTime: scheduledTime.toISOString(),
    demoDate: undefined,
    maxSeats,
  };
}

export const REWARD_COSTS: Record<string, number> = {
  "item-placeholder-mentoring": 50,
  "item-placeholder-materials": 30,
  "item-placeholder-exams": 40,
  "item-placeholder-discord-role": 25,
  "item-placeholder-avatar-frame": 20,
};
