"use client";

import React, { useState } from "react";
import { BookOpen, Download, FileText, Share2, UploadCloud, CheckCircle, ExternalLink, Tag } from "lucide-react";

interface ResourceItem {
  id: string;
  title: string;
  subject: string;
  type: string;
  grade: string;
  author: string;
  authorRole: string;
  pages: number;
  downloads: number;
  tags: string[];
  link: string;
}

export function ResourceLibrary({ onOpenContributeModal }: { onOpenContributeModal: () => void }) {
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [notice, setNotice] = useState<string | null>(null);

  const resources: ResourceItem[] = [
    {
      id: "res-1",
      title: "Sổ Tay Digital SAT Math & Chiến Thuật Giải Nhanh Bằng Desmos",
      subject: "Digital SAT",
      type: "Cheat Sheet",
      grade: "Digital SAT",
      author: "Hoàng Minh",
      authorRole: "Peer Tutor SAT",
      pages: 18,
      downloads: 480,
      tags: ["SAT Math", "Desmos", "Module 2", "Algebra"],
      link: "#",
    },
    {
      id: "res-2",
      title: "Bộ Ghi Chú Tổng Hợp: 500 Từ Vựng & Collocation IELTS Band 7.5+",
      subject: "IELTS",
      type: "Summary Notes",
      grade: "IELTS",
      author: "Khánh Linh",
      authorRole: "Peer Tutor IELTS",
      pages: 24,
      downloads: 712,
      tags: ["IELTS", "Vocabulary", "Writing Task 2"],
      link: "#",
    },
    {
      id: "res-3",
      title: "Cẩm Nang Digital SAT Reading & Writing: Standard English Conventions",
      subject: "Digital SAT",
      type: "Summary Notes",
      grade: "Digital SAT",
      author: "Ban Học Thuật Pencily",
      authorRole: "Core Team",
      pages: 26,
      downloads: 620,
      tags: ["SAT RW", "Grammar", "Transitions", "Inference"],
      link: "#",
    },
    {
      id: "res-4",
      title: "Dàn Ý & Bài Mẫu IELTS Speaking Part 1–3 Theo Bộ Đề Forecast",
      subject: "IELTS",
      type: "Speaking Guide",
      grade: "IELTS",
      author: "Minh Anh",
      authorRole: "Peer Tutor IELTS",
      pages: 30,
      downloads: 540,
      tags: ["IELTS Speaking", "Forecast", "Fluency"],
      link: "#",
    },
  ];

  const filteredResources =
    selectedSubject === "all"
      ? resources
      : resources.filter((r) => r.subject === selectedSubject);

  return (
    <section id="resources" className="py-16 sm:py-24 bg-white border-b-2 border-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xs bg-[#FFC83D]/25 border-2 border-amber-300 text-[#0F2747] text-xs font-black uppercase tracking-wider mb-3">
              <BookOpen className="w-3.5 h-3.5 text-[#0F2747]" />
              <span>Open Academic Resource</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#0F2747] font-heading tracking-tight">
              Thư Viện Tài Liệu Mở
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4B5563] max-w-xl">
              Nguồn học liệu mở do Tutor và các bạn học sinh chọn lọc, tổng hợp với tinh thần sẻ chia tri thức không giới hạn.
            </p>
          </div>

          <button
            onClick={onOpenContributeModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#0F2747] hover:bg-[#1A3E6D] text-white border-2 border-[#0F2747] text-xs font-bold uppercase tracking-wider shadow-xs transition self-start md:self-auto cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-[#FFC83D]" />
            <span>Đóng góp tài liệu mới</span>
          </button>
        </div>

        {/* Subject Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 pb-3 border-b-2 border-slate-200">
          {[
            { id: "all", label: "Tất cả tài nguyên" },
            { id: "Digital SAT", label: "Digital SAT" },
            { id: "IELTS", label: "IELTS" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedSubject(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border-2 cursor-pointer ${
                selectedSubject === tab.id
                  ? "bg-[#FFC83D] text-[#0F2747] border-[#0F2747] shadow-xs"
                  : "bg-[#FFF9EF] text-[#0F2747] border-slate-300 hover:border-[#0F2747]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {notice && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-[#FFF9EF] border border-[#0F2747]/15 text-xs font-medium text-[#0F2747]">
            {notice}
          </div>
        )}

        {/* Resource Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResources.map((item) => (
            <div
              key={item.id}
              className="bg-[#FFFDF9] rounded-sm border-2 border-slate-300 hover:border-[#0F2747] p-6 transition-all hover:shadow-xs flex flex-col justify-between"
            >
              <div>
                {/* Meta header */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-xs bg-[#4F7ECB]/15 text-[#4F7ECB] border border-[#4F7ECB]/30">
                    {item.type}
                  </span>
                  <span className="text-[11px] font-bold text-[#6B7280]">
                    {item.grade} • {item.pages} trang
                  </span>
                </div>

                <h3 className="text-lg font-extrabold text-[#0F2747] font-heading mb-2 leading-snug line-clamp-2">
                  {item.title}
                </h3>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-xs bg-gray-100 text-[#4B5563] border border-gray-200"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Author attribution */}
                <div className="flex items-center justify-between text-xs text-[#6B7280] pt-3 border-t-2 border-slate-100 mb-4">
                  <span>
                    Biên soạn: <b className="text-[#0F2747]">{item.author}</b> ({item.authorRole})
                  </span>
                  <span className="text-[11px]">📥 {item.downloads} lượt xem</span>
                </div>
              </div>

              {/* Action Button */}
              <a
                href={item.link}
                onClick={(e) => {
                  e.preventDefault();
                  setNotice(`Đang mở tài liệu: "${item.title}" trong kho lưu trữ mở The Pencily.`);
                }}
                className="w-full py-2.5 px-4 rounded-full bg-white border-2 border-[#0F2747] hover:bg-[#0F2747] hover:text-white text-[#0F2747] font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>Xem & Tải Tài Liệu</span>
                <Download className="w-4 h-4 text-[#4F7ECB] group-hover:text-[#FFC83D] transition-colors" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
