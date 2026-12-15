import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Compass,
  Crown,
  Flame,
  Globe,
  Hammer,
  Infinity as InfinityIcon,
  Lock,
  Play,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { WORLDS } from '../game/constants';
import { getFeaturedDailyChallenge, getTodayDateKey } from '../game/daily';
import { ALL_LEVEL_META } from '../game/levels';
import {
  getCampaignProgressSummary,
  isNewGamePlusUnlocked,
  isSecretBossUnlocked,
} from '../game/storage';
import type { SaveData, WorldId } from '../game/types';
import { SECRET_BOSS_LEVEL } from '../game/v3data';
import { UI } from './uiTokens';

interface LevelSelectModalProps {
  save: SaveData;
  currentLevel: number;
  onSelectLevel: (levelNumber: number) => void;
  onToggleNgPlus?: () => void;
  onEnterOpenWorld: () => void;
  onOpenModes: () => void;
  onOpenDaily: () => void;
  onOpenEndless: () => void;
  onOpenOnlineHub: () => void;
  onOpenLevelEditor: () => void;
  onOpenCommunity: () => void;
  onClose: () => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  save,
  currentLevel,
  onSelectLevel,
  onToggleNgPlus,
  onEnterOpenWorld,
  onOpenModes,
  onOpenDaily,
  onOpenEndless,
  onOpenOnlineHub,
  onOpenLevelEditor,
  onOpenCommunity,
  onClose,
}) => {
  const summary = getCampaignProgressSummary(save, currentLevel);
  const initialWorldIdx = Math.min(
    4,
    Math.floor((Math.max(1, Math.min(50, summary.nextLevel)) - 1) / 10),
  );
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>(WORLDS[initialWorldIdx].id);
  const [section, setSection] = useState<'levels' | 'explore'>('levels');
  const hi = save.language === 'hi';

  const worldLevels = ALL_LEVEL_META.filter((m) => m.worldId === selectedWorldId);
  const selectedWorldSummary =
    summary.worlds.find((w) => w.world.id === selectedWorldId) ?? summary.worlds[0];
  const nextLevelMeta =
    ALL_LEVEL_META.find((m) => m.number === summary.nextLevel) ?? ALL_LEVEL_META[0];
  const secretBossReady = isSecretBossUnlocked(save);
  const ngPlusReady = isNewGamePlusUnlocked(save);
  const todayDaily = getFeaturedDailyChallenge(getTodayDateKey());
  const dailyClearedToday = save.completedDailyDates.includes(todayDaily.id);
  const endlessBestScore = save.endlessBestScore ?? 0;
  const endlessBestDistance = save.endlessBestDistance ?? 0;

  return (
    <div
      className={UI.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'लेवल चयन' : 'Level Selection'}
      data-testid="level-select-modal"
    >
      <div className={`${UI.panel} max-w-4xl max-h-[90vh]`}>
        {/* Minimal Header with Compact Mode Switcher */}
        <div className={UI.panelHeader}>
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <h2 className="font-display text-base sm:text-xl font-bold tracking-wide text-[#F8FAFC] shrink-0">
              {section === 'levels'
                ? hi
                  ? 'लेवल'
                  : 'Levels'
                : hi
                  ? 'मोड्स'
                  : 'Modes'}
            </h2>

            <div className={UI.tabTrack} role="tablist" aria-label="Play Mode">
              <button
                type="button"
                role="tab"
                aria-selected={section === 'levels'}
                onClick={() => setSection('levels')}
                className={section === 'levels' ? UI.tabActive : UI.tabIdle}
              >
                {hi ? 'अभियान' : 'Campaign'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={section === 'explore'}
                data-testid="play-tab-modes"
                onClick={() => setSection('explore')}
                className={section === 'explore' ? UI.tabActive : UI.tabIdle}
              >
                {hi ? 'मोड्स' : 'Modes'}
              </button>
            </div>

            {ngPlusReady && section === 'levels' && onToggleNgPlus && (
              <button
                type="button"
                data-testid="toggle-ng-plus-btn"
                onClick={onToggleNgPlus}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                  save.ngPlusActive
                    ? 'bg-[#7C3AED] text-white border-[#A78BFA]/60'
                    : 'bg-[#181A29] text-[#CBD5E1] border-white/[0.1] hover:border-[#7C3AED]/60'
                }`}
              >
                {save.ngPlusActive
                  ? `NG+${Math.max(1, save.ngPlusCycle ?? 1)}`
                  : hi
                    ? 'NG+ बंद'
                    : 'NG+ Off'}
              </button>
            )}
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
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4 sm:gap-5">
          {section === 'levels' ? (
            <>
              {/* Campaign Progression Summary */}
              <div
                data-testid="campaign-progress-summary"
                className="rounded-xl bg-[#151726] border border-white/[0.08] p-3.5 sm:p-4 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-semibold text-[#F8FAFC] tabular-nums">
                    {hi
                      ? `विश्व ${summary.currentWorld.index + 1} · ${summary.currentWorld.hindiName}`
                      : `World ${summary.currentWorld.index + 1} · ${summary.currentWorld.name}`}
                  </div>
                  <div className="text-[#CBD5E1] tabular-nums">
                    {summary.completedLevelsCount}/{summary.totalLevels}{' '}
                    {hi ? 'पूर्ण' : 'Cleared'} · {summary.totalStars}/{summary.maxStars}{' '}
                    {hi ? 'सितारे' : 'Stars'} · {summary.worldsCompletedCount}/5{' '}
                    {hi ? 'विश्व' : 'Worlds'}
                  </div>
                </div>

                {/* Progress Bar */}
                <div
                  className="h-1.5 w-full rounded-full bg-[#0C0D15] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={summary.percentComplete}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={hi ? 'अभियान प्रगति' : 'Campaign completion'}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#38BDF8] transition-all duration-300"
                    style={{ width: `${summary.percentComplete}%` }}
                  />
                </div>

                {/* Next Objective & Continue CTA */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#F8FAFC] truncate">
                      <span className="text-[#38BDF8] tabular-nums">
                        {hi ? `अगला · लेवल ${nextLevelMeta.number}` : `Up Next · Lv.${nextLevelMeta.number}`}
                      </span>{' '}
                      <span className="text-[#CBD5E1] font-medium">· {nextLevelMeta.title}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#94A3B8] mt-0.5">
                      <span className="truncate">
                        {hi ? nextLevelMeta.mechanicFocusHi : nextLevelMeta.mechanicFocus}
                      </span>
                      {nextLevelMeta.levelRole === 'special_challenge' && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#38BDF8] shrink-0">
                          <Flame className="w-3 h-3" />
                          {hi ? 'विशेष चुनौती' : 'Special Challenge'}
                        </span>
                      )}
                      {nextLevelMeta.levelRole === 'milestone_boss' && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#A78BFA] shrink-0">
                          <Crown className="w-3 h-3" />
                          {hi ? 'बॉस मील का पत्थर' : 'Boss Milestone'}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="continue-campaign-btn"
                    onClick={() => onSelectLevel(nextLevelMeta.number)}
                    className={UI.btnPrimarySm}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span className="tabular-nums">
                      {hi ? `लेवल ${nextLevelMeta.number} खेलें` : `Play Lv.${nextLevelMeta.number}`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Prominent Minimalist Mode Cards: DAILY CHALLENGE & ENDLESS SURVIVAL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="mode-card-daily"
                  onClick={() => {
                    onClose();
                    onOpenDaily();
                  }}
                  className="p-3.5 rounded-xl bg-[#181A29] hover:bg-[#1E2134] border border-[#7C3AED]/45 hover:border-[#7C3AED]/85 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#7C3AED]/18 text-[#A78BFA] flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-xs sm:text-sm font-bold tracking-wider text-[#F8FAFC]">
                        {hi ? 'दैनिक चुनौती' : 'DAILY CHALLENGE'}
                      </div>
                      <div className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                        {hi ? todayDaily.hindiTitle : todayDaily.title} ·{' '}
                        <span className={dailyClearedToday ? 'text-[#38BDF8]' : 'text-[#CBD5E1]'}>
                          {dailyClearedToday
                            ? hi
                              ? 'पूर्ण'
                              : 'Cleared'
                            : hi
                              ? 'तैयार'
                              : 'Active'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#38BDF8] shrink-0">
                    {hi ? 'खोलें' : 'Open'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="mode-card-endless"
                  onClick={() => {
                    onClose();
                    onOpenEndless();
                  }}
                  className="p-3.5 rounded-xl bg-[#181A29] hover:bg-[#1E2134] border border-[#38BDF8]/40 hover:border-[#38BDF8]/80 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center shrink-0">
                      <InfinityIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-xs sm:text-sm font-bold tracking-wider text-[#F8FAFC]">
                        {hi ? 'अनंत सर्वाइवल' : 'ENDLESS SURVIVAL'}
                      </div>
                      <div className="text-[11px] text-[#94A3B8] truncate mt-0.5 tabular-nums">
                        {endlessBestScore > 0
                          ? `${hi ? 'सर्वश्रेष्ठ' : 'Best'} ${endlessBestScore.toLocaleString()} · ${endlessBestDistance}m`
                          : hi
                            ? 'बढ़ते जालों से जीवित रहें'
                            : 'Survive escalating traps'}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#38BDF8] shrink-0">
                    {hi ? 'खोलें' : 'Open'}
                  </span>
                </button>
              </div>

              {/* 5 Separated World Selector Cards */}
              <div
                className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
                role="tablist"
                aria-label="Worlds"
              >
                {summary.worlds.map((ws) => {
                  const w = ws.world;
                  const active = w.id === selectedWorldId;

                  return (
                    <button
                      key={w.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`world-card-${w.id}`}
                      onClick={() => setSelectedWorldId(w.id)}
                      className={`group relative h-22 sm:h-24 rounded-xl overflow-hidden text-left transition-all duration-150 cursor-pointer border ${
                        active
                          ? 'border-[#7C3AED] ring-1 ring-[#7C3AED]/70'
                          : ws.isCurrent
                            ? 'border-[#38BDF8]/45 hover:border-[#38BDF8]/80'
                            : 'border-white/[0.08] hover:border-white/[0.2]'
                      }`}
                    >
                      <img
                        src={w.bgImage}
                        alt={w.name}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                          ws.unlocked ? 'opacity-65' : 'opacity-25 grayscale'
                        }`}
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: active
                            ? 'linear-gradient(180deg, rgba(18,19,31,0.2) 0%, rgba(18,19,31,0.93) 100%)'
                            : 'linear-gradient(180deg, rgba(9,9,15,0.32) 0%, rgba(9,9,15,0.93) 100%)',
                        }}
                      />
                      <div className="relative z-10 h-full p-2.5 flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-[#CBD5E1] tabular-nums">
                            {w.levelStart}–{w.levelEnd}
                          </span>
                          {!ws.unlocked ? (
                            <Lock className="w-3.5 h-3.5 text-[#94A3B8]" aria-label="Locked" />
                          ) : ws.completed ? (
                            <span
                              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#38BDF8] tabular-nums"
                              aria-label="World Complete"
                            >
                              <Check className="w-3.5 h-3.5" />
                              10/10
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#38BDF8] tabular-nums">
                              {ws.completedCount}/10
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-[#F8FAFC] truncate">
                            {hi ? w.hindiName : w.name}
                          </div>
                          <div className="text-[10px] text-[#94A3B8] truncate">
                            {w.realmName ?? ''}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected World Banner & Mastery Reward */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm font-semibold text-[#F8FAFC]">
                    <span className="shrink-0">
                      {hi
                        ? `${selectedWorldSummary.world.hindiName}`
                        : selectedWorldSummary.world.name}
                    </span>
                    <span className="text-xs font-normal text-[#94A3B8]">
                      · {hi ? selectedWorldSummary.world.hindiSubtitle : selectedWorldSummary.world.subtitle}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#CBD5E1] tabular-nums">
                  <Trophy
                    className={`w-3.5 h-3.5 ${
                      selectedWorldSummary.rewardClaimed ? 'text-[#38BDF8]' : 'text-[#A78BFA]'
                    }`}
                  />
                  <span>
                    {selectedWorldSummary.rewardClaimed
                      ? hi
                        ? `पूर्ण पुरस्कार प्राप्त (${selectedWorldSummary.world.worldRelic})`
                        : `Mastery Claimed · ${selectedWorldSummary.world.worldRelic}`
                      : hi
                        ? `विश्व पुरस्कार: +${selectedWorldSummary.world.worldRewardCoins} सिक्के · +${selectedWorldSummary.world.worldRewardGems} रत्न`
                        : `World Clear: +${selectedWorldSummary.world.worldRewardCoins} Coins · +${selectedWorldSummary.world.worldRewardGems} Gems · ${selectedWorldSummary.world.worldRelic}`}
                  </span>
                </div>
              </div>

              {/* 10 Numbered Level Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
                {worldLevels.map((lvl) => {
                  const isUnlocked = lvl.number <= save.unlockedLevel;
                  const progress = save.completedLevels[lvl.number];
                  const isCurrent = lvl.number === summary.nextLevel && !progress;
                  const stars = progress?.stars ?? 0;
                  const isChallenge = lvl.levelRole === 'special_challenge';
                  const isMilestoneBoss = lvl.levelRole === 'milestone_boss';

                  return (
                    <button
                      key={lvl.number}
                      type="button"
                      disabled={!isUnlocked}
                      aria-disabled={!isUnlocked}
                      data-testid={`level-card-${lvl.number}`}
                      onClick={() => {
                        if (!isUnlocked) return;
                        onSelectLevel(lvl.number);
                      }}
                      title={`${lvl.number}. ${lvl.title} — ${hi ? lvl.mechanicFocusHi : lvl.mechanicFocus}`}
                      className={`relative flex flex-col justify-between p-3 rounded-xl border min-h-[118px] text-left transition-all duration-150 ${
                        isUnlocked
                          ? isCurrent
                            ? 'bg-[#1D1C31] border-[#7C3AED] hover:bg-[#24223D] cursor-pointer'
                            : 'bg-[#181A29] border-white/[0.08] hover:border-[#38BDF8]/55 hover:bg-[#1E2134] cursor-pointer'
                          : 'bg-[#11121C] border-white/[0.04] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      {/* Top Status Row: Role Marker + Completion / Lock / Next */}
                      <div className="w-full flex items-center justify-between gap-1 min-h-[20px]">
                        {isMilestoneBoss ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#A78BFA]">
                            <Crown className="w-3.5 h-3.5" aria-label="Major Milestone" />
                            <span>{hi ? 'बॉस' : 'Boss'}</span>
                          </span>
                        ) : isChallenge ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#38BDF8]">
                            <Flame className="w-3.5 h-3.5" aria-label="Special Challenge" />
                            <span>{hi ? 'चुनौती' : 'Challenge'}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-[#64748B] tabular-nums">
                            {hi ? `चरण ${lvl.stageInWorld}` : `Stage ${lvl.stageInWorld}`}
                          </span>
                        )}

                        {progress ? (
                          <span
                            className="w-5 h-5 rounded-full bg-[#38BDF8]/18 text-[#38BDF8] flex items-center justify-center shrink-0"
                            aria-label="Completed"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : !isUnlocked ? (
                          <Lock className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-label="Locked" />
                        ) : isCurrent ? (
                          <span className="text-[10px] font-semibold text-[#C4B5FD]">
                            {hi ? 'वर्तमान' : 'Next'}
                          </span>
                        ) : null}
                      </div>

                      {/* Bold Level Number & Title */}
                      <div className="w-full text-center my-1">
                        <div className="font-display text-2xl sm:text-[26px] font-bold text-[#F8FAFC] tabular-nums leading-none">
                          {lvl.number}
                        </div>
                        <div className="text-[11px] font-medium text-[#CBD5E1] truncate mt-1">
                          {lvl.title}
                        </div>
                      </div>

                      {/* 3-Star Rating & Best Time */}
                      <div className="w-full flex items-center justify-between gap-1 pt-0.5">
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={progress ? `${stars} of 3 stars` : undefined}
                        >
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= stars
                                  ? 'text-[#38BDF8] fill-[#38BDF8]'
                                  : 'text-[#334155]'
                              }`}
                            />
                          ))}
                        </div>
                        {progress && (
                          <span className="text-[10px] font-medium text-[#94A3B8] tabular-nums">
                            {progress.bestTime.toFixed(1)}s
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Secret Final Boss Compact Card (only actionable when unlocked) */}
              {secretBossReady && (
                <button
                  type="button"
                  onClick={() => onSelectLevel(SECRET_BOSS_LEVEL)}
                  className="w-full p-4 rounded-xl bg-[#1C1730] hover:bg-[#231D3B] border border-[#7C3AED]/60 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Crown className="w-5 h-5 text-[#A78BFA]" />
                    <span className="font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                      {hi ? `लेवल ${SECRET_BOSS_LEVEL} · गुप्त बॉस` : `Level ${SECRET_BOSS_LEVEL} · Secret Boss`}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#38BDF8]">
                    {hi ? 'खेलें' : 'Play'}
                  </span>
                </button>
              )}
            </>
          ) : (
            /* Clean Mode Cards featuring Daily Challenge, Endless Survival, Open World, Online, Modes, Creator & Community */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <button
                type="button"
                data-testid="modes-tab-daily-card"
                onClick={() => {
                  onClose();
                  onOpenDaily();
                }}
                className="p-5 rounded-xl bg-[#1D1C31] hover:bg-[#25233E] border border-[#7C3AED]/60 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#7C3AED]/20 text-[#A78BFA] flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-base font-bold tracking-wide text-[#F8FAFC]">
                    {hi ? 'दैनिक चुनौती' : 'DAILY CHALLENGE'}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1 truncate">
                    {hi ? todayDaily.hindiTitle : todayDaily.title} ·{' '}
                    {dailyClearedToday ? (hi ? 'पूर्ण' : 'Cleared') : `${todayDaily.maxTimeSec ?? 60}s`}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="modes-tab-endless-card"
                onClick={() => {
                  onClose();
                  onOpenEndless();
                }}
                className="p-5 rounded-xl bg-[#181D2E] hover:bg-[#1E253B] border border-[#38BDF8]/50 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#38BDF8]/18 text-[#38BDF8] flex items-center justify-center">
                  <InfinityIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-base font-bold tracking-wide text-[#F8FAFC]">
                    {hi ? 'अनंत सर्वाइवल' : 'ENDLESS SURVIVAL'}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                    {endlessBestScore > 0
                      ? `${hi ? 'सर्वोच्च' : 'High Score'} ${endlessBestScore.toLocaleString()} · ${endlessBestDistance}m`
                      : hi
                        ? 'अनंत जाल चुनौती'
                        : 'Endless Trap Gauntlet'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="enter-open-world-btn"
                onClick={onEnterOpenWorld}
                className="p-5 rounded-xl bg-[#181A29] hover:bg-[#1F2235] border border-white/[0.08] hover:border-[#7C3AED]/50 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#7C3AED]/18 text-[#A78BFA] flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-base font-bold text-[#F8FAFC]">
                    {hi ? 'ओपन वर्ल्ड' : 'Open World'}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1">
                    {hi ? '5 क्षेत्र · 10 तहखाने' : '5 Regions · 10 Dungeons'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="open-online-hub-btn"
                onClick={() => {
                  onClose();
                  onOpenOnlineHub();
                }}
                className="p-5 rounded-xl bg-[#181A29] hover:bg-[#1F2235] border border-white/[0.08] hover:border-[#38BDF8]/50 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-base font-bold text-[#F8FAFC]">
                    {hi ? 'ऑनलाइन व PvP' : 'Online & PvP'}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1">
                    {hi ? 'को-ऑप · अखाड़ा · मित्र' : 'Co-op · Arena · Friends'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="open-modes-btn"
                onClick={() => {
                  onClose();
                  onOpenModes();
                }}
                className="p-5 rounded-xl bg-[#181A29] hover:bg-[#1F2235] border border-white/[0.08] hover:border-[#7C3AED]/50 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#7C3AED]/15 text-[#C4B5FD] flex items-center justify-center">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-base font-bold text-[#F8FAFC]">
                    {hi ? 'चुनौती मोड्स' : 'Challenge Modes'}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1">
                    {hi ? 'बॉस ट्रायल · विशेष · सर्वाइवल' : 'Boss Trials · Special · Arena'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="open-level-editor-btn"
                onClick={() => {
                  onClose();
                  onOpenLevelEditor();
                }}
                className="p-5 rounded-xl bg-[#181A29] hover:bg-[#1F2235] border border-white/[0.08] hover:border-[#7C3AED]/50 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#7C3AED]/15 text-[#A78BFA] flex items-center justify-center">
                  <Hammer className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-base font-bold text-[#F8FAFC]">
                    {hi ? 'लेवल क्रिएटर' : 'Level Creator'}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1">
                    {hi ? 'अपने लेवल बनाएँ' : 'Build & Publish'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                data-testid="open-community-btn"
                onClick={() => {
                  onClose();
                  onOpenCommunity();
                }}
                className="p-5 rounded-xl bg-[#181A29] hover:bg-[#1F2235] border border-white/[0.08] hover:border-[#38BDF8]/50 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
                  <Star className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-base font-bold text-[#F8FAFC]">
                    {hi ? 'कम्युनिटी लेवल्स' : 'Community'}
                  </div>
                  <div className="text-xs text-[#94A3B8] mt-1">
                    {hi ? 'खिलाड़ियों के लेवल' : 'Player Creations'}
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
