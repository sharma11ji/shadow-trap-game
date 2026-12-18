import React, { useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Flame,
  Ghost,
  Lock,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { WORLDS } from '../game/constants';
import { ALL_LEVEL_META } from '../game/levels';
import { SPECIAL_CHALLENGES } from '../game/specialChallenges';
import { getSecretMissionProgress, isSecretBossUnlocked } from '../game/storage';
import type {
  SaveData,
  ShadowChallengeDef,
  SpecialChallengeDef,
  WorldId,
} from '../game/types';
import { SECRET_BOSS_LEVEL, SECRET_MISSIONS, SHADOW_CHALLENGES } from '../game/v3data';

type ModesTab = 'special_trials' | 'survival' | 'time_attack' | 'challenges' | 'secrets';

interface GameModesModalProps {
  save: SaveData;
  onStartSpecialChallenge: (challenge: SpecialChallengeDef) => void;
  onStartSurvival: (worldId: WorldId) => void;
  onStartTimeAttack: (levelNumber: number) => void;
  onStartShadowChallenge: (challenge: ShadowChallengeDef) => void;
  onStartSecretBoss: () => void;
  onClaimSecretMission: (missionId: string) => void;
  onToggleGhostReplay: () => void;
  onClose: () => void;
}

export const GameModesModal: React.FC<GameModesModalProps> = ({
  save,
  onStartSpecialChallenge,
  onStartSurvival,
  onStartTimeAttack,
  onStartShadowChallenge,
  onStartSecretBoss,
  onClaimSecretMission,
  onToggleGhostReplay,
  onClose,
}) => {
  const hi = save.language === 'hi';
  const [activeTab, setActiveTab] = useState<ModesTab>('special_trials');
  const [survivalWorld, setSurvivalWorld] = useState<WorldId>('forest');
  const [taWorld, setTaWorld] = useState<WorldId>('forest');

  const secretBossReady = isSecretBossUnlocked(save);
  const taLevels = ALL_LEVEL_META.filter((m) => m.worldId === taWorld);
  const bossEncounters = SPECIAL_CHALLENGES.filter((c) => c.category === 'boss_encounter');
  const specialLevels = SPECIAL_CHALLENGES.filter((c) => c.category === 'special_level');

  const leaderboardEntries = Object.entries(save.timeAttackBests)
    .map(([lvl, time]) => ({
      levelNumber: Number(lvl),
      bestTime: time,
      meta: ALL_LEVEL_META.find((m) => m.number === Number(lvl)),
    }))
    .sort((a, b) => a.bestTime - b.bestTime)
    .slice(0, 6);

  const tabs: Array<{ id: ModesTab; label: string; labelHi: string; icon: React.ReactNode }> = [
    {
      id: 'special_trials',
      label: 'Special & Boss Trials',
      labelHi: 'विशेष व बॉस परीक्षा',
      icon: <Sparkles className="w-4 h-4" />,
    },
    { id: 'survival', label: 'Survival', labelHi: 'सर्वाइवल', icon: <Swords className="w-4 h-4" /> },
    { id: 'time_attack', label: 'Time Attack', labelHi: 'टाइम अटैक', icon: <Clock className="w-4 h-4" /> },
    {
      id: 'challenges',
      label: 'Shadow Challenges',
      labelHi: 'शैडो चैलेंज',
      icon: <ShieldAlert className="w-4 h-4" />,
    },
    {
      id: 'secrets',
      label: 'Secrets & Final Boss',
      labelHi: 'गुप्त मिशन व अंतिम बॉस',
      icon: <Crown className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Game Modes Hub"
    >
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.84)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-[#1D313E]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-wide">
              {hi ? 'गेम मोड्स और गुप्त चुनौतियाँ' : 'Game Modes & Secret Trials'}
            </h2>
            <p className="text-xs text-[#94A9B8] mt-0.5">
              {hi
                ? 'सर्वाइवल वेव्स, घोस्ट टाइम अटैक, 10 शैडो चैलेंज और गुप्त अंतिम बॉस'
                : 'Survival Waves, Ghost Time Attack, 10 Shadow Challenges & Level 51 Boss'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game modes"
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2.5 bg-[#091219] border-b border-[#1A2D39] overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`modes-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#F4B942] text-[#091117]'
                  : 'bg-[#11202B] text-[#B0C4D1] hover:text-white hover:bg-[#182D3B]'
              }`}
            >
              {tab.icon}
              <span>{hi ? tab.labelHi : tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1">
          {/* SPECIAL & BOSS TRAP TRIALS */}
          {activeTab === 'special_trials' && (
            <div className="flex flex-col gap-5">
              {/* 4 Boss-Style Trap Encounters */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#C4B5FD]">
                    {hi ? 'बॉस-शैली ट्रैप मुकाबले (4)' : 'Boss-Style Trap Encounters (4)'}
                  </h3>
                  <span className="text-[11px] text-[#94A9B8]">
                    {hi
                      ? 'पैटर्न पढ़ें और 3 सील तोड़ें'
                      : 'Read attack patterns & break 3 Arena Seals'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {bossEncounters.map((ch) => {
                    const done = save.completedShadowChallenges.includes(ch.id);
                    const tierLabel = ['I', 'II', 'III', 'IV'][ch.tier - 1] ?? 'I';
                    return (
                      <div
                        key={ch.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          done
                            ? 'bg-[#122624] border-[#2E6B56]'
                            : 'bg-[#131224] border-[#322952]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                              {hi ? ch.hindiTitle : ch.title}
                            </h4>
                            <span className="text-[11px] font-bold text-[#C4B5FD] tabular-nums">
                              Tier {tierLabel} · Boss
                            </span>
                          </div>
                          <p className="text-xs text-[#CBD5E1] mt-1 leading-relaxed">
                            {ch.subtitle}
                          </p>
                          <div className="text-[11px] font-medium text-[#93C5FD] mt-2">
                            {ch.mechanicsSummary}
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#231F3A]">
                          <span className="text-xs font-bold text-[#FDE68A] tabular-nums">
                            +{ch.rewardCoins}c · +{ch.rewardGems}g
                          </span>
                          <button
                            type="button"
                            data-testid={`start-special-${ch.id}`}
                            onClick={() => onStartSpecialChallenge(ch)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                              done
                                ? 'bg-[#1C3B34] hover:bg-[#234C43] text-[#6EE7B7]'
                                : 'bg-[#7C3AED] hover:bg-[#8B5CF6] text-white'
                            }`}
                          >
                            {done && <Check className="w-3.5 h-3.5" />}
                            <span>{done ? (hi ? 'फिर लड़ें' : 'Rematch') : hi ? 'चुनौती लें' : 'Challenge'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5 Special Challenge Levels */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7DD3FC]">
                    {hi ? 'विशेष चुनौती स्तर (5)' : 'Special Challenge Levels (5)'}
                  </h3>
                  <span className="text-[11px] text-[#94A9B8]">
                    {hi
                      ? 'क्रमिक कठिनाई · निष्पक्ष पैटर्न'
                      : 'Progressive Mechanics · Fair Precision'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {specialLevels.map((ch) => {
                    const done = save.completedShadowChallenges.includes(ch.id);
                    const tierLabel = ['I', 'II', 'III', 'IV'][ch.tier - 1] ?? 'I';
                    return (
                      <div
                        key={ch.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          done
                            ? 'bg-[#122624] border-[#2E6B56]'
                            : 'bg-[#10202B] border-[#243B4A]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-display text-sm font-bold text-[#F8FAFC]">
                              {hi ? ch.hindiTitle : ch.title}
                            </h4>
                            <span className="text-[11px] font-bold text-[#7DD3FC] tabular-nums">
                              Tier {tierLabel}
                              {ch.survivalTargetSec ? ` · ${ch.survivalTargetSec}s` : ''}
                            </span>
                          </div>
                          <p className="text-xs text-[#9FB4C2] mt-1 leading-relaxed">
                            {ch.subtitle}
                          </p>
                          <div className="text-[11px] font-medium text-[#A5B4FC] mt-2">
                            {ch.mechanicsSummary}
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#1D313F]">
                          <span className="text-xs font-bold text-[#FDE68A] tabular-nums">
                            +{ch.rewardCoins}c · +{ch.rewardGems}g
                          </span>
                          <button
                            type="button"
                            data-testid={`start-special-${ch.id}`}
                            onClick={() => onStartSpecialChallenge(ch)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                              done
                                ? 'bg-[#1C3B34] hover:bg-[#234C43] text-[#6EE7B7]'
                                : 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117]'
                            }`}
                          >
                            {done && <Check className="w-3.5 h-3.5" />}
                            <span>{done ? (hi ? 'फिर खेलें' : 'Replay') : hi ? 'खेलें' : 'Play'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SURVIVAL MODE */}
          {activeTab === 'survival' && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[#11212D] border border-[#233B4B]">
                  <div className="text-xs text-[#94A9B8]">{hi ? 'सर्वश्रेष्ठ वेव' : 'Best Wave'}</div>
                  <div className="font-display text-xl font-extrabold text-[#F4B942] tabular-nums mt-0.5">
                    {save.survivalBestWave}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#11212D] border border-[#233B4B]">
                  <div className="text-xs text-[#94A9B8]">
                    {hi ? 'सर्वाधिक दुश्मन पराजित' : 'Best Kills in One Run'}
                  </div>
                  <div className="font-display text-xl font-extrabold text-[#FDA4AF] tabular-nums mt-0.5">
                    {save.survivalBestKills}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#11212D] border border-[#233B4B]">
                  <div className="text-xs text-[#94A9B8]">{hi ? 'पुरस्कार नियम' : 'Wave Rewards'}</div>
                  <div className="text-xs font-semibold text-[#D6E2EA] mt-1.5 leading-relaxed">
                    {hi
                      ? 'हर वेव पर +18 सिक्के, XP और वेव 5 पर गुप्त "शून्य संहारक" अस्त्र अनलॉक!'
                      : '+18 Coins & XP per wave. Reach Wave 5 to unlock the secret Void Reaper blade!'}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#9FB4C2] mb-2.5">
                  {hi ? 'अखाड़ा दुनिया चुनें' : 'Select Survival Arena'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {WORLDS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSurvivalWorld(w.id)}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        survivalWorld === w.id
                          ? 'bg-[#183142] border-[#F4B942] text-white'
                          : 'bg-[#101F29] border-[#223947] text-[#B0C4D1] hover:bg-[#152A38]'
                      }`}
                    >
                      <div className="text-sm font-bold">{w.name}</div>
                      <div className="text-[11px] text-[#8DA4B4] mt-0.5">{w.hindiName}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0E1C26] border border-[#223947] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-[#B8CAD6] leading-relaxed">
                  {hi
                    ? 'अंतहीन लहरों में छाया शिकारियों, तीरंदाजों, उड़ते दानवों, कवचधारियों और कुलीन योद्धाओं का सामना करें। हर 2 वेव के बाद जीवन और ऊर्जा बहाल होती है।'
                    : 'Face escalating waves of Shadow Hunters, Dark Archers, Flying Demons, Armored Guardians & Elite Warriors. Refill hearts and energy between waves.'}
                </div>
                <button
                  type="button"
                  data-testid="start-survival-btn"
                  onClick={() => onStartSurvival(survivalWorld)}
                  className="px-6 py-3 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Flame className="w-4 h-4" />
                  <span>{hi ? 'सर्वाइवल शुरू करें' : 'Start Survival'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TIME ATTACK MODE */}
          {activeTab === 'time_attack' && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#10202B] border border-[#223947]">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#D6E2EA]">
                  <Ghost className="w-5 h-5 text-[#38BDF8]" />
                  <span>
                    {hi
                      ? 'अपने सर्वश्रेष्ठ समय की घोस्ट रीप्ले परछाई के साथ दौड़ लगाएँ और गोल्ड/सिल्वर/ब्रॉन्ज़ मेडल जीतें।'
                      : 'Race the par clock and your recorded Best-Time Ghost Replay for Gold, Silver, and Bronze medals.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleGhostReplay}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    save.ghostReplayEnabled
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-[#192A36] text-[#94A9B8]'
                  }`}
                >
                  {save.ghostReplayEnabled
                    ? hi
                      ? 'घोस्ट रीप्ले: चालू'
                      : 'Ghost Replay: ON'
                    : hi
                      ? 'घोस्ट रीप्ले: बंद'
                      : 'Ghost Replay: OFF'}
                </button>
              </div>

              {/* World selector */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {WORLDS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setTaWorld(w.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      taWorld === w.id
                        ? 'bg-[#38BDF8] text-[#08121B]'
                        : 'bg-[#11202B] text-[#9FB4C2] hover:text-white'
                    }`}
                  >
                    {w.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {taLevels.map((lvl) => {
                  const unlocked = lvl.number <= save.unlockedLevel;
                  const best = save.timeAttackBests[lvl.number];
                  const hasGhost = Boolean(save.ghostReplays[lvl.number]);
                  return (
                    <button
                      key={lvl.number}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onStartTimeAttack(lvl.number)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        unlocked
                          ? 'bg-[#10202B] border-[#243B4A] hover:border-[#38BDF8] cursor-pointer'
                          : 'bg-[#0A131A] border-[#182732] opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-[#F8FAFC] tabular-nums">
                          Lv.{lvl.number}
                        </span>
                        {hasGhost && <Ghost className="w-3.5 h-3.5 text-[#38BDF8]" />}
                        {!unlocked && <Lock className="w-3.5 h-3.5 text-[#64748B]" />}
                      </div>
                      <div className="text-[11px] text-[#CBD5E1] truncate mt-1">{lvl.title}</div>
                      <div className="text-[11px] font-bold tabular-nums mt-1 text-[#7DD3FC]">
                        {best !== undefined ? `${best.toFixed(1)}s` : hi ? 'खेलें' : 'Race'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Local Best-Time Leaderboard */}
              <div className="p-4 rounded-xl bg-[#0D1A24] border border-[#1E3342]">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FDE68A] mb-2.5">
                  <Trophy className="w-4 h-4 text-[#F4B942]" />
                  <span>{hi ? 'लोकल टाइम अटैक लीडरबोर्ड' : 'Local Best-Time Leaderboard'}</span>
                </div>
                {leaderboardEntries.length === 0 ? (
                  <p className="text-xs text-[#8DA4B4]">
                    {hi
                      ? 'अभी तक कोई टाइम अटैक रिकॉर्ड नहीं। अपना पहला रिकॉर्ड बनाएँ!'
                      : 'No Time Attack records yet. Finish a Time Attack run to record your best time and Ghost!'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {leaderboardEntries.map((entry, idx) => (
                      <div
                        key={entry.levelNumber}
                        className="px-3 py-2 rounded-lg bg-[#122330] border border-[#223B4B] flex items-center justify-between text-xs tabular-nums"
                      >
                        <span className="text-[#E2EDF4] font-semibold truncate">
                          #{idx + 1} · Lv.{entry.levelNumber} {entry.meta?.title ?? ''}
                        </span>
                        <span className="font-bold text-[#38BDF8] ml-2">
                          {entry.bestTime.toFixed(2)}s
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 10 SHADOW CHALLENGES */}
          {activeTab === 'challenges' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {SHADOW_CHALLENGES.map((ch) => {
                const done = save.completedShadowChallenges.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      done
                        ? 'bg-[#122624] border-[#2E6B56]'
                        : 'bg-[#10202B] border-[#243B4A]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                          {hi ? ch.hindiTitle : ch.title}
                        </h3>
                        <span className="text-[11px] font-bold text-[#93C5FD] tabular-nums">
                          Lv.{ch.levelNumber} · {ch.timeLimitSec}s
                        </span>
                      </div>
                      <p className="text-xs text-[#9FB4C2] mt-1 leading-relaxed">
                        {hi ? ch.hindiDescription : ch.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1D313F]">
                      <span className="text-xs font-bold text-[#FDE68A] tabular-nums">
                        +{ch.rewardCoins}c · +{ch.rewardGems}g
                      </span>
                      <button
                        type="button"
                        onClick={() => onStartShadowChallenge(ch)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                          done
                            ? 'bg-[#1C3B34] hover:bg-[#234C43] text-[#6EE7B7]'
                            : 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117]'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                        <span>{done ? (hi ? 'फिर खेलें' : 'Replay') : hi ? 'चुनौती लें' : 'Attempt'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* SECRET MISSIONS & LEVEL 51 FINAL BOSS */}
          {activeTab === 'secrets' && (
            <div className="flex flex-col gap-5">
              {/* Secret Final Boss Card */}
              <div
                className={`p-5 rounded-xl border ${
                  secretBossReady
                    ? 'bg-[#1D122B] border-[#C084FC]'
                    : 'bg-[#121220] border-[#2E2542]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#E879F9]">
                      <Crown className="w-4 h-4" />
                      <span>
                        {hi
                          ? `लेवल ${SECRET_BOSS_LEVEL} · गुप्त अंतिम बॉस`
                          : `LEVEL ${SECRET_BOSS_LEVEL} · SECRET FINAL BOSS`}
                      </span>
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#FEF3C7] mt-0.5">
                      {hi ? 'प्राचीन शिल्पी (The Ancient Architect)' : 'The Ancient Architect'}
                    </h3>
                    <p className="text-xs text-[#CBD5E1] mt-1 max-w-xl leading-relaxed">
                      {hi
                        ? 'तीन रणनीतिक चरणों, रून स्विच और क्रिटिकल विंडो के साथ शैडो ट्रैप के असली स्वामी को हराएँ और सच्चा वैकल्पिक अंत व "उषा भंजक" तलवार अनलॉक करें।'
                        : 'Master 3 strategic phases, activate Rune Switches to expose critical windows, defeat the true creator of the Shadow Trap, and unlock the True Alternate Ending & Dawnbreaker blade.'}
                    </p>
                    {!secretBossReady && (
                      <div className="mt-2 text-[11px] font-semibold text-[#C4B5FD] tabular-nums">
                        {hi
                          ? `अनलॉक शर्त (कोई एक): 5 बॉस (${save.bossesDefeated.length}/5) · 5 स्मृतियाँ (${save.discoveredMemories.length}/5) · 3 गुप्त कक्ष (${save.discoveredTreasureRooms.length}/3)`
                          : `Unlock (any 1): 5 World Bosses (${save.bossesDefeated.length}/5) · 5 Memories (${save.discoveredMemories.length}/5) · 3 Treasure Rooms (${save.discoveredTreasureRooms.length}/3)`}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!secretBossReady}
                    onClick={onStartSecretBoss}
                    className={`px-5 py-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                      secretBossReady
                        ? 'bg-[#E879F9] hover:bg-[#F0ABFC] text-[#14071E] cursor-pointer'
                        : 'bg-[#1C1829] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    {secretBossReady ? (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>
                          {save.secretBossDefeated
                            ? hi
                              ? 'फिर से चुनौती दें'
                              : 'Rematch Architect'
                            : hi
                              ? 'प्राचीन शिल्पी से लड़ें'
                              : 'Challenge the Architect'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>{hi ? 'अनलॉक आवश्यक' : 'Sealed Sanctum'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 10 Secret Missions */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9FB4C2] mb-3">
                  {hi
                    ? `10 गुप्त मिशन (${save.completedSecretMissions.length}/${SECRET_MISSIONS.length})`
                    : `10 Secret Missions (${save.completedSecretMissions.length}/${SECRET_MISSIONS.length})`}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SECRET_MISSIONS.map((m) => {
                    const progress = Math.min(m.target, getSecretMissionProgress(save, m.id));
                    const completed = save.completedSecretMissions.includes(m.id);
                    const claimed = save.claimedSecretMissions.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                          claimed
                            ? 'bg-[#102421] border-[#265445]'
                            : completed
                              ? 'bg-[#1A261E] border-[#F4B942]'
                              : 'bg-[#101F29] border-[#223947]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#F8FAFC]">
                              {hi ? m.hindiTitle : m.title}
                            </span>
                            <span className="text-xs font-bold tabular-nums text-[#7DD3FC]">
                              {progress}/{m.target}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#9FB4C2] mt-1">
                            {hi ? m.hindiDescription : m.description}
                          </p>
                          <div className="h-1.5 bg-[#091219] rounded-full overflow-hidden mt-2">
                            <div
                              className="h-full rounded-full bg-[#38BDF8]"
                              style={{ width: `${Math.min(100, (progress / m.target) * 100)}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#FDE68A] tabular-nums">
                            +{m.rewardCoins}c · +{m.rewardGems}g
                          </span>
                          {claimed ? (
                            <span className="text-[11px] font-bold text-[#6EE7B7] flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              {hi ? 'प्राप्त' : 'Claimed'}
                            </span>
                          ) : completed ? (
                            <button
                              type="button"
                              onClick={() => onClaimSecretMission(m.id)}
                              className="px-3 py-1 rounded-md bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] text-xs font-bold cursor-pointer"
                            >
                              {hi ? 'पुरस्कार लें' : 'Claim'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#64748B]">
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
          )}
        </div>
      </div>
    </div>
  );
};
