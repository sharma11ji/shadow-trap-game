import {
  ABILITY_BY_ID,
  PHYSICS,
  SKIN_BY_ID,
  TOTAL_LEVELS,
  WORLD_BY_ID,
} from './constants';
import { evaluateDailyChallengeSuccess } from './daily';
import { computeLevelStars, createDefaultUpgrades } from './storage';
import type {
  AbilityId,
  DailyChallengeDef,
  DashGhost,
  FloatingText,
  GameEventType,
  HazardPuddle,
  HudSnapshot,
  InputState,
  LevelDef,
  Particle,
  RunSnapshot,
  RuntimeBoss,
  RuntimeEnemy,
  RuntimeHiddenWall,
  RuntimeJumpPad,
  RuntimePlatform,
  RuntimeTrap,
  ShadowProjectile,
  ShockwaveRing,
  SimulationConfig,
  SimulationState,
  SkinId,
  SpecialAbilityId,
} from './types';

const SPECIAL_ORDER: SpecialAbilityId[] = ['shadow_shield', 'invisibility', 'time_slow'];

function createParticlePool(): Particle[] {
  return Array.from({ length: PHYSICS.maxParticles }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 1,
    size: 4,
    color: '#ffffff',
    gravity: 0,
  }));
}

function createProjectilePool(): ShadowProjectile[] {
  return Array.from({ length: PHYSICS.maxProjectiles }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    radius: 8,
    gravity: 0,
    color: '#A855F7',
  }));
}

function createPuddlePool(): HazardPuddle[] {
  return Array.from({ length: PHYSICS.maxPuddles }, () => ({
    active: false,
    x: 0,
    y: 0,
    w: 54,
    life: 0,
    maxLife: 2.2,
  }));
}

function createShockwavePool(): ShockwaveRing[] {
  return Array.from({ length: PHYSICS.maxShockwaves }, () => ({
    active: false,
    x: 0,
    y: 0,
    radius: 6,
    maxRadius: 120,
    life: 0,
    maxLife: 0.45,
    color: '#F43F5E',
  }));
}

function createDashGhostPool(): DashGhost[] {
  return Array.from({ length: PHYSICS.maxDashGhosts }, () => ({
    active: false,
    x: 0,
    y: 0,
    facing: 1,
    life: 0,
    maxLife: 0.22,
    color: '#38BDF8',
  }));
}

function createFloatingTextPool(): FloatingText[] {
  return Array.from({ length: PHYSICS.maxFloatingTexts }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: -36,
    life: 0,
    maxLife: 1,
    text: '',
    color: '#FDE68A',
  }));
}

export function spawnParticles(
  sim: SimulationState,
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  gravity = 260,
  sizeMin = 2.5,
  sizeMax = 5.5,
): void {
  for (let i = 0; i < count; i++) {
    const p = sim.particles[sim.particleCursor];
    sim.particleCursor = (sim.particleCursor + 1) % sim.particles.length;
    const angle = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.7;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * spd;
    p.vy = Math.sin(angle) * spd - 35;
    p.maxLife = 0.28 + Math.random() * 0.4;
    p.life = p.maxLife;
    p.size = sizeMin + Math.random() * (sizeMax - sizeMin);
    p.color = color;
    p.gravity = gravity;
  }
}

export function spawnShockwave(
  sim: SimulationState,
  x: number,
  y: number,
  maxRadius: number,
  color: string,
  duration = 0.45,
): void {
  const slot = sim.shockwaves.find((s) => !s.active) ?? sim.shockwaves[0];
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.radius = 8;
  slot.maxRadius = maxRadius;
  slot.maxLife = duration;
  slot.life = duration;
  slot.color = color;
}

function spawnDashGhost(sim: SimulationState, x: number, y: number, facing: 1 | -1, color: string): void {
  const slot = sim.dashGhosts.find((g) => !g.active) ?? sim.dashGhosts[0];
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.facing = facing;
  slot.maxLife = 0.24;
  slot.life = 0.24;
  slot.color = color;
}

export function spawnFloatingText(
  sim: SimulationState,
  x: number,
  y: number,
  text: string,
  color: string,
): void {
  const slot = sim.floatingTexts.find((f) => !f.active) ?? sim.floatingTexts[0];
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.vy = -44;
  slot.maxLife = 1.1;
  slot.life = 1.1;
  slot.text = text;
  slot.color = color;
}

function pushEvent(sim: SimulationState, type: GameEventType, intensity = 1): void {
  sim.events.push({ type, intensity });
}

function addTrauma(sim: SimulationState, amount: number): void {
  const mult = sim.reducedShake ? 0.25 : 1;
  sim.trauma = Math.min(1, sim.trauma + amount * mult);
}

function createScarf(x: number, y: number): Array<{ x: number; y: number }> {
  return Array.from({ length: 6 }, (_, i) => ({ x: x - i * 5, y: y + i * 1.5 }));
}

function getEffectiveShadowDelay(sim: SimulationState): number {
  const perk = SKIN_BY_ID[sim.skinId].perk;
  const dailyOffset = sim.dailyChallenge?.modifier === 'swift_shadow' ? -0.5 : 0;
  return Math.max(1.3, sim.level.shadowDelay + perk.shadowDelayBonus + dailyOffset);
}

export function createSimulation(
  level: LevelDef,
  configOrSkinId: SkinId | Partial<SimulationConfig> = 'lantern_wanderer',
  dailyChallengeArg: DailyChallengeDef | null = null,
): SimulationState {
  const cfg: Partial<SimulationConfig> =
    typeof configOrSkinId === 'string'
      ? { skinId: configOrSkinId, dailyChallenge: dailyChallengeArg }
      : configOrSkinId;

  const skinId: SkinId = cfg.skinId ?? 'lantern_wanderer';
  const dailyChallenge = cfg.dailyChallenge !== undefined ? cfg.dailyChallenge : dailyChallengeArg;
  const upgrades = cfg.upgrades ? { ...createDefaultUpgrades(), ...cfg.upgrades } : createDefaultUpgrades();
  const unlockedList: AbilityId[] = cfg.unlockedAbilities
    ? Array.from(new Set(cfg.unlockedAbilities))
    : ['double_jump', 'shadow_dash'];
  const unlockedAbilities = new Set<AbilityId>(unlockedList);
  const equippedSpecial: SpecialAbilityId = cfg.equippedSpecial ?? 'shadow_shield';
  const reducedShake = Boolean(cfg.reducedShake);

  const skin = SKIN_BY_ID[skinId];
  const maxHearts = 3 + skin.perk.extraHearts + upgrades.vitality_core;
  const dashMaxCooldown = Math.max(0.65, PHYSICS.dashBaseCooldown - upgrades.dash_mastery * 0.22);
  const maxAirJumps = unlockedAbilities.has('double_jump') ? 1 : 0;
  const specialDef = ABILITY_BY_ID[equippedSpecial];

  const platforms: RuntimePlatform[] = level.platforms.map((p) => ({
    ...p,
    baseX: p.x,
    baseY: p.y,
    vx: 0,
    vy: 0,
    movePhase: 0,
    crumbleState: 'solid',
    crumbleTimer: 0,
  }));

  const hiddenWalls: RuntimeHiddenWall[] = level.hiddenWalls.map((hw) => ({
    ...hw,
    revealed: false,
    alpha: 1,
  }));

  const jumpPads: RuntimeJumpPad[] = (level.jumpPads ?? []).map((jp) => ({
    ...jp,
    bounceTimer: 0,
  }));

  const traps: RuntimeTrap[] = level.traps.map((t) => ({
    ...t,
    timer: t.cycleOffset ?? 0,
    state: t.kind === 'spikes' ? 'active' : 'idle',
    bobX: t.x,
    bobY: t.y + (t.armLength ?? 160),
    angle: 0,
  }));

  const enemies: RuntimeEnemy[] = level.enemies.map((e) => ({
    ...e,
    vx: (e.speed ?? 100) * (e.kind === 'sentinel' || e.kind === 'crusher' ? 0 : 1),
    vy: 0,
    facing: e.kind === 'sentinel' ? -1 : 1,
    baseY: e.y,
    state: 'patrol',
    stateTimer: 1.0,
    animPhase: 0,
    aimX: e.x - 100,
    aimY: e.y,
    blinkTargetX: e.x,
    blinkTargetY: e.y,
    alertTimer: 0,
    jumpCooldown: 0,
    onGround: true,
  }));

  const boss: RuntimeBoss | null = level.boss
    ? {
        ...level.boss,
        hp: level.boss.maxHp,
        vx: 0,
        vy: 0,
        w: 76,
        h: 88,
        facing: -1,
        phase: 1,
        state: 'intro',
        stateTimer: 1.25,
        introBannerTimer: 0,
        attackCounter: 0,
        hitFlashTimer: 0,
        invulnTimer: 0,
        animPhase: 0,
        defeatTimer: 0,
        sealX: (level.boss.arenaMinX + level.boss.arenaMaxX) * 0.5,
        sealY: level.boss.floorY,
        sealActive: false,
      }
    : null;

  return {
    level,
    skinId,
    unlockedAbilities,
    upgrades,
    reducedShake,
    dailyChallenge,
    phase: 'playing',
    player: {
      x: level.spawnX,
      y: level.spawnY,
      vx: 0,
      vy: 0,
      w: PHYSICS.playerWidth,
      h: PHYSICS.playerHeight,
      facing: 1,
      onGround: false,
      onWallDir: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      wallJumpLockTimer: 0,
      airJumpsLeft: maxAirJumps,
      maxAirJumps,
      dashTimer: 0,
      dashCooldown: 0,
      dashMaxCooldown,
      slideTimer: 0,
      isSliding: false,
      shieldCharges: 0,
      shieldTimer: 0,
      invisTimer: 0,
      timeSlowTimer: 0,
      specialCooldown: 0,
      specialMaxCooldown: specialDef.cooldown || 10,
      equippedSpecial,
      invulnTimer: 0,
      hitFlashTimer: 0,
      scaleX: 1,
      scaleY: 1,
      walkDist: 0,
      hearts: maxHearts,
      maxHearts,
      scarfPoints: createScarf(level.spawnX, level.spawnY + 12),
      hasMovedSinceReset: false,
      animState: 'alive',
      animTimer: 0,
      respawnSpiralTimer: 0,
    },
    shadow: {
      active: false,
      warningTimer: 0,
      elapsedMoving: 0,
      x: level.spawnX,
      y: level.spawnY,
      facing: 1,
      onWall: false,
      inAir: false,
      trail: [],
      headIndex: 0,
      pulsePhase: 0,
    },
    platforms,
    hiddenWalls,
    jumpPads,
    traps,
    enemies,
    boss,
    projectiles: createProjectilePool(),
    puddles: createPuddlePool(),
    shockwaves: createShockwavePool(),
    dashGhosts: createDashGhostPool(),
    keysCollected: new Set<string>(),
    coinsCollected: new Set<string>(),
    gemsCollected: new Set<string>(),
    checkpointsActivated: new Set<string>(),
    respawnX: level.spawnX,
    respawnY: level.spawnY,
    gateUnlocked: level.keys.length === 0 && !boss,
    elapsedTime: 0,
    worldTimeScale: 1,
    damageTaken: 0,
    abilitiesUsedThisRun: 0,
    hitstopTimer: 0,
    trauma: 0,
    cameraX: Math.max(0, level.spawnX - 320),
    cameraY: 0,
    defeatReason: '',
    endDelayTimer: 0,
    pendingEndPhase: null,
    particles: createParticlePool(),
    particleCursor: 0,
    floatingTexts: createFloatingTextPool(),
    stepSoundTimer: 0,
    events: [],
  };
}

