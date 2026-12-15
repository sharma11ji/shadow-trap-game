import { BOSS_LEVELS } from './constants';
import type { DailyChallengeDef, DailyModifierId, RunSnapshot } from './types';

function hashDate(dateKey: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengesForDate(
  dateKey: string,
  unlockedLevel: number,
): DailyChallengeDef[] {
  const seed = hashDate(dateKey);
  const maxReachable = Math.max(5, Math.min(50, unlockedLevel + 3));

  // Challenge 1: Swift Shadow Speed Trial (reachable early/mid stage)
  const lvl1 = ((seed % Math.min(maxReachable, 25)) || 1) + (seed % 2 === 0 ? 0 : 1);
  const safeLvl1 = Math.max(1, Math.min(50, BOSS_LEVELS.includes(lvl1 as 10 | 20 | 30 | 40 | 50) ? lvl1 - 1 : lvl1));

  // Challenge 2: Treasure Rush (collect at least 6 coins in a curated stage)
  const lvl2Raw = (((seed >>> 5) % maxReachable) + 2);
  const safeLvl2 = Math.max(2, Math.min(50, BOSS_LEVELS.includes(lvl2Raw as 10 | 20 | 30 | 40 | 50) ? lvl2Raw - 1 : lvl2Raw));

  // Challenge 3: Boss / No-Hit Mastery Trial
  const bossIdx = (seed >>> 11) % BOSS_LEVELS.length;
  const bossCandidate = BOSS_LEVELS[Math.min(bossIdx, Math.floor((unlockedLevel - 1) / 10))];
  const useBossTrial = unlockedLevel >= 10 || seed % 2 === 0;

  const thirdChallenge: DailyChallengeDef = useBossTrial
    ? {
        dateKey,
        id: `${dateKey}:boss_slayer`,
        title: `Boss Trial: Level ${bossCandidate}`,
        hindiTitle: `बॉस चुनौती: लेवल ${bossCandidate}`,
        description: `Enter Arena ${bossCandidate} and vanquish the World Boss to claim the Shadow Bounty.`,
        hindiDescription: `लेवल ${bossCandidate} के बॉस को हराकर विशेष इनाम जीतें।`,
        levelNumber: bossCandidate,
        modifier: 'boss_slayer',
        rewardCoins: 35,
      }
    : {
        dateKey,
        id: `${dateKey}:no_hit_trial`,
        title: `Untouched Escape · Level ${Math.min(5, Math.max(2, (seed % 4) + 2))}`,
        hindiTitle: `अजेय चुनौती · लेवल ${Math.min(5, Math.max(2, (seed % 4) + 2))}`,
        description: 'Escape the stage without losing a single Heart to earn the Ghost Mastery reward.',
        hindiDescription: 'बिना एक भी जीवन गँवाए लेवल पूरा करें।',
        levelNumber: Math.min(5, Math.max(2, (seed % 4) + 2)),
        modifier: 'no_hit_trial',
        rewardCoins: 30,
      };

  const c1: DailyChallengeDef = {
    dateKey,
    id: `${dateKey}:swift_shadow`,
    title: `Swift Shadow · Level ${safeLvl1}`,
    hindiTitle: `तेज़ छाया दौड़ · लेवल ${safeLvl1}`,
    description: 'Shadow Copy awakens 0.5s faster. Escape the Exit Gate before it catches you!',
    hindiDescription: 'Shadow Copy 0.5s पहले जागेगी — बचकर दरवाजे तक पहुँचें!',
    levelNumber: safeLvl1,
    modifier: 'swift_shadow',
    rewardCoins: 20,
    maxTimeSec: 65,
  };

  const c2: DailyChallengeDef = {
    dateKey,
    id: `${dateKey}:coin_rush`,
    title: `Treasure Rush · Level ${safeLvl2}`,
    hindiTitle: `खज़ाना खोज · लेवल ${safeLvl2}`,
    description: 'Collect at least 6 Coins (including secret paths) and escape the level.',
    hindiDescription: 'कम से कम 6 सिक्के इकट्ठा करके लेवल जीतें।',
    levelNumber: safeLvl2,
    modifier: 'coin_rush',
    rewardCoins: 25,
    targetCoins: 6,
  };

  return [c1, c2, thirdChallenge];
}

export function evaluateDailyChallengeSuccess(
  challenge: DailyChallengeDef,
  snapshot: Omit<RunSnapshot, 'dailyChallengeId' | 'dailyCompleted' | 'dailyRewardCoins'>,
): boolean {
  if (snapshot.outcome !== 'victory') return false;
  if (snapshot.levelNumber !== challenge.levelNumber) return false;

  const mod: DailyModifierId = challenge.modifier;
  if (mod === 'swift_shadow') {
    return challenge.maxTimeSec ? snapshot.clearTime <= challenge.maxTimeSec : true;
  }
  if (mod === 'coin_rush') {
    return snapshot.coinsCollected >= (challenge.targetCoins ?? 5);
  }
  if (mod === 'no_hit_trial') {
    return snapshot.damageTaken === 0;
  }
  if (mod === 'boss_slayer') {
    return Boolean(snapshot.bossDefeatedName);
  }
  return true;
}
