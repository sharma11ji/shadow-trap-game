import React, { useState } from 'react';
import { Award, Save, Sliders, Zap } from 'lucide-react';
import { SKINS, TITLE_BG_IMAGE, TOTAL_LEVELS } from '../game/constants';
import { getTotalStars } from '../game/storage';
import type { Language, SaveData } from '../game/types';
import { CoinIcon, GemIcon, TitleCrestSvg } from './GameIcons';

interface TitleScreenProps {
  save: SaveData;
  onStartPlay: () => void;
  onOpenLevels: () => void;
  onOpenUpgrades: () => void;
  onOpenSkins: () => void;
  onOpenDaily: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
  onOpenSave: () => void;
  onToggleLanguage: (lang: Language) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  onStartPlay,
  onOpenLevels,
  onOpenUpgrades,
  onOpenSkins,
  onOpenDaily,
  onOpenAchievements,
  onOpenSettings,
  onOpenSave,
  onToggleLanguage,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const completedCount = Object.keys(save.completedLevels).length;
  const totalStars = getTotalStars(save);
  const unclaimedAchievements = save.unlockedAchievements.filter(
    (id) => !save.claimedAchievements.includes(id),
  ).length;
  const hi = save.language === 'hi';

  return (
    <main
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#08131A] text-[#EEF3F6]"
      aria-label="SHADOW TRAP Main Menu"
    >
      {/* Illustrated 2D HD Realistic Cartoon Key-Art Backdrop */}
      {!imgFailed ? (
        <img
          src={TITLE_BG_IMAGE}
          alt="Moonlit dark forest cliff with lantern traveler, shadow monster, and glowing ancient gate"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 72% 45%, #193744 0%, #0D1E28 48%, #070E14 100%)',
          }}
        />
      )}

      {/* Measured left-third contrast scrim preserving right key art & moonlit negative space */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(6,13,19,0.92) 0%, rgba(7,16,23,0.74) 38%, rgba(7,16,23,0.18) 68%, rgba(6,12,18,0.35) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-28 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(5,10,15,0.88) 0%, rgba(5,10,15,0) 100%)',
        }}
      />

      {/* Top-right compact currency, Player Level, Achievements, Settings, Save & Language */}
      <div className="absolute top-4 sm:top-5 right-4 sm:right-6 z-20 flex flex-wrap items-center justify-end gap-2.5 sm:gap-3">
        <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold tabular-nums hud-text-stroke">
          <span className="text-[#93C5FD]">Lv.{save.playerLevel}</span>
          <span className="flex items-center gap-1.5 text-[#FDE68A]">
            <CoinIcon />
            <span>{save.totalCoins}</span>
          </span>
          <span className="flex items-center gap-1.5 text-[#DDD6FE]">
            <GemIcon className="w-4 h-4" />
            <span>{save.totalGems}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenAchievements}
          aria-label="Achievements"
          className="relative px-2.5 sm:px-3 py-1.5 bg-[#0B151D]/90 hover:bg-[#142633] border border-[#243947] rounded-md text-xs font-semibold text-[#D6E3EB] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Award className="w-3.5 h-3.5 text-[#F4B942]" />
          <span className="hidden sm:inline">{hi ? 'उपलब्धियाँ' : 'Awards'}</span>
          {unclaimedAchievements > 0 && (
            <span
              className="w-2 h-2 rounded-full bg-[#34D399]"
              aria-label={`${unclaimedAchievements} rewards ready`}
            />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="px-2.5 sm:px-3 py-1.5 bg-[#0B151D]/90 hover:bg-[#142633] border border-[#243947] rounded-md text-xs font-semibold text-[#D6E3EB] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Sliders className="w-3.5 h-3.5 text-[#93C5FD]" />
          <span className="hidden sm:inline">{hi ? 'सेटिंग्स' : 'Settings'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSave}
          aria-label="Save Progress"
          className="px-2.5 sm:px-3 py-1.5 bg-[#0B151D]/90 hover:bg-[#142633] border border-[#243947] rounded-md text-xs font-semibold text-[#D6E3EB] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5 text-[#F4B942]" />
          <span className="hidden sm:inline">{hi ? 'सेव' : 'Save'}</span>
        </button>

        <div
          className="flex items-center bg-[#0B151D]/90 border border-[#243947] rounded-md p-0.5"
          role="group"
          aria-label="Language"
        >
          <button
            type="button"
            onClick={() => onToggleLanguage('en')}
            className={`px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              save.language === 'en'
                ? 'bg-[#F4B942] text-[#091015]'
                : 'text-[#9FB2BF] hover:text-white'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onToggleLanguage('hi')}
            className={`px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              save.language === 'hi'
                ? 'bg-[#F4B942] text-[#091015]'
                : 'text-[#9FB2BF] hover:text-white'
            }`}
          >
            हिंदी
          </button>
        </div>
      </div>

      {/* Left-third Title Lockup & Menu Actions over calm night negative space */}
      <div className="relative z-10 h-full flex flex-col justify-center px-7 sm:px-14 md:px-20 max-w-xl">
        <TitleCrestSvg
          subtitle={
            hi
              ? 'अपनी ही Shadow Copy, चतुर शैडो राक्षसों और 5 बॉस से बचकर 50 अलग-अलग लेवल पार करें।'
              : 'Outrun your deadly Shadow Copy, smart shadow beasts, and 5 World Bosses across 50 distinct levels.'
          }
        />

        {/* Quiet unboxed progress readout with typographic separators */}
        <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#9FB4C2] tabular-nums">
          <span>
            {hi
              ? `लेवल ${save.unlockedLevel}/${TOTAL_LEVELS}`
              : `Level ${save.unlockedLevel} of ${TOTAL_LEVELS}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {hi ? `${completedCount} पूर्ण` : `${completedCount} Cleared`}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#FDE68A]">{totalStars}★</span>
          <span aria-hidden="true">·</span>
          <span>
            {hi ? `बॉस ${save.bossesDefeated.length}/5` : `Bosses ${save.bossesDefeated.length}/5`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{hi ? 'ऑफ़लाइन' : 'Offline'}</span>
        </div>

        {/* Primary Play CTA + clean secondary action row */}
        <div className="mt-7 flex flex-col gap-3 max-w-xl">
          <button
            type="button"
            data-start="true"
            onClick={onStartPlay}
            className="w-full sm:w-fit px-9 py-3.5 bg-[#F4B942] hover:bg-[#FACC5A] active:scale-[0.98] text-[#091117] font-bold text-base tracking-wide rounded-lg shadow-[0_6px_22px_rgba(244,185,66,0.32)] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FEF3C7]"
          >
            {save.unlockedLevel > 1
              ? hi
                ? `लेवल ${save.unlockedLevel} खेलें`
                : `Continue · Level ${save.unlockedLevel}`
              : hi
                ? 'खेल शुरू करें'
                : 'Play Game'}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenLevels}
              className="px-3.5 py-2.5 bg-[#10202A]/95 hover:bg-[#172D3B] border border-[#2B4657] text-[#E6EFF4] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B942]"
            >
              {hi ? '50 लेवल' : 'Levels'}
            </button>

            <button
              type="button"
              onClick={onOpenUpgrades}
              className="px-3.5 py-2.5 bg-[#10202A]/95 hover:bg-[#1B243B] border border-[#3E355E] text-[#E9D5FF] font-semibold text-sm rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C084FC]"
            >
              <Zap className="w-3.5 h-3.5 text-[#C084FC]" />
              <span>{hi ? 'अपग्रेड शॉप' : 'Upgrades'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSkins}
              className="px-3.5 py-2.5 bg-[#10202A]/95 hover:bg-[#172D3B] border border-[#2B4657] text-[#E6EFF4] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B942]"
            >
              {hi
                ? `कैरेक्टर (${save.ownedSkins.length}/${SKINS.length})`
                : `Heroes (${save.ownedSkins.length}/${SKINS.length})`}
            </button>

            <button
              type="button"
              onClick={onOpenDaily}
              className="px-3.5 py-2.5 bg-[#10202A]/95 hover:bg-[#172D3B] border border-[#2B4657] text-[#FDE68A] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4B942]"
            >
              {hi ? 'डेली चैलेंज' : 'Daily Trials'}
            </button>
          </div>
        </div>
      </div>

      {/* Single flat borderless control-hint line in bottom safe margin */}
      <div className="absolute inset-x-0 bottom-4 z-10 px-7 sm:px-14 md:px-20 flex items-center justify-between text-xs text-[#9BB0BE]">
        <p className="truncate">
          {hi
            ? 'A/D: दौड़ना · Space: डबल जंप व दीवार · Shift: शैडो डैश · S: स्लाइड · E: स्पेशल · Esc: पॉज़'
            : 'A/D Move · Space Double-Jump & Wall-Jump · Shift Shadow Dash · S Slide · E Special · Esc Pause'}
        </p>
      </div>
    </main>
  );
};