export function resetShadowTrail(sim: SimulationState, originX: number, originY: number): void {
  sim.shadow.active = false;
  sim.shadow.warningTimer = 0;
  sim.shadow.elapsedMoving = 0;
  sim.shadow.x = originX;
  sim.shadow.y = originY;
  sim.shadow.trail = [];
  sim.shadow.headIndex = 0;
  sim.player.hasMovedSinceReset = false;
}

export function resetPlayerToCheckpoint(sim: SimulationState): void {
  const p = sim.player;
  p.x = sim.respawnX;
  p.y = sim.respawnY;
  p.vx = 0;
  p.vy = 0;
  p.h = PHYSICS.playerHeight;
  p.isSliding = false;
  p.slideTimer = 0;
  p.dashTimer = 0;
  p.onGround = false;
  p.onWallDir = 0;
  p.coyoteTimer = 0;
  p.jumpBufferTimer = 0;
  p.wallJumpLockTimer = 0;
  p.airJumpsLeft = p.maxAirJumps;
  p.invulnTimer = 1.15;
  p.hitFlashTimer = 0.14;
  p.scaleX = 0.72;
  p.scaleY = 1.28;
  p.animState = 'alive';
  p.respawnSpiralTimer = 0.65;
  p.scarfPoints = createScarf(p.x + p.w * 0.5, p.y + 12);

  for (const plat of sim.platforms) {
    if (plat.kind === 'crumble') {
      plat.crumbleState = 'solid';
      plat.crumbleTimer = 0;
    }
  }
  for (const proj of sim.projectiles) proj.active = false;
  for (const pud of sim.puddles) pud.active = false;

  spawnShockwave(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 76, '#FBBF24', 0.42);
  spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 16, '#FDE047', 40, 160, -60, 2.5, 5);
  resetShadowTrail(sim, sim.respawnX, sim.respawnY);
}

function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function triggerPlayerHit(sim: SimulationState, reason: string): void {
  const p = sim.player;
  if (p.invulnTimer > 0 || sim.pendingEndPhase !== null || sim.phase !== 'playing') {
    return;
  }

  // Shadow Shield absorbs non-abyss damage!
  if (reason !== 'Fell into the abyss' && p.shieldCharges > 0) {
    p.shieldCharges -= 1;
    if (p.shieldCharges <= 0) {
      p.shieldTimer = 0;
    }
    p.invulnTimer = 0.9;
    p.hitFlashTimer = 0.12;
    sim.hitstopTimer = 0.05;
    addTrauma(sim, 0.38);
    const cx = p.x + p.w * 0.5;
    const cy = p.y + p.h * 0.5;
    spawnShockwave(sim, cx, cy, 108, '#F4B942', 0.42);
    spawnParticles(sim, cx, cy, 20, '#FDE047', 80, 250, 140, 2.5, 5.5);
    spawnFloatingText(sim, cx, p.y - 18, 'SHIELD BLOCKED!', '#FDE047');
    pushEvent(sim, 'shield_break', 1);
    return;
  }

  p.hearts = Math.max(0, p.hearts - 1);
  sim.damageTaken += 1;
  p.hitFlashTimer = 0.14;
  sim.hitstopTimer = 0.065;
  addTrauma(sim, 0.78);
  sim.defeatReason = reason;

  const cx = p.x + p.w * 0.5;
  const cy = p.y + p.h * 0.5;
  spawnShockwave(sim, cx, cy, 118, '#F43F5E', 0.48);
  spawnParticles(sim, cx, cy, 24, '#F43F5E', 90, 310, 320, 3, 6.5);
  spawnParticles(sim, cx, cy, 12, '#0A0610', 60, 220, 180, 3.5, 7);
  pushEvent(sim, 'hurt', 1);

  if (p.hearts <= 0) {
    p.animState = 'dying';
    p.animTimer = PHYSICS.deathAnimDuration;
    p.vx = -p.facing * 120;
    p.vy = -240;
    spawnParticles(sim, cx, cy, 28, '#FBBF24', 50, 220, -40, 2.5, 5.5);
    sim.pendingEndPhase = 'gameover';
    sim.endDelayTimer = PHYSICS.deathAnimDuration;
    pushEvent(sim, 'gameover', 1);
  } else {
    resetPlayerToCheckpoint(sim);
    spawnFloatingText(sim, p.x + p.w * 0.5, p.y - 16, 'CHECKPOINT', '#FBBF24');
  }
}

function checkGateUnlock(sim: SimulationState): void {
  if (sim.gateUnlocked) return;
  const allKeys = sim.keysCollected.size >= sim.level.keys.length;
  const bossDone = !sim.boss || sim.boss.state === 'defeated';
  if (allKeys && bossDone) {
    sim.gateUnlocked = true;
    const g = sim.level.exitGate;
    spawnShockwave(sim, g.x + g.w * 0.5, g.y + g.h * 0.5, 130, '#FDE047', 0.55);
    spawnParticles(sim, g.x + g.w * 0.5, g.y + g.h * 0.5, 26, '#FDE047', 70, 240, -40, 3, 6);
    spawnFloatingText(sim, sim.player.x + sim.player.w * 0.5, sim.player.y - 32, 'GATE UNLOCKED!', '#34D399');
    pushEvent(sim, 'gate_unlock', 1);
  }
}

function updatePlatforms(sim: SimulationState, dt: number): void {
  for (const plat of sim.platforms) {
    if (plat.kind === 'crumble') {
      if (plat.crumbleState === 'shaking') {
        plat.crumbleTimer -= dt;
        if (plat.crumbleTimer <= 0) {
          plat.crumbleState = 'fallen';
          plat.crumbleTimer = PHYSICS.crumbleRespawnTime;
          spawnParticles(sim, plat.x + plat.w * 0.5, plat.y + 12, 12, '#64748B', 40, 140, 420, 3, 6);
        }
      } else if (plat.crumbleState === 'fallen') {
        plat.crumbleTimer -= dt;
        if (plat.crumbleTimer <= 0) {
          plat.crumbleState = 'solid';
          plat.crumbleTimer = 0;
        }
      }
    } else if (plat.kind === 'moving') {
      const prevX = plat.x;
      const prevY = plat.y;
      plat.movePhase += dt * (plat.moveSpeed ?? 1.4);
      plat.x = plat.baseX + Math.sin(plat.movePhase) * (plat.moveDx ?? 0);
      plat.y = plat.baseY + Math.sin(plat.movePhase) * (plat.moveDy ?? 0);
      plat.vx = dt > 0 ? (plat.x - prevX) / dt : 0;
      plat.vy = dt > 0 ? (plat.y - prevY) / dt : 0;
    }
  }
}

function canStandUp(sim: SimulationState): boolean {
  const p = sim.player;
  const standY = p.y - (PHYSICS.playerHeight - p.h);
  for (const plat of sim.platforms) {
    if (plat.kind === 'crumble' && plat.crumbleState === 'fallen') continue;
    if (aabbOverlap(p.x + 2, standY, p.w - 4, PHYSICS.playerHeight - 2, plat.x, plat.y, plat.w, plat.h)) {
      return false;
    }
  }
  return true;
}

function exitSlide(sim: SimulationState): void {
  const p = sim.player;
  if (!p.isSliding) return;
  if (!canStandUp(sim)) return;
  p.y -= PHYSICS.playerHeight - p.h;
  p.h = PHYSICS.playerHeight;
  p.isSliding = false;
  p.slideTimer = 0;
}

function activateSpecialAbility(sim: SimulationState): void {
  const p = sim.player;
  const spec = p.equippedSpecial;
  if (!sim.unlockedAbilities.has(spec) || p.specialCooldown > 0) return;

  const cx = p.x + p.w * 0.5;
  const cy = p.y + p.h * 0.5;
  sim.abilitiesUsedThisRun += 1;
  p.hasMovedSinceReset = true;

  if (spec === 'shadow_shield') {
    const tier = sim.upgrades.shield_fortitude;
    p.shieldCharges = 1 + tier;
    p.shieldTimer = 8 + tier * 1.5;
    p.specialMaxCooldown = Math.max(5.5, 10 - tier * 1.1);
    p.specialCooldown = p.specialMaxCooldown;
    spawnShockwave(sim, cx, cy, 88, '#F4B942', 0.42);
    spawnParticles(sim, cx, cy, 16, '#FDE047', 45, 150, -30, 2.5, 5);
    spawnFloatingText(sim, cx, p.y - 20, `SHIELD ×${p.shieldCharges}`, '#F4B942');
    pushEvent(sim, 'shield_activate', 1);
  } else if (spec === 'invisibility') {
    const tier = sim.upgrades.phantom_veil;
    p.invisTimer = 3.4 + tier * 0.9;
    p.specialMaxCooldown = Math.max(8, 12 - tier * 0.8);
    p.specialCooldown = p.specialMaxCooldown;
    spawnShockwave(sim, cx, cy, 84, '#C084FC', 0.42);
    spawnParticles(sim, cx, cy, 18, '#C084FC', 40, 145, -40, 2.5, 5);
    spawnFloatingText(sim, cx, p.y - 20, 'SHADOW VEIL', '#C084FC');
    pushEvent(sim, 'invis_activate', 1);
  } else if (spec === 'time_slow') {
    const tier = sim.upgrades.chrono_warp;
    p.timeSlowTimer = 3.8 + tier * 1.0;
    p.specialMaxCooldown = Math.max(8.5, 13 - tier * 0.9);
    p.specialCooldown = p.specialMaxCooldown;
    spawnShockwave(sim, cx, cy, 130, '#2DD4BF', 0.5);
    spawnParticles(sim, cx, cy, 20, '#5EEAD4', 50, 175, -20, 2.5, 5);
    spawnFloatingText(sim, cx, p.y - 20, 'TIME SLOW', '#2DD4BF');
    pushEvent(sim, 'timeslow_activate', 1);
  }
}

