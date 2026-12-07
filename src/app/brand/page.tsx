"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  Printer,
  ArrowUpRight,
  Maximize2,
  X,
  Search,
  Layers,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";
import { usePencily } from "@/context/PencilyContext";
import {
  PENCILY_ASSET_PLATES,
  PENCILY_ANTI_SLOP_RULES,
  PENCILY_COLOR_TOKENS,
  PENCILY_SURFACES,
  PENCILY_TYPE_SCALE,
  buildCssTokensExport,
  buildJsonTokensExport,
  computeContrastRatio,
  getWcagGrade,
  type BrandAssetPlate,
  type ColorRoleGroup,
} from "@/lib/designSystem";

type AssetCategoryFilter = "all" | BrandAssetPlate["category"];

function triggerTextDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function ResilientPlateImage({
  plate,
  className = "",
}: {
  plate: BrandAssetPlate;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-[#FFF9EF] text-[#384A61] ${className}`}
      >
        <Layers className="w-6 h-6 text-[#5A6C82]" />
        <span className="font-editorial text-sm font-semibold text-[#0F2747]">
          {plate.titleEn}
        </span>
        <span className="font-mono text-[11px] text-[#5A6C82]">{plate.plateNumber}</span>
      </div>
    );
  }

  const isEditorialFullBleed = plate.category === "editorial" || plate.id === "drafting-paper";

  return (
    <img
      src={plate.src}
      alt={plate.titleEn}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={
        isEditorialFullBleed
          ? `w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${className}`
          : `max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03] ${className}`
      }
    />
  );
}

