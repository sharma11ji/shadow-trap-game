import React, { useState } from 'react';
import { Crown, Lock, X } from 'lucide-react';
import { WORLDS } from '../game/constants';
import { ALL_LEVEL_META } from '../game/levels';
import { getTotalStars } from '../game/storage';
import type { SaveData, WorldId } from '../game/types';
import { StarIcon } from './GameIcons';

interface LevelSelectModalProps {
  save: SaveData;
  currentLevel: number;
  onSelectLevel: (levelNumber: number) => void;
  onClose: () => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  save,
  currentLevel,
  onSelectLevel,
  onClose,
}) => {
  const initialWorldIdx = Math.min(4, Math.floor((Math.max(1, currentLevel) - 1) / 10));
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>(WORLDS[initialWorldIdx].id);
  const hi = save.language === 'hi';

  const activeWorld = WORLDS.find((w) => w.id === selectedWorldId) ?? WORLDS[0];
  const worldLevels = ALL_LEVEL_META.filter((m) => m.worldId === selectedWorldId);
  const totalStars = getTotalStars(save);

  const getWorldStars = (worldStart: number, worldEnd: number) => {
    let sum = 0;
    for (let n = worldStart; n <= worldEnd; n++) {
      sum += save.completedLevels[n]?.stars ?? 0;
    }
    return sum;
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Select Level"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1D313E]">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-wide">
              {hi ? '5 दुनिया · 50 अलग लेवल व 5 बॉस' : '5 Worlds · 50 Distinct Levels & 5 Bosses'}
            </h2>
            <p className="text-xs text-[#94A9B8] mt-0.5 tabular-nums">
              {hi
                ? `${activeWorld.name} (${activeWorld.hindiName}) · कुल स्टार: ${totalStars}/150 ★`
                : `${activeWorld.name} · Levels ${activeWorld.levelStart}–${activeWorld.levelEnd} · Total Stars: ${totalStars}/150 ★`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level select"
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 5 World Tabs */}
        <div className="flex items-center gap-1.5 px-6 py-3 bg-[#091219] border-b border-[#1A2D39] overflow-x-auto">
          {WORLDS.map((w) => {
            const active = w.id === selectedWorldId;
            const worldUnlocked = save.unlockedLevel >= w.levelStart;
            const wStars = getWorldStars(w.levelStart, w.levelEnd);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWorldId(w.id)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#F4B942] text-[#091117]'
                    : 'bg-[#11202B] text-[#B0C4D1] hover:text-white hover:bg-[#182D3B]'
                }`}
              >
                {!worldUnlocked && <Lock className="w-3.5 h-3.5 opacity-70" />}
                <span>{w.name}</span>
                {wStars > 0 && (
                  <span className={`text-[11px] font-bold tabular-nums ${active ? 'text-[#091117]/80' : 'text-[#FDE68A]'}`}>
                    {wStars}/30★
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 10 Levels Grid for Active World */}
        <div className="p-6 overflow-y-auto grid grid-cols-2 sm:grid-cols-5 gap-3">
          {worldLevels.map((lvl) => {
            const isUnlocked = lvl.number <= save.unlockedLevel;
            const progress = save.completedLevels[lvl.number];
            const isCurrent = lvl.number === currentLevel;
            const bossDefeated = save.bossesDefeated.includes(lvl.number);
            const stars = progress?.stars ?? 0;

            return (
              <button
                key={lvl.number}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectLevel(lvl.number)}
                className={`group relative flex flex-col justify-between p-3.5 rounded-lg border text-left transition-all min-h-[118px] ${
                  isUnlocked
                    ? lvl.isBoss
                      ? 'bg-[#1E1324] border-[#BE123C] cursor-pointer hover:bg-[#291933] hover:border-[#FB7185]'
                      : isCurrent
                        ? 'bg-[#172D3B] border-[#F4B942] cursor-pointer hover:bg-[#1E3A4C]'
                        : 'bg-[#10202B] border-[#243B4A] cursor-pointer hover:border-[#F4B942]/70 hover:bg-[#152A38]'
                    : lvl.isBoss
                      ? 'bg-[#140D18] border-[#331B2D] opacity-65 cursor-not-allowed'
                      : 'bg-[#0A131A] border-[#182732] opacity-55 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-lg font-bold text-[#F8FAFC] tabular-nums">
                      {lvl.number}
                    </span>
                    {lvl.isBoss && (
                      <Crown
                        className={`w-4 h-4 ${bossDefeated ? 'text-[#FACC15]' : 'text-[#FB7185]'}`}
                        aria-label="Boss Level"
                      />
                    )}
                  </div>
                  {progress ? (
                    <div className="flex items-center gap-0.5" aria-label={`${stars} stars`}>
                      {[1, 2, 3].map((s) => (
                        <StarIcon key={s} filled={s <= stars} className="w-3.5 h-3.5" />
                      ))}
                    </div>
                  ) : !isUnlocked ? (
                    <Lock className="w-4 h-4 text-[#64748B]" aria-label="Locked" />
                  ) : null}
                </div>

                <div className="mt-2">
                  <div className="text-xs font-semibold text-[#DCE7EE] truncate">
                    {lvl.isBoss && lvl.bossName ? lvl.bossName : lvl.title}
                  </div>
                  <div className="mt-1 text-[11px] text-[#8DA4B4] tabular-nums">
                    {progress
                      ? `${progress.bestTime.toFixed(1)}s · ${progress.coinsCollected}/${progress.totalCoins}`
                      : lvl.isBoss
                        ? hi
                          ? 'बॉस फ़ाइट'
                          : 'World Boss'
                        : isUnlocked
                          ? `${lvl.keyCount} ${lvl.keyCount === 1 ? 'Key' : 'Keys'} · ${lvl.gemCount} Gem`
                          : hi
                            ? 'लॉक'
                            : 'Locked'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