function cycleEquippedSpecial(sim: SimulationState): void {
  const unlockedSpecials = SPECIAL_ORDER.filter((id) => sim.unlockedAbilities.has(id));
  if (unlockedSpecials.length <= 1) return;
  const idx = unlockedSpecials.indexOf(sim.player.equippedSpecial);
  const next = unlockedSpecials[(idx + 1) % unlockedSpecials.length];
  sim.player.equippedSpecial = next;
  const def = ABILITY_BY_ID[next];
  sim.player.specialMaxCooldown = def.cooldown || 10;
  spawnFloatingText(sim, sim.player.x + sim.player.w * 0.5, sim.player.y - 22, def.name.toUpperCase(), def.accentColor);
}

function updatePlayer(sim: SimulationState, input: InputState, dt: number): void {
  const p = sim.player;
  const perk = SKIN_BY_ID[sim.skinId].perk;
  const runSpeed = PHYSICS.runSpeed * perk.speedMultiplier;
  const wasOnGround = p.onGround;

  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
  if (p.wallJumpLockTimer > 0) p.wallJumpLockTimer = Math.max(0, p.wallJumpLockTimer - dt);
  if (p.respawnSpiralTimer > 0) p.respawnSpiralTimer = Math.max(0, p.respawnSpiralTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.specialCooldown > 0) p.specialCooldown = Math.max(0, p.specialCooldown - dt);
  if (p.shieldTimer > 0) {
    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    if (p.shieldTimer <= 0) p.shieldCharges = 0;
  }
  if (p.invisTimer > 0) p.invisTimer = Math.max(0, p.invisTimer - dt);
  if (p.timeSlowTimer > 0) p.timeSlowTimer = Math.max(0, p.timeSlowTimer - dt);

  if (input.cycleSpecialJustPressed) {
    cycleEquippedSpecial(sim);
  }
  if (input.specialJustPressed) {
    activateSpecialAbility(sim);
  }

  sim.worldTimeScale = p.timeSlowTimer > 0 ? 0.38 : 1.0;

  const recover = Math.min(1, dt * 14);
  p.scaleX += (1 - p.scaleX) * recover;
  p.scaleY += (1 - p.scaleY) * recover;

  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0 && p.wallJumpLockTimer <= 0 && p.dashTimer <= 0) {
    p.facing = moveDir > 0 ? 1 : -1;
    p.hasMovedSinceReset = true;
  }

  // Trigger Shadow Dash!
  if (
    input.dashJustPressed &&
    sim.unlockedAbilities.has('shadow_dash') &&
    p.dashCooldown <= 0 &&
    p.dashTimer <= 0
  ) {
    exitSlide(sim);
    const dashDir = moveDir !== 0 ? (moveDir > 0 ? 1 : -1) : p.facing;
    p.facing = dashDir;
    p.dashTimer = PHYSICS.dashDuration;
    p.dashCooldown = p.dashMaxCooldown;
    p.vx = dashDir * PHYSICS.dashSpeed;
    p.vy = 0;
    p.invulnTimer = Math.max(p.invulnTimer, PHYSICS.dashDuration + 0.08);
    p.scaleX = 1.32;
    p.scaleY = 0.72;
    p.hasMovedSinceReset = true;
    sim.abilitiesUsedThisRun += 1;
    spawnDashGhost(sim, p.x, p.y, p.facing, '#38BDF8');
    spawnShockwave(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 58, '#38BDF8', 0.28);
    spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 10, '#38BDF8', 60, 180, 0, 2, 4.5);
    pushEvent(sim, 'dash', 1);
  }

  if (input.jumpJustPressed) {
    p.jumpBufferTimer = PHYSICS.jumpBufferTime;
    p.hasMovedSinceReset = true;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  // Handle Crouch / Slide on ground
  if (p.dashTimer <= 0 && p.onGround && input.down) {
    if (!p.isSliding) {
      const startSpeed = Math.abs(p.vx) > 90 ? PHYSICS.slideSpeed : 0;
      p.y += p.h - PHYSICS.slideHeight;
      p.h = PHYSICS.slideHeight;
      p.isSliding = true;
      p.slideTimer = startSpeed > 0 ? PHYSICS.slideDuration : 0;
      if (startSpeed > 0) {
        p.vx = p.facing * startSpeed;
        p.scaleX = 1.24;
        p.scaleY = 0.76;
        spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h, 6, '#CBD5E1', 35, 110, 120, 2, 4);
        pushEvent(sim, 'slide', 0.85);
      }
    } else if (p.slideTimer > 0) {
      p.slideTimer = Math.max(0, p.slideTimer - dt);
      p.vx *= Math.pow(0.28, dt);
      if (Math.random() < 0.35) {
        spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h, 1, '#94A3B8', 20, 60, 80, 2, 3.5);
      }
    } else {
      // Crouch crawl slowly if holding direction
      const targetVx = moveDir * (runSpeed * 0.42);
      p.vx += (targetVx - p.vx) * Math.min(1, dt * 12);
    }
  } else if (p.isSliding) {
    exitSlide(sim);
  }

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.vy = 0;
    if (Math.floor(p.dashTimer * 60) % 2 === 0) {
      spawnDashGhost(sim, p.x, p.y, p.facing, SKIN_BY_ID[sim.skinId].lanternColor);
    }
    if (p.dashTimer <= 0) {
      p.vx *= 0.46;
    }
  } else if (p.wallJumpLockTimer <= 0 && !p.isSliding) {
    const accel = p.onGround ? PHYSICS.groundAccel : PHYSICS.airAccel;
    const decel = p.onGround ? PHYSICS.groundDecel : PHYSICS.airDecel;
    if (moveDir !== 0) {
      const targetVx = moveDir * runSpeed;
      if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + accel * dt);
      else if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - accel * dt);
    } else {
      if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel * dt;
    }
  }

  if (p.onGround) {
    p.coyoteTimer = PHYSICS.coyoteTime;
    p.airJumpsLeft = p.maxAirJumps;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (p.jumpBufferTimer > 0) {
    if (p.coyoteTimer > 0) {
      exitSlide(sim);
      p.dashTimer = 0;
      p.vy = PHYSICS.jumpVelocity;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.scaleX = 0.84;
      p.scaleY = 1.18;
      spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h, 5, '#CBD5E1', 35, 110, 120, 2, 4);
      pushEvent(sim, 'jump', 1);
    } else if (p.onWallDir !== 0) {
      exitSlide(sim);
      p.dashTimer = 0;
      p.vx = -p.onWallDir * PHYSICS.wallJumpVx;
      p.vy = PHYSICS.wallJumpVy;
      p.facing = (-p.onWallDir) as 1 | -1;
      p.wallJumpLockTimer = PHYSICS.wallJumpLock;
      p.jumpBufferTimer = 0;
      p.airJumpsLeft = p.maxAirJumps;
      p.scaleX = 0.82;
      p.scaleY = 1.2;
      const wallX = p.onWallDir > 0 ? p.x + p.w : p.x;
      spawnParticles(sim, wallX, p.y + p.h * 0.5, 7, '#E2E8F0', 50, 145, 180, 2, 4.5);
      pushEvent(sim, 'wall_jump', 1);
      p.onWallDir = 0;
    } else if (p.airJumpsLeft > 0 && sim.unlockedAbilities.has('double_jump')) {
      exitSlide(sim);
      p.dashTimer = 0;
      p.vy = PHYSICS.doubleJumpVelocity;
      p.airJumpsLeft -= 1;
      p.jumpBufferTimer = 0;
      p.scaleX = 0.8;
      p.scaleY = 1.24;
      spawnShockwave(sim, p.x + p.w * 0.5, p.y + p.h, 46, '#6EE7B7', 0.28);
      spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h, 9, '#6EE7B7', 45, 140, 80, 2, 4.5);
      pushEvent(sim, 'double_jump', 1);
    }
  }

  if (input.jumpJustReleased && p.vy < -120) {
    p.vy *= PHYSICS.jumpCutMultiplier;
  }

  if (p.dashTimer <= 0) {
    p.vy = Math.min(PHYSICS.maxFallSpeed, p.vy + PHYSICS.gravity * dt);
    if (!p.onGround && p.onWallDir !== 0 && p.vy > PHYSICS.wallSlideSpeed && moveDir === p.onWallDir) {
      p.vy = PHYSICS.wallSlideSpeed;
    }
  }

  p.x += p.vx * dt;
  p.x = Math.max(0, Math.min(sim.level.width - p.w, p.x));
  p.onWallDir = 0;

  for (const plat of sim.platforms) {
    if (plat.kind === 'crumble' && plat.crumbleState === 'fallen') continue;
    if (aabbOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
      if (p.vx > 0) {
        p.x = plat.x - p.w;
        p.vx = 0;
        p.dashTimer = 0;
        if (!p.onGround) p.onWallDir = 1;
      } else if (p.vx < 0) {
        p.x = plat.x + plat.w;
        p.vx = 0;
        p.dashTimer = 0;
        if (!p.onGround) p.onWallDir = -1;
      }
    }
  }

  if (!p.onGround && p.onWallDir === 0) {
    for (const plat of sim.platforms) {
      if (plat.kind === 'crumble' && plat.crumbleState === 'fallen') continue;
      if (plat.h < 44) continue;
      if (p.y + p.h > plat.y + 6 && p.y < plat.y + plat.h - 6) {
        if (Math.abs(p.x + p.w - plat.x) <= 3) {
          p.onWallDir = 1;
          break;
        }
        if (Math.abs(p.x - (plat.x + plat.w)) <= 3) {
          p.onWallDir = -1;
          break;
        }
      }
    }
  }

  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  p.onGround = false;

  for (const plat of sim.platforms) {
    if (plat.kind === 'crumble' && plat.crumbleState === 'fallen') continue;
    if (aabbOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
      if (p.vy >= 0 && prevBottom <= plat.y + 22) {
        const impactVy = p.vy;
        p.y = plat.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.airJumpsLeft = p.maxAirJumps;
        if (plat.kind === 'moving') {
          p.x = Math.max(0, Math.min(sim.level.width - p.w, p.x + plat.vx * dt));
        }
        if (!wasOnGround && impactVy > 220) {
          p.scaleX = 1.22;
          p.scaleY = 0.78;
          spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h, 5, '#94A3B8', 30, 95, 160, 2, 4);
          pushEvent(sim, 'land', Math.min(1, impactVy / 650));
        }
        if (plat.kind === 'crumble' && plat.crumbleState === 'solid') {
          plat.crumbleState = 'shaking';
          plat.crumbleTimer = PHYSICS.crumbleShakeTime;
        }
      } else if (p.vy < 0) {
        p.y = plat.y + plat.h;
        p.vy = 0;
      }
    }
  }

  // Interactive Spring Jump Pads
  for (const jp of sim.jumpPads) {
    if (jp.bounceTimer > 0) jp.bounceTimer = Math.max(0, jp.bounceTimer - dt);
    if (
      p.vy >= -80 &&
      aabbOverlap(p.x + 2, p.y + p.h - 14, p.w - 4, 16, jp.x, jp.y, jp.w, 16)
    ) {
      exitSlide(sim);
      p.vy = jp.power ?? -840;
      p.onGround = false;
      p.airJumpsLeft = p.maxAirJumps;
      p.scaleX = 0.76;
      p.scaleY = 1.3;
      jp.bounceTimer = 0.36;
      spawnShockwave(sim, jp.x + jp.w * 0.5, jp.y, 64, '#34D399', 0.34);
      spawnParticles(sim, jp.x + jp.w * 0.5, jp.y, 12, '#6EE7B7', 50, 175, 100, 2.5, 5);
      pushEvent(sim, 'spring_pad', 1);
    }
  }

  if (p.onGround && Math.abs(p.vx) > 25 && !p.isSliding) {
    p.walkDist += Math.abs(p.vx) * dt;
    sim.stepSoundTimer -= dt;
    if (sim.stepSoundTimer <= 0) {
      sim.stepSoundTimer = 0.28;
      pushEvent(sim, 'footstep', 0.5);
    }
  } else {
    sim.stepSoundTimer = 0.08;
  }

  const anchorX = p.x + p.w * 0.5 - p.facing * 5;
  const anchorY = p.y + (p.isSliding ? 8 : 14);
  p.scarfPoints[0].x = anchorX;
  p.scarfPoints[0].y = anchorY;
  for (let i = 1; i < p.scarfPoints.length; i++) {
    const prev = p.scarfPoints[i - 1];
    const curr = p.scarfPoints[i];
    const targetX = prev.x - p.facing * 6;
    const targetY = prev.y + 1.5 + Math.sin(sim.elapsedTime * 7 + i * 0.7) * 1.4;
    curr.x += (targetX - curr.x) * Math.min(1, dt * 18);
    curr.y += (targetY - curr.y) * Math.min(1, dt * 18);
  }

  if (p.y > sim.level.height + 64) {
    triggerPlayerHit(sim, 'Fell into the abyss');
  }
}