export default function BrandAssetSheetPage() {
  const { language } = usePencily();
  const isVi = language === "vi";

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [colorGroupFilter, setColorGroupFilter] = useState<"all" | ColorRoleGroup>("all");
  const [assetCategory, setAssetCategory] = useState<AssetCategoryFilter>("all");
  const [customTypeSample, setCustomTypeSample] = useState("");
  const [contrastBgId, setContrastBgId] = useState("canvas");
  const [contrastFgId, setContrastFgId] = useState("navy");
  const [demoFilterTab, setDemoFilterTab] = useState<"all" | "sat" | "ielts">("all");
  const [lightboxPlate, setLightboxPlate] = useState<BrandAssetPlate | null>(null);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const filteredColors = useMemo(
    () =>
      colorGroupFilter === "all"
        ? PENCILY_COLOR_TOKENS
        : PENCILY_COLOR_TOKENS.filter((c) => c.group === colorGroupFilter),
    [colorGroupFilter]
  );

  const filteredPlates = useMemo(
    () =>
      assetCategory === "all"
        ? PENCILY_ASSET_PLATES
        : PENCILY_ASSET_PLATES.filter((p) => p.category === assetCategory),
    [assetCategory]
  );

  const bgToken =
    PENCILY_COLOR_TOKENS.find((t) => t.id === contrastBgId) || PENCILY_COLOR_TOKENS[0];
  const fgToken =
    PENCILY_COLOR_TOKENS.find((t) => t.id === contrastFgId) || PENCILY_COLOR_TOKENS[4];
  const pairRatio = useMemo(
    () => computeContrastRatio(fgToken.hex, bgToken.hex),
    [fgToken.hex, bgToken.hex]
  );
  const pairGrade = getWcagGrade(pairRatio);

  const masterPlate = PENCILY_ASSET_PLATES[0];

  const sectionAnchors = [
    { href: "#palette", label: isVi ? "01. Bảng màu" : "01. Palette" },
    { href: "#typography", label: isVi ? "02. Hệ chữ" : "02. Typography" },
    { href: "#surfaces", label: isVi ? "03. Bề mặt" : "03. Surfaces" },
    { href: "#plates", label: isVi ? "04. Kho Asset" : "04. Asset Plates" },
    { href: "#primitives", label: isVi ? "05. Thành phần UI" : "05. UI Primitives" },
    { href: "#charter", label: isVi ? "06. Chuẩn Anti-Slop" : "06. Anti-Slop Rules" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7EE] text-[#0F2747]">
      <Navbar />

      <main className="flex-1">
        {/* ================================================================= */}
        {/* EDITORIAL HERO & MASTER SPECIMEN PLATE                            */}
        {/* ================================================================= */}
        <section className="bg-stationery-grid border-b border-[#E8DFC8]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between gap-8">
                <div className="space-y-5">
                  <p className="text-xs font-medium text-[#5A6C82] tracking-wide">
                    {isVi
                      ? "Tài liệu Hệ thống Thiết kế · The Pencily · Bản chính thức"
                      : "Design Asset Sheet · The Pencily · Master Edition"}
                  </p>

                  <h1 className="font-editorial font-bold text-4xl sm:text-5xl text-[#0F2747] leading-[1.15] text-balance">
                    {isVi
                      ? "Giấy, Mực & Chuẩn Thủ Công Cho Toàn Trang Web."
                      : "Paper, Ink & Craft Across Every Page."}
                  </h1>

                  <p className="text-[15px] sm:text-base text-[#384A61] leading-relaxed max-w-prose">
                    {isVi
                      ? "Hệ thống màu 60–30–10, phông chữ 2+1, bề mặt giấy kẻ kỹ thuật và bộ ấn phẩm Risograph dùng chung cho toàn bộ The Pencily — tinh gọn, nhất quán và nói không với AI Slop."
                      : "A unified 60–30–10 archival palette, 2+1 typography pairing, drafting surfaces, and Risograph artwork plates built for the entire website — disciplined, warm, and free of AI clichés."}
                  </p>
                </div>

                {/* Single Primary CTA + Clean Text Utilities */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        triggerTextDownload(
                          "the-pencily-tokens.css",
                          buildCssTokensExport(),
                          "text/css;charset=utf-8"
                        )
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F7C644] hover:bg-[#F2B924] text-[#0F2747] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isVi ? "Tải CSS Tokens" : "Download CSS Tokens"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        triggerTextDownload(
                          "the-pencily-tokens.json",
                          buildJsonTokensExport(),
                          "application/json;charset=utf-8"
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-[#FFF9EF] text-[#0F2747] border border-[#0F2747]/25 hover:border-[#0F2747] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>JSON</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-sm font-medium text-[#384A61] hover:text-[#0F2747] hover:bg-white/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Printer className="w-4 h-4" />
                      <span>{isVi ? "In bảng mẫu" : "Print Sheet"}</span>
                    </button>
                  </div>

                  {/* Unboxed Metadata Line (Zero Pills) */}
                  <div className="pt-4 border-t border-[#E8DFC8] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5A6C82] font-mono tabular-nums">
                    <span>12 Color Tokens</span>
                    <span aria-hidden="true">·</span>
                    <span>3 Fonts (2+1)</span>
                    <span aria-hidden="true">·</span>
                    <span>{PENCILY_ASSET_PLATES.length} Visual Plates</span>
                    <span aria-hidden="true">·</span>
                    <Link
                      href="/icons"
                      className="text-[#0F2747] underline underline-offset-4 hover:text-[#4F7ECB] transition-colors font-sans font-medium"
                    >
                      {isVi ? "Mở Kho Icon" : "Open Icon Inventory"}
                    </Link>
                  </div>
                </div>
              </div>

              {/* Right: Full-Bleed Archival Specimen Photograph */}
              <div className="lg:col-span-7 flex flex-col">
                <figure className="group flex-1 flex flex-col bg-white border border-[#E8DFC8] rounded-2xl overflow-hidden shadow-pencily-soft">
                  <div className="relative flex-1 min-h-[260px] sm:min-h-[340px] bg-[#FAF7EE] overflow-hidden">
                    <ResilientPlateImage plate={masterPlate} />
                    <button
                      type="button"
                      onClick={() => setLightboxPlate(masterPlate)}
                      aria-label={isVi ? "Phóng to bảng mẫu chính" : "Inspect master specimen"}
                      className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F2747]/85 hover:bg-[#0F2747] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>{isVi ? "Xem lớn" : "Inspect"}</span>
                    </button>
                  </div>
                  <figcaption className="px-5 py-3.5 border-t border-[#E8DFC8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6C82]">
                    <span className="font-editorial italic text-[#384A61]">
                      {isVi
                        ? "Fig. 01 — Bảng mẫu vật liệu giấy bông #FAF7EE, sổ khâu mực Navy và bút chì gỗ #F7C644."
                        : "Fig. 01 — Archival #FAF7EE cotton paper, navy stitched folio, and marigold #F7C644 pencils."}
                    </span>
                    <span className="font-mono tabular-nums">16:9 · Daylight</span>
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* Clean Editorial Chapter Rail (Single-line links, zero pill islands) */}
            <nav
              aria-label={isVi ? "Mục lục tài liệu thiết kế" : "Design sheet index"}
              className="pt-5 border-t border-[#E8DFC8] flex items-center gap-6 overflow-x-auto"
            >
              {sectionAnchors.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-xs sm:text-sm font-medium text-[#384A61] hover:text-[#0F2747] whitespace-nowrap shrink-0 transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 01. 60-30-10 COLOR ARCHITECTURE & WCAG CONTRAST TESTER            */}
        {/* ================================================================= */}
        <section id="palette" className="py-16 sm:py-22 border-b border-[#E8DFC8] bg-[#FAF7EE]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="font-mono text-xs text-[#5A6C82] tabular-nums">
                  01 · {isVi ? "Phân bổ 60–30–10" : "60–30–10 Color Budget"}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747] text-balance">
                  {isVi ? "Bảng màu Giấy & Mực chuẩn WCAG" : "Archival Paper & Ink Palette"}
                </h2>
                <p className="text-sm sm:text-[15px] text-[#384A61] leading-relaxed">
                  {isVi
                    ? "Bấm trực tiếp vào từng ô màu để sao chép mã HEX hoặc biến CSS. Mọi cặp chữ chính đều được kiểm chuẩn độ tương phản AA/AAA."
                    : "Click any swatch to copy its HEX code or CSS custom property. All primary ink-on-paper pairings are verified for WCAG contrast."}
                </p>
              </div>

              {/* Interactive Filter Control (Segmented buttons) */}
              <div
                role="group"
                aria-label={isVi ? "Lọc nhóm màu" : "Filter color group"}
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2ECE0] border border-[#E8DFC8] self-start md:self-auto"
              >
                {(
                  [
                    { id: "all", vi: "Tất cả (12)", en: "All (12)" },
                    { id: "canvas", vi: "60% Giấy", en: "60% Paper" },
                    { id: "ink", vi: "30% Mực", en: "30% Ink" },
                    { id: "accent", vi: "10% Điểm nhấn", en: "10% Accent" },
                  ] as const
                ).map((tab) => {
                  const active = colorGroupFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setColorGroupFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? "bg-white text-[#0F2747] shadow-2xs"
                          : "text-[#5A6C82] hover:text-[#0F2747]"
                      }`}
                    >
                      {isVi ? tab.vi : tab.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Proportion Bar (Visual 60 / 30 / 10 Budget — zero decorative dots) */}
            <div className="space-y-2">
              <div className="h-3 w-full rounded-md overflow-hidden flex border border-[#E8DFC8]">
                <div className="w-[60%] bg-[#FFFFFF]" title="60% Paper & Surfaces" />
                <div className="w-[30%] bg-[#0F2747]" title="30% Navy & Graphite Inks" />
                <div className="w-[7%] bg-[#F7C644]" title="7% Marigold CTA" />
                <div className="w-[3%] bg-[#4F7ECB]" title="3% Academic Cobalt" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#5A6C82] tabular-nums">
                <span>60% Canvas &amp; Paper (#FAF7EE / #FFFFFF)</span>
                <span>30% Structural Inks (#0F2747 / #384A61)</span>
                <span>10% Intentional Accent (#F7C644 / #4F7ECB)</span>
              </div>
            </div>

            {/* Color Swatch Grid — Single-Elevation, Zero Pill Clutter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredColors.map((token) => {
                const ratio = computeContrastRatio(token.hex, token.recommendedTextHex);
                const grade = getWcagGrade(ratio);
                const isCopiedHex = copiedKey === `hex-${token.id}`;
                const isCopiedVar = copiedKey === `var-${token.id}`;

                return (
                  <article
                    key={token.id}
                    className="bg-white border border-[#E8DFC8] rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => void handleCopy(`hex-${token.id}`, token.hex)}
                      style={{
                        backgroundColor: token.hex,
                        color: token.recommendedTextHex,
                      }}
                      className="h-28 w-full p-4 flex flex-col justify-between text-left border-b border-[#E8DFC8] transition-opacity hover:opacity-95 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums opacity-85">
                        <span>{token.shareLabel}</span>
                        <span>
                          {ratio}:1 · {grade}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold tracking-tight tabular-nums">
                          {token.hex}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium opacity-90">
                          {isCopiedHex ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{isVi ? "Đã chép" : "Copied"}</span>
                            </>
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </div>
                    </button>

                    <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <h3 className="text-sm font-semibold text-[#0F2747]">
                          {isVi ? token.nameVi : token.nameEn}
                        </h3>
                        <p className="text-xs text-[#5A6C82] leading-relaxed">
                          {isVi ? token.usageVi : token.usageEn}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#EFECE4] flex items-center justify-between gap-2 text-[11px] font-mono text-[#5A6C82]">
                        <button
                          type="button"
                          onClick={() => void handleCopy(`var-${token.id}`, `var(${token.cssVar})`)}
                          className="hover:text-[#0F2747] transition-colors cursor-pointer truncate"
                          title={isVi ? "Sao chép biến CSS" : "Copy CSS variable"}
                        >
                          {isCopiedVar ? (isVi ? "Đã chép var()" : "Copied var()") : token.cssVar}
                        </button>
                        <span className="truncate text-[#94A3B8]">{token.tailwindClass}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Interactive Live Contrast Checker (Flat Hairline Container, Zero Nested Cards) */}
            <div className="bg-white border border-[#E8DFC8] rounded-2xl p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="font-editorial text-lg font-semibold text-[#0F2747]">
                    {isVi ? "Kiểm tra độ tương phản trực tiếp" : "Live WCAG Contrast Pair Tester"}
                  </h3>
                  <p className="text-xs text-[#5A6C82]">
                    {isVi
                      ? "Chọn màu chữ và màu nền bất kỳ trong bảng màu để kiểm chứng độ dễ đọc trước khi ghép lên trang."
                      : "Combine any ink and surface token to verify legibility before shipping."}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1.5 text-xs font-medium text-[#384A61]">
                    <span>{isVi ? "Màu chữ (Ink)" : "Foreground Ink"}</span>
                    <select
                      value={contrastFgId}
                      onChange={(e) => setContrastFgId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D9CCA8] bg-[#FAF7EE] text-xs font-medium text-[#0F2747]"
                    >
                      {PENCILY_COLOR_TOKENS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {isVi ? t.nameVi : t.nameEn} ({t.hex})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 text-xs font-medium text-[#384A61]">
                    <span>{isVi ? "Màu nền (Surface)" : "Background Surface"}</span>
                    <select
                      value={contrastBgId}
                      onChange={(e) => setContrastBgId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D9CCA8] bg-[#FAF7EE] text-xs font-medium text-[#0F2747]"
                    >
                      {PENCILY_COLOR_TOKENS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {isVi ? t.nameVi : t.nameEn} ({t.hex})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div
                style={{ backgroundColor: bgToken.hex, color: fgToken.hex }}
                className="lg:col-span-7 rounded-xl border border-[#E8DFC8] p-6 space-y-2 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums opacity-80">
                  <span>
                    {fgToken.hex} on {bgToken.hex}
                  </span>
                  <span className="font-semibold">
                    {pairRatio}:1 · WCAG {pairGrade}
                  </span>
                </div>
                <p className="font-editorial text-xl sm:text-2xl font-semibold">
                  {isVi
                    ? "Học nhóm nhỏ 3–8 bạn, tiến bộ rõ ràng mỗi tuần."
                    : "Small groups of 3–8 peers, steady progress every week."}
                </p>
                <p className="text-sm opacity-90">
                  {isVi
                    ? "Văn bản thân bài cần tối thiểu tỷ lệ 4.5:1 (AA) và khuyến nghị từ 7.0:1 (AAA) cho nội dung đọc đề SAT."
                    : "Body copy requires at least 4.5:1 (AA) and targets 7.0:1 (AAA) for long-form SAT reading passages."}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 02. 2+1 TYPOGRAPHY SPECIMEN & LIVE TYPE TESTER                    */}
        {/* ================================================================= */}
        <section id="typography" className="py-16 sm:py-22 border-b border-[#E8DFC8] bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="font-mono text-xs text-[#5A6C82] tabular-nums">
                  02 · {isVi ? "Quy tắc phông chữ 2+1" : "The 2+1 Typography Rule"}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747]">
                  Lora · Plus Jakarta Sans · JetBrains Mono
                </h2>
                <p className="text-sm sm:text-[15px] text-[#384A61] leading-relaxed">
                  {isVi
                    ? "Tối đa 2 trọng lượng chữ chủ đạo (400 Regular & 600–700 Bold). Mọi con số điểm số, thời gian và lịch học đều dùng tabular-nums để thẳng cột."
                    : "Two primary font families for editorial warmth and crisp UI legibility, plus one tabular monospace face strictly for scores, timers, and catalog indices."}
                </p>
              </div>

              <div className="w-full md:w-80">
                <label className="block text-xs font-medium text-[#5A6C82] mb-1.5">
                  {isVi ? "Gõ thử nội dung tiếng Việt / English" : "Type live specimen copy"}
                </label>
                <input
                  type="text"
                  value={customTypeSample}
                  onChange={(e) => setCustomTypeSample(e.target.value)}
                  placeholder={
                    isVi ? "Nhập câu mẫu để xem thử..." : "Type a headline to preview..."
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D9CCA8] bg-[#FAF7EE] text-sm text-[#0F2747] placeholder:text-[#94A3B8]"
                />
              </div>
            </div>

            <div className="divide-y divide-[#E8DFC8] border-y border-[#E8DFC8]">
              {PENCILY_TYPE_SCALE.map((spec) => (
                <div
                  key={spec.id}
                  className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-baseline"
                >
                  <div className="lg:col-span-4 space-y-1">
                    <p className="text-sm font-semibold text-[#0F2747]">
                      {isVi ? spec.roleVi : spec.roleEn}
                    </p>
                    <p className="font-mono text-xs text-[#5A6C82] tabular-nums">
                      {spec.fontFamily} · {spec.sizeSpec} · LH {spec.lineHeight}
                    </p>
                  </div>

                  <div className="lg:col-span-8">
                    <p className={`${spec.cssClass} text-[#0F2747]`}>
                      {customTypeSample.trim()
                        ? customTypeSample
                        : isVi
                        ? spec.sampleVi
                        : spec.sampleEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 03. ARCHITECTURAL SURFACES & PAPER TEXTURES                       */}
        {/* ================================================================= */}
        <section id="surfaces" className="py-16 sm:py-22 border-b border-[#E8DFC8] bg-[#FAF7EE]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-xs text-[#5A6C82] tabular-nums">
                03 · {isVi ? "Bề mặt & Độ nổi đơn tầng" : "Surfaces & Single-Level Depth"}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747]">
                {isVi ? "Chất liệu giấy & lớp CSS dùng sẵn" : "Tactile Paper & Ready CSS Utilities"}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {PENCILY_SURFACES.map((surface) => {
                const isCopied = copiedKey === `surface-${surface.id}`;
                return (
                  <article
                    key={surface.id}
                    className="bg-white border border-[#E8DFC8] rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div
                      className={`h-36 p-5 flex items-end justify-between border-b border-[#E8DFC8] ${surface.className}`}
                    >
                      <span className="font-mono text-xs font-semibold text-[#0F2747] bg-white/85 px-2 py-0.5 rounded">
                        .{surface.className}
                      </span>
                    </div>
                    <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <h3 className="text-sm font-semibold text-[#0F2747]">
                          {isVi ? surface.nameVi : surface.nameEn}
                        </h3>
                        <p className="text-xs text-[#5A6C82] leading-relaxed">
                          {isVi ? surface.usageVi : surface.usageEn}
                        </p>
                      </div>
                      <div className="pt-2.5 border-t border-[#EFECE4] flex items-center justify-between gap-2 text-[11px] font-mono text-[#5A6C82]">
                        <span className="truncate">{surface.spec}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopy(`surface-${surface.id}`, surface.className)}
                          className="text-[#0F2747] hover:text-[#4F7ECB] font-medium shrink-0 cursor-pointer"
                        >
                          {isCopied ? (isVi ? "Đã chép" : "Copied") : isVi ? "Chép" : "Copy"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 04. CURATED VISUAL ASSET PLATES & BRAND LOCKUPS                   */}
        {/* ================================================================= */}
        <section id="plates" className="py-16 sm:py-22 border-b border-[#E8DFC8] bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="font-mono text-xs text-[#5A6C82] tabular-nums">
                  04 · {isVi ? "Ấn phẩm & Nhận diện thương hiệu" : "Visual Asset Plates & Marks"}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747]">
                  {isVi ? "Kho ấn phẩm đồng bộ cho toàn trang" : "Curated Site-Wide Asset Plates"}
                </h2>
                <p className="text-sm sm:text-[15px] text-[#384A61] leading-relaxed">
                  {isVi
                    ? "Gồm bộ bản in Risograph độc quyền cho SAT & IELTS, bảng mẫu vật liệu, huy hiệu chính thức và linh vật Cú Pencily — sẵn sàng tải về hoặc sao chép đường dẫn."
                    : "Includes bespoke Risograph editorial plates for SAT & IELTS, official brand seals, and Pencily Owl companions — ready to download or copy directly into components."}
                </p>
              </div>

              <div
                role="group"
                aria-label={isVi ? "Lọc loại asset" : "Filter asset category"}
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#FAF7EE] border border-[#E8DFC8]"
              >
                {(
                  [
                    { id: "all", vi: "Tất cả", en: "All" },
                    { id: "editorial", vi: "Bản in biên tập", en: "Editorial Prints" },
                    { id: "brand", vi: "Biểu trưng", en: "Brand Marks" },
                    { id: "mascot", vi: "Linh vật", en: "Mascots" },
                    { id: "stationery", vi: "Giấy & Dấu", en: "Stationery" },
                  ] as const
                ).map((cat) => {
                  const active = assetCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setAssetCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? "bg-white text-[#0F2747] shadow-2xs"
                          : "text-[#5A6C82] hover:text-[#0F2747]"
                      }`}
                    >
                      {isVi ? cat.vi : cat.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Official Lockups Bar (Light Paper vs Deep Navy Ink) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl bg-[#FAF7EE] border border-[#E8DFC8] p-7 flex flex-col justify-between gap-6">
                <div className="flex items-center justify-between text-xs font-mono text-[#5A6C82]">
                  <span>Lockup 01 · Light Canvas</span>
                  <span>#FAF7EE</span>
                </div>
                <div className="py-2 flex flex-wrap items-center gap-8">
                  <Logo variant="nav" size="md" />
                  <Logo variant="full" size="md" />
                </div>
                <p className="text-xs text-[#5A6C82]">
                  {isVi
                    ? "Khóa logo mặc định cho thanh điều hướng, trang chủ và tài liệu học tập nền sáng."
                    : "Primary lockup for top navigation, landing sections, and light stationery documents."}
                </p>
              </div>

              <div className="rounded-2xl bg-[#0F2747] border border-[#0F2747] p-7 flex flex-col justify-between gap-6 text-white">
                <div className="flex items-center justify-between text-xs font-mono text-white/65">
                  <span>Lockup 02 · Inverted Navy</span>
                  <span>#0F2747</span>
                </div>
                <div className="py-2 flex flex-wrap items-center gap-8">
                  <Logo variant="white" size="md" />
                  <Logo variant="white" showTagline size="md" />
                </div>
                <p className="text-xs text-white/70">
                  {isVi
                    ? "Khóa logo âm bản dành cho bìa chứng nhận PDF, banner sự kiện và ấn phẩm nền đậm."
                    : "Inverted white lockup for PDF certificate headers, social covers, and navy surfaces."}
                </p>
              </div>
            </div>

            {/* Curated Asset Plates Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPlates.map((plate) => {
                const isCopiedPath = copiedKey === `plate-${plate.id}`;
                const surfaceStyle =
                  plate.surfaceBg === "navy"
                    ? "bg-[#0F2747]"
                    : plate.surfaceBg === "white"
                    ? "bg-white"
                    : "bg-[#FAF7EE]";
                const isEditorialFullBleed =
                  plate.category === "editorial" || plate.id === "drafting-paper";

                return (
                  <article
                    key={plate.id}
                    className="group bg-white border border-[#E8DFC8] rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div
                      className={`relative h-56 w-full overflow-hidden border-b border-[#E8DFC8] flex items-center justify-center ${surfaceStyle} ${
                        isEditorialFullBleed ? "p-0" : "p-7"
                      }`}
                    >
                      <ResilientPlateImage plate={plate} />
                      <button
                        type="button"
                        onClick={() => setLightboxPlate(plate)}
                        aria-label={`${isVi ? "Phóng to" : "Inspect"} ${plate.titleEn}`}
                        className="absolute top-3 right-3 p-2 rounded-lg bg-white/90 hover:bg-white text-[#0F2747] border border-[#E8DFC8] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <p className="font-mono text-[11px] text-[#5A6C82] tabular-nums">
                          {plate.plateNumber} · {isVi ? plate.mediumVi : plate.mediumEn}
                        </p>
                        <h3 className="font-editorial text-base font-bold text-[#0F2747]">
                          {isVi ? plate.titleVi : plate.titleEn}
                        </h3>
                        <p className="text-xs text-[#384A61] leading-relaxed">
                          {isVi ? plate.usageVi : plate.usageEn}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => void handleCopy(`plate-${plate.id}`, plate.src)}
                          className="inline-flex items-center gap-1.5 font-medium text-[#384A61] hover:text-[#0F2747] transition-colors cursor-pointer"
                        >
                          {isCopiedPath ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#15803D]" />
                              <span>{isVi ? "Đã chép đường dẫn" : "Path copied"}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{isVi ? "Chép path" : "Copy path"}</span>
                            </>
                          )}
                        </button>

                        <a
                          href={plate.src}
                          download={plate.downloadName}
                          className="inline-flex items-center gap-1 font-semibold text-[#0F2747] hover:text-[#4F7ECB] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{isVi ? "Tải ảnh" : "Download"}</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 05. REUSABLE UI PRIMITIVES SPECIMEN                               */}
        {/* ================================================================= */}
        <section id="primitives" className="py-16 sm:py-22 border-b border-[#E8DFC8] bg-[#FAF7EE]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-xs text-[#5A6C82] tabular-nums">
                05 · {isVi ? "Thành phần giao diện chuẩn" : "Canonical UI Primitives"}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747]">
                {isVi ? "Nút bấm, Bộ lọc & Thẻ nội dung" : "Buttons, Filters & Clean Cards"}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Actions & Controls Specimen */}
              <div className="lg:col-span-7 bg-white border border-[#E8DFC8] rounded-2xl p-6 sm:p-8 space-y-7">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#5A6C82]">
                    {isVi ? "Hệ thống nút hành động (1 CTA vàng chính mỗi khung hình)" : "Action Hierarchy (1 primary marigold CTA per frame)"}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleCopy("btn-primary", "bg-[#F7C644] hover:bg-[#F2B924] text-[#0F2747] rounded-full px-5 py-2.5 font-bold text-sm")}
                      className="px-5 py-2.5 rounded-full bg-[#F7C644] hover:bg-[#F2B924] text-[#0F2747] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedKey === "btn-primary" ? (isVi ? "Đã chép class" : "Copied class") : isVi ? "CTA Chính (Marigold)" : "Primary CTA"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy("btn-navy", "bg-[#0F2747] hover:bg-[#1B3A63] text-white rounded-xl px-4 py-2.5 font-semibold text-sm")}
                      className="px-4 py-2.5 rounded-xl bg-[#0F2747] hover:bg-[#1B3A63] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedKey === "btn-navy" ? (isVi ? "Đã chép class" : "Copied class") : isVi ? "Hành động Mực Navy" : "Ink Action"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy("btn-outline", "bg-white hover:bg-[#FFF9EF] text-[#0F2747] border border-[#0F2747]/30 rounded-full px-4 py-2.5 font-semibold text-sm")}
                      className="px-4 py-2.5 rounded-full bg-white hover:bg-[#FFF9EF] text-[#0F2747] border border-[#0F2747]/30 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedKey === "btn-outline" ? (isVi ? "Đã chép class" : "Copied class") : isVi ? "Nút phụ viền mảnh" : "Secondary Outline"}
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-[#EFECE4] space-y-3">
                  <p className="text-xs font-medium text-[#5A6C82]">
                    {isVi ? "Bộ lọc phân đoạn & Ô tìm kiếm chuẩn" : "Segmented Filter Control & Input"}
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF7EE] border border-[#E8DFC8]">
                      {(
                        [
                          { id: "all", label: isVi ? "Tất cả" : "All" },
                          { id: "sat", label: "Digital SAT" },
                          { id: "ielts", label: "IELTS" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setDemoFilterTab(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            demoFilterTab === tab.id
                              ? "bg-white text-[#0F2747] shadow-2xs"
                              : "text-[#5A6C82] hover:text-[#0F2747]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-[#5A6C82] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        readOnly
                        value={isVi ? "Tìm tiết học hoặc Peer Tutor..." : "Search sessions or tutors..."}
                        aria-label={isVi ? "Mẫu ô tìm kiếm" : "Sample search input"}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D9CCA8] bg-[#FAF7EE] text-xs text-[#384A61]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Canonical Zero-Pill Card Specimen */}
              <article className="lg:col-span-5 bg-white border border-[#E8DFC8] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs text-[#5A6C82] font-mono tabular-nums">
                    {isVi
                      ? "Thứ 7 · 19:30 · Nhóm 3–8 bạn · Miễn phí"
                      : "Sat · 19:30 · Groups of 3–8 · Free"}
                  </p>
                  <h3 className="font-editorial text-xl font-bold text-[#0F2747] leading-snug">
                    {isVi
                      ? "Chiến lược giải nhanh hàm bậc hai & hệ phương trình SAT Math"
                      : "Quadratic Systems & Desmos Shortcuts for SAT Math"}
                  </h3>
                  <p className="text-sm text-[#384A61] leading-relaxed">
                    {isVi
                      ? "Mẫu thẻ chuẩn của The Pencily: dẫn trực tiếp bằng dòng metadata phẳng và tiêu đề, không bọc viên thuốc, không chấm tròn trang trí."
                      : "Canonical Pencily card anatomy: quiet unboxed metadata above a crisp editorial title — zero badge sandwiches and zero decorative dots."}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#EFECE4] flex items-center justify-between text-xs">
                  <span className="text-[#5A6C82]">
                    {isVi ? "Peer Tutor · Nguyễn Hoàng Minh" : "Peer Tutor · Minh Nguyen"}
                  </span>
                  <Link
                    href="/dashboard?tab=calendar"
                    className="inline-flex items-center gap-1 font-semibold text-[#0F2747] hover:text-[#4F7ECB] transition-colors"
                  >
                    <span>{isVi ? "Xem lịch tuần" : "Open Schedule"}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 06. ANTI-AI-SLOP DESIGN CONSTITUTION                              */}
        {/* ================================================================= */}
        <section id="charter" className="py-16 sm:py-22 bg-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-xs text-[#5A6C82] tabular-nums">
                06 · {isVi ? "Hiến chương Anti-AI-Slop" : "Anti-AI-Slop Constitution"}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#0F2747]">
                {isVi ? "6 Nguyên tắc giữ bản sắc The Pencily" : "Six Non-Negotiable Craft Rules"}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {PENCILY_ANTI_SLOP_RULES.map((rule) => (
                <article
                  key={rule.index}
                  className="bg-[#FAF7EE] border border-[#E8DFC8] rounded-2xl p-6 space-y-4"
                >
                  <div className="space-y-1.5">
                    <span className="font-mono text-xs font-semibold text-[#5A6C82] tabular-nums">
                      {rule.index}
                    </span>
                    <h3 className="font-editorial text-lg font-bold text-[#0F2747] leading-snug">
                      {isVi ? rule.titleVi : rule.titleEn}
                    </h3>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#E8DFC8] text-xs leading-relaxed">
                    <div>
                      <p className="font-semibold text-[#15803D] mb-0.5">
                        {isVi ? "Nên làm" : "Do"}
                      </p>
                      <p className="text-[#384A61]">{isVi ? rule.doVi : rule.doEn}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-[#B91C1C] mb-0.5">
                        {isVi ? "Tránh hoàn toàn" : "Never"}
                      </p>
                      <p className="text-[#5A6C82]">{isVi ? rule.dontVi : rule.dontEn}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Full-Resolution Asset Lightbox */}
      {lightboxPlate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isVi ? lightboxPlate.titleVi : lightboxPlate.titleEn}
          onClick={() => setLightboxPlate(null)}
          className="fixed inset-0 z-50 bg-[#0F2747]/70 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-white rounded-2xl border border-[#E8DFC8] overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-[#E8DFC8] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-[#5A6C82]">
                  {lightboxPlate.plateNumber} · {lightboxPlate.src}
                </p>
                <h3 className="font-editorial text-base font-bold text-[#0F2747] truncate">
                  {isVi ? lightboxPlate.titleVi : lightboxPlate.titleEn}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxPlate.src}
                  download={lightboxPlate.downloadName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F2747] text-white text-xs font-semibold hover:bg-[#1B3A63] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isVi ? "Tải về" : "Download"}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxPlate(null)}
                  aria-label={isVi ? "Đóng xem trước" : "Close preview"}
                  className="p-1.5 rounded-lg text-[#5A6C82] hover:text-[#0F2747] hover:bg-[#FAF7EE] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={`max-h-[72vh] overflow-auto flex items-center justify-center p-6 ${
                lightboxPlate.surfaceBg === "navy" ? "bg-[#0F2747]" : "bg-[#FAF7EE]"
              }`}
            >
              <img
                src={lightboxPlate.src}
                alt={lightboxPlate.titleEn}
                referrerPolicy="no-referrer"
                className="max-h-[64vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
