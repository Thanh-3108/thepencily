"use client";

import React, { useState, useEffect } from "react";
import { BookOpen, Video, Trophy } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { api } from "@/lib/api";

interface LeaderboardEntry {
  id: string;
  name: string;
  school: string;
  role: string;
  points: number;
  sessionsAttended: number;
}

interface DashboardLeaderboardProps {
  onGoToClasses?: () => void;
  onGoToVideos?: () => void;
}

export function DashboardLeaderboard({
  onGoToClasses,
  onGoToVideos,
}: DashboardLeaderboardProps) {
  const { user, language } = usePencily();
  const isVi = language === "vi";

  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api<{ leaderboard?: LeaderboardEntry[]; users?: LeaderboardEntry[] }>("/api/leaderboard")
      .then((res) => {
        if (!active) return;
        const list = res.leaderboard || res.users || [];
        setEntries(list);
      })
      .catch(() => {
        if (!active) return;
        setEntries([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const displayList: LeaderboardEntry[] =
    entries.length > 0
      ? entries
      : user.points > 0
      ? [
          {
            id: user.id,
            name: user.realName || user.name,
            school: user.school || (isVi ? "The Pencily" : "The Pencily"),
            role: user.role,
            points: user.points,
            sessionsAttended: user.sessionsAttended,
          },
        ]
      : [];

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0F2747]">
            {isVi ? "Bảng ghi nhận học tập" : "Community Leaderboard"}
          </h2>
          <p className="text-sm text-[#64748B] mt-1">
            {isVi
              ? "Xếp hạng theo Pencily Points (PP) tích lũy từ việc tham gia lớp và đồng hành cùng bạn học."
              : "Ranked by Pencily Points (PP) earned from joining sessions and helping peers."}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onGoToClasses && (
            <button
              type="button"
              onClick={onGoToClasses}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] text-xs font-medium text-[#0F2747] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#64748B]" />
              <span>{isVi ? "Tham gia lớp (+10 PP)" : "Join room (+10 PP)"}</span>
            </button>
          )}
          {onGoToVideos && (
            <button
              type="button"
              onClick={onGoToVideos}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E6E1D6] text-xs font-medium text-[#0F2747] cursor-pointer"
            >
              <Video className="w-3.5 h-3.5 text-[#64748B]" />
              <span>{isVi ? "Xem bài giảng" : "Watch videos"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Clean Tabular Leaderboard Table (Zero emoji crowns/medals) */}
      <div className="rounded-2xl bg-white border border-[#E6E1D6] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            {isVi ? "Đang tải bảng xếp hạng..." : "Loading leaderboard..."}
          </div>
        ) : displayList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#FAF8F4] border border-[#E6E1D6] flex items-center justify-center mx-auto text-[#64748B]">
              <Trophy className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#0F2747]">
              {isVi ? "Bảng xếp hạng kỳ này vừa bắt đầu" : "This term's leaderboard just opened"}
            </h3>
            <p className="text-sm text-[#64748B] max-w-md mx-auto">
              {isVi
                ? "Đăng nhập và tham gia buổi học đầu tiên để ghi tên mình vào bảng xếp hạng học tập."
                : "Sign in and attend your first study session to appear on the community leaderboard."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFECE4] bg-[#FCFBF8] text-xs font-medium text-[#64748B]">
                  <th className="py-3.5 pl-5 pr-3 w-16">{isVi ? "Hạng" : "Rank"}</th>
                  <th className="py-3.5 px-3">{isVi ? "Học sinh" : "Student"}</th>
                  <th className="py-3.5 px-3 hidden sm:table-cell">{isVi ? "Trường" : "School"}</th>
                  <th className="py-3.5 px-3 text-right hidden md:table-cell">
                    {isVi ? "Buổi học" : "Sessions"}
                  </th>
                  <th className="py-3.5 pl-3 pr-5 text-right">PP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE5] text-sm">
                {displayList.map((entry, idx) => {
                  const isMe = entry.id === user.id;
                  return (
                    <tr
                      key={entry.id}
                      className={isMe ? "bg-[#FAF8F4]" : "hover:bg-[#FCFBF8] transition-colors"}
                    >
                      <td className="py-3.5 pl-5 pr-3 font-mono text-xs font-semibold tabular-nums text-[#475569]">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-[#0F2747] flex items-center gap-2">
                          <span>{entry.name}</span>
                          {isMe && (
                            <span className="text-[11px] font-medium text-[#2563EB]">
                              ({isVi ? "Bạn" : "You"})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#64748B] sm:hidden mt-0.5">
                          {entry.school}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#475569] hidden sm:table-cell">
                        {entry.school}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-[#475569] tabular-nums hidden md:table-cell">
                        {entry.sessionsAttended ?? 0}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right font-mono text-sm font-semibold text-[#0F2747] tabular-nums">
                        {entry.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