function updateShadowCopy(sim: SimulationState, dt: number): void {
  const p = sim.player;
  const sh = sim.shadow;
  sh.pulsePhase += dt * 6;

  if (!p.hasMovedSinceReset) return;

  sh.elapsedMoving += dt;

  const lastSample = sh.trail[sh.trail.length - 1];
  if (!lastSample || sh.elapsedMoving - lastSample.t >= PHYSICS.shadowSampleRate) {
    sh.trail.push({
      t: sh.elapsedMoving,
      x: p.x,
      y: p.y + (p.h - PHYSICS.playerHeight),
      facing: p.facing,
      onWall: p.onWallDir !== 0,
      inAir: !p.onGround,
    });
  }

  const delay = getEffectiveShadowDelay(sim);
  const timeToSpawn = delay - sh.elapsedMoving;

  if (!sh.active && timeToSpawn <= PHYSICS.shadowWarningDuration && timeToSpawn > 0) {
    if (sh.warningTimer === 0) pushEvent(sim, 'shadow_warn', 1);
    sh.warningTimer = PHYSICS.shadowWarningDuration - timeToSpawn;
    if (sh.trail.length > 0) {
      sh.x = sh.trail[0].x;
      sh.y = sh.trail[0].y;
    }
  }

  if (sh.elapsedMoving >= delay && sh.trail.length > 0) {
    if (!sh.active) {
      sh.active = true;
      sh.warningTimer = 0;
      spawnShockwave(sim, sh.x + p.w * 0.5, sh.y + PHYSICS.playerHeight * 0.5, 62, '#E11D48', 0.4);
      spawnParticles(sim, sh.x + p.w * 0.5, sh.y + PHYSICS.playerHeight * 0.5, 18, '#E11D48', 50, 180, -40, 3, 6);
      spawnFloatingText(sim, sh.x + p.w * 0.5, sh.y - 14, 'SHADOW AWAKENED', '#FB7185');
      pushEvent(sim, 'shadow_spawn', 1);
    }

    const playbackT = sh.elapsedMoving - delay;
    while (sh.headIndex + 1 < sh.trail.length && sh.trail[sh.headIndex + 1].t <= playbackT) {
      sh.headIndex++;
    }

    const curr = sh.trail[sh.headIndex];
    const next = sh.trail[sh.headIndex + 1];
    if (next && next.t > curr.t) {
      const alpha = Math.max(0, Math.min(1, (playbackT - curr.t) / (next.t - curr.t)));
      sh.x = curr.x + (next.x - curr.x) * alpha;
      sh.y = curr.y + (next.y - curr.y) * alpha;
    } else {
      sh.x = curr.x;
      sh.y = curr.y;
    }
    sh.facing = curr.facing;
    sh.onWall = curr.onWall;
    sh.inAir = curr.inAir;

    if (sh.headIndex > 90) {
      sh.trail.splice(0, sh.headIndex - 10);
      sh.headIndex = 10;
    }

    // Shadow Copy cannot lock on while player is cloaked in Shadow Veil!
    if (p.invisTimer <= 0) {
      const dx = sh.x + p.w * 0.5 - (p.x + p.w * 0.5);
      const dy = sh.y + PHYSICS.playerHeight * 0.5 - (p.y + p.h * 0.5);
      if (dx * dx + dy * dy <= PHYSICS.shadowHitRadius * PHYSICS.shadowHitRadius) {
        triggerPlayerHit(sim, 'Caught by your Shadow Copy');
      }
    }
  }
}

function updateHiddenWalls(sim: SimulationState, dt: number): void {
  const p = sim.player;
  for (const hw of sim.hiddenWalls) {
    if (!hw.revealed) {
      if (aabbOverlap(p.x - 16, p.y - 8, p.w + 32, p.h + 16, hw.x, hw.y, hw.w, hw.h)) {
        hw.revealed = true;
        spawnParticles(sim, hw.x + hw.w * 0.5, hw.y + hw.h * 0.5, 16, '#FDE047', 40, 140, 40, 2.5, 5);
        spawnFloatingText(sim, hw.x + hw.w * 0.5, hw.y - 10, 'SECRET PATH!', '#FDE047');
        pushEvent(sim, 'secret', 1);
      }
    } else if (hw.alpha > 0.14) {
      hw.alpha = Math.max(0.14, hw.alpha - dt * 2.4);
    }
  }
}

function updateTraps(sim: SimulationState, dt: number): void {
  const p = sim.player;
  for (const trap of sim.traps) {
    if (trap.kind === 'spikes') {
      trap.state = 'active';
      if (aabbOverlap(p.x + 4, p.y + 6, p.w - 8, p.h - 6, trap.x + 4, trap.y + 4, trap.w - 8, trap.h - 4)) {
        triggerPlayerHit(sim, 'Impaled by floor spikes');
      }
    } else if (trap.kind === 'timed_spikes') {
      const period = trap.period ?? 2.8;
      const prevState = trap.state;
      trap.timer = (trap.timer + dt) % period;
      const activeEnd = period * 0.36;
      const telegraphStart = period * 0.78;

      if (trap.timer < activeEnd) trap.state = 'active';
      else if (trap.timer >= telegraphStart) {
        trap.state = 'telegraph';
        if (prevState !== 'telegraph') pushEvent(sim, 'trap_telegraph', 0.6);
      } else trap.state = 'idle';

      if (
        trap.state === 'active' &&
        aabbOverlap(p.x + 4, p.y + 6, p.w - 8, p.h - 6, trap.x + 4, trap.y + 4, trap.w - 8, trap.h - 4)
      ) {
        triggerPlayerHit(sim, 'Caught in timed spike trap');
      }
    } else if (trap.kind === 'pendulum') {
      const period = trap.period ?? 2.5;
      trap.timer += dt;
      const maxAng = trap.swingAngle ?? 0.75;
      trap.angle = Math.sin((trap.timer / period) * Math.PI * 2) * maxAng;
      const arm = trap.armLength ?? 180;
      trap.bobX = trap.x + Math.sin(trap.angle) * arm;
      trap.bobY = trap.y + Math.cos(trap.angle) * arm;
      trap.state = 'active';

      const dx = trap.bobX - (p.x + p.w * 0.5);
      const dy = trap.bobY - (p.y + p.h * 0.5);
      if (dx * dx + dy * dy <= 24 * 24) {
        triggerPlayerHit(sim, 'Struck by pendulum blade');
      }
    }
  }
}

function spawnProjectile(
  sim: SimulationState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  opts?: { gravity?: number; radius?: number; color?: string; leavesPuddle?: boolean; life?: number },
): void {
  const slot = sim.projectiles.find((pr) => !pr.active);
  if (!slot) return;
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.vx = vx;
  slot.vy = vy;
  slot.life = opts?.life ?? 2.6;
  slot.radius = opts?.radius ?? 8;
  slot.gravity = opts?.gravity ?? 0;
  slot.color = opts?.color ?? '#A855F7';
  slot.leavesPuddle = opts?.leavesPuddle ?? false;
}

