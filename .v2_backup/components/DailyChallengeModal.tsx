import React from 'react';
import { Calendar, Check, Crown, Flame, Play, Shield, Timer, X } from 'lucide-react';
import { getDailyChallengesForDate, getTodayDateKey } from '../game/daily';
import type { DailyChallengeDef, SaveData } from '../game/types';
import { CoinIcon } from './GameIcons';

interface DailyChallengeModalProps {
  save: SaveData;
  onPlayChallenge: (challenge: DailyChallengeDef) => void;
  onClose: () => void;
}

export const DailyChallengeModal: React.FC<DailyChallengeModalProps> = ({
  save,
  onPlayChallenge,
  onClose,
}) => {
  const hi = save.language === 'hi';
  const todayKey = getTodayDateKey();
  const challenges = getDailyChallengesForDate(todayKey, save.unlockedLevel);

  const getModifierIcon = (mod: DailyChallengeDef['modifier']) => {
    if (mod === 'swift_shadow') return <Timer className="w-4 h-4 text-[#FB7185]" />;
    if (mod === 'boss_slayer') return <Crown className="w-4 h-4 text-[#FACC15]" />;
    if (mod === 'no_hit_trial') return <Shield className="w-4 h-4 text-[#38BDF8]" />;
    return <Flame className="w-4 h-4 text-[#F59E0B]" />;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Challenges"
    >
      <div className="w-full max-w-2xl bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1D313E]">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#F4B942] font-semibold">
              <Calendar className="w-3.5 h-3.5" />
              <span>{todayKey}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {hi ? `स्ट्रीक: ${save.dailyStreak}` : `Streak: ${save.dailyStreak}`}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-wide mt-0.5">
              {hi ? 'दैनिक चुनौतियाँ (Daily Challenges)' : 'Daily Shadow Trials'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily challenges"
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-3.5">
          {challenges.map((ch) => {
            const done = save.completedDailyDates.includes(ch.id);
            return (
              <div
                key={ch.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  done
                    ? 'bg-[#102624] border-[#2C5B4D]'
                    : 'bg-[#101F29] border-[#243B4A]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {getModifierIcon(ch.modifier)}
                    <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                      {hi ? ch.hindiTitle : ch.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#9FB4C2] mt-1 leading-relaxed">
                    {hi ? ch.hindiDescription : ch.description}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#FDE68A] tabular-nums">
                    <CoinIcon />
                    <span>
                      +{ch.rewardCoins} {hi ? 'बोनस सिक्के' : 'Bonus Coins'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onPlayChallenge(ch)}
                  className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                    done
                      ? 'bg-[#1F3F36] hover:bg-[#274F44] text-[#6EE7B7]'
                      : 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117]'
                  }`}
                >
                  {done ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{hi ? 'पूर्ण · फिर खेलें' : 'Cleared · Replay'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{hi ? 'चुनौती खेलें' : 'Play Trial'}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
