import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Flame,
  Heart,
  Play,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { SKIN_BY_ID } from '../game/constants';
import {
  formatCountdownMs,
  getFeaturedDailyChallenge,
  getMsUntilNextDailyReset,
  getTodayDateKey,
} from '../game/daily';
import { getLocalLeaderboard } from '../game/leaderboard';
import type { DailyChallengeDef, SaveData } from '../game/types';
import { CoinIcon, GemIcon } from './GameIcons';
import { UI } from './uiTokens';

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
  const [dateKey, setDateKey] = useState<string>(() => getTodayDateKey());
  const [countdownMs, setCountdownMs] = useState<number>(() => getMsUntilNextDailyReset());

  // Live 1-second countdown with automatic midnight challenge rollover
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const nextKey = getTodayDateKey(now);
      setDateKey((prev) => (prev === nextKey ? prev : nextKey));
      setCountdownMs(getMsUntilNextDailyReset(now));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const challenge = getFeaturedDailyChallenge(dateKey);
  const completed = save.completedDailyDates.includes(challenge.id);
  const bestTime =
    save.dailyBestTimes?.[challenge.id] ?? save.dailyBestTimes?.[dateKey] ?? null;
  const localRecords = getLocalLeaderboard(save, 'daily_challenge', 5);

  const difficultyMeta =
    challenge.difficulty === 'extreme'
      ? { label: hi ? 'अत्यंत कठिन' : 'Extreme', color: 'text-[#FB7185]' }
      : challenge.difficulty === 'hard'
        ? { label: hi ? 'कठिन' : 'Hard', color: 'text-[#A78BFA]' }
        : { label: hi ? 'मानक' : 'Standard', color: 'text-[#38BDF8]' };

  const chronoSkin = SKIN_BY_ID.chrono_stalker;
  const chronoOwned = save.ownedSkins.includes('chrono_stalker');
  const dailyCount = save.completedDailyDates.length;
  const chronoProgress = Math.min(3, dailyCount);

  return (
    <div
      className={UI.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'दैनिक चुनौती' : 'Daily Challenge'}
      data-testid="daily-challenge-modal"
    >
      <div className={`${UI.panel} max-w-2xl max-h-[92dvh]`}>
        {/* Minimalist Header */}
        <div className={UI.panelHeader}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94A3B8] tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[#38BDF8] font-medium">
                <Calendar className="w-3.5 h-3.5" />
                {dateKey}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#CBD5E1]">
                <Flame className="w-3.5 h-3.5 text-[#A78BFA]" />
                {hi ? `स्ट्रीक ${save.dailyStreak}` : `Streak ${save.dailyStreak}`}
              </span>
              <span aria-hidden="true">·</span>
              <span
                data-testid="daily-countdown"
                className="inline-flex items-center gap-1 text-[#CBD5E1]"
              >
                <Clock className="w-3.5 h-3.5 text-[#94A3B8]" />
                {hi ? 'अगली चुनौती:' : 'Next in'} {formatCountdownMs(countdownMs)}
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-wide mt-1">
              {hi ? 'दैनिक चुनौती' : 'Daily Challenge'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={hi ? 'बंद करें' : 'Close'}
            className={UI.btnIcon}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4">
          {/* Today's Featured Daily Challenge Card */}
          <div
            data-testid="featured-daily-card"
            className="rounded-xl bg-[#181A29] border border-[#7C3AED]/45 p-4 sm:p-5 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className={difficultyMeta.color}>{difficultyMeta.label}</span>
                  <span className="text-[#475569]" aria-hidden="true">
                    ·
                  </span>
                  <span
                    data-testid="daily-status-label"
                    className={completed ? 'text-[#38BDF8]' : 'text-[#94A3B8]'}
                  >
                    {completed
                      ? hi
                        ? 'आज पूर्ण'
                        : 'Completed Today'
                      : hi
                        ? 'उपलब्ध'
                        : 'Active Today'}
                  </span>
                </div>
                <h3
                  data-testid="daily-challenge-title"
                  className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] mt-1"
                >
                  {hi ? challenge.hindiTitle : challenge.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#94A3B8] mt-1 leading-relaxed">
                  {hi ? challenge.hindiDescription : challenge.description}
                </p>
              </div>

              {completed && (
                <div
                  className="w-9 h-9 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center shrink-0"
                  aria-label="Completed"
                >
                  <Check className="w-5 h-5" />
                </div>
              )}
            </div>

            {/* Inline Trap Combination Preview (Zero Pills) */}
            {challenge.trapCombo && challenge.trapCombo.length > 0 && (
              <div className="text-xs text-[#CBD5E1] border-t border-white/[0.06] pt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[#94A3B8] font-medium">
                  {hi ? 'जाल संयोजन:' : 'Trap Sequence:'}
                </span>
                <span>{(hi ? challenge.trapComboHi ?? challenge.trapCombo : challenge.trapCombo).join(' · ')}</span>
              </div>
            )}

            {/* Key Rules, Best Time & Rewards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-[#12131F] border border-white/[0.06]">
                <div className="text-[11px] text-[#94A3B8]">{hi ? 'नियम' : 'Rules'}</div>
                <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-[#F8FAFC] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                    {challenge.maxTimeSec ?? 60}s
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-[#F43F5E]" />
                    {challenge.maxLives === 1
                      ? hi
                        ? '1 जीवन'
                        : '1 Life'
                      : `${challenge.maxLives ?? 3} ${hi ? 'जीवन' : 'Lives'}`}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#12131F] border border-white/[0.06]">
                <div className="text-[11px] text-[#94A3B8]">
                  {hi ? 'सर्वश्रेष्ठ समय' : 'Best Time'}
                </div>
                <div className="mt-1 text-sm font-bold text-[#F8FAFC] tabular-nums">
                  {bestTime !== null ? `${bestTime.toFixed(2)}s` : '--'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#12131F] border border-white/[0.06]">
                <div className="text-[11px] text-[#94A3B8]">
                  {hi ? 'दैनिक इनाम' : 'Daily Reward'}
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#F8FAFC]">
                    <CoinIcon />+{challenge.rewardCoins}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                    <GemIcon />+{challenge.rewardGems ?? 3}
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Launch CTA */}
            <button
              type="button"
              data-testid="play-daily-challenge-btn"
              onClick={() => onPlayChallenge(challenge)}
              className={`${UI.btnPrimary} w-full`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {completed
                  ? hi
                    ? 'तेज़ समय के लिए फिर खेलें'
                    : 'REPLAY FOR BEST TIME'
                  : hi
                    ? 'दैनिक चुनौती खेलें'
                    : 'PLAY DAILY CHALLENGE'}
              </span>
            </button>
          </div>

          {/* Exclusive Daily Skin Progress */}
          <div className="rounded-xl bg-[#151726] border border-white/[0.07] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#7C3AED]/15 text-[#A78BFA] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold text-[#F8FAFC] truncate">
                  {hi ? chronoSkin.hindiName : chronoSkin.name}
                </div>
                <div className="text-xs text-[#94A3B8] truncate">
                  {chronoOwned
                    ? hi
                      ? 'अनलॉक · शॉप में उपलब्ध'
                      : 'Unlocked · Equip in Shop'
                    : hi
                      ? '3 दैनिक चुनौतियाँ पूरी करें'
                      : 'Complete 3 Daily Challenges to unlock'}
                </div>
              </div>
            </div>
            <div className="text-xs font-semibold tabular-nums shrink-0 text-[#38BDF8]">
              {chronoOwned ? (hi ? 'अनलॉक' : 'Owned') : `${chronoProgress}/3`}
            </div>
          </div>

          {/* Local Personal Records (Offline-First, Transparent Source Labeling) */}
          <div className="rounded-xl bg-[#151726] border border-white/[0.07] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                <Trophy className="w-4 h-4 text-[#38BDF8]" />
                <span>{hi ? 'स्थानीय व्यक्तिगत रिकॉर्ड' : 'Local Personal Records'}</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8]">
                <Shield className="w-3 h-3" />
                {hi ? 'ऑफ़लाइन डिवाइस पर सहेजा गया' : 'Stored Offline on Device'}
              </span>
            </div>

            {localRecords.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">
                {hi
                  ? 'अपना पहला सर्वश्रेष्ठ समय दर्ज करने के लिए आज की दैनिक चुनौती पूरी करें।'
                  : 'Complete today’s Daily Challenge to record your fastest time on this device.'}
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-white/[0.06]">
                {localRecords.map((rec, idx) => (
                  <div
                    key={rec.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs tabular-nums"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 text-[#94A3B8] font-semibold">#{idx + 1}</span>
                      <span className="text-[#F8FAFC] font-medium truncate">
                        {rec.challengeTitle ?? 'Daily Challenge'}
                      </span>
                      {rec.dateKey && (
                        <span className="text-[#64748B] shrink-0">{rec.dateKey}</span>
                      )}
                    </div>
                    <span className="font-bold text-[#38BDF8] shrink-0">
                      {rec.clearTimeSec !== undefined ? `${rec.clearTimeSec.toFixed(2)}s` : `${rec.score}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