function spawnPuddle(sim: SimulationState, x: number, y: number): void {
  const slot = sim.puddles.find((pd) => !pd.active) ?? sim.puddles[0];
  slot.active = true;
  slot.x = x - 28;
  slot.y = y - 8;
  slot.w = 56;
  slot.maxLife = 2.4;
  slot.life = 2.4;
}

function stepGroundEnemyPhysics(sim: SimulationState, e: RuntimeEnemy, dt: number): void {
  const ew = 34;
  const eh = 36;
  e.vy = Math.min(620, e.vy + PHYSICS.gravity * 0.85 * dt);
  const prevBottom = e.y + eh;
  e.y += e.vy * dt;
  e.onGround = false;

  for (const plat of sim.platforms) {
    if (plat.kind === 'crumble' && plat.crumbleState === 'fallen') continue;
    if (aabbOverlap(e.x, e.y, ew, eh, plat.x, plat.y, plat.w, plat.h)) {
      if (e.vy >= 0 && prevBottom <= plat.y + 24) {
        e.y = plat.y - eh;
        e.vy = 0;
        e.onGround = true;
      }
    }
  }
  // Safety anchor to baseY if hovering on narrow bridge
  if (!e.onGround && e.y > e.baseY + 2) {
    e.y = e.baseY;
    e.vy = 0;
    e.onGround = true;
  }
}

function updateEnemies(sim: SimulationState, dt: number): void {
  const p = sim.player;
  const px = p.x + p.w * 0.5;
  const py = p.y + p.h * 0.5;
  const playerDetectable = p.invisTimer <= 0;

  for (const e of sim.enemies) {
    e.animPhase += dt * 6;
    if (e.alertTimer > 0) e.alertTimer = Math.max(0, e.alertTimer - dt);
    if (e.jumpCooldown > 0) e.jumpCooldown = Math.max(0, e.jumpCooldown - dt);
    const baseSpeed = e.speed ?? 100;

    if (e.kind === 'prowler') {
      const distX = px - (e.x + 18);
      const distY = py - (e.y + 18);
      const absDistX = Math.abs(distX);
      const absDistY = Math.abs(distY);

      if (e.state === 'patrol') {
        e.x += e.vx * dt;
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(baseSpeed);
          e.facing = 1;
        } else if (e.x >= e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.vx = -Math.abs(baseSpeed);
          e.facing = -1;
        }
        if (playerDetectable && absDistY < 115 && absDistX < 275) {
          e.state = 'chase';
          e.alertTimer = 0.75;
          e.facing = distX >= 0 ? 1 : -1;
        }
      } else if (e.state === 'chase') {
        if (!playerDetectable || absDistX > 340 || absDistY > 170) {
          e.state = 'patrol';
          e.vx = e.facing * baseSpeed;
        } else {
          e.facing = distX >= 0 ? 1 : -1;
          e.vx = e.facing * (baseSpeed * 1.42);
          e.x = Math.max(e.patrolMinX - 24, Math.min(e.patrolMaxX + 24, e.x + e.vx * dt));
          // Smart jump when player is above or hopping over!
          if (e.onGround && e.jumpCooldown <= 0 && (distY < -32 || (absDistX < 120 && !p.onGround))) {
            e.vy = -410;
            e.onGround = false;
            e.jumpCooldown = 1.15;
          }
          if (absDistX < 145 && absDistY < 56) {
            e.state = 'telegraph';
            e.stateTimer = 0.34;
          }
        }
      } else if (e.state === 'telegraph') {
        if (!playerDetectable) {
          e.state = 'patrol';
          e.vx = e.facing * baseSpeed;
        } else {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.stateTimer = 0.46;
            e.vx = e.facing * (baseSpeed * 2.15);
          }
        }
      } else if (e.state === 'attack') {
        if (!playerDetectable) {
          e.state = 'patrol';
          e.vx = e.facing * baseSpeed;
        } else {
          e.x = Math.max(e.patrolMinX - 24, Math.min(e.patrolMaxX + 24, e.x + e.vx * dt));
          e.stateTimer -= dt;
          if (e.stateTimer <= 0 || e.x <= e.patrolMinX - 24 || e.x >= e.patrolMaxX + 24) {
            e.state = 'recover';
            e.stateTimer = 0.42;
            e.vx = e.facing * baseSpeed;
          }
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }

      stepGroundEnemyPhysics(sim, e, dt);
      if (playerDetectable && aabbOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 4, e.x + 4, e.y + 4, 28, 30)) {
        triggerPlayerHit(sim, 'Defeated by Shadow Prowler');
      }
    } else if (e.kind === 'swooper') {
      const dx = px - e.x;
      const dy = py - e.y;
      if (e.state === 'patrol') {
        e.x += e.vx * dt;
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(baseSpeed);
          e.facing = 1;
        } else if (e.x >= e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.vx = -Math.abs(baseSpeed);
          e.facing = -1;
        }
        e.y = e.baseY + Math.sin(e.animPhase * 0.65) * 18;
        if (playerDetectable && Math.abs(dx) < 185 && dy > 20 && dy < 250) {
          e.state = 'telegraph';
          e.stateTimer = 0.42;
          e.alertTimer = 0.65;
          e.aimX = px;
          e.aimY = Math.min(sim.level.height - 80, py + 12);
          e.facing = dx >= 0 ? 1 : -1;
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        e.y -= 24 * dt;
        if (!playerDetectable) {
          e.state = 'recover';
          e.stateTimer = 0.5;
        } else if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.55;
          const dist = Math.hypot(e.aimX - e.x, e.aimY - e.y) || 1;
          e.vx = ((e.aimX - e.x) / dist) * (baseSpeed * 2.25);
          e.vy = ((e.aimY - e.y) / dist) * (baseSpeed * 2.25);
        }
      } else if (e.state === 'attack') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.75;
        }
      } else {
        e.y += (e.baseY - e.y) * Math.min(1, dt * 4);
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.vx = e.facing * baseSpeed;
          e.vy = 0;
        }
      }
      const dSq = (e.x - px) * (e.x - px) + (e.y - py) * (e.y - py);
      if (playerDetectable && dSq <= 24 * 24) triggerPlayerHit(sim, 'Struck by Shadow Wisp');
    } else if (e.kind === 'sentinel') {
      const dx = px - (e.x + 18);
      const dy = py - (e.y + 18);
      const dist = Math.hypot(dx, dy);
      if (playerDetectable) e.facing = dx >= 0 ? 1 : -1;

      if (e.state === 'patrol') {
        e.stateTimer -= dt;
        if (playerDetectable && dist < 470 && e.stateTimer <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.62;
          e.alertTimer = 0.65;
          e.aimX = px + p.vx * 0.16; // Intelligent slight lead-shot prediction!
          e.aimY = py;
          pushEvent(sim, 'sentinel_charge', 0.8);
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (!playerDetectable) {
          e.state = 'patrol';
          e.stateTimer = 0.5;
        } else if (e.stateTimer <= 0) {
          const sx = e.x + 18;
          const sy = e.y + 14;
          const adx = e.aimX - sx;
          const ady = e.aimY - sy;
          const len = Math.hypot(adx, ady) || 1;
          spawnProjectile(sim, sx, sy, (adx / len) * 290, (ady / len) * 290, { color: '#C084FC' });
          spawnParticles(sim, sx, sy, 8, '#A855F7', 40, 120, 0, 2, 4.5);
          pushEvent(sim, 'sentinel_fire', 1);
          e.state = 'recover';
          e.stateTimer = 1.6;
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 0.4;
        }
      }
      if (playerDetectable && aabbOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 4, e.x + 4, e.y + 4, 28, 38)) {
        triggerPlayerHit(sim, 'Burned by Shadow Sentinel');
      }
    } else if (e.kind === 'stalker') {
      const distX = px - (e.x + 18);
      const distY = Math.abs(py - (e.y + 20));
      if (e.state === 'patrol') {
        e.x += e.vx * dt;
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(baseSpeed * 0.85);
          e.facing = 1;
        } else if (e.x >= e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.vx = -Math.abs(baseSpeed * 0.85);
          e.facing = -1;
        }
        e.stateTimer = Math.max(0, e.stateTimer - dt);
        if (playerDetectable && e.stateTimer <= 0 && distY < 110 && Math.abs(distX) < 285 && Math.abs(distX) > 65) {
          e.state = 'telegraph';
          e.stateTimer = 0.52;
          e.alertTimer = 0.7;
          e.facing = distX >= 0 ? 1 : -1;
          const rawTarget = px - e.facing * 72;
          e.blinkTargetX = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, rawTarget));
          e.blinkTargetY = e.y;
          pushEvent(sim, 'stalker_blink', 0.7);
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (!playerDetectable) {
          e.state = 'patrol';
          e.stateTimer = 0.8;
        } else if (e.stateTimer <= 0) {
          spawnParticles(sim, e.x + 18, e.y + 18, 10, '#C084FC', 40, 140, 0, 2, 4.5);
          e.x = e.blinkTargetX;
          e.y = e.blinkTargetY;
          spawnParticles(sim, e.x + 18, e.y + 18, 12, '#E879F9', 50, 160, 0, 2.5, 5);
          e.state = 'attack';
          e.stateTimer = 0.42;
          e.vx = e.facing * (baseSpeed * 1.95);
          pushEvent(sim, 'stalker_blink', 1);
        }
      } else if (e.state === 'attack') {
        e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x + e.vx * dt));
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 1.05;
          e.vx = e.facing * (baseSpeed * 0.85);
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 0.85;
        }
      }
      if (playerDetectable && aabbOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 4, e.x + 4, e.y + 4, 28, 34)) {
        triggerPlayerHit(sim, 'Ambushed by Umbral Stalker');
      }
    } else if (e.kind === 'crusher') {
      const ceilY = e.ceilingY ?? e.baseY;
      const flrY = e.floorY ?? e.baseY + 180;
      const distX = Math.abs(px - (e.x + 22));
      if (e.state === 'patrol') {
        e.y = ceilY;
        if (playerDetectable && distX < 104 && py > e.y && py < flrY + 80) {
          e.state = 'telegraph';
          e.stateTimer = 0.42;
          e.alertTimer = 0.5;
          pushEvent(sim, 'trap_telegraph', 0.9);
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.vy = 680;
        }
      } else if (e.state === 'attack') {
        e.y += e.vy * dt;
        if (e.y >= flrY) {
          e.y = flrY;
          e.vy = 0;
          e.state = 'recover';
          e.stateTimer = 0.75;
          addTrauma(sim, 0.32);
          spawnShockwave(sim, e.x + 22, e.y + 40, 68, '#F97316', 0.35);
          spawnParticles(sim, e.x + 22, e.y + 40, 12, '#94A3B8', 40, 150, 260, 2.5, 5);
          pushEvent(sim, 'crusher_slam', 1);
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.y -= 130 * dt;
          if (e.y <= ceilY) {
            e.y = ceilY;
            e.state = 'patrol';
          }
        }
      }
      if (aabbOverlap(p.x + 3, p.y + 4, p.w - 6, p.h - 4, e.x + 2, e.y + 2, 40, 38)) {
        triggerPlayerHit(sim, 'Crushed by Gloom Crusher');
      }
    } else if (e.kind === 'splitter') {
      const dx = px - (e.x + 18);
      const dy = Math.abs(py - (e.y + 18));
      if (e.state === 'patrol') {
        e.x += e.vx * dt;
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(baseSpeed * 0.85);
          e.facing = 1;
        } else if (e.x >= e.patrolMaxX) {
          e.x = e.patrolMaxX;
          e.vx = -Math.abs(baseSpeed * 0.85);
          e.facing = -1;
        }
        e.stateTimer -= dt;
        if (playerDetectable && e.stateTimer <= 0 && Math.abs(dx) < 350 && dy < 160) {
          e.state = 'telegraph';
          e.stateTimer = 0.48;
          e.alertTimer = 0.6;
          e.facing = dx >= 0 ? 1 : -1;
          pushEvent(sim, 'sentinel_charge', 0.6);
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (!playerDetectable) {
          e.state = 'patrol';
          e.stateTimer = 0.5;
        } else if (e.stateTimer <= 0) {
          const sx = e.x + 18;
          const sy = e.y + 8;
          const vx = Math.max(-250, Math.min(250, (px - sx) * 1.15));
          spawnProjectile(sim, sx, sy, vx, -340, {
            gravity: 780,
            radius: 7.5,
            color: '#34D399',
            leavesPuddle: true,
            life: 2.2,
          });
          pushEvent(sim, 'sentinel_fire', 0.8);
          e.state = 'recover';
          e.stateTimer = 1.65;
        }
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 0.5;
        }
      }
      stepGroundEnemyPhysics(sim, e, dt);
      if (playerDetectable && aabbOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 4, e.x + 4, e.y + 4, 28, 30)) {
        triggerPlayerHit(sim, 'Corrupted by Blight Shade');
      }
    }
  }

  // Update Projectiles
  for (const proj of sim.projectiles) {
    if (!proj.active) continue;
    proj.vy += proj.gravity * dt;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.life -= dt;
    if (proj.life <= 0) {
      proj.active = false;
      continue;
    }

    for (const plat of sim.platforms) {
      if (plat.kind === 'crumble' && plat.crumbleState === 'fallen') continue;
      if (
        proj.x + proj.radius > plat.x &&
        proj.x - proj.radius < plat.x + plat.w &&
        proj.y + proj.radius > plat.y &&
        proj.y - proj.radius < plat.y + plat.h
      ) {
        proj.active = false;
        if (proj.leavesPuddle && proj.vy >= 0) {
          spawnPuddle(sim, proj.x, plat.y);
        }
        spawnParticles(sim, proj.x, proj.y, 8, proj.color, 40, 130, 80, 2, 4);
        break;
      }
    }
    if (!proj.active) continue;

    const dx = proj.x - px;
    const dy = proj.y - py;
    if (dx * dx + dy * dy <= (proj.radius + 14) * (proj.radius + 14)) {
      proj.active = false;
      triggerPlayerHit(sim, 'Hit by Shadow Bolt');
    }
  }

  // Update Blight Puddles
  for (const pud of sim.puddles) {
    if (!pud.active) continue;
    pud.life -= dt;
    if (pud.life <= 0) {
      pud.active = false;
      continue;
    }
    if (aabbOverlap(p.x + 4, p.y + p.h - 10, p.w - 8, 10, pud.x + 4, pud.y, pud.w - 8, 10)) {
      triggerPlayerHit(sim, 'Stepped in Shadow Blight');
    }
  }
}

