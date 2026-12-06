"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Plus,
  Clock,
  ArrowUpRight,
  Search,
  Users,
  ExternalLink,
  Trash2,
  ThumbsUp,
  Check,
  X,
} from "lucide-react";
import { usePencily, ClassSession } from "@/context/PencilyContext";
import { detectVoicePlatform, VOICE_PLATFORM_LABELS } from "@/lib/platform";

interface SchoolhouseDashboardProps {
  onOpenCreateClass?: () => void;
  onOpenRequestClass?: () => void;
  onToggleBooking: (classId: string, classTitle: string) => void;
  onDeleteClass?: (classId: string) => Promise<void>;
  canDeleteClass?: (tutorId?: string | null, tutorName?: string) => boolean;
}

const DAY_LABELS_VI = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const DAY_LABELS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type EnrollmentFilter = "all" | "enrolled" | "available";
type SubjectFilter = "all" | "sat" | "ielts";

function getStartOfWeek(baseDate: Date): Date {
  const d = new Date(baseDate);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function parseExactClassDate(cls: ClassSession): Date | null {
  const raw = (cls.schedule || "").trim();
  if (!raw) return null;
  // Match ISO timestamps or YYYY-MM-DD formats reliably without misparsing weekday strings
  if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime()) || parsed.getFullYear() < 2020) return null;
  return parsed;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getFallbackDayIndex(cls: ClassSession): number {
  const txt = `${cls.dayLabel || ""} ${cls.schedule || ""}`.toLowerCase();
  if (txt.includes("t2") || txt.includes("thứ 2") || txt.includes("mon")) return 0;
  if (txt.includes("t3") || txt.includes("thứ 3") || txt.includes("tue")) return 1;
  if (txt.includes("t4") || txt.includes("thứ 4") || txt.includes("wed")) return 2;
  if (txt.includes("t5") || txt.includes("thứ 5") || txt.includes("thu")) return 3;
  if (txt.includes("t6") || txt.includes("thứ 6") || txt.includes("fri")) return 4;
  if (txt.includes("t7") || txt.includes("thứ 7") || txt.includes("sat")) return 5;
  if (txt.includes("cn") || txt.includes("chủ nhật") || txt.includes("sun")) return 6;
  const today = new Date().getDay();
  return today === 0 ? 6 : today - 1;
}

