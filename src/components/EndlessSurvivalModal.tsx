import React from 'react';
import {
  Check,
  Flame,
  Infinity as InfinityIcon,
  Play,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { SKIN_BY_ID, SURVIVAL_MILESTONES } from '../game/constants';
import { getLocalLeaderboard } from '../game/leaderboard';
import type { SaveData } from '../game/types';
import { CoinIcon, GemIcon } from './GameIcons';
import { UI } from './uiTokens';

interface EndlessSurvivalModalProps {
  save: SaveData;
  onStartEndless: () => void;
  onClose: () => void;
}

export const EndlessSurvivalModal: React.FC<EndlessSurvivalModalProps> = ({
  save,
  onStartEndless,
  onClose,
}) => {
  const hi = save.language === 'hi';
  const bestScore = save.endlessBestScore ?? 0;
  const bestDistance = save.endlessBestDistance ?? 0;
  const bestTime = save.endlessBestTime ?? 0;
  const totalRuns = save.endlessTotalRuns ?? 0;
  const claimedSet = new Set(save.claimedSurvivalMilestones ?? []);
  const localRecords = getLocalLeaderboard(save, 'endless_survival', 5);

  return (
    <div
      className={UI.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'अनंत सर्वाइवल' : 'Endless Survival'}
      data-testid="endless-survival-modal"
    >
      <div className={`${UI.panel} max-w-2xl max-h-[92dvh]`}>
        {/* Minimalist Header */}
        <div className={UI.panelHeader}>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#38BDF8] font-medium">
              <InfinityIcon className="w-3.5 h-3.5" />
              <span>
                {hi
                  ? 'बढ़ती कठिनाई · मृत्यु पर रन समाप्त'
                  : 'Escalating Trap Gauntlet · Single Run'}
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-wide mt-0.5">
              {hi ? 'अनंत सर्वाइवल' : 'Endless Survival'}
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

        {/* Body */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-3.5">
          {/* Personal Best Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.07]">
              <div className="text-[11px] text-[#94A3B8]">
                {hi ? 'सर्वोच्च स्कोर' : 'Highest Score'}
              </div>
              <div
                data-testid="endless-best-score"
                className="font-display text-lg sm:text-xl font-bold text-[#38BDF8] tabular-nums mt-0.5"
              >
                {bestScore.toLocaleString()}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.07]">
              <div className="text-[11px] text-[#94A3B8]">
                {hi ? 'सर्वश्रेष्ठ दूरी' : 'Best Distance'}
              </div>
              <div
                data-testid="endless-best-distance"
                className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] tabular-nums mt-0.5"
              >
                {bestDistance}m
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.07]">
              <div className="text-[11px] text-[#94A3B8]">
                {hi ? 'सर्वश्रेष्ठ समय' : 'Best Time'}
              </div>
              <div className="font-display text-lg sm:text-xl font-bold text-[#A78BFA] tabular-nums mt-0.5">
                {bestTime.toFixed(1)}s
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.07]">
              <div className="text-[11px] text-[#94A3B8]">{hi ? 'कुल रन' : 'Total Runs'}</div>
              <div className="font-display text-lg sm:text-xl font-bold text-[#CBD5E1] tabular-nums mt-0.5">
                {totalRuns}
              </div>
            </div>
          </div>

          {/* Primary Launch Action */}
          <button
            type="button"
            data-testid="start-endless-survival-btn"
            onClick={onStartEndless}
            className={`${UI.btnPrimary} w-full`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span className="tracking-wide">{hi ? 'अनंत सर्वाइवल शुरू करें' : 'START ENDLESS SURVIVAL'}</span>
          </button>

          {/* Survival Milestones & Exclusive Skin */}
          <div className="rounded-xl bg-[#151726] border border-white/[0.07] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                <Flame className="w-4 h-4 text-[#A78BFA]" />
                <span>{hi ? 'सर्वाइवल मील के पत्थर' : 'Survival Milestones'}</span>
              </div>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">
                {claimedSet.size}/{SURVIVAL_MILESTONES.length} {hi ? 'पूर्ण' : 'Claimed'}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {SURVIVAL_MILESTONES.map((m) => {
                const currentVal = m.metric === 'distance' ? bestDistance : bestScore;
                const pct = Math.min(100, Math.round((currentVal / Math.max(1, m.target)) * 100));
                const done = claimedSet.has(m.id);
                const rewardSkin = m.unlocksSkinId ? SKIN_BY_ID[m.unlocksSkinId] : null;
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-[#12131F] border border-white/[0.06] flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        {done ? (
                          <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
                        )}
                        <span className="font-semibold text-[#F8FAFC]">
                          {hi ? m.hindiTitle : m.title}
                        </span>
                        <span className="text-[#94A3B8] tabular-nums">
                          {m.metric === 'distance'
                            ? `${Math.min(currentVal, m.target)}/${m.target}m`
                            : `${Math.min(currentVal, m.target).toLocaleString()}/${m.target.toLocaleString()}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 text-[11px] font-semibold tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[#CBD5E1]">
                          <CoinIcon />+{m.rewardCoins}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                          <GemIcon />+{m.rewardGems}
                        </span>
                        {rewardSkin && (
                          <span className="text-[#A78BFA]">
                            · {hi ? rewardSkin.hindiName : rewardSkin.name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-[#09090F] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#38BDF8] transition-all duration-300"
                        style={{ width: `${done ? 100 : pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Local Personal Records Leaderboard (Offline-First) */}
          <div
            data-testid="endless-local-leaderboard"
            className="rounded-xl bg-[#151726] border border-white/[0.07] p-4 flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                <Trophy className="w-4 h-4 text-[#38BDF8]" />
                <span>{hi ? 'स्थानीय व्यक्तिगत रिकॉर्ड' : 'Local Personal Records'}</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8]">
                <Shield className="w-3 h-3" />
                {hi ? 'ऑफ़लाइन डिवाइस · ऑनलाइन वैकल्पिक' : 'Offline on Device · Online Optional'}
              </span>
            </div>

            {localRecords.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">
                {hi
                  ? 'अपना पहला उच्च स्कोर सहेजने के लिए एक रन पूरा करें।'
                  : 'Complete your first Endless Survival run to record your personal best on this device.'}
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-white/[0.06]">
                {localRecords.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs tabular-nums"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 font-bold ${
                          idx === 0 ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-[#F8FAFC]">
                        {entry.score.toLocaleString()} {hi ? 'अंक' : 'pts'}
                      </span>
                      <span className="text-[#94A3B8]">
                        {entry.distanceM ?? 0}m · {(entry.survivalTimeSec ?? 0).toFixed(1)}s
                      </span>
                    </div>
                    <span className="text-[11px] text-[#64748B] shrink-0">
                      {entry.recordedAt.slice(0, 10)}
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