// ============================================================================
// WORLD BOSS FIGHT AI & UNIQUE SIGNATURE PATTERNS (5 BOSSES, UP TO 3 PHASES)
// ============================================================================

export function damageBoss(sim: SimulationState, amount = 1): void {
  const b = sim.boss;
  if (!b || b.state === 'defeated' || b.invulnTimer > 0) return;

  b.hp = Math.max(0, b.hp - amount);
  b.hitFlashTimer = 0.16;
  b.invulnTimer = 0.55;
  b.sealActive = false;
  sim.hitstopTimer = 0.07;
  addTrauma(sim, 0.65);

  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.5;
  spawnShockwave(sim, cx, cy, 130, '#FDE047', 0.45);
  spawnParticles(sim, cx, cy, 24, b.accentColor, 80, 260, 120, 3, 6.5);
  spawnFloatingText(sim, cx, b.y - 18, `BOSS -${amount}`, '#FDE047');
  pushEvent(sim, 'boss_hit', 1);

  const hpRatio = b.hp / b.maxHp;
  if (b.kind === 'eclipse_overlord') {
    if (b.hp > 0 && hpRatio <= 0.35 && b.phase < 3) {
      b.phase = 3;
      spawnShockwave(sim, cx, cy, 200, '#E879F9', 0.6);
      spawnFloatingText(sim, cx, b.y - 44, 'PHASE III · ECLIPSE FURY!', '#E879F9');
      pushEvent(sim, 'boss_roar', 1);
    } else if (b.hp > 0 && hpRatio <= 0.68 && b.phase < 2) {
      b.phase = 2;
      spawnShockwave(sim, cx, cy, 170, '#F43F5E', 0.55);
      spawnFloatingText(sim, cx, b.y - 42, 'PHASE II · ENRAGED!', '#FB7185');
      pushEvent(sim, 'boss_roar', 1);
    }
  } else if (b.hp > 0 && hpRatio <= 0.5 && b.phase === 1) {
    b.phase = 2;
    spawnShockwave(sim, cx, cy, 170, '#F43F5E', 0.55);
    spawnFloatingText(sim, cx, b.y - 42, 'PHASE II · ENRAGED!', '#FB7185');
    pushEvent(sim, 'boss_roar', 1);
  }

  if (b.hp <= 0) {
    b.state = 'defeated';
    b.defeatTimer = 1.05;
    b.vx = 0;
    b.vy = 0;
    spawnShockwave(sim, cx, cy, 220, '#FDE047', 0.72);
    spawnShockwave(sim, cx, cy, 160, b.accentColor, 0.58);
    spawnParticles(sim, cx, cy, 46, '#FDE047', 80, 320, 80, 3, 7.5);
    spawnParticles(sim, cx, cy, 34, b.accentColor, 60, 280, -40, 3, 7);
    spawnFloatingText(sim, cx, b.y - 24, `${b.name.toUpperCase()} DEFEATED!`, '#34D399');
    pushEvent(sim, 'boss_defeat', 1);
    checkGateUnlock(sim);
  } else {
    b.state = 'idle';
    b.stateTimer = b.phase === 3 ? 0.42 : b.phase === 2 ? 0.55 : 0.8;
    b.attackCounter = 0;
  }
}

function fireBossSignatureBarrage(sim: SimulationState, b: RuntimeBoss, px: number, py: number, speedScale: number): void {
  const bx = b.x + b.w * 0.5;
  const by = b.y + b.h * 0.5;
  const baseAngle = Math.atan2(py - by, px - bx);

  if (b.kind === 'forest_warden') {
    // Arcing toxic bramble spores that leave puddles!
    const count = b.phase >= 2 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) * 0.5) * 115;
      spawnProjectile(sim, bx, by - 14, spread + (px > bx ? 75 : -75), -380 - i * 24, {
        gravity: 720,
        radius: 8.5,
        color: '#34D399',
        leavesPuddle: true,
        life: 2.5,
      });
    }
  } else if (b.kind === 'clockwork_reaper') {
    // Twin rapid high-speed iron gear fan
    const count = b.phase >= 2 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) * 0.5) * 0.22;
      const spd = 285 * speedScale;
      spawnProjectile(sim, bx, by - 8, Math.cos(baseAngle + offset) * spd, Math.sin(baseAngle + offset) * spd, {
        color: '#F59E0B',
        radius: 9,
      });
    }
  } else if (b.kind === 'abyss_golem') {
    // Ceiling stalactite boulder rain across arena!
    const count = b.phase >= 2 ? 5 : 3;
    const span = b.arenaMaxX - b.arenaMinX;
    for (let i = 0; i < count; i++) {
      const rx = b.arenaMinX + ((i + 0.5) / count) * span;
      spawnProjectile(sim, rx, 120, 0, 140 + i * 25, {
        gravity: 560,
        radius: 10.5,
        color: '#2DD4BF',
        life: 2.4,
      });
    }
  } else if (b.kind === 'vampire_sovereign') {
    // Crimson blood-orb crescent spiral + short shadow blink!
    const blinkX = Math.max(b.arenaMinX + 40, Math.min(b.arenaMaxX - 40, px > bx ? b.arenaMaxX - 90 : b.arenaMinX + 90));
    spawnParticles(sim, bx, by, 14, '#F43F5E', 50, 180, 0, 2.5, 5);
    b.x = blinkX;
    const newBx = b.x + b.w * 0.5;
    const newAng = Math.atan2(py - by, px - newBx);
    const count = b.phase >= 2 ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) * 0.5) * 0.24;
      const spd = 265 * speedScale;
      spawnProjectile(sim, newBx, by - 12, Math.cos(newAng + offset) * spd, Math.sin(newAng + offset) * spd, {
        color: '#F43F5E',
        radius: 8.5,
      });
    }
  } else {
    // Final Boss Eclipse Overlord: Radial Starburst + Phase 3 Meteor Rain!
    const count = b.phase === 3 ? 8 : b.phase === 2 ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const ang = baseAngle + (i - (count - 1) * 0.5) * (b.phase === 3 ? 0.34 : 0.28);
      const spd = 270 * speedScale;
      spawnProjectile(sim, bx, by - 12, Math.cos(ang) * spd, Math.sin(ang) * spd, {
        color: '#E879F9',
        radius: 9,
      });
    }
    if (b.phase === 3) {
      spawnProjectile(sim, px, 110, 0, 200, {
        gravity: 480,
        radius: 10,
        color: '#FDE047',
        life: 2.2,
      });
    }
  }
}

