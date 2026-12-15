import {
  ABILITIES,
  ACHIEVEMENTS,
  SKINS,
  TOTAL_LEVELS,
  UPGRADES,
  UPGRADE_BY_KEY,
} from './constants';
import type {
  AbilityId,
  Language,
  LevelProgress,
  SaveData,
  SkinDef,
  SkinId,
  SpecialAbilityId,
  TouchControlsMode,
  UpgradeKey,
  UpgradeLevels,
} from './types';

const STORAGE_KEY = 'shadow_trap_save_v3';
const LEGACY_KEYS = ['shadow_trap_save_v2', 'shadow_trap_save_v1'];

export function createDefaultUpgrades(): UpgradeLevels {
  return {
    dash_mastery: 0,
    shield_fortitude: 0,
    phantom_veil: 0,
    chrono_warp: 0,
    vitality_core: 0,
    treasure_magnet: 0,
  };
}

export function createDefaultSave(): SaveData {
  return {
    unlockedLevel: 1,
    totalCoins: 0,
    totalGems: 0,
    xp: 0,
    playerLevel: 1,
    ownedSkins: ['lantern_wanderer'],
    selectedSkin: 'lantern_wanderer',
    unlockedAbilities: ['double_jump', 'shadow_dash'],
    equippedSpecial: 'shadow_shield',
    upgrades: createDefaultUpgrades(),
    completedLevels: {},
    bossesDefeated: [],
    completedDailyDates: [],
    dailyStreak: 0,
    unlockedAchievements: [],
    claimedAchievements: [],
    totalAbilitiesUsed: 0,
    totalSecretsFound: 0,
    lastSavedAt: new Date().toISOString(),
    soundEnabled: true,
    musicEnabled: true,
    sfxVolume: 0.85,
    musicVolume: 0.65,
    touchControlsMode: 'auto',
    reducedShake: false,
    language: 'en',
  };
}

export function getXpForNextLevel(level: number): number {
  return 100 + (Math.max(1, level) - 1) * 65;
}

export function computeLevelStars(
  coinsCollected: number,
  totalCoins: number,
  damageTaken: number,
  secretFound: boolean,
  clearTime: number,
  isBoss: boolean,
): 1 | 2 | 3 {
  let score = 1;
  const coinRatio = totalCoins > 0 ? coinsCollected / totalCoins : 1;
  if (coinRatio >= 0.6 || damageTaken === 0 || (isBoss && damageTaken <= 1)) {
    score = 2;
  }
  if (
    (coinRatio >= 0.8 && (secretFound || clearTime <= 55)) ||
    (damageTaken === 0 && coinRatio >= 0.5) ||
    (isBoss && damageTaken <= 1 && clearTime <= 75)
  ) {
    score = 3;
  }
  return score as 1 | 2 | 3;
}

export function getTotalStars(save: SaveData): number {
  let total = 0;
  for (const p of Object.values(save.completedLevels)) {
    total += p.stars ?? 1;
  }
  return total;
}

export function getTotalUpgradeCount(upgrades: UpgradeLevels): number {
  return (
    upgrades.dash_mastery +
    upgrades.shield_fortitude +
    upgrades.phantom_veil +
    upgrades.chrono_warp +
    upgrades.vitality_core +
    upgrades.treasure_magnet
  );
}

export function getAchievementProgress(save: SaveData, achievementId: string): number {
  switch (achievementId) {
    case 'first_escape':
    case 'forest_master':
    case 'grand_escape':
      return Object.keys(save.completedLevels).length;
    case 'secret_seeker':
      return Math.max(
        save.totalSecretsFound,
        Object.values(save.completedLevels).filter((l) => l.secretFound).length,
      );
    case 'gem_hunter': {
      const levelGems = Object.values(save.completedLevels).reduce(
        (acc, l) => acc + (l.gemsCollected ?? 0),
        0,
      );
      return Math.max(save.totalGems, levelGems);
    }
    case 'boss_slayer_1':
    case 'boss_slayer_all':
      return save.bossesDefeated.length;
    case 'star_collector':
      return getTotalStars(save);
    case 'ability_adept':
      return save.totalAbilitiesUsed;
    case 'daily_challenger':
      return save.completedDailyDates.length;
    case 'hero_collector':
      return save.ownedSkins.length;
    case 'upgrade_smith':
      return getTotalUpgradeCount(save.upgrades);
    default:
      return 0;
  }
}

