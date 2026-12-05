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
  BookOpen,
} from "lucide-react";
import { usePencily, ClassSession } from "@/context/PencilyContext";
import type { DashboardTab } from "./DashboardSidebar";

interface SchoolhouseDashboardProps {
  onNavigateTab?: (tab: DashboardTab) => void;
  onOpenCreateClass?: () => void;
  onOpenRequestClass?: () => void;
}

const DAY_LABELS_VI = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const DAY_LABELS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getStartOfWeek(baseDate: Date): Date {
  const d = new Date(baseDate);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getDayIndexFromClass(cls: ClassSession): number {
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

export function SchoolhouseDashboard({
  onNavigateTab,
  onOpenCreateClass,
  onOpenRequestClass,
}: SchoolhouseDashboardProps) {
  const { user, classes, isRegistered, language } = usePencily();
  const isVi = language === "vi";

  const [weekOffset, setWeekOffset] = useState(0);
  const [filterMode, setFilterMode] = useState<"all" | "enrolled">("all");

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
      const isToday =
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear();
      return {
        index: i,
        date,
        label: isVi ? DAY_LABELS_VI[i] : DAY_LABELS_EN[i],
        dayNum: date.getDate(),
        isToday,
      };
    });
  }, [weekStart, isVi]);

  const visibleClasses = useMemo(() => {
    return filterMode === "enrolled"
      ? classes.filter((c) => isRegistered(c.id))
      : classes;
  }, [classes, filterMode, isRegistered]);

  const enrolledCount = classes.filter((c) => isRegistered(c.id)).length;
  const displayName =
    user.realName ||
    (user.name && user.name !== "Học sinh Pencily" ? user.name : isVi ? "bạn" : "there");

  const monthRangeLabel = useMemo(() => {
    const end = new Date(weekStart);
    end.setDate(weekStart.getDate() + 6);
    const fmt = (d: Date) =>
      `${d.getDate()}/${d.getMonth() + 1}`;
    return `${fmt(weekStart)} – ${fmt(end)}, ${end.getFullYear()}`;
  }, [weekStart]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Calm Welcome & Quick Summary Row (Zero redundant PP bar; PP lives in top header) */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
            {isVi ? `Chào ${displayName}, tuần này học gì?` : `Welcome back, ${displayName}.`}
          </h2>
          <p className="text-sm text-[#64748B] mt-1">
            {isVi
              ? `${enrolledCount} lớp đã giữ chỗ · ${classes.length} phòng học đang mở trên hệ thống`
              : `${enrolledCount} enrolled · ${classes.length} open study rooms`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/sat"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-[#FFF9EF] text-[#0F2747] border border-[#0F2747]/15 hover:border-[#0F2747]/30 text-xs sm:text-sm font-semibold transition-colors"
          >
            <span>Digital SAT Studio</span>
            <ArrowUpRight className="w-4 h-4 text-[#4F7ECB]" />
          </Link>

          {onOpenCreateClass && (
            <button
              type="button"
              onClick={onOpenCreateClass}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F7C644] hover:bg-[#eab835] text-[#0B1F3A] text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4 text-[#0B1F3A]" />
              <span>{isVi ? "Mở phòng học" : "Host Room"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Calendar Controls Bar */}
      <div className="rounded-2xl bg-white border border-[#E6E1D6] overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-[#EFECE4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

          {/* Filter Switcher */}
          <div className="inline-flex p-1 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterMode === "all"
                  ? "bg-white text-[#0F2747] shadow-2xs font-semibold"
                  : "text-[#64748B] hover:text-[#0F2747]"
              }`}
            >
              {isVi ? "Tất cả lớp" : "All Sessions"}
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("enrolled")}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterMode === "enrolled"
                  ? "bg-white text-[#0F2747] shadow-2xs font-semibold"
                  : "text-[#64748B] hover:text-[#0F2747]"
              }`}
            >
              {isVi ? `Lớp của tôi (${enrolledCount})` : `My Classes (${enrolledCount})`}
            </button>
          </div>
        </div>

        {/* 7-Day Grid */}
        <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-[#EFECE4]">
          {weekDays.map((day) => {
            const dayClasses = visibleClasses.filter(
              (c) => getDayIndexFromClass(c) === day.index
            );

            return (
              <div
                key={day.index}
                className={`p-3.5 min-h-[120px] md:min-h-[240px] flex flex-col gap-2.5 ${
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
                  <div className="space-y-2">
                    {dayClasses.map((cls) => {
                      const isInternal = cls.meetUrl?.startsWith("/room/");
                      const cardInner = (
                        <div className="p-2.5 rounded-xl bg-[#FAF7EE] hover:bg-[#FFF3D1]/70 border border-[#0F2747]/10 transition-colors space-y-1">
                          <p className="text-[11px] font-bold text-[#4F7ECB] truncate">
                            {cls.categoryLabel || cls.category}
                          </p>
                          <p className="text-xs font-semibold text-[#0F2747] leading-snug line-clamp-2">
                            {cls.title}
                          </p>
                          <div className="flex items-center gap-1 text-[11px] text-[#5A6C82]">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span className="truncate">{cls.timeSlot || cls.schedule}</span>
                          </div>
                        </div>
                      );

                      return isInternal ? (
                        <Link key={cls.id} href={cls.meetUrl} className="block">
                          {cardInner}
                        </Link>
                      ) : (
                        <a
                          key={cls.id}
                          href={cls.meetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block"
                        >
                          {cardInner}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Helpful Empty Footer when 0 classes */}
        {visibleClasses.length === 0 && (
          <div className="px-6 py-6 bg-[#FCFBF8] border-t border-[#EFECE4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CalendarIcon className="w-5 h-5 text-[#64748B] shrink-0" />
              <div className="text-sm text-[#475569]">
                {filterMode === "enrolled"
                  ? isVi
                    ? "Bạn chưa giữ chỗ buổi học nào trong tuần này."
                    : "You haven't reserved any sessions yet this week."
                  : isVi
                  ? "Hiện chưa có lịch lớp nào được đăng trong tuần này."
                  : "No live sessions scheduled yet this week."}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab("classes")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2747] hover:text-[#4F7ECB] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{isVi ? "Xem danh sách lớp" : "Browse rooms"}</span>
                </button>
              )}
              {onOpenRequestClass && (
                <button
                  type="button"
                  onClick={onOpenRequestClass}
                  className="text-xs font-semibold text-[#4F7ECB] hover:underline cursor-pointer"
                >
                  {isVi ? "Đề xuất chuyên đề" : "Request topic"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