function updateBoss(sim: SimulationState, dt: number): void {
  const b = sim.boss;
  if (!b) return;
  b.animPhase += dt * (b.phase === 3 ? 9.5 : b.phase === 2 ? 8 : 5.5);
  if (b.hitFlashTimer > 0) b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  if (b.invulnTimer > 0) b.invulnTimer = Math.max(0, b.invulnTimer - dt);
  if (b.introBannerTimer > 0) b.introBannerTimer = Math.max(0, b.introBannerTimer - dt);

  if (b.state === 'defeated') {
    if (b.defeatTimer > 0) b.defeatTimer = Math.max(0, b.defeatTimer - dt);
    return;
  }

  const p = sim.player;
  const px = p.x + p.w * 0.5;
  const py = p.y + p.h * 0.5;
  const bx = b.x + b.w * 0.5;
  const by = b.y + b.h * 0.5;

  // Trigger Cinematic Boss Introduction when player approaches the arena
  if (b.state === 'intro') {
    if (px >= b.arenaMinX - 80) {
      if (b.introBannerTimer === 0 && b.stateTimer > 1.15) {
        b.introBannerTimer = 2.15;
        addTrauma(sim, 0.45);
        spawnShockwave(sim, bx, by, 145, b.accentColor, 0.55);
        pushEvent(sim, 'boss_roar', 1);
      }
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = 0.7;
        spawnFloatingText(sim, bx, b.y - 22, b.name.toUpperCase(), b.accentColor);
      }
    }
    return;
  }

  const speedScale = b.phase === 3 ? 1.45 : b.phase === 2 ? 1.25 : 1.0;

  if (b.state === 'idle') {
    b.facing = px >= bx ? 1 : -1;
    b.y = b.floorY - b.h;
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      if (b.attackCounter >= 2) {
        b.state = 'vulnerable';
        b.stateTimer = b.phase === 3 ? 3.2 : 3.6;
        b.sealActive = true;
        b.sealX = bx > (b.arenaMinX + b.arenaMaxX) * 0.5 ? b.arenaMinX + 135 : b.arenaMaxX - 110;
        b.sealY = b.floorY;
        spawnFloatingText(sim, bx, b.y - 24, 'STAGGERED · STRIKE!', '#FDE047');
      } else {
        const roll = (b.attackCounter + b.phase + sim.level.worldIndex) % 3;
        b.attackCounter++;
        if (roll === 0) {
          b.state = 'telegraph_dash';
          b.stateTimer = b.phase >= 2 ? 0.44 : 0.58;
          pushEvent(sim, 'boss_roar', 0.7);
        } else if (roll === 1) {
          b.state = 'telegraph_slam';
          b.stateTimer = b.phase >= 2 ? 0.44 : 0.56;
          pushEvent(sim, 'sentinel_charge', 0.9);
        } else {
          b.state = 'telegraph_barrage';
          b.stateTimer = b.phase >= 2 ? 0.48 : 0.62;
          pushEvent(sim, 'sentinel_charge', 1);
        }
      }
    }
  } else if (b.state === 'telegraph_dash') {
    b.facing = px >= bx ? 1 : -1;
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      b.state = 'dash';
      b.stateTimer = 0.72;
      b.vx = b.facing * (440 * speedScale);
    }
  } else if (b.state === 'dash') {
    b.x += b.vx * dt;
    b.stateTimer -= dt;
    if (Math.random() < 0.4) {
      spawnParticles(sim, bx, b.floorY - 12, 2, b.accentColor, 20, 90, 60, 2, 4.5);
    }
    if (b.x <= b.arenaMinX || b.x >= b.arenaMaxX || b.stateTimer <= 0) {
      b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX, b.x));
      b.vx = 0;
      addTrauma(sim, 0.35);
      spawnParticles(sim, bx, b.floorY, 12, b.accentColor, 50, 170, 220, 3, 6);
      b.state = 'idle';
      b.stateTimer = b.phase >= 2 ? 0.46 : 0.7;
    }
  } else if (b.state === 'telegraph_slam') {
    b.stateTimer -= dt;
    b.y -= 125 * dt;
    if (b.stateTimer <= 0) {
      b.state = 'slam';
      b.vy = 760 * speedScale;
      b.vx = Math.max(-190, Math.min(190, (px - bx) * 0.9));
    }
  } else if (b.state === 'slam') {
    b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX, b.x + b.vx * dt));
    b.y += b.vy * dt;
    if (b.y + b.h >= b.floorY) {
      b.y = b.floorY - b.h;
      b.vx = 0;
      b.vy = 0;
      addTrauma(sim, 0.58);
      spawnShockwave(sim, bx, b.floorY, 155, b.accentColor, 0.46);
      pushEvent(sim, 'crusher_slam', 1);
      const boltSpeed = 240 * speedScale;
      spawnProjectile(sim, bx - 24, b.floorY - 14, -boltSpeed, 0, { color: b.accentColor, radius: 9 });
      spawnProjectile(sim, bx + 24, b.floorY - 14, boltSpeed, 0, { color: b.accentColor, radius: 9 });
      if (b.kind === 'abyss_golem') {
        spawnProjectile(sim, px, 115, 0, 160, { gravity: 560, radius: 10, color: '#2DD4BF', life: 2.2 });
      }
      b.state = 'idle';
      b.stateTimer = b.phase >= 2 ? 0.52 : 0.82;
    }
  } else if (b.state === 'telegraph_barrage') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      fireBossSignatureBarrage(sim, b, px, py, speedScale);
      pushEvent(sim, 'sentinel_fire', 1);
      b.state = 'idle';
      b.stateTimer = b.phase >= 2 ? 0.58 : 0.88;
    }
  } else if (b.state === 'vulnerable') {
    b.stateTimer -= dt;
    if (
      b.sealActive &&
      aabbOverlap(p.x, p.y, p.w, p.h, b.sealX - 24, b.sealY - 28, 48, 28)
    ) {
      damageBoss(sim, 1);
      return;
    }
    if (b.stateTimer <= 0) {
      b.sealActive = false;
      b.state = 'idle';
      b.stateTimer = 0.58;
      b.attackCounter = 0;
    }
  }

  if (aabbOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 2, b.x + 8, b.y + 6, b.w - 16, b.h - 6)) {
    const isStomp = p.vy > 0 && p.y + p.h <= b.y + 36 && (b.state === 'vulnerable' || b.state === 'idle');
    if (isStomp) {
      p.vy = -530;
      p.airJumpsLeft = p.maxAirJumps;
      p.scaleX = 0.82;
      p.scaleY = 1.22;
      damageBoss(sim, 1);
    } else if (b.state !== 'vulnerable') {
      triggerPlayerHit(sim, `Struck by ${b.name}`);
    }
  }
}

function updatePickupsAndGoal(sim: SimulationState): void {
  const p = sim.player;
  const px = p.x + p.w * 0.5;
  const py = p.y + p.h * 0.5;
  const magnetRadius = SKIN_BY_ID[sim.skinId].perk.coinMagnetRadius + sim.upgrades.treasure_magnet * 24;

  // Coins
  for (const coin of sim.level.coins) {
    if (sim.coinsCollected.has(coin.id)) continue;
    const dx = coin.x - px;
    const dy = coin.y - py;
    if (dx * dx + dy * dy <= magnetRadius * magnetRadius) {
      sim.coinsCollected.add(coin.id);
      spawnParticles(sim, coin.x, coin.y, 7, '#FBBF24', 45, 130, 90, 2, 4);
      spawnFloatingText(sim, coin.x, coin.y - 12, coin.secret ? '+1 SECRET' : '+1', '#FDE047');
      pushEvent(sim, 'coin', 1);
    }
  }

  // Shadow Gems
  for (const gem of sim.level.gems ?? []) {
    if (sim.gemsCollected.has(gem.id)) continue;
    const dx = gem.x - px;
    const dy = gem.y - py;
    const gemR = Math.max(36, magnetRadius * 0.85);
    if (dx * dx + dy * dy <= gemR * gemR) {
      sim.gemsCollected.add(gem.id);
      spawnShockwave(sim, gem.x, gem.y, 54, '#38BDF8', 0.34);
      spawnParticles(sim, gem.x, gem.y, 14, '#38BDF8', 55, 165, 60, 2.5, 5);
      spawnFloatingText(sim, gem.x, gem.y - 16, '+1 GEM', '#7DD3FC');
      pushEvent(sim, 'gem', 1);
    }
  }

  // Keys
  for (const key of sim.level.keys) {
    if (sim.keysCollected.has(key.id)) continue;
    const dx = key.x - px;
    const dy = key.y - py;
    if (dx * dx + dy * dy <= 34 * 34) {
      sim.keysCollected.add(key.id);
      spawnParticles(sim, key.x, key.y, 16, '#FDE047', 65, 190, 60, 2.5, 5.5);
      spawnFloatingText(
        sim,
        key.x,
        key.y - 18,
        `KEY ${sim.keysCollected.size}/${sim.level.keys.length}`,
        '#FEF08A',
      );
      pushEvent(sim, 'key', 1);
      checkGateUnlock(sim);
    }
  }

  // Checkpoints
  for (const cp of sim.level.checkpoints) {
    if (sim.checkpointsActivated.has(cp.id)) continue;
    if (aabbOverlap(p.x, p.y, p.w, p.h, cp.x - 24, cp.y - 68, 48, 68)) {
      sim.checkpointsActivated.add(cp.id);
      sim.respawnX = cp.x - p.w * 0.5;
      sim.respawnY = cp.y - PHYSICS.playerHeight - 4;
      resetShadowTrail(sim, sim.respawnX, sim.respawnY);
      spawnShockwave(sim, cp.x, cp.y - 40, 88, '#F59E0B', 0.45);
      spawnParticles(sim, cp.x, cp.y - 36, 18, '#F59E0B', 50, 175, -80, 3, 5.5);
      spawnFloatingText(sim, cp.x, cp.y - 64, 'CHECKPOINT SAVED', '#FBBF24');
      pushEvent(sim, 'checkpoint', 1);
    }
  }

  // Exit Gate -> Victory Ascension!
  const gate = sim.level.exitGate;
  if (
    sim.gateUnlocked &&
    sim.pendingEndPhase === null &&
    aabbOverlap(p.x, p.y, p.w, p.h, gate.x + 8, gate.y + 10, gate.w - 16, gate.h - 10)
  ) {
    exitSlide(sim);
    p.animState = 'ascending';
    p.animTimer = PHYSICS.victoryAnimDuration;
    p.vx = 0;
    p.vy = -85;
    sim.pendingEndPhase = 'victory';
    sim.endDelayTimer = PHYSICS.victoryAnimDuration;
    const gx = gate.x + gate.w * 0.5;
    const gy = gate.y + gate.h * 0.5;
    spawnShockwave(sim, gx, gy, 175, '#FDE047', 0.68);
    spawnShockwave(sim, gx, gy, 120, '#34D399', 0.52);
    spawnParticles(sim, gx, gy, 36, '#FDE047', 75, 290, -110, 3, 6.5);
    spawnParticles(sim, gx, gy, 22, '#6EE7B7', 50, 210, -140, 2.5, 5.5);
    pushEvent(sim, 'victory', 1);
  }
}

