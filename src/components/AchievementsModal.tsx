import React from 'react';
import { Award, Check, X } from 'lucide-react';
import { ACHIEVEMENTS } from '../game/constants';
import { getAchievementProgress } from '../game/storage';
import type { SaveData } from '../game/types';
import { CoinIcon, GemIcon } from './GameIcons';

interface AchievementsModalProps {
  save: SaveData;
  onClaimAchievement: (achievementId: string) => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  save,
  onClaimAchievement,
  onClose,
}) => {
  const hi = save.language === 'hi';
  const unlockedCount = save.unlockedAchievements.length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Achievements"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-[#1D313E]">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#F4B942] shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-wide">
                {hi ? 'उपलब्धियाँ और पुरस्कार' : 'Achievements & Rewards'}
              </h2>
              <p className="text-xs text-[#94A9B8] mt-0.5 tabular-nums">
                {hi
                  ? `${unlockedCount} / ${ACHIEVEMENTS.length} पूर्ण · सिक्के और शैडो रत्न प्राप्त करें`
                  : `${unlockedCount} of ${ACHIEVEMENTS.length} Unlocked · Claim Coins & Shadow Gems`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievements"
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Achievement Cards */}
        <div className="p-3.5 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const progress = Math.min(ach.target, getAchievementProgress(save, ach.id));
            const pct = Math.round((progress / Math.max(1, ach.target)) * 100);
            const unlocked = save.unlockedAchievements.includes(ach.id);
            const claimed = save.claimedAchievements.includes(ach.id);

            return (
              <div
                key={ach.id}
                className={`p-4 rounded-xl border flex flex-col justify-between ${
                  unlocked && !claimed
                    ? 'bg-[#162936] border-[#F4B942]'
                    : claimed
                      ? 'bg-[#0F2127] border-[#264D43]'
                      : 'bg-[#0C161E] border-[#1D303D]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                      {hi ? ach.hindiTitle : ach.title}
                    </h3>
                    <span className="text-xs font-bold tabular-nums text-[#9FB4C2]">
                      {progress}/{ach.target}
                    </span>
                  </div>
                  <p className="text-xs text-[#B6CAD6] mt-1">
                    {hi ? ach.hindiDescription : ach.description}
                  </p>

                  <div className="mt-3 w-full h-2 bg-[#081016] rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: claimed ? '#34D399' : unlocked ? '#F4B942' : '#38BDF8',
                      }}
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#1B2F3D] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                    <span className="flex items-center gap-1 text-[#FDE68A]">
                      <CoinIcon />+{ach.rewardCoins}
                    </span>
                    <span className="flex items-center gap-1 text-[#7DD3FC]">
                      <GemIcon className="w-4 h-4" />+{ach.rewardGems}
                    </span>
                  </div>

                  {claimed ? (
                    <span className="text-xs font-bold text-[#34D399] flex items-center gap-1">
                      <Check className="w-4 h-4" />
                      {hi ? 'प्राप्त' : 'Claimed'}
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onClaimAchievement(ach.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {hi ? 'इनाम लें' : 'Claim Reward'}
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#7A94A5]">
                      {hi ? 'प्रगति में' : 'In Progress'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
