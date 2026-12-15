import React from 'react';
import { Sliders, Sparkles, Zap } from 'lucide-react';
import { ABILITY_BY_ID } from '../game/constants';
import type { GamePhase, Language, RunSnapshot } from '../game/types';
import { GemIcon, StarIcon } from './GameIcons';

interface GameModalsProps {
  phase: GamePhase;
  levelNumber: number;
  levelTitle: string;
  worldName: string;
  runSnapshot: RunSnapshot | null;
  language: Language;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onOpenLevels: () => void;
  onOpenUpgrades: () => void;
  onOpenSettings: () => void;
  onOpenSave: () => void;
  onReturnTitle: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  phase,
  levelNumber,
  levelTitle,
  worldName,
  runSnapshot,
  language,
  onResume,
  onRestart,
  onNextLevel,
  onOpenLevels,
  onOpenUpgrades,
  onOpenSettings,
  onOpenSave,
  onReturnTitle,
}) => {
  const hi = language === 'hi';

  if (phase === 'paused') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#050A0F]/82"
        role="dialog"
        aria-modal="true"
        aria-label="Game Paused"
      >
        <div className="w-full max-w-sm bg-[#0C1720] border border-[#284252] rounded-xl p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
          <div className="text-xs text-[#94AAB8] tabular-nums">
            {worldName} · Level {levelNumber}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F8FAFC] mt-1">
            {hi ? 'गेम रुका हुआ है' : 'Paused'}
          </h2>
          <p className="text-sm text-[#9FB4C2] mt-1">{levelTitle}</p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 px-4 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-sm cursor-pointer transition-colors whitespace-nowrap"
            >
              {hi ? 'जारी रखें' : 'Resume'}
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 px-4 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#274050] text-[#E6EFF4] font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap"
            >
              {hi ? 'लेवल रीस्टार्ट करें' : 'Restart Level'}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenUpgrades}
                className="py-2.5 px-3 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#274050] text-[#E9D5FF] font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Zap className="w-4 h-4 text-[#C084FC]" />
                <span>{hi ? 'अपग्रेड' : 'Upgrades'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="py-2.5 px-3 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#274050] text-[#E6EFF4] font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Sliders className="w-4 h-4 text-[#F4B942]" />
                <span>{hi ? 'सेटिंग्स' : 'Settings'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenLevels}
                className="py-2.5 px-3 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#274050] text-[#E6EFF4] font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'लेवल चुनें' : 'Levels'}
              </button>
              <button
                type="button"
                onClick={onOpenSave}
                className="py-2.5 px-3 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#274050] text-[#E6EFF4] font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'सेव करें' : 'Save'}
              </button>
            </div>

            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 px-4 rounded-lg bg-transparent hover:bg-[#13222D] text-[#9BB0BE] hover:text-white font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap"
            >
              {hi ? 'मुख्य मेनू' : 'Main Menu'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'victory' && runSnapshot) {
    const stars = runSnapshot.stars || 1;
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#050A0F]/84"
        role="dialog"
        aria-modal="true"
        aria-label={runSnapshot.isGrandVictory ? 'Game Complete' : 'Level Cleared'}
      >
        <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#0C1720] border border-[#3C5B4D] rounded-xl p-6 shadow-[0_24px_64px_rgba(0,0,0,0.8)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#6EE7B7] tabular-nums">
                {runSnapshot.worldName} · Level {runSnapshot.levelNumber}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FEF3C7] mt-1">
                {runSnapshot.isGrandVictory
                  ? hi
                    ? 'सभी 50 लेवल पूर्ण!'
                    : 'Shadow World Conquered'
                  : hi
                    ? 'लेवल पूर्ण!'
                    : 'Gate Escaped'}
              </h2>
            </div>

            {/* 1-3 Star Rating */}
            <div className="flex items-center gap-1 pt-1" aria-label={`${stars} out of 3 stars`}>
              {[1, 2, 3].map((idx) => (
                <StarIcon key={idx} filled={idx <= stars} className="w-5 h-5" />
              ))}
            </div>
          </div>

          <p className="text-sm text-[#A5BAC7] mt-1">
            {runSnapshot.isGrandVictory
              ? hi
                ? 'आपने SHADOW TRAP की सभी 5 दुनियाएँ और सभी 5 बॉस जीत लिए!'
                : 'You escaped all 50 levels and vanquished every World Boss.'
              : runSnapshot.levelTitle}
          </p>

          {/* XP & Level Up readout */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold tabular-nums">
            <span className="text-[#93C5FD]">+{runSnapshot.xpEarned} XP</span>
            {runSnapshot.leveledUpTo && (
              <span className="text-[#FDE68A] flex items-center gap-1 font-bold">
                <Sparkles className="w-3.5 h-3.5 text-[#F4B942]" />
                {hi
                  ? `लेवल अप! Lv.${runSnapshot.leveledUpTo} (+20 सिक्के, +1 रत्न)`
                  : `Level Up! Lv.${runSnapshot.leveledUpTo} (+20 Coins, +1 Gem)`}
              </span>
            )}
          </div>

          {/* Boss, Daily Trial, and New Ability Unlock Banners */}
          {(runSnapshot.bossDefeatedName ||
            runSnapshot.dailyCompleted ||
            runSnapshot.newlyUnlockedAbilities.length > 0) && (
            <div className="mt-3 flex flex-col gap-1.5 text-xs font-bold">
              {runSnapshot.bossDefeatedName && (
                <div className="px-3 py-2 rounded-lg bg-[#231428] border border-[#BE123C] text-[#FDA4AF]">
                  {hi
                    ? `बॉस पराजित: ${runSnapshot.bossDefeatedName} (+${runSnapshot.bossRewardCoins} सिक्के · +${runSnapshot.bossRewardGems} रत्न)`
                    : `Boss Vanquished: ${runSnapshot.bossDefeatedName} (+${runSnapshot.bossRewardCoins} Coins · +${runSnapshot.bossRewardGems} Gems)`}
                </div>
              )}
              {runSnapshot.dailyCompleted && (
                <div className="px-3 py-2 rounded-lg bg-[#1A2D26] border border-[#34D399] text-[#6EE7B7]">
                  {hi
                    ? `दैनिक चुनौती पूर्ण! +${runSnapshot.dailyRewardCoins} बोनस सिक्के · +2 रत्न`
                    : `Daily Trial Cleared! +${runSnapshot.dailyRewardCoins} Coins · +2 Gems`}
                </div>
              )}
              {runSnapshot.newlyUnlockedAbilities.map((abId) => {
                const def = ABILITY_BY_ID[abId];
                if (!def) return null;
                return (
                  <div
                    key={abId}
                    className="px-3 py-2 rounded-lg bg-[#1E1430] border border-[#8B5CF6] text-[#DDD6FE] flex items-center gap-2"
                  >
                    <Zap className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />
                    <span>
                      {hi
                        ? `नई शक्ति अनलॉक: ${def.hindiName}!`
                        : `New Ability Unlocked: ${def.name}!`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Stats Grid */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-2.5 rounded-lg bg-[#11222D] border border-[#213847]">
              <div className="text-[11px] text-[#8DA4B4]">
                {hi ? 'समय' : 'Clear Time'}
              </div>
              <div className="text-base font-bold text-[#F8FAFC] tabular-nums mt-0.5">
                {runSnapshot.clearTime.toFixed(1)}s
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#11222D] border border-[#213847]">
              <div className="text-[11px] text-[#8DA4B4]">
                {hi ? 'सिक्के' : 'Coins'}
              </div>
              <div className="text-base font-bold text-[#FDE68A] tabular-nums mt-0.5">
                {runSnapshot.coinsCollected}/{runSnapshot.totalCoins}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#11222D] border border-[#213847]">
              <div className="text-[11px] text-[#8DA4B4]">
                {hi ? 'शैडो रत्न' : 'Gems'}
              </div>
              <div className="text-base font-bold text-[#DDD6FE] tabular-nums mt-0.5 flex items-center gap-1">
                <GemIcon className="w-4 h-4" />
                <span>
                  {runSnapshot.gemsCollected}/{runSnapshot.totalGems}
                </span>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#11222D] border border-[#213847]">
              <div className="text-[11px] text-[#8DA4B4]">
                {hi ? 'गुप्त रास्ता' : 'Secrets'}
              </div>
              <div className="text-base font-bold text-[#6EE7B7] tabular-nums mt-0.5">
                {runSnapshot.secretsFound}/{runSnapshot.totalSecrets}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {!runSnapshot.isGrandVictory ? (
              <button
                type="button"
                data-start="true"
                onClick={onNextLevel}
                className="w-full py-3 px-4 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi
                  ? `अगला लेवल (${runSnapshot.levelNumber + 1})`
                  : `Next Level · ${runSnapshot.levelNumber + 1}`}
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onOpenLevels}
                className="w-full py-3 px-4 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'सभी लेवल देखें' : 'Browse All 50 Levels'}
              </button>
            )}

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="py-2.5 px-2 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#274050] text-[#E6EFF4] font-semibold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'फिर खेलें' : 'Replay'}
              </button>
              <button
                type="button"
                onClick={onOpenUpgrades}
                className="py-2.5 px-2 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#274050] text-[#E9D5FF] font-semibold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'अपग्रेड' : 'Upgrades'}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="py-2.5 px-2 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#274050] text-[#E6EFF4] font-semibold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'मुख्य मेनू' : 'Menu'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'gameover' && runSnapshot) {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#07050A]/86"
        role="dialog"
        aria-modal="true"
        aria-label="Game Over"
      >
        <div className="w-full max-w-md bg-[#120E18] border border-[#5B2236] rounded-xl p-6 shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
          <div className="text-xs font-semibold text-[#FB7185] tabular-nums">
            {runSnapshot.worldName} · Level {runSnapshot.levelNumber}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FFE4E6] mt-1">
            {hi ? 'गेम ओवर' : 'Trapped in Shadow'}
          </h2>
          <p className="text-sm text-[#FDA4AF] mt-1">{runSnapshot.defeatReason}</p>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#1B1424] border border-[#3B2133]">
              <div className="text-[11px] text-[#B89CA8]">
                {hi ? 'चाबियाँ' : 'Keys'}
              </div>
              <div className="text-lg font-bold text-[#F8FAFC] tabular-nums mt-0.5">
                {runSnapshot.keysCollected}/{runSnapshot.totalKeys}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#1B1424] border border-[#3B2133]">
              <div className="text-[11px] text-[#B89CA8]">
                {hi ? 'बचे संसाधन' : 'Loot Saved'}
              </div>
              <div className="text-base font-bold text-[#FDE68A] tabular-nums mt-0.5">
                {runSnapshot.coinsCollected}c
                {runSnapshot.gemsCollected > 0 ? ` · ${runSnapshot.gemsCollected}g` : ''}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#1B1424] border border-[#3B2133]">
              <div className="text-[11px] text-[#B89CA8]">
                {hi ? 'समय' : 'Time'}
              </div>
              <div className="text-lg font-bold text-[#F8FAFC] tabular-nums mt-0.5">
                {runSnapshot.clearTime.toFixed(1)}s
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full py-3 px-4 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-sm cursor-pointer transition-colors whitespace-nowrap"
            >
              {hi ? 'फिर कोशिश करें' : 'Try Again'}
            </button>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onOpenUpgrades}
                className="py-2.5 px-2 rounded-lg bg-[#1B1424] hover:bg-[#271C34] border border-[#3E273B] text-[#E9D5FF] font-semibold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'अपग्रेड' : 'Upgrades'}
              </button>
              <button
                type="button"
                onClick={onOpenLevels}
                className="py-2.5 px-2 rounded-lg bg-[#1B1424] hover:bg-[#271C34] border border-[#3E273B] text-[#E6EFF4] font-semibold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'लेवल' : 'Levels'}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="py-2.5 px-2 rounded-lg bg-[#1B1424] hover:bg-[#271C34] border border-[#3E273B] text-[#E6EFF4] font-semibold text-xs sm:text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                {hi ? 'मेनू' : 'Menu'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