function updateEffects(sim: SimulationState, dt: number): void {
  sim.trauma = Math.max(0, sim.trauma - dt * 1.9);

  for (const p of sim.particles) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  for (const sw of sim.shockwaves) {
    if (!sw.active) continue;
    sw.life -= dt;
    if (sw.life <= 0) {
      sw.active = false;
      continue;
    }
    const prog = 1 - sw.life / sw.maxLife;
    sw.radius = 8 + (sw.maxRadius - 8) * (1 - (1 - prog) * (1 - prog));
  }

  for (const g of sim.dashGhosts) {
    if (!g.active) continue;
    g.life -= dt;
    if (g.life <= 0) g.active = false;
  }

  for (const ft of sim.floatingTexts) {
    if (!ft.active) continue;
    ft.life -= dt;
    if (ft.life <= 0) {
      ft.active = false;
      continue;
    }
    ft.y += ft.vy * dt;
  }
}

export function stepSimulation(
  sim: SimulationState,
  input: InputState,
  rawDt: number,
  viewportW = 1280,
  viewportH = 720,
): void {
  sim.events.length = 0;
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  if (sim.phase !== 'playing') {
    updateEffects(sim, dt);
    return;
  }

  if (sim.pendingEndPhase !== null) {
    const p = sim.player;
    p.animTimer = Math.max(0, p.animTimer - dt);
    if (p.animState === 'ascending') {
      const gx = sim.level.exitGate.x + sim.level.exitGate.w * 0.5 - p.w * 0.5;
      p.x += (gx - p.x) * Math.min(1, dt * 8);
      p.y += p.vy * dt;
      p.vy *= 0.94;
      if (Math.random() < 0.55) {
        spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 2, '#FEF08A', 20, 90, -120, 2, 4.5);
      }
    } else if (p.animState === 'dying') {
      p.vy += 420 * dt;
      p.x += p.vx * dt * 0.45;
      p.y += p.vy * dt * 0.45;
      if (Math.random() < 0.5) {
        spawnParticles(sim, p.x + p.w * 0.5, p.y + p.h * 0.5, 2, '#FB7185', 25, 110, 60, 2.5, 5);
      }
    }
    updateEffects(sim, dt);
    sim.endDelayTimer -= dt;
    if (sim.endDelayTimer <= 0) {
      sim.phase = sim.pendingEndPhase;
    }
    return;
  }

  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    updateEffects(sim, dt);
    return;
  }

  sim.elapsedTime += dt;
  const worldDt = dt * sim.worldTimeScale;

  updatePlatforms(sim, worldDt);
  updatePlayer(sim, input, dt);
  if (sim.pendingEndPhase === null) {
    updateShadowCopy(sim, worldDt);
  }
  if (sim.pendingEndPhase === null) {
    updateHiddenWalls(sim, dt);
    updateTraps(sim, worldDt);
  }
  if (sim.pendingEndPhase === null) {
    updateEnemies(sim, worldDt);
    updateBoss(sim, worldDt);
  }
  if (sim.pendingEndPhase === null) {
    updatePickupsAndGoal(sim);
  }
  updateEffects(sim, dt);

  const targetCamX = sim.player.x + sim.player.facing * 90 - viewportW * 0.42;
  const maxCamX = Math.max(0, sim.level.width - viewportW);
  const clampedCamX = Math.max(0, Math.min(maxCamX, targetCamX));
  sim.cameraX += (clampedCamX - sim.cameraX) * Math.min(1, dt * 7.5);

  const targetCamY = sim.player.y - viewportH * 0.56;
  const maxCamY = Math.max(0, sim.level.height - viewportH);
  const clampedCamY = Math.max(0, Math.min(maxCamY, targetCamY));
  sim.cameraY += (clampedCamY - sim.cameraY) * Math.min(1, dt * 6);
}

export function buildHudSnapshot(sim: SimulationState): HudSnapshot {
  const world = WORLD_BY_ID[sim.level.worldId];
  const p = sim.player;
  const sh = sim.shadow;
  const delay = getEffectiveShadowDelay(sim);
  const countdown = sh.active ? 0 : Math.max(0, delay - sh.elapsedMoving);
  const shadowDistance = sh.active
    ? Math.round(Math.hypot(sh.x - p.x, sh.y - p.y))
    : 999;

  const bossVisible = Boolean(sim.boss && sim.boss.state !== 'defeated');

  return {
    levelNumber: sim.level.number,
    levelTitle: sim.level.title,
    worldId: sim.level.worldId,
    worldName: world.name,
    hearts: p.hearts,
    maxHearts: p.maxHearts,
    keysCollected: sim.keysCollected.size,
    totalKeys: sim.level.keys.length,
    coinsCollected: sim.coinsCollected.size,
    totalCoins: sim.level.coins.length,
    gemsCollected: sim.gemsCollected.size,
    totalGems: sim.level.gems?.length ?? 0,
    shadowActive: sh.active,
    shadowCountdown: countdown,
    shadowDistance,
    checkpointReached: sim.checkpointsActivated.size > 0,
    gateUnlocked: sim.gateUnlocked,
    elapsedTime: sim.elapsedTime,
    airJumpsLeft: p.airJumpsLeft,
    canDoubleJump: sim.unlockedAbilities.has('double_jump'),
    canDash: sim.unlockedAbilities.has('shadow_dash'),
    dashCooldown: p.dashCooldown,
    dashMaxCooldown: p.dashMaxCooldown,
    equippedSpecial: p.equippedSpecial,
    specialUnlocked: sim.unlockedAbilities.has(p.equippedSpecial),
    specialCooldown: p.specialCooldown,
    specialMaxCooldown: p.specialMaxCooldown,
    shieldCharges: p.shieldCharges,
    invisActive: p.invisTimer > 0,
    timeSlowActive: p.timeSlowTimer > 0,
    bossName: bossVisible && sim.boss ? sim.boss.name : null,
    bossTitle: bossVisible && sim.boss ? sim.boss.title : null,
    bossIntroTimer: bossVisible && sim.boss ? sim.boss.introBannerTimer : 0,
    bossHp: bossVisible && sim.boss ? sim.boss.hp : 0,
    bossMaxHp: bossVisible && sim.boss ? sim.boss.maxHp : 0,
    bossPhase: bossVisible && sim.boss ? sim.boss.phase : 1,
    bossVulnerable: Boolean(bossVisible && sim.boss && sim.boss.state === 'vulnerable'),
    dailyTitle: sim.dailyChallenge?.title ?? null,
  };
}

export function buildRunSnapshot(
  sim: SimulationState,
  newlyUnlockedLevel: number | null,
  progression?: {
    stars?: 1 | 2 | 3;
    xpEarned?: number;
    leveledUpTo?: number | null;
    newlyUnlockedAbilities?: AbilityId[];
  },
): RunSnapshot {
  const world = WORLD_BY_ID[sim.level.worldId];
  const secretsFound = sim.hiddenWalls.filter((hw) => hw.revealed).length;
  const outcome = sim.phase === 'victory' ? 'victory' : 'gameover';
  const bossDefeated = Boolean(sim.boss && sim.boss.state === 'defeated');
  const bossDefeatedName = bossDefeated && sim.boss ? sim.boss.name : null;

  const computedStars: 0 | 1 | 2 | 3 =
    outcome === 'victory'
      ? (progression?.stars ??
        computeLevelStars(
          sim.coinsCollected.size,
          sim.level.coins.length,
          sim.damageTaken,
          secretsFound > 0,
          sim.elapsedTime,
          bossDefeated,
        ))
      : 0;

  const base = {
    outcome,
    levelNumber: sim.level.number,
    levelTitle: sim.level.title,
    worldName: world.name,
    clearTime: sim.elapsedTime,
    stars: computedStars,
    xpEarned: progression?.xpEarned ?? (outcome === 'victory' ? 45 + computedStars * 20 : 0),
    leveledUpTo: progression?.leveledUpTo ?? null,
    coinsCollected: sim.coinsCollected.size,
    totalCoins: sim.level.coins.length,
    gemsCollected: sim.gemsCollected.size,
    totalGems: sim.level.gems?.length ?? 0,
    keysCollected: sim.keysCollected.size,
    totalKeys: sim.level.keys.length,
    secretsFound,
    totalSecrets: sim.hiddenWalls.length,
    heartsRemaining: sim.player.hearts,
    damageTaken: sim.damageTaken,
    bossDefeatedName,
    bossRewardCoins: bossDefeated ? 30 : 0,
    bossRewardGems: bossDefeated ? 3 : 0,
    defeatReason: sim.defeatReason || 'Fallen in the shadows',
    isGrandVictory: outcome === 'victory' && sim.level.number === TOTAL_LEVELS,
    newlyUnlockedLevel,
    newlyUnlockedAbilities: progression?.newlyUnlockedAbilities ?? [],
  } as const;

  const dailyCompleted = sim.dailyChallenge
    ? evaluateDailyChallengeSuccess(sim.dailyChallenge, base)
    : false;

  return {
    ...base,
    dailyChallengeId: sim.dailyChallenge?.id ?? null,
    dailyCompleted,
    dailyRewardCoins: dailyCompleted && sim.dailyChallenge ? sim.dailyChallenge.rewardCoins : 0,
  };
}
