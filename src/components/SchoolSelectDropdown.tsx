"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { VIETNAM_PROVINCES_DATA, detectSchoolInfo, getAllSchoolsFlat } from "@/data/vietnamSchools";
import { Building2, X, Check } from "lucide-react";

export interface SchoolSelectDropdownProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  className?: string;
  label?: string;
  language?: "vi" | "en";
}

export default function SchoolSelectDropdown({
  value,
  onChange,
  required = false,
  placeholder,
  className = "",
  label,
  language = "vi",
}: SchoolSelectDropdownProps) {
  const isVi = language === "vi";
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialDetection = useMemo(() => detectSchoolInfo(value), [value]);
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>(
    initialDetection.provinceId || "hcm"
  );

  const activeProvince = useMemo(() => {
    return (
      VIETNAM_PROVINCES_DATA.find((p) => p.id === selectedProvinceId) ||
      VIETNAM_PROVINCES_DATA[0]
    );
  }, [selectedProvinceId]);

  const allSchoolsFlat = useMemo(() => getAllSchoolsFlat(), []);

  const filteredSchools = useMemo(() => {
    const q = (value || "").trim().toLowerCase();

    if (q) {
      const provinceMatches = [
        ...(activeProvince.highSchools || []).map((h) => ({
          name: h,
          province: activeProvince.name,
          level: "THPT" as const,
        })),
        ...(activeProvince.universities || []).map((u) => ({
          name: u,
          province: activeProvince.name,
          level: "ĐH" as const,
        })),
      ].filter((s) => s.name.toLowerCase().includes(q));

      const nationwideMatches = allSchoolsFlat
        .filter(
          (s) =>
            s.provinceId !== selectedProvinceId &&
            (s.name.toLowerCase().includes(q) || s.provinceName.toLowerCase().includes(q))
        )
        .map((s) => ({
          name: s.name,
          province: s.provinceName,
          level: (s.level === "university" ? "ĐH" : "THPT") as "THPT" | "ĐH",
        }));

      return [...provinceMatches, ...nationwideMatches].slice(0, 35);
    }

    const list: { name: string; province: string; level: "THPT" | "ĐH" }[] = [];
    (activeProvince.highSchools || []).forEach((h) => {
      list.push({ name: h, province: activeProvince.name, level: "THPT" });
    });
    (activeProvince.universities || []).forEach((u) => {
      list.push({ name: u, province: activeProvince.name, level: "ĐH" });
    });
    return list;
  }, [value, activeProvince, allSchoolsFlat, selectedProvinceId]);

  const [prevDetectedProvinceId, setPrevDetectedProvinceId] = useState(
    initialDetection.provinceId
  );
  if (
    initialDetection.provinceId &&
    value &&
    initialDetection.provinceId !== prevDetectedProvinceId
  ) {
    setPrevDetectedProvinceId(initialDetection.provinceId);
    setSelectedProvinceId(initialDetection.provinceId);
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (schoolName: string) => {
    onChange(schoolName);
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange("");
    setIsOpen(true);
  };

  return (
    <div ref={containerRef} className={`relative space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
          {label} {required && <span className="text-rose-600">*</span>}
        </label>
      )}

      <div className="grid grid-cols-12 gap-2 items-center">
        <div className="col-span-5 sm:col-span-4 relative">
          <select
            value={selectedProvinceId}
            onChange={(e) => {
              setSelectedProvinceId(e.target.value);
              setIsOpen(true);
            }}
            title={isVi ? "Chọn Tỉnh / Thành phố" : "Select Province / City"}
            className="w-full px-2.5 py-2 rounded-lg border border-[#D8D1C4] dark:border-white/15 focus:border-[#0F2747] dark:focus:border-[#F7C644] focus:outline-none text-xs font-medium text-[#0F2747] dark:text-[#F4F1EA] bg-white dark:bg-[#0B1320] transition cursor-pointer truncate"
          >
            {VIETNAM_PROVINCES_DATA.map((prov) => (
              <option key={prov.id} value={prov.id}>
                {prov.name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-7 sm:col-span-8 relative">
          <Building2 className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8] pointer-events-none" />
          <input
            type="text"
            required={required}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              if (!isOpen) setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={
              placeholder ||
              (isVi
                ? `Tìm trường tại ${activeProvince.name}...`
                : `Search schools in ${activeProvince.name}...`)
            }
            className="w-full pl-8 pr-8 py-2 rounded-lg border border-[#D8D1C4] dark:border-white/15 focus:border-[#0F2747] dark:focus:border-[#F7C644] focus:outline-none text-xs font-medium text-[#0F2747] dark:text-[#F4F1EA] placeholder:text-[#94A3B8] bg-white dark:bg-[#0B1320] transition"
            autoComplete="off"
          />

          {value && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] p-0.5 cursor-pointer"
              aria-label="Xóa"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 max-h-56 overflow-y-auto bg-white dark:bg-[#111C2E] rounded-xl border border-[#E6E1D6] dark:border-white/12 shadow-lg z-50 divide-y divide-[#F1EDE5] dark:divide-white/8 animate-fadeIn">
          <div className="px-3.5 py-2 bg-[#FAF8F4] dark:bg-[#162236] flex items-center justify-between text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1] sticky top-0 border-b border-[#E6E1D6] dark:border-white/10 z-10">
            <span>
              {isVi
                ? `Trường tại ${activeProvince.name}`
                : `Schools in ${activeProvince.name}`}
            </span>
            <span className="font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              {filteredSchools.length}
            </span>
          </div>

          {filteredSchools.length > 0 ? (
            filteredSchools.map((item, idx) => {
              const isSelected = item.name.toLowerCase() === (value || "").trim().toLowerCase();
              return (
                <button
                  key={`${item.name}-${idx}`}
                  type="button"
                  onClick={() => handleSelect(item.name)}
                  className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition cursor-pointer ${
                    isSelected
                      ? "bg-[#FAF8F4] dark:bg-white/10 text-[#0F2747] dark:text-[#F4F1EA] font-semibold"
                      : "hover:bg-[#FAF8F4]/70 dark:hover:bg-white/5 text-[#334155] dark:text-[#CBD5E1]"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className="text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8] shrink-0">
                      {item.level}
                    </span>
                    <span className="truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-[#94A3B8]">
                      {item.province}
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                  </div>
                </button>
              );
            })
          ) : (
            <div className="p-3.5 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
              {isVi
                ? `Không có "${value}" trong danh mục — bạn vẫn có thể giữ tên trường này.`
                : `"${value}" is not listed — you can still use this custom school name.`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