export function evaluateAchievements(save: SaveData): SaveData {
  const unlocked = new Set(save.unlockedAchievements);
  let changed = false;
  for (const ach of ACHIEVEMENTS) {
    if (!unlocked.has(ach.id) && getAchievementProgress(save, ach.id) >= ach.target) {
      unlocked.add(ach.id);
      changed = true;
    }
  }
  if (!changed) return save;
  return { ...save, unlockedAchievements: Array.from(unlocked) };
}

export function claimAchievementReward(
  save: SaveData,
  achievementId: string,
): { nextSave: SaveData; claimed: boolean } {
  const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!ach) return { nextSave: save, claimed: false };
  if (!save.unlockedAchievements.includes(achievementId)) {
    return { nextSave: save, claimed: false };
  }
  if (save.claimedAchievements.includes(achievementId)) {
    return { nextSave: save, claimed: false };
  }
  const updated: SaveData = {
    ...save,
    totalCoins: save.totalCoins + ach.rewardCoins,
    totalGems: save.totalGems + ach.rewardGems,
    claimedAchievements: [...save.claimedAchievements, achievementId],
    lastSavedAt: new Date().toISOString(),
  };
  return { nextSave: evaluateAchievements(updated), claimed: true };
}

export function sanitizeSaveData(parsed: Partial<SaveData>): SaveData {
  const fallback = createDefaultSave();
  const ownedSkins: SkinId[] = Array.isArray(parsed.ownedSkins)
    ? (Array.from(new Set(parsed.ownedSkins.filter((s) => SKINS.some((k) => k.id === s)))) as SkinId[])
    : ['lantern_wanderer'];
  if (!ownedSkins.includes('lantern_wanderer')) ownedSkins.unshift('lantern_wanderer');

  const selectedSkin: SkinId =
    parsed.selectedSkin && ownedSkins.includes(parsed.selectedSkin)
      ? parsed.selectedSkin
      : 'lantern_wanderer';

  const unlockedAbilities: AbilityId[] = Array.isArray(parsed.unlockedAbilities)
    ? (Array.from(
        new Set(parsed.unlockedAbilities.filter((a) => ABILITIES.some((def) => def.id === a))),
      ) as AbilityId[])
    : ['double_jump', 'shadow_dash'];
  if (!unlockedAbilities.includes('double_jump')) unlockedAbilities.unshift('double_jump');
  if (!unlockedAbilities.includes('shadow_dash')) unlockedAbilities.push('shadow_dash');

  const validSpecials: SpecialAbilityId[] = ['shadow_shield', 'invisibility', 'time_slow'];
  const equippedSpecial: SpecialAbilityId =
    parsed.equippedSpecial && validSpecials.includes(parsed.equippedSpecial)
      ? parsed.equippedSpecial
      : 'shadow_shield';

  const rawUpgrades = parsed.upgrades ?? ({} as Partial<UpgradeLevels>);
  const upgrades: UpgradeLevels = {
    dash_mastery: Math.max(0, Math.min(3, Math.floor(Number(rawUpgrades.dash_mastery) || 0))),
    shield_fortitude: Math.max(0, Math.min(3, Math.floor(Number(rawUpgrades.shield_fortitude) || 0))),
    phantom_veil: Math.max(0, Math.min(3, Math.floor(Number(rawUpgrades.phantom_veil) || 0))),
    chrono_warp: Math.max(0, Math.min(3, Math.floor(Number(rawUpgrades.chrono_warp) || 0))),
    vitality_core: Math.max(0, Math.min(2, Math.floor(Number(rawUpgrades.vitality_core) || 0))),
    treasure_magnet: Math.max(0, Math.min(3, Math.floor(Number(rawUpgrades.treasure_magnet) || 0))),
  };

  const completedLevels: Record<number, LevelProgress> = {};
  if (parsed.completedLevels && typeof parsed.completedLevels === 'object') {
    for (const [k, v] of Object.entries(parsed.completedLevels)) {
      const num = Number(k);
      if (num >= 1 && num <= TOTAL_LEVELS && v && typeof v === 'object') {
        const raw = v as Partial<LevelProgress>;
        completedLevels[num] = {
          bestTime: Math.max(0.1, Number(raw.bestTime) || 30),
          coinsCollected: Math.max(0, Math.floor(Number(raw.coinsCollected) || 0)),
          totalCoins: Math.max(0, Math.floor(Number(raw.totalCoins) || 0)),
          gemsCollected: Math.max(0, Math.floor(Number(raw.gemsCollected) || 0)),
          stars: (Math.max(1, Math.min(3, Math.floor(Number(raw.stars) || 1))) as 1 | 2 | 3),
          secretFound: Boolean(raw.secretFound),
        };
      }
    }
  }

  const bossesDefeated = Array.isArray(parsed.bossesDefeated)
    ? Array.from(
        new Set(
          parsed.bossesDefeated
            .map((n) => Math.floor(Number(n)))
            .filter((n) => n >= 1 && n <= TOTAL_LEVELS),
        ),
      )
    : [];

  const completedDailyDates = Array.isArray(parsed.completedDailyDates)
    ? Array.from(new Set(parsed.completedDailyDates.filter((s) => typeof s === 'string')))
    : [];

  const unlockedAchievements = Array.isArray(parsed.unlockedAchievements)
    ? Array.from(new Set(parsed.unlockedAchievements.filter((s) => typeof s === 'string')))
    : [];

  const claimedAchievements = Array.isArray(parsed.claimedAchievements)
    ? Array.from(new Set(parsed.claimedAchievements.filter((s) => typeof s === 'string')))
    : [];

  const touchMode: TouchControlsMode =
    parsed.touchControlsMode === 'on' || parsed.touchControlsMode === 'off'
      ? parsed.touchControlsMode
      : 'auto';

  const base: SaveData = {
    unlockedLevel: Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(parsed.unlockedLevel) || 1))),
    totalCoins: Math.max(0, Math.floor(Number(parsed.totalCoins) || 0)),
    totalGems: Math.max(0, Math.floor(Number(parsed.totalGems) || 0)),
    xp: Math.max(0, Math.floor(Number(parsed.xp) || 0)),
    playerLevel: Math.max(1, Math.floor(Number(parsed.playerLevel) || 1)),
    ownedSkins,
    selectedSkin,
    unlockedAbilities,
    equippedSpecial,
    upgrades,
    completedLevels,
    bossesDefeated,
    completedDailyDates,
    dailyStreak: Math.max(0, Math.floor(Number(parsed.dailyStreak) || 0)),
    unlockedAchievements,
    claimedAchievements,
    totalAbilitiesUsed: Math.max(0, Math.floor(Number(parsed.totalAbilitiesUsed) || 0)),
    totalSecretsFound: Math.max(0, Math.floor(Number(parsed.totalSecretsFound) || 0)),
    lastSavedAt: typeof parsed.lastSavedAt === 'string' ? parsed.lastSavedAt : fallback.lastSavedAt,
    soundEnabled: parsed.soundEnabled !== false,
    musicEnabled: parsed.musicEnabled !== false,
    sfxVolume: Math.max(0, Math.min(1, parsed.sfxVolume === undefined ? 0.85 : Number(parsed.sfxVolume))),
    musicVolume: Math.max(
      0,
      Math.min(1, parsed.musicVolume === undefined ? 0.65 : Number(parsed.musicVolume)),
    ),
    touchControlsMode: touchMode,
    reducedShake: Boolean(parsed.reducedShake),
    language: parsed.language === 'hi' ? 'hi' : 'en',
  };

  return evaluateAchievements(applyAutoMilestoneUnlocks(base));
}

