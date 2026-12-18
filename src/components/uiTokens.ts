/**
 * Shared minimalist dark-fantasy UI design tokens for SHADOW TRAP.
 * Palette: Obsidian surfaces (#09090F / #131420 / #1A1C2B),
 * subtle royal purple (#7C3AED) & electric-blue (#38BDF8) accents, crisp white text.
 */

export const UI = {
  backdrop: 'fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#06060B]/84',
  panel:
    'w-full flex flex-col bg-[#12131F] border border-white/[0.08] rounded-2xl shadow-[0_20px_52px_rgba(0,0,0,0.68)] overflow-hidden text-[#F8FAFC]',
  panelHeader:
    'flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 border-b border-white/[0.07] bg-[#151624]',
  card:
    'bg-[#181A29] border border-white/[0.07] rounded-xl transition-colors duration-150',
  cardActive:
    'bg-[#1D1C31] border border-[#7C3AED]/65 rounded-xl transition-colors duration-150',

  // Compact Button System
  btnPrimary:
    'h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-[#7C3AED] hover:bg-[#8B5CF6] active:scale-[0.98] text-white font-semibold text-xs sm:text-sm tracking-wide shadow-[0_4px_14px_rgba(124,58,237,0.22)] transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]',
  btnPrimarySm:
    'h-9 px-3.5 rounded-lg bg-[#7C3AED] hover:bg-[#8B5CF6] active:scale-[0.98] text-white font-semibold text-xs tracking-wide transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
  btnSecondary:
    'h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-[#1A1C2B] hover:bg-[#23263A] active:scale-[0.98] border border-white/[0.09] text-[#F8FAFC] font-semibold text-xs sm:text-sm tracking-wide transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]',
  btnSecondarySm:
    'h-9 px-3 rounded-lg bg-[#1A1C2B] hover:bg-[#23263A] active:scale-[0.98] border border-white/[0.08] text-[#E2E8F0] font-semibold text-xs tracking-wide transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
  btnAccentBlueSm:
    'h-9 px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] active:scale-[0.98] text-white font-semibold text-xs tracking-wide transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
  btnDisabledSm:
    'h-9 px-3.5 rounded-lg bg-[#151724] border border-white/[0.05] text-[#64748B] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-not-allowed whitespace-nowrap shrink-0',
  btnIcon:
    'w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#141522]/85 hover:bg-[#1F2134] active:scale-[0.96] border border-white/[0.09] text-[#E2E8F0] hover:text-white flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]',
  tabTrack: 'flex items-center gap-1 p-1 rounded-xl bg-[#0D0E17] border border-white/[0.06]',
  tabActive:
    'px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5',
  tabIdle:
    'px-3 py-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.04] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5',
} as const;