function formatClassTimeSlot(cls: ClassSession, isVi: boolean): string {
  if (cls.timeSlot) return cls.timeSlot;
  const exact = parseExactClassDate(cls);
  if (exact) {
    return exact.toLocaleTimeString(isVi ? "vi-VN" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return cls.schedule;
}

function formatClassFullSchedule(cls: ClassSession, isVi: boolean): string {
  const exact = parseExactClassDate(cls);
  if (exact) {
    return exact.toLocaleString(isVi ? "vi-VN" : "en-US", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return cls.schedule;
}

export function SchoolhouseDashboard({
  onOpenCreateClass,
  onOpenRequestClass,
  onToggleBooking,
  onDeleteClass,
  canDeleteClass,
}: SchoolhouseDashboardProps) {
  const {
    user,
    classes,
    isRegistered,
    classRequests,
    voteClassRequest,
    language,
    preferences,
  } = usePencily();
  const isVi = language === "vi";
  const compactCalendar = preferences.compactCalendar;

  const [weekOffset, setWeekOffset] = useState(0);
  const [enrollmentFilter, setEnrollmentFilter] =
    useState<EnrollmentFilter>("all");
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const weekStart = useMemo(() => {
    const start = getStartOfWeek(new Date());
    start.setDate(start.getDate() + weekOffset * 7);
    return start;
  }, [weekOffset]);

  const weekDays = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      const isToday = isSameCalendarDay(date, today);
      return {
        index: i,
        date,
        label: isVi ? DAY_LABELS_VI[i] : DAY_LABELS_EN[i],
        dayNum: date.getDate(),
        monthNum: date.getMonth() + 1,
        isToday,
      };
    });
  }, [weekStart, isVi]);

  const enrolledCount = useMemo(
    () => classes.filter((c) => isRegistered(c.id)).length,
    [classes, isRegistered]
  );
  const availableCount = Math.max(0, classes.length - enrolledCount);

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classes.filter((cls) => {
      const registered = isRegistered(cls.id);
      if (enrollmentFilter === "enrolled" && !registered) return false;
      if (enrollmentFilter === "available" && registered) return false;

      if (subjectFilter !== "all" && cls.category !== subjectFilter) {
        return false;
      }

      if (q) {
        const hay =
          `${cls.title} ${cls.tutorName} ${cls.description || ""} ${
            cls.categoryLabel || ""
          }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [classes, enrollmentFilter, subjectFilter, searchQuery, isRegistered]);

  const classesByDayIndex = useMemo(() => {
    const buckets: Record<number, ClassSession[]> = {
      0: [],
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
      6: [],
    };
    for (const cls of filteredClasses) {
      const exactDate = parseExactClassDate(cls);
      if (exactDate) {
        const matchIdx = weekDays.findIndex((d) =>
          isSameCalendarDay(d.date, exactDate)
        );
        if (matchIdx >= 0) {
          buckets[matchIdx].push(cls);
        }
      } else {
        const fallbackIdx = getFallbackDayIndex(cls);
        buckets[fallbackIdx].push(cls);
      }
    }
    return buckets;
  }, [filteredClasses, weekDays]);

  const weekFilteredCount = useMemo(
    () =>
      Object.values(classesByDayIndex).reduce(
        (sum, list) => sum + list.length,
        0
      ),
    [classesByDayIndex]
  );

  // If current week has no dated classes but another week does, allow one-click jump
  const nextScheduledWeekOffset = useMemo(() => {
    if (weekFilteredCount > 0 || filteredClasses.length === 0) return null;
    const baseWeekStart = getStartOfWeek(new Date()).getTime();
    const msPerWeek = 7 * 24 * 60 * 60 * 1000;
    const offsets: number[] = [];
    for (const cls of filteredClasses) {
      const exact = parseExactClassDate(cls);
      if (!exact) continue;
      const clsWeekStart = getStartOfWeek(exact).getTime();
      const offset = Math.round((clsWeekStart - baseWeekStart) / msPerWeek);
      if (offset !== weekOffset) offsets.push(offset);
    }
    if (offsets.length === 0) return null;
    offsets.sort((a, b) => Math.abs(a - weekOffset) - Math.abs(b - weekOffset));
    return offsets[0];
  }, [weekFilteredCount, filteredClasses, weekOffset]);

  const selectedClass = useMemo(
    () =>
      selectedClassId
        ? classes.find((c) => c.id === selectedClassId) || null
        : null,
    [classes, selectedClassId]
  );

  const displayName =
    user.realName ||
    (user.name && user.name !== "Học sinh Pencily"
      ? user.name
      : isVi
      ? "bạn"
      : "there");

  const monthRangeLabel = useMemo(() => {
    const end = new Date(weekStart);
    end.setDate(weekStart.getDate() + 6);
    const fmt = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;
    return `${fmt(weekStart)} – ${fmt(end)}, ${end.getFullYear()}`;
  }, [weekStart]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Welcome & Top Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
            {isVi
              ? `Chào ${displayName}, tuần này học gì?`
              : `Welcome back, ${displayName}.`}
          </h2>
          <p className="text-sm text-[#64748B] mt-1">
            {isVi
              ? `${enrolledCount} tiết đã chọn · ${availableCount} tiết còn mở trên lịch tuần`
              : `${enrolledCount} picked · ${availableCount} available on weekly schedule`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenRequestClass && (
            <button
              type="button"
              onClick={onOpenRequestClass}
              className="px-4 py-2.5 rounded-full bg-white hover:bg-[#FFF9EF] text-[#0F2747] border border-[#0F2747]/15 hover:border-[#0F2747]/30 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isVi ? "Đề xuất chuyên đề" : "Request Topic"}
            </button>
          )}

          <Link
            href="/sat"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-[#FFF9EF] text-[#0F2747] border border-[#0F2747]/15 hover:border-[#0F2747]/30 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>Digital SAT Studio</span>
            <ArrowUpRight className="w-4 h-4 text-[#4F7ECB]" />
          </Link>

          {onOpenCreateClass && (
            <button
              type="button"
              onClick={onOpenCreateClass}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#0B1F3A]" />
              <span>{isVi ? "Mở phòng học" : "Host Room"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Unified Filter & Search Strip */}
      <div className="rounded-2xl bg-white border border-[#0F2747]/12 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-pencily-soft">
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter: All / Enrolled / Available */}
          <div
            role="group"
            aria-label={
              isVi ? "Lọc theo trạng thái lớp" : "Filter by enrollment status"
            }
            className="inline-flex p-1 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6]"
          >
            {(
              [
                {
                  id: "all" as const,
                  vi: `Tất cả (${classes.length})`,
                  en: `All (${classes.length})`,
                },
                {
                  id: "enrolled" as const,
                  vi: `Đã chọn (${enrolledCount})`,
                  en: `Picked (${enrolledCount})`,
                },
                {
                  id: "available" as const,
                  vi: `Chưa chọn (${availableCount})`,
                  en: `Available (${availableCount})`,
                },
              ] as const
            ).map((opt) => {
              const active = enrollmentFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEnrollmentFilter(opt.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#0F2747] text-white font-semibold"
                      : "text-[#64748B] hover:text-[#0F2747]"
                  }`}
                >
                  {isVi ? opt.vi : opt.en}
                </button>
              );
            })}
          </div>

          {/* Subject Filter: All / SAT / IELTS */}
          <div
            role="group"
            aria-label={isVi ? "Lọc theo môn học" : "Filter by subject"}
            className="inline-flex items-center gap-1"
          >
            {(
              [
                { id: "all" as const, vi: "Mọi môn", en: "All Subjects" },
                { id: "sat" as const, vi: "Digital SAT", en: "Digital SAT" },
                { id: "ielts" as const, vi: "IELTS", en: "IELTS" },
              ] as const
            ).map((sub) => {
              const active = subjectFilter === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSubjectFilter(sub.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#FFF3D1] text-[#0F2747] border border-[#F5BC38]"
                      : "bg-[#FAF7EE] text-[#475569] border border-transparent hover:border-[#E6E1D6]"
                  }`}
                >
                  {isVi ? sub.vi : sub.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isVi
                ? "Tìm tiết học, chủ đề hoặc Tutor..."
                : "Search session or Peer Tutor..."
            }
            className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-[#FAF7EE] border border-[#0F2747]/12 focus:border-[#4F7ECB] focus:bg-white focus:outline-none text-xs sm:text-sm text-[#0F2747] placeholder:text-[#94A3B8] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F2747] cursor-pointer"
              aria-label={isVi ? "Xóa tìm kiếm" : "Clear search"}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Weekly Calendar Grid */}
      <div className="rounded-2xl bg-white border border-[#E6E1D6] overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#EFECE4] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-1.5 rounded-lg border border-[#E6E1D6] text-[#475569] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
              aria-label={isVi ? "Tuần trước" : "Previous week"}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="px-3 py-1.5 rounded-lg border border-[#E6E1D6] text-xs font-medium text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
            >
              {isVi ? "Tuần này" : "Today"}
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-1.5 rounded-lg border border-[#E6E1D6] text-[#475569] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
              aria-label={isVi ? "Tuần sau" : "Next week"}
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <span className="ml-2 text-sm font-semibold text-[#0F2747] font-mono tabular-nums">
              {monthRangeLabel}
            </span>
          </div>

          <span className="text-xs text-[#64748B]">
            {isVi
              ? "Bấm vào tiết học để xem chi tiết hoặc chọn tham gia"
              : "Click any session slot to inspect details or pick it"}
          </span>
        </div>

        {/* 7-Day Grid */}
        <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-[#EFECE4]">
          {weekDays.map((day) => {
            const dayClasses = classesByDayIndex[day.index] || [];

            return (
              <div
                key={day.index}
                className={`${
                  compactCalendar
                    ? "p-2 min-h-[88px] md:min-h-[175px] gap-1.5"
                    : "p-3 min-h-[115px] md:min-h-[240px] gap-2"
                } flex flex-col ${
                  day.isToday ? "bg-[#FFF9EF]" : "bg-white"
                }`}
              >
                <div className="flex items-center justify-between md:flex-col md:items-start gap-1 pb-2 border-b border-[#0F2747]/8">
                  <span
                    className={`text-xs font-medium ${
                      day.isToday ? "text-[#4F7ECB] font-bold" : "text-[#64748B]"
                    }`}
                  >
                    {day.label}
                  </span>
                  <span
                    className={`font-mono text-sm tabular-nums ${
                      day.isToday
                        ? "inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#FFC83D] text-[#0F2747] font-bold"
                        : "text-[#0F2747] font-semibold"
                    }`}
                  >
                    {day.dayNum}
                  </span>
                </div>

                {dayClasses.length === 0 ? (
                  <p className="text-[11px] text-[#CBD5E1] py-2">
                    {isVi ? "Trống" : "Open"}
                  </p>
                ) : (
                  <div className={compactCalendar ? "space-y-1.5" : "space-y-2"}>
                    {dayClasses.map((cls) => {
                      const registered = isRegistered(cls.id);
                      const isSelected = selectedClassId === cls.id;
                      return (
                        <div
                          key={cls.id}
                          className={`rounded-xl ${
                            compactCalendar ? "p-2 space-y-1" : "p-2.5 space-y-1.5"
                          } border transition-all ${
                            isSelected
                              ? "bg-[#FEF6DC] border-[#0F2747] shadow-xs"
                              : registered
                              ? "bg-[#EEF6EE]/70 border-[#86EFAC] hover:border-[#15803D]"
                              : "bg-[#FAF7EE] border-[#0F2747]/10 hover:border-[#4F7ECB]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedClassId((curr) =>
                                curr === cls.id ? null : cls.id
                              )
                            }
                            className="w-full text-left space-y-1 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-bold text-[#4F7ECB] truncate">
                                {cls.categoryLabel || cls.category}
                              </span>
                              {registered && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#15803D] bg-white px-1.5 py-0.5 rounded-md border border-[#86EFAC] shrink-0">
                                  <Check className="w-2.5 h-2.5" />
                                  {isVi ? "Đã chọn" : "Picked"}
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-[#0F2747] leading-snug line-clamp-2">
                              {cls.title}
                            </p>
                            <div className="flex items-center justify-between gap-1 text-[11px] text-[#5A6C82]">
                              <span className="inline-flex items-center gap-1 truncate">
                                <Clock className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  {formatClassTimeSlot(cls, isVi)}
                                </span>
                              </span>
                              <span className="font-mono text-[10px] shrink-0">
                                {cls.enrolledCount}/{cls.maxSeats}
                              </span>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleBooking(cls.id, cls.title)}
                            className={`w-full py-1 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              registered
                                ? "bg-white text-[#475569] border border-[#E6E1D6] hover:border-rose-300 hover:text-rose-700"
                                : "bg-[#0F2747] text-white hover:bg-[#1B3A63]"
                            }`}
                          >
                            {registered
                              ? isVi
                                ? "Bỏ chọn tiết"
                                : "Unpick slot"
                              : isVi
                              ? "Chọn tiết (+10 PP)"
                              : "Pick slot (+10 PP)"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Weekly Calendar Empty / Jump Helper Footer */}
        {weekFilteredCount === 0 && (
          <div className="px-6 py-5 bg-[#FCFBF8] border-t border-[#EFECE4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CalendarIcon className="w-5 h-5 text-[#64748B] shrink-0" />
              <div className="text-sm text-[#475569]">
                {filteredClasses.length === 0
                  ? enrollmentFilter === "enrolled"
                    ? isVi
                      ? "Bạn chưa chọn tiết học nào."
                      : "You haven't picked any session slots yet."
                    : enrollmentFilter === "available" && classes.length > 0
                    ? isVi
                      ? "Bạn đã chọn hết các tiết học phù hợp."
                      : "You've already picked all matching sessions."
                    : isVi
                    ? "Hiện chưa có tiết học nào khớp bộ lọc."
                    : "No sessions match your current filter."
                  : isVi
                  ? "Tuần đang xem chưa có tiết học nào, nhưng có lịch ở tuần khác."
                  : "No sessions in this week, though sessions exist in another week."}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {nextScheduledWeekOffset !== null && (
                <button
                  type="button"
                  onClick={() => setWeekOffset(nextScheduledWeekOffset)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#0F2747] text-white text-xs font-semibold hover:bg-[#1B3A63] cursor-pointer"
                >
                  {isVi
                    ? "Tới tuần có lịch gần nhất →"
                    : "Jump to scheduled week →"}
                </button>
              )}
              {(enrollmentFilter !== "all" ||
                subjectFilter !== "all" ||
                searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setEnrollmentFilter("all");
                    setSubjectFilter("all");
                    setSearchQuery("");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#E6E1D6] text-xs font-semibold text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer"
                >
                  {isVi ? "Đặt lại bộ lọc" : "Reset filters"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Focused Session Detail Panel when user picks/inspects a session on the calendar */}
      {selectedClass && (
        <section
          aria-label={isVi ? "Chi tiết tiết học" : "Session details"}
          className="rounded-2xl bg-white border border-[#0F2747]/20 p-5 sm:p-6 space-y-4 shadow-sm animate-fadeIn"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4F7ECB]">
                <span>{selectedClass.categoryLabel || selectedClass.category}</span>
                <span>·</span>
                <span className="text-[#5A6C82] font-mono">
                  {formatClassFullSchedule(selectedClass, isVi)}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#0F2747]">
                {selectedClass.title}
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                {selectedClass.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedClassId(null)}
              aria-label={isVi ? "Đóng chi tiết" : "Close details"}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F2747] hover:bg-[#FAF8F4] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EFECE4]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
              <span>
                <strong className="text-[#0F2747]">
                  {selectedClass.tutorName}
                </strong>
                {selectedClass.tutorSchool
                  ? ` · ${selectedClass.tutorSchool}`
                  : ""}
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Users className="w-3.5 h-3.5" />
                {selectedClass.enrolledCount}/{selectedClass.maxSeats}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {canDeleteClass?.(
                selectedClass.tutorId,
                selectedClass.tutorName
              ) &&
                onDeleteClass &&
                (confirmDeleteId === selectedClass.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E6E1D6] text-xs font-medium text-[#334155] cursor-pointer"
                    >
                      {isVi ? "Hủy" : "Cancel"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const targetId = selectedClass.id;
                        setConfirmDeleteId(null);
                        setSelectedClassId(null);
                        await onDeleteClass(targetId);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {isVi ? "Xác nhận xóa" : "Confirm Delete"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedClass.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isVi ? "Xóa lớp" : "Delete"}</span>
                  </button>
                ))}

              <button
                type="button"
                onClick={() =>
                  onToggleBooking(selectedClass.id, selectedClass.title)
                }
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isRegistered(selectedClass.id)
                    ? "bg-[#FAF8F4] text-[#475569] border border-[#E6E1D6] hover:border-rose-300 hover:text-rose-700"
                    : "bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] font-bold"
                }`}
              >
                {isRegistered(selectedClass.id)
                  ? isVi
                    ? "Đã chọn · Hủy giữ chỗ"
                    : "Picked · Cancel"
                  : isVi
                  ? "Chọn tiết học này (+10 PP)"
                  : "Pick this session (+10 PP)"}
              </button>

              {selectedClass.meetUrl && (
                <a
                  href={selectedClass.meetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white text-xs font-semibold transition-colors"
                >
                  <span>
                    {isVi
                      ? `Vào ${
                          VOICE_PLATFORM_LABELS[
                            detectVoicePlatform(
                              selectedClass.meetUrl,
                              selectedClass.platform
                            )
                          ]
                        }`
                      : `Join ${
                          VOICE_PLATFORM_LABELS[
                            detectVoicePlatform(
                              selectedClass.meetUrl,
                              selectedClass.platform
                            )
                          ]
                        }`}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#FFC83D]" />
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Community Topic Requests */}
      {classRequests.length > 0 && (
        <section className="rounded-2xl bg-white border border-[#E6E1D6] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#0F2747]">
                {isVi
                  ? "Chuyên đề cộng đồng đang đề xuất"
                  : "Community Topic Requests"}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isVi
                  ? "Bình chọn cho chủ đề bạn muốn Peer Tutor ưu tiên mở lớp."
                  : "Upvote topics you would like a Peer Tutor to host next."}
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#EFECE4]">
            {classRequests.map((req) => (
              <div
                key={req.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F2747] truncate">
                    {req.topic}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {req.subject} · {req.requesterName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => voteClassRequest(req.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 tabular-nums ${
                    req.hasVoted
                      ? "bg-[#0F2747] text-white border-[#0F2747]"
                      : "bg-[#FAF8F4] text-[#0F2747] border-[#E6E1D6] hover:border-[#0F2747]"
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{req.votes}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
