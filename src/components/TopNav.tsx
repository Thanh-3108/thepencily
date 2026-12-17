import React from 'react';
import Link from 'next/link';
import { ArrowLeft, LogIn, LogOut, UserCheck } from 'lucide-react';
import { usePencily } from '@/context/PencilyContext';
import type { SatUser } from '../types/sat';
import { OwlSantaHat, TopNavPineGarland } from './SatChristmasDecor';

export type AppTab = 'practice' | 'bank' | 'analytics';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onQuickStart: () => void;
  onOpenAssistant: () => void;
  user: SatUser | null;
  isAdmin: boolean;
  authReady: boolean;
  cloudQuestionCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  onQuickStart,
  onOpenAssistant,
  user,
  isAdmin,
  authReady,
  cloudQuestionCount,
  onSignIn,
  onSignOut,
}) => {
  const { language } = usePencily();
  const isVi = language === 'vi';
  const navItems: Array<{ id: AppTab; label: string; shortLabel: string }> = [
    { id: 'practice', label: 'Practice', shortLabel: 'Practice' },
    { id: 'bank', label: 'Question Bank', shortLabel: 'Bank' },
    { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics' },
  ];

  const accountShortName = user
    ? user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Student'
    : '';

  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-xs border-b border-[#D8E2D9]">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 min-h-14 sm:min-h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Back to Pencily + Official Brand Mark */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/dashboard"
            title="Quay lại The Pencily Dashboard"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] hover:border-[#14532D]/40 hover:bg-[#ECFDF5]/60 text-xs font-semibold text-[#142B44] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <button
            type="button"
            onClick={() => onSelectTab('practice')}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D] rounded-lg py-1"
          >
            <span className="relative inline-flex shrink-0">
              <img
                src="/assets/pencily/icon-app-navy.png"
                alt="The Pencily icon"
                referrerPolicy="no-referrer"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain shrink-0 shadow-xs"
              />
              <OwlSantaHat className="w-6 h-5 absolute -top-2.5 -right-2 rotate-12" />
            </span>
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight sat-christmas-text">
              The Pencily SAT
            </span>
          </button>
        </div>

        {/* Zone 2: Desktop / Tablet Single-Line Navigation (hidden below md, shown in clean 2nd row on mobile) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 self-stretch"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-full inline-flex items-center px-0.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#142B44] ${
                  isActive ? 'text-[#14532D]' : 'text-[#5C5349] hover:text-[#14532D]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[3.5px] bg-gradient-to-r from-[#991B1B] via-[#B91C1C] to-[#D97706] rounded-t-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Unified Pencily AI Assistant, Student/Admin Account & Primary Action */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAssistant}
            aria-label={isVi ? 'Mở Trợ lý AI Pencily' : 'Open Pencily AI Assistant'}
            title={isVi ? 'Trợ lý AI Pencily' : 'Pencily AI'}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#14532D] bg-[#FEF2F2]/90 border border-[#FCA5A5] hover:border-[#991B1B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="relative inline-flex shrink-0">
              <img
                src="/assets/pencily/owl-eureka.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-4 h-4 object-contain shrink-0"
              />
              <OwlSantaHat className="w-3.5 h-3 absolute -top-2 -right-1.5 rotate-12" />
            </span>
            <span className="hidden lg:inline">
              {isVi ? 'Trợ lý AI Pencily' : 'Pencily AI'}
            </span>
          </button>

          {authReady &&
            (user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${user.displayName || user.email}. Click to sign out.`}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 text-[#0F172A] bg-white border-stone-200 hover:border-stone-400"
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0 text-[#166534]" />
                <span className="hidden sm:inline max-w-[96px] truncate">
                  {accountShortName}
                </span>
                <LogOut className="w-3 h-3 text-slate-500 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                title="Sign in with Google to save your SAT scores"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-stone-200 hover:border-stone-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 text-[#0F172A] shrink-0" />
                <span>Sign In</span>
              </button>
            ))}
        </div>
      </div>

      {/* Responsive Secondary Tab Row for < md screens (never collides with brand or actions) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-[#EDE4D3] bg-[#FAF6EE]/80 px-3 grid grid-cols-3"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-2.5 text-xs font-semibold text-center whitespace-nowrap transition-colors ${
                isActive ? 'text-[#14532D]' : 'text-[#5C5349]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-3 right-3 bottom-0 h-[3px] bg-gradient-to-r from-[#991B1B] via-[#B91C1C] to-[#D97706] rounded-t-full"
                />
              )}
            </button>
          );
        })}
      </nav>
      <TopNavPineGarland />
    </header>
  );
};