export function loadSaveData(): SaveData {
  const fallback = createDefaultSave();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const legacy of LEGACY_KEYS) {
        raw = window.localStorage.getItem(legacy);
        if (raw) break;
      }
    }
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return sanitizeSaveData(parsed);
  } catch {
    return fallback;
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const payload: SaveData = { ...data, lastSavedAt: new Date().toISOString() };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    }
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function exportSaveCode(save: SaveData): string {
  const json = JSON.stringify(save);
  if (typeof btoa === 'function') {
    return btoa(unescape(encodeURIComponent(json)));
  }
  return Buffer.from(json, 'utf8').toString('base64');
}

export function importSaveCode(
  code: string,
): { ok: true; save: SaveData } | { ok: false; error: string } {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: 'Save code is empty' };
  try {
    const json =
      typeof atob === 'function'
        ? decodeURIComponent(escape(atob(trimmed)))
        : Buffer.from(trimmed, 'base64').toString('utf8');
    const parsed = JSON.parse(json) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.unlockedLevel !== 'number') {
      return { ok: false, error: 'Invalid SHADOW TRAP save format' };
    }
    return { ok: true, save: sanitizeSaveData(parsed) };
  } catch {
    return { ok: false, error: 'Corrupted or invalid save code' };
  }
}

export function isMilestoneMetForSkin(save: SaveData, skin: SkinDef): boolean {
  if (!skin.milestoneType || !skin.milestoneTarget) return false;
  if (skin.milestoneType === 'levels_count') {
    return Object.keys(save.completedLevels).length >= skin.milestoneTarget;
  }
  if (skin.milestoneType === 'boss_count') {
    return save.bossesDefeated.length >= skin.milestoneTarget;
  }
  if (skin.milestoneType === 'daily_count') {
    return save.completedDailyDates.length >= skin.milestoneTarget;
  }
  return false;
}

