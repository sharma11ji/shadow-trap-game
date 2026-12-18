import React from 'react';
import {
  Backpack,
  Home,
  LogOut,
  Map as MapIcon,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { SKIN_BY_ID } from '../game/constants';
import type { GamePhase, Language, RunSnapshot } from '../game/types';
import { UI } from './uiTokens';

interface GameModalsProps {
  phase: GamePhase;
  levelNumber: number;
  worldName: string;
  runSnapshot: RunSnapshot | null;
  language: Language;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  phase,
  levelNumber,
  worldName,
  runSnapshot,
  language,
  onResume,
  onRestart,
  onNextLevel,
  onOpenSettings,
  onReturnTitle,
}) => {
  const hi = language === 'hi';

  /* COMPACT CENTERED PAUSE MENU (Section 5: RESUME, RESTART, SETTINGS, MAIN MENU) */
  if (phase === 'paused') {
    return (
      <div
        className={UI.backdrop}
        role="dialog"
        aria-modal="true"
        aria-label={hi ? 'पॉज़' : 'Paused'}
        data-testid="pause-modal"
      >
        <div className={`${UI.panel} max-w-xs max-h-[92dvh] overflow-y-auto p-4 sm:p-5`}>
          <div className="text-center mb-4">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#F8FAFC]">
              {hi ? 'पॉज़' : 'PAUSED'}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
              {worldName} · {hi ? `लेवल ${levelNumber}` : `Level ${levelNumber}`}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              data-testid="pause-resume-btn"
              onClick={onResume}
              className={`${UI.btnPrimary} w-full`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{hi ? 'जारी रखें' : 'RESUME'}</span>
            </button>

            <button
              type="button"
              data-testid="pause-restart-btn"
              onClick={onRestart}
              className={`${UI.btnSecondary} w-full`}
            >
              <RotateCcw className="w-4 h-4 text-[#38BDF8]" />
              <span>{hi ? 'पुनः आरंभ' : 'RESTART'}</span>
            </button>

            <button
              type="button"
              data-testid="pause-settings-btn"
              onClick={onOpenSettings}
              className={`${UI.btnSecondary} w-full`}
            >
              <Settings className="w-4 h-4 text-[#94A3B8]" />
              <span>{hi ? 'सेटिंग्स' : 'SETTINGS'}</span>
            </button>

            <button
              type="button"
              data-testid="pause-menu-btn"
              onClick={onReturnTitle}
              className={`${UI.btnSecondary} w-full text-[#CBD5E1]`}
            >
              <Home className="w-4 h-4 text-[#94A3B8]" />
              <span>{hi ? 'मुख्य मेनू' : 'MAIN MENU'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* CLEAN MINIMAL VICTORY MODAL */
  if (phase === 'victory' && runSnapshot) {
    const stars = runSnapshot.stars || 1;
    const worldReward = runSnapshot.worldCompletedReward;
    const isDailyRun = Boolean(runSnapshot.dailyChallengeId);
    const unlockedSkins = runSnapshot.newlyUnlockedSkins ?? [];
    const showRecordBanner = Boolean(runSnapshot.isNewPersonalRecord);
    return (
      <div
        className={UI.backdrop}
        role="dialog"
        aria-modal="true"
        aria-label={hi ? 'जीत' : 'Victory'}
        data-testid="victory-modal"
      >
        <div className={`${UI.panel} max-w-sm max-h-[92dvh] overflow-y-auto p-4 sm:p-5`}>
          <div className="text-center">
            <div className="text-xs font-medium text-[#38BDF8] tabular-nums">
              {isDailyRun
                ? hi
                  ? 'दैनिक चुनौती'
                  : 'Daily Challenge'
                : `${runSnapshot.worldName} · ${hi ? `लेवल ${runSnapshot.levelNumber}` : `Level ${runSnapshot.levelNumber}`}`}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] mt-0.5">
              {isDailyRun
                ? hi
                  ? 'चुनौती पूर्ण'
                  : 'Challenge Complete'
                : runSnapshot.isGrandVictory
                  ? hi
                    ? 'गेम पूर्ण'
                    : 'Victory'
                  : hi
                    ? 'लेवल पूर्ण'
                    : 'Level Complete'}
            </h2>

            {showRecordBanner && (
              <div
                data-testid="personal-record-banner"
                className="mt-2.5 px-3 py-1.5 rounded-xl bg-[#1D1C31] border border-[#38BDF8]/45 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#38BDF8]"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{hi ? 'नया व्यक्तिगत रिकॉर्ड' : 'New Personal Record'}</span>
              </div>
            )}

            <div className="flex items-center justify-center gap-2 mt-3" aria-label={`${stars} of 3 stars`}>
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`w-6 h-6 ${
                    idx <= stars ? 'text-[#38BDF8] fill-[#38BDF8]' : 'text-[#282B40]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[#181A29] border border-white/[0.06]">
              <div className="text-[11px] text-[#94A3B8]">{hi ? 'समय' : 'Time'}</div>
              <div className="text-base font-bold text-[#F8FAFC] tabular-nums mt-0.5">
                {runSnapshot.clearTime.toFixed(1)}s
              </div>
              {runSnapshot.newBestTime && (
                <div className="text-[10px] font-semibold text-[#38BDF8] mt-0.5">
                  {hi ? 'नया रिकॉर्ड' : 'New Best'}
                </div>
              )}
            </div>
            <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.06]">
              <div className="text-[11px] text-[#94A3B8]">{hi ? 'सिक्के' : 'Coins'}</div>
              <div className="text-base font-bold text-[#F8FAFC] tabular-nums mt-0.5">
                {isDailyRun && runSnapshot.dailyCompleted
                  ? `+${runSnapshot.dailyRewardCoins}`
                  : runSnapshot.coinsCollected}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.06]">
              <div className="text-[11px] text-[#94A3B8]">
                {isDailyRun && runSnapshot.dailyCompleted ? (hi ? 'रत्न' : 'Gems') : 'XP'}
              </div>
              <div className="text-base font-bold text-[#A78BFA] tabular-nums mt-0.5">
                {isDailyRun && runSnapshot.dailyCompleted
                  ? `+${runSnapshot.dailyRewardGems ?? 3}`
                  : `+${runSnapshot.xpEarned}`}
              </div>
            </div>
          </div>

          {worldReward && (
            <div
              data-testid="victory-world-reward"
              className="mt-3 p-3 rounded-xl bg-[#19182D] border border-[#7C3AED]/45 flex items-start gap-2.5 text-left"
            >
              <Trophy className="w-4 h-4 text-[#A78BFA] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#F8FAFC]">
                  {hi ? `${worldReward.worldName} पूर्ण` : `${worldReward.worldName} Mastered`}
                </div>
                <div className="text-[11px] text-[#CBD5E1] tabular-nums mt-0.5">
                  +{worldReward.coins} {hi ? 'सिक्के' : 'Coins'} · +{worldReward.gems}{' '}
                  {hi ? 'रत्न' : 'Gems'} · {worldReward.relic}
                </div>
              </div>
            </div>
          )}

          {unlockedSkins.length > 0 && (
            <div className="mt-3 p-3 rounded-xl bg-[#19182D] border border-[#38BDF8]/40 flex items-center gap-2.5 text-left">
              <Sparkles className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <div className="min-w-0 text-xs">
                <div className="font-semibold text-[#F8FAFC]">
                  {hi ? 'नई स्किन अनलॉक' : 'Exclusive Skin Unlocked'}
                </div>
                <div className="text-[#CBD5E1] truncate">
                  {unlockedSkins
                    .map((id) => (hi ? SKIN_BY_ID[id]?.hindiName : SKIN_BY_ID[id]?.name) ?? id)
                    .join(' · ')}
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2">
            {runSnapshot.gameMode === 'campaign' && !isDailyRun && !runSnapshot.isGrandVictory ? (
              <button
                type="button"
                data-start="true"
                onClick={onNextLevel}
                className={`${UI.btnPrimary} w-full`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{hi ? `अगला लेवल` : `NEXT LEVEL`}</span>
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className={`${UI.btnPrimary} w-full`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{hi ? 'फिर खेलें' : 'PLAY AGAIN'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onReturnTitle}
              className={`${UI.btnSecondary} w-full`}
            >
              <Home className="w-4 h-4 text-[#94A3B8]" />
              <span>{hi ? 'मुख्य मेनू' : 'MAIN MENU'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* CLEAN MINIMAL GAME OVER / ENDLESS RUN SUMMARY MODAL */
  if (phase === 'gameover' && runSnapshot) {
    const isEndless = runSnapshot.gameMode === 'endless_survival';
    const endlessScore = runSnapshot.endlessScore ?? 0;
    const endlessDistance = runSnapshot.endlessDistanceM ?? 0;
    const endlessTime = runSnapshot.endlessSurvivalTimeSec ?? runSnapshot.clearTime;
    const highestScore = Math.max(endlessScore, runSnapshot.endlessPreviousBestScore ?? 0);
    const milestones = runSnapshot.survivalMilestonesEarned ?? [];
    const unlockedSkins = runSnapshot.newlyUnlockedSkins ?? [];

    return (
      <div
        className={UI.backdrop}
        role="dialog"
        aria-modal="true"
        aria-label={isEndless ? (hi ? 'रन समाप्त' : 'Run Complete') : hi ? 'गेम ओवर' : 'Game Over'}
        data-testid="gameover-modal"
        onClick={onRestart}
      >
        <div
          className={`${UI.panel} max-w-sm max-h-[92dvh] overflow-y-auto p-4 sm:p-5`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-center">
            <div
              className={`text-xs font-medium tabular-nums ${
                isEndless ? 'text-[#38BDF8]' : 'text-[#F43F5E]'
              }`}
            >
              {isEndless
                ? hi
                  ? 'अनंत सर्वाइवल'
                  : 'Endless Survival'
                : `${runSnapshot.worldName} · ${hi ? `लेवल ${runSnapshot.levelNumber}` : `Level ${runSnapshot.levelNumber}`}`}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] mt-0.5">
              {isEndless
                ? hi
                  ? 'रन पूर्ण'
                  : 'Run Complete'
                : hi
                  ? 'गेम ओवर'
                  : 'Defeated'}
            </h2>

            {runSnapshot.isNewPersonalRecord && (
              <div
                data-testid="personal-record-banner"
                className="mt-3 px-3.5 py-2 rounded-xl bg-[#1D1C31] border border-[#38BDF8]/50 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#38BDF8]"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>{hi ? 'नया व्यक्तिगत रिकॉर्ड' : 'New Personal Record'}</span>
              </div>
            )}
          </div>

          {isEndless ? (
            <>
              <div className="mt-5 grid grid-cols-2 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.06]">
                  <div className="text-[11px] text-[#94A3B8]">{hi ? 'स्कोर' : 'Score'}</div>
                  <div className="text-base font-bold text-[#38BDF8] tabular-nums mt-0.5">
                    {endlessScore.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.06]">
                  <div className="text-[11px] text-[#94A3B8]">{hi ? 'दूरी' : 'Distance'}</div>
                  <div className="text-base font-bold text-[#F8FAFC] tabular-nums mt-0.5">
                    {endlessDistance}m
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.06]">
                  <div className="text-[11px] text-[#94A3B8]">{hi ? 'समय' : 'Time'}</div>
                  <div className="text-base font-bold text-[#CBD5E1] tabular-nums mt-0.5">
                    {endlessTime.toFixed(1)}s
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.06]">
                  <div className="text-[11px] text-[#94A3B8]">
                    {hi ? 'सर्वोच्च स्कोर' : 'Highest Score'}
                  </div>
                  <div className="text-base font-bold text-[#A78BFA] tabular-nums mt-0.5">
                    {highestScore.toLocaleString()}
                  </div>
                </div>
              </div>

              {milestones.length > 0 && (
                <div className="mt-3 p-3 rounded-xl bg-[#19182D] border border-[#7C3AED]/45 flex flex-col gap-1 text-left">
                  <div className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-[#A78BFA]" />
                    <span>{hi ? 'मील का पत्थर अर्जित' : 'Milestone Reached'}</span>
                  </div>
                  {milestones.map((m) => (
                    <div key={m.id} className="text-[11px] text-[#CBD5E1] tabular-nums">
                      {m.title} · +{m.coins} {hi ? 'सिक्के' : 'Coins'} · +{m.gems}{' '}
                      {hi ? 'रत्न' : 'Gems'}
                    </div>
                  ))}
                </div>
              )}

              {unlockedSkins.length > 0 && (
                <div className="mt-3 p-3 rounded-xl bg-[#19182D] border border-[#38BDF8]/40 flex items-center gap-2.5 text-left">
                  <Sparkles className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  <div className="min-w-0 text-xs">
                    <div className="font-semibold text-[#F8FAFC]">
                      {hi ? 'नई स्किन अनलॉक' : 'Exclusive Skin Unlocked'}
                    </div>
                    <div className="text-[#CBD5E1] truncate">
                      {unlockedSkins
                        .map((id) => (hi ? SKIN_BY_ID[id]?.hindiName : SKIN_BY_ID[id]?.name) ?? id)
                        .join(' · ')}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.06]">
                <div className="text-[11px] text-[#94A3B8]">{hi ? 'समय' : 'Time'}</div>
                <div className="text-base font-bold text-[#F8FAFC] tabular-nums mt-0.5">
                  {runSnapshot.clearTime.toFixed(1)}s
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#181A29] border border-white/[0.06]">
                <div className="text-[11px] text-[#94A3B8]">{hi ? 'सिक्के' : 'Coins'}</div>
                <div className="text-base font-bold text-[#38BDF8] tabular-nums mt-0.5">
                  {runSnapshot.coinsCollected}
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              data-start="true"
              data-testid="gameover-retry-btn"
              onClick={onRestart}
              className={`${UI.btnPrimary} w-full`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {isEndless
                  ? hi
                    ? 'फिर खेलें'
                    : 'PLAY AGAIN'
                  : hi
                    ? 'पुनः प्रयास'
                    : 'TRY AGAIN'}
              </span>
            </button>

            <button
              type="button"
              onClick={onReturnTitle}
              className={`${UI.btnSecondary} w-full`}
            >
              <Home className="w-4 h-4 text-[#94A3B8]" />
              <span>{hi ? 'मुख्य मेनू' : 'MAIN MENU'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

interface OpenWorldPauseModalProps {
  zoneName: string;
  inDungeon: boolean;
  language: Language;
  onResume: () => void;
  onOpenWorldMap: () => void;
  onOpenInventory: () => void;
  onLeaveDungeon: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

export const OpenWorldPauseModal: React.FC<OpenWorldPauseModalProps> = ({
  zoneName,
  inDungeon,
  language,
  onResume,
  onOpenWorldMap,
  onOpenInventory,
  onLeaveDungeon,
  onOpenSettings,
  onReturnTitle,
}) => {
  const hi = language === 'hi';
  return (
    <div
      className={UI.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'पॉज़' : 'Paused'}
      data-testid="ow-pause-modal"
    >
      <div className={`${UI.panel} max-w-xs max-h-[92dvh] overflow-y-auto p-4 sm:p-5`}>
        <div className="text-center mb-4">
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#F8FAFC]">
            {hi ? 'पॉज़' : 'PAUSED'}
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5 truncate">{zoneName}</p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className={`${UI.btnPrimary} w-full`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{hi ? 'जारी रखें' : 'RESUME'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-testid="ow-btn-map"
              onClick={onOpenWorldMap}
              className={`${UI.btnSecondary} w-full px-3`}
            >
              <MapIcon className="w-4 h-4 text-[#38BDF8]" />
              <span>{hi ? 'नक्शा' : 'MAP'}</span>
            </button>
            <button
              type="button"
              data-testid="ow-btn-bag"
              onClick={onOpenInventory}
              className={`${UI.btnSecondary} w-full px-3`}
            >
              <Backpack className="w-4 h-4 text-[#A78BFA]" />
              <span>{hi ? 'बैग' : 'BAG'}</span>
            </button>
          </div>

          {inDungeon && (
            <button
              type="button"
              onClick={onLeaveDungeon}
              className={`${UI.btnSecondary} w-full`}
            >
              <LogOut className="w-4 h-4 text-[#F43F5E]" />
              <span>{hi ? 'तहखाना छोड़ें' : 'LEAVE DUNGEON'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className={`${UI.btnSecondary} w-full`}
          >
            <Settings className="w-4 h-4 text-[#94A3B8]" />
            <span>{hi ? 'सेटिंग्स' : 'SETTINGS'}</span>
          </button>

          <button
            type="button"
            data-testid="ow-btn-exit"
            onClick={onReturnTitle}
            className={`${UI.btnSecondary} w-full text-[#CBD5E1]`}
          >
            <Home className="w-4 h-4 text-[#94A3B8]" />
            <span>{hi ? 'मुख्य मेनू' : 'MAIN MENU'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
