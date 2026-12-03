import React from 'react';
import Link from 'next/link';
import { ArrowLeft, LogIn, LogOut, MessageSquare, ShieldCheck, UserCheck } from 'lucide-react';
import type { SatUser } from '../types/sat';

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
  const navItems: Array<{ id: AppTab; label: string; shortLabel: string }> = [
    { id: 'practice', label: 'Practice', shortLabel: 'Practice' },
    { id: 'bank', label: 'Question Bank', shortLabel: 'Bank' },
    { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics' },
  ];

  const accountShortName = user
    ? isAdmin
      ? 'Admin'
      : (user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'Student')
    : '';

  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-xs border-b border-[#E2D5BF]">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 min-h-14 sm:min-h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Back to Pencily + Official Brand Mark */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/dashboard"
            title="Quay lại The Pencily Dashboard"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2D5BF] bg-[#FAF7EE] hover:bg-[#F3EBDD] text-xs font-semibold text-[#142B44] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <button
            type="button"
            onClick={() => onSelectTab('practice')}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#142B44] rounded-lg py-1"
          >
            <img
              src="/assets/pencily/icon-app-navy.png"
              alt="The Pencily icon"
              referrerPolicy="no-referrer"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain shrink-0 shadow-xs"
            />
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-[#142B44]">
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
                  isActive ? 'text-[#142B44]' : 'text-[#5C5349] hover:text-[#142B44]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[3.5px] bg-[#F5BC38] rounded-t-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Assistant, Student/Admin Account & Primary Action */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAssistant}
            aria-label="Open SAT Assistant"
            title="SAT Assistant"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#142B44] bg-[#FEF6DC] border border-[#E8C975] hover:border-[#142B44] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#D97836] shrink-0" />
            <span className="hidden lg:inline">Assistant</span>
          </button>

          {authReady &&
            (user ? (
              <button
                type="button"
                onClick={onSignOut}
                title={
                  isAdmin
                    ? `Admin account (${user.email}). Scores synced + ${cloudQuestionCount} shared questions live. Click to sign out.`
                    : `Signed in as ${user.displayName || user.email}. SAT scores & drills synced to your account. Click to sign out.`
                }
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  isAdmin
                    ? 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0] hover:border-[#15803D]'
                    : 'text-[#142B44] bg-[#EFF6FF] border-[#BFDBFE] hover:border-[#142B44]'
                }`}
              >
                {isAdmin ? (
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
                ) : (
                  <UserCheck className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8]" />
                )}
                <span className="hidden sm:inline max-w-[92px] truncate">
                  {accountShortName}
                </span>
                <LogOut className="w-3 h-3 text-[#5C5349] shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                title="Sign in with Google to save your SAT scores across devices (Admin account also unlocks Question Bank editing)"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#142B44] bg-white border border-[#DFD0B7] hover:border-[#142B44] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 text-[#142B44] shrink-0" />
                <span>Sign In</span>
              </button>
            ))}

          <button
            type="button"
            onClick={onQuickStart}
            className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#FFFDF9] bg-[#142B44] hover:bg-[#1E3E60] rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-[0_2px_0_0_#0B1826] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#142B44]"
          >
            Start Drill
          </button>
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
                isActive ? 'text-[#142B44]' : 'text-[#5C5349]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-3 right-3 bottom-0 h-[3px] bg-[#F5BC38] rounded-t-full"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