export function applyAutoMilestoneUnlocks(save: SaveData): SaveData {
  const owned = new Set<SkinId>(save.ownedSkins);
  const abilities = new Set<AbilityId>(save.unlockedAbilities);
  let changed = false;

  for (const skin of SKINS) {
    if (!owned.has(skin.id) && isMilestoneMetForSkin(save, skin)) {
      owned.add(skin.id);
      changed = true;
    }
  }

  for (const ab of ABILITIES) {
    if (!abilities.has(ab.id) && save.unlockedLevel >= ab.unlockLevel) {
      abilities.add(ab.id);
      changed = true;
    }
  }

  if (!changed) return save;
  return {
    ...save,
    ownedSkins: Array.from(owned),
    unlockedAbilities: Array.from(abilities),
  };
}

function addPlayerXp(save: SaveData, amount: number): { nextSave: SaveData; leveledUpTo: number | null } {
  let xp = save.xp + amount;
  let lvl = save.playerLevel;
  let bonusCoins = 0;
  let bonusGems = 0;
  let leveledUpTo: number | null = null;

  while (xp >= getXpForNextLevel(lvl)) {
    xp -= getXpForNextLevel(lvl);
    lvl += 1;
    bonusCoins += 20;
    bonusGems += 1;
    leveledUpTo = lvl;
  }

  return {
    nextSave: {
      ...save,
      xp,
      playerLevel: lvl,
      totalCoins: save.totalCoins + bonusCoins,
      totalGems: save.totalGems + bonusGems,
    },
    leveledUpTo,
  };
}

