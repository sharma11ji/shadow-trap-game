import React from 'react';
import {
  Calendar,
  Compass,
  Globe,
  Hammer,
  Infinity as InfinityIcon,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { UI } from './uiTokens';

interface ModesDrawerProps {
  language: 'en' | 'hi';
  dailyClearedToday?: boolean;
  endlessBestScore?: number;
  onEnterOpenWorld: () => void;
  onOpenDaily: () => void;
  onOpenEndless: () => void;
  onOpenTrials: () => void;
  onOpenOnlineHub: () => void;
  onOpenLevelEditor: () => void;
  onOpenCommunity: () => void;
  onClose: () => void;
}

export const ModesDrawer: React.FC<ModesDrawerProps> = ({
  language,
  dailyClearedToday = false,
  endlessBestScore = 0,
  onEnterOpenWorld,
  onOpenDaily,
  onOpenEndless,
  onOpenTrials,
  onOpenOnlineHub,
  onOpenLevelEditor,
  onOpenCommunity,
  onClose,
}) => {
  const hi = language === 'hi';

  const modes: Array<{
    id: string;
    testId: string;
    label: string;
    meta: string;
    icon: React.ReactNode;
    accent: string;
    onClick: () => void;
  }> = [
    {
      id: 'open_world',
      testId: 'drawer-open-world',
      label: hi ? 'ओपन वर्ल्ड' : 'Open World',
      meta: hi ? '5 क्षेत्र · कालकोठरी' : '5 Regions · Dungeons',
      icon: <Compass className="w-4 h-4 text-[#A78BFA]" />,
      accent: 'hover:border-[#A78BFA]/55',
      onClick: onEnterOpenWorld,
    },
    {
      id: 'daily',
      testId: 'drawer-daily',
      label: hi ? 'दैनिक चुनौती' : 'Daily Run',
      meta: dailyClearedToday ? (hi ? 'आज पूर्ण' : 'Cleared') : hi ? 'आज सक्रिय' : 'Active Today',
      icon: <Calendar className="w-4 h-4 text-[#FBBF24]" />,
      accent: 'hover:border-[#FBBF24]/55',
      onClick: onOpenDaily,
    },
    {
      id: 'endless',
      testId: 'drawer-endless',
      label: hi ? 'अंतहीन' : 'Endless',
      meta: endlessBestScore > 0 ? `${endlessBestScore.toLocaleString()} pts` : hi ? 'उच्च स्कोर' : 'Best Score',
      icon: <InfinityIcon className="w-4 h-4 text-[#38BDF8]" />,
      accent: 'hover:border-[#38BDF8]/55',
      onClick: onOpenEndless,
    },
    {
      id: 'trials',
      testId: 'drawer-trials',
      label: hi ? 'ट्रायल्स व बॉस' : 'Trials & Boss',
      meta: hi ? 'सर्वाइवल · टाइम अटैक' : 'Survival · Time Attack',
      icon: <Swords className="w-4 h-4 text-[#FB7185]" />,
      accent: 'hover:border-[#FB7185]/55',
      onClick: onOpenTrials,
    },
    {
      id: 'online',
      testId: 'drawer-online',
      label: hi ? 'ऑनलाइन' : 'Online',
      meta: hi ? 'PvP · को-ऑप · दोस्त' : 'PvP · Co-op · Friends',
      icon: <Globe className="w-4 h-4 text-[#34D399]" />,
      accent: 'hover:border-[#34D399]/55',
      onClick: onOpenOnlineHub,
    },
    {
      id: 'community',
      testId: 'drawer-community',
      label: hi ? 'कम्युनिटी' : 'Community',
      meta: hi ? 'प्लेयर लेवल' : 'Player Levels',
      icon: <Trophy className="w-4 h-4 text-[#F472B6]" />,
      accent: 'hover:border-[#F472B6]/55',
      onClick: onOpenCommunity,
    },
    {
      id: 'editor',
      testId: 'drawer-editor',
      label: hi ? 'एडिटर' : 'Level Editor',
      meta: hi ? 'अपना लेवल बनाएँ' : 'Build & Share',
      icon: <Hammer className="w-4 h-4 text-[#94A3B8]" />,
      accent: 'hover:border-white/30',
      onClick: onOpenLevelEditor,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-[#06060B]/75 backdrop-blur-[2px] safe-area-inset"
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'गेम मोड्स' : 'Game Modes'}
      data-testid="modes-drawer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#0F101A]/96 border border-white/[0.1] rounded-t-2xl sm:rounded-2xl shadow-[0_18px_48px_rgba(0,0,0,0.75)] overflow-hidden max-h-[86dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08]">
          <h2 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#F8FAFC] uppercase">
            {hi ? 'मोड्स' : 'Modes'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={hi ? 'बंद करें' : 'Close'}
            className={UI.btnIcon}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              data-testid={m.testId}
              onClick={m.onClick}
              className={`group flex flex-col items-start gap-1 p-3 rounded-xl bg-[#161826] border border-white/[0.07] ${m.accent} active:scale-[0.97] transition-all cursor-pointer text-left`}
            >
              <div className="flex items-center gap-2 w-full">
                {m.icon}
                <span className="font-display text-xs sm:text-[13px] font-bold text-[#F8FAFC] truncate">
                  {m.label}
                </span>
              </div>
              <span className="text-[11px] text-[#94A3B8] leading-tight truncate w-full">
                {m.meta}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