export function recordLevelVictory(
  save: SaveData,
  levelNumber: number,
  clearTime: number,
  coinsCollected: number,
  totalCoins: number,
  secretFound: boolean,
  bossDefeated = false,
  extras?: {
    gemsCollected?: number;
    damageTaken?: number;
    abilitiesUsed?: number;
    secretsFoundCount?: number;
  },
): {
  nextSave: SaveData;
  newlyUnlockedLevel: number | null;
  stars: 1 | 2 | 3;
  xpEarned: number;
  leveledUpTo: number | null;
  newlyUnlockedAbilities: AbilityId[];
} {
  const gemsCollected = extras?.gemsCollected ?? 0;
  const damageTaken = extras?.damageTaken ?? 0;
  const abilitiesUsed = extras?.abilitiesUsed ?? 0;
  const secretsFoundCount = extras?.secretsFoundCount ?? (secretFound ? 1 : 0);

  const stars = computeLevelStars(
    coinsCollected,
    totalCoins,
    damageTaken,
    secretFound,
    clearTime,
    bossDefeated,
  );

  const prev = save.completedLevels[levelNumber];
  const merged: LevelProgress = {
    bestTime: prev ? Math.min(prev.bestTime, clearTime) : clearTime,
    coinsCollected: prev ? Math.max(prev.coinsCollected, coinsCollected) : coinsCollected,
    totalCoins,
    gemsCollected: prev ? Math.max(prev.gemsCollected, gemsCollected) : gemsCollected,
    stars: prev ? (Math.max(prev.stars, stars) as 1 | 2 | 3) : stars,
    secretFound: Boolean(prev?.secretFound || secretFound),
  };

  const nextUnlocked = Math.min(TOTAL_LEVELS, Math.max(save.unlockedLevel, levelNumber + 1));
  const newlyUnlockedLevel = nextUnlocked > save.unlockedLevel ? nextUnlocked : null;
  const isFirstBossKill = bossDefeated && !save.bossesDefeated.includes(levelNumber);
  const bossesDefeated = isFirstBossKill ? [...save.bossesDefeated, levelNumber] : save.bossesDefeated;

  const bossBonusCoins = bossDefeated ? 30 : 0;
  const bossBonusGems = bossDefeated ? 3 : 0;
  const xpEarned = 45 + stars * 20 + (bossDefeated ? 120 : 0) + coinsCollected * 2 + gemsCollected * 15;

  const prevAbilities = new Set(save.unlockedAbilities);

  let updated: SaveData = {
    ...save,
    unlockedLevel: nextUnlocked,
    totalCoins: save.totalCoins + coinsCollected + bossBonusCoins,
    totalGems: save.totalGems + gemsCollected + bossBonusGems,
    bossesDefeated,
    totalAbilitiesUsed: save.totalAbilitiesUsed + abilitiesUsed,
    totalSecretsFound: save.totalSecretsFound + secretsFoundCount,
    lastSavedAt: new Date().toISOString(),
    completedLevels: {
      ...save.completedLevels,
      [levelNumber]: merged,
    },
  };

  const xpRes = addPlayerXp(updated, xpEarned);
  updated = applyAutoMilestoneUnlocks(xpRes.nextSave);
  updated = evaluateAchievements(updated);

  const newlyUnlockedAbilities = updated.unlockedAbilities.filter((a) => !prevAbilities.has(a));

  return {
    nextSave: updated,
    newlyUnlockedLevel,
    stars,
    xpEarned,
    leveledUpTo: xpRes.leveledUpTo,
    newlyUnlockedAbilities,
  };
}

export function recordDailyChallengeCompletion(
  save: SaveData,
  challengeId: string,
  rewardCoins: number,
): { nextSave: SaveData; alreadyCompleted: boolean } {
  if (save.completedDailyDates.includes(challengeId)) {
    return { nextSave: save, alreadyCompleted: true };
  }
  let updated: SaveData = {
    ...save,
    totalCoins: save.totalCoins + rewardCoins,
    totalGems: save.totalGems + 2,
    completedDailyDates: [...save.completedDailyDates, challengeId],
    dailyStreak: save.dailyStreak + 1,
    lastSavedAt: new Date().toISOString(),
  };
  updated = applyAutoMilestoneUnlocks(updated);
  updated = evaluateAchievements(updated);
  return { nextSave: updated, alreadyCompleted: false };
}

export function awardRunResources(
  save: SaveData,
  coinsCollected: number,
  gemsCollected = 0,
  abilitiesUsed = 0,
): SaveData {
  if (coinsCollected <= 0 && gemsCollected <= 0 && abilitiesUsed <= 0) return save;
  return evaluateAchievements({
    ...save,
    totalCoins: save.totalCoins + Math.max(0, coinsCollected),
    totalGems: save.totalGems + Math.max(0, gemsCollected),
    totalAbilitiesUsed: save.totalAbilitiesUsed + Math.max(0, abilitiesUsed),
    lastSavedAt: new Date().toISOString(),
  });
}

export function awardRunCoins(save: SaveData, coinsCollected: number): SaveData {
  return awardRunResources(save, coinsCollected, 0, 0);
}

export function unlockOrEquipAbility(
  save: SaveData,
  abilityId: AbilityId,
): { nextSave: SaveData; success: boolean; reason?: string } {
  const def = ABILITIES.find((a) => a.id === abilityId);
  if (!def) return { nextSave: save, success: false, reason: 'Unknown ability' };

  const alreadyUnlocked = save.unlockedAbilities.includes(abilityId);
  if (alreadyUnlocked) {
    if (def.isSpecial) {
      return {
        nextSave: {
          ...save,
          equippedSpecial: abilityId as SpecialAbilityId,
          lastSavedAt: new Date().toISOString(),
        },
        success: true,
      };
    }
    return { nextSave: save, success: true };
  }

  if (save.totalCoins < def.unlockCostCoins || save.totalGems < def.unlockCostGems) {
    return { nextSave: save, success: false, reason: 'Not enough Coins or Gems' };
  }

  const nextSave: SaveData = evaluateAchievements({
    ...save,
    totalCoins: save.totalCoins - def.unlockCostCoins,
    totalGems: save.totalGems - def.unlockCostGems,
    unlockedAbilities: [...save.unlockedAbilities, abilityId],
    equippedSpecial: def.isSpecial ? (abilityId as SpecialAbilityId) : save.equippedSpecial,
    lastSavedAt: new Date().toISOString(),
  });
  return { nextSave, success: true };
}

export function getUpgradeCost(key: UpgradeKey, currentLevel: number): { coins: number; gems: number } {
  const def = UPGRADE_BY_KEY[key];
  const nextLevel = currentLevel + 1;
  return {
    coins: def.baseCostCoins + currentLevel * def.costStepCoins,
    gems: nextLevel >= def.gemCostFromLevel ? nextLevel - def.gemCostFromLevel + 1 : 0,
  };
}

export function purchaseUpgrade(
  save: SaveData,
  key: UpgradeKey,
): { nextSave: SaveData; success: boolean; reason?: string } {
  const def = UPGRADE_BY_KEY[key];
  if (!def) return { nextSave: save, success: false, reason: 'Unknown upgrade' };

  const current = save.upgrades[key];
  if (current >= def.maxLevel) {
    return { nextSave: save, success: false, reason: 'Max level reached' };
  }

  const cost = getUpgradeCost(key, current);
  if (save.totalCoins < cost.coins || save.totalGems < cost.gems) {
    return { nextSave: save, success: false, reason: 'Not enough Coins or Gems' };
  }

  const nextSave = evaluateAchievements({
    ...save,
    totalCoins: save.totalCoins - cost.coins,
    totalGems: save.totalGems - cost.gems,
    upgrades: {
      ...save.upgrades,
      [key]: current + 1,
    },
    lastSavedAt: new Date().toISOString(),
  });

  return { nextSave, success: true };
}

export function purchaseOrEquipSkin(
  save: SaveData,
  skinId: SkinId,
): { nextSave: SaveData; success: boolean; reason?: string } {
  const skin = SKINS.find((s) => s.id === skinId);
  if (!skin) return { nextSave: save, success: false, reason: 'Unknown character' };

  if (save.ownedSkins.includes(skinId)) {
    return {
      nextSave: { ...save, selectedSkin: skinId, lastSavedAt: new Date().toISOString() },
      success: true,
    };
  }

  if (isMilestoneMetForSkin(save, skin)) {
    return {
      nextSave: evaluateAchievements({
        ...save,
        ownedSkins: [...save.ownedSkins, skinId],
        selectedSkin: skinId,
        lastSavedAt: new Date().toISOString(),
      }),
      success: true,
    };
  }

  if (save.totalCoins < skin.cost) {
    return { nextSave: save, success: false, reason: 'Not enough coins' };
  }

  return {
    nextSave: evaluateAchievements({
      ...save,
      totalCoins: save.totalCoins - skin.cost,
      ownedSkins: [...save.ownedSkins, skinId],
      selectedSkin: skinId,
      lastSavedAt: new Date().toISOString(),
    }),
    success: true,
  };
}

export function toggleLanguage(save: SaveData, lang: Language): SaveData {
  return { ...save, language: lang };
}

export { UPGRADES };
