export type WorldId = 'forest' | 'city' | 'underground' | 'castle' | 'shadow';

export type SkinId =
  | 'lantern_wanderer'
  | 'crimson_ronin'
  | 'eclipse_knight'
  | 'phantom_rogue'
  | 'astral_warden';

export type AbilityId =
  | 'double_jump'
  | 'shadow_dash'
  | 'shadow_shield'
  | 'invisibility'
  | 'time_slow';

export type SpecialAbilityId = 'shadow_shield' | 'invisibility' | 'time_slow';

export type UpgradeKey =
  | 'dash_mastery'
  | 'shield_fortitude'
  | 'phantom_veil'
  | 'chrono_warp'
  | 'vitality_core'
  | 'treasure_magnet';

export type TouchControlsMode = 'auto' | 'on' | 'off';

export type Language = 'en' | 'hi';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface WorldTheme {
  id: WorldId;
  index: number;
  name: string;
  hindiName: string;
  levelStart: number;
  levelEnd: number;
  bgImage: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  waterColor: string;
  waterHighlight: string;
  lightShaftColor: string;
  tileFill: string;
  tileDark: string;
  tileTop: string;
  tileTopHighlight: string;
  inkOutline: string;
  accentColor: string;
  particleColor: string;
  musicNotes: number[];
}

export interface CharacterPerk {
  extraHearts: number;
  speedMultiplier: number;
  shadowDelayBonus: number;
  coinMagnetRadius: number;
}

export interface SkinDef {
  id: SkinId;
  name: string;
  hindiName: string;
  cost: number;
  unlockHint: string;
  unlockHintHi: string;
  milestoneType?: 'boss_count' | 'daily_count' | 'levels_count';
  milestoneTarget?: number;
  cloakColor: string;
  cloakShade: string;
  tunicColor: string;
  scarfColor: string;
  lanternColor: string;
  eyeGlow: string;
  crestStyle: 'hood' | 'ronin_hat' | 'horned_helm' | 'mask' | 'halo_crown';
  tagline: string;
  perkLabel: string;
  perkLabelHi: string;
  perk: CharacterPerk;
}

export interface AbilityDef {
  id: AbilityId;
  name: string;
  hindiName: string;
  description: string;
  hindiDescription: string;
  keyHint: string;
  unlockLevel: number;
  unlockCostCoins: number;
  unlockCostGems: number;
  cooldown: number;
  duration: number;
  accentColor: string;
  isSpecial: boolean;
}

export interface UpgradeDef {
  key: UpgradeKey;
  name: string;
  hindiName: string;
  description: string;
  hindiDescription: string;
  maxLevel: number;
  baseCostCoins: number;
  costStepCoins: number;
  gemCostFromLevel: number;
  accentColor: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  hindiTitle: string;
  description: string;
  hindiDescription: string;
  target: number;
  rewardCoins: number;
  rewardGems: number;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'solid' | 'crumble' | 'moving';
  moveDx?: number;
  moveDy?: number;
  moveSpeed?: number;
}

export interface HiddenWallDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface JumpPadDef {
  id: string;
  x: number;
  y: number;
  w: number;
  power?: number;
}

export interface TrapDef {
  id: string;
  kind: 'spikes' | 'timed_spikes' | 'pendulum';
  x: number;
  y: number;
  w: number;
  h: number;
  cycleOffset?: number;
  period?: number;
  armLength?: number;
  swingAngle?: number;
}

export type EnemyKind =
  | 'prowler'
  | 'swooper'
  | 'sentinel'
  | 'stalker'
  | 'crusher'
  | 'splitter';

export interface EnemyDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  speed?: number;
  ceilingY?: number;
  floorY?: number;
}

export type BossKind =
  | 'forest_warden'
  | 'clockwork_reaper'
  | 'abyss_golem'
  | 'vampire_sovereign'
  | 'eclipse_overlord';

export interface BossDef {
  id: string;
  kind: BossKind;
  name: string;
  hindiName: string;
  title: string;
  hindiTitle: string;
  maxHp: number;
  x: number;
  y: number;
  arenaMinX: number;
  arenaMaxX: number;
  floorY: number;
  accentColor: string;
}

export interface CollectibleDef {
  id: string;
  x: number;
  y: number;
  secret?: boolean;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
}

export interface ExitGateDef {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LevelDef {
  number: number;
  worldId: WorldId;
  worldIndex: number;
  stageInWorld: number;
  title: string;
  hindiHint?: string;
  archetype: string;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  shadowDelay: number;
  platforms: PlatformDef[];
  hiddenWalls: HiddenWallDef[];
  jumpPads?: JumpPadDef[];
  traps: TrapDef[];
  enemies: EnemyDef[];
  boss?: BossDef;
  keys: CollectibleDef[];
  coins: CollectibleDef[];
  gems?: CollectibleDef[];
  checkpoints: CheckpointDef[];
  exitGate: ExitGateDef;
}

export interface InputState {
  left: boolean;
  right: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  dashJustPressed: boolean;
  specialJustPressed: boolean;
  cycleSpecialJustPressed?: boolean;
}

export interface ShadowSample {
  t: number;
  x: number;
  y: number;
  facing: 1 | -1;
  onWall: boolean;
  inAir: boolean;
}

export interface DashGhost {
  active: boolean;
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  color: string;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  onWallDir: -1 | 0 | 1;
  coyoteTimer: number;
  jumpBufferTimer: number;
  wallJumpLockTimer: number;
  airJumpsLeft: number;
  maxAirJumps: number;
  dashTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  slideTimer: number;
  isSliding: boolean;
  shieldCharges: number;
  shieldTimer: number;
  invisTimer: number;
  timeSlowTimer: number;
  specialCooldown: number;
  specialMaxCooldown: number;
  equippedSpecial: SpecialAbilityId;
  invulnTimer: number;
  hitFlashTimer: number;
  scaleX: number;
  scaleY: number;
  walkDist: number;
  hearts: number;
  maxHearts: number;
  scarfPoints: Array<{ x: number; y: number }>;
  hasMovedSinceReset: boolean;
  animState: 'alive' | 'dying' | 'respawning' | 'ascending';
  animTimer: number;
  respawnSpiralTimer: number;
}

export interface ShadowCopyState {
  active: boolean;
  warningTimer: number;
  elapsedMoving: number;
  x: number;
  y: number;
  facing: 1 | -1;
  onWall: boolean;
  inAir: boolean;
  trail: ShadowSample[];
  headIndex: number;
  pulsePhase: number;
}

export interface RuntimePlatform extends PlatformDef {
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  movePhase: number;
  crumbleState: 'solid' | 'shaking' | 'fallen';
  crumbleTimer: number;
}

export interface RuntimeHiddenWall extends HiddenWallDef {
  revealed: boolean;
  alpha: number;
}

export interface RuntimeJumpPad extends JumpPadDef {
  bounceTimer: number;
}

export interface RuntimeTrap extends TrapDef {
  timer: number;
  state: 'idle' | 'telegraph' | 'active';
  bobX: number;
  bobY: number;
  angle: number;
}

export interface RuntimeEnemy extends EnemyDef {
  vx: number;
  vy: number;
  facing: 1 | -1;
  baseY: number;
  state: 'patrol' | 'chase' | 'telegraph' | 'attack' | 'recover';
  stateTimer: number;
  animPhase: number;
  aimX: number;
  aimY: number;
  blinkTargetX: number;
  blinkTargetY: number;
  alertTimer: number;
  jumpCooldown: number;
  onGround: boolean;
}

export interface RuntimeBoss extends BossDef {
  hp: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  phase: 1 | 2 | 3;
  state:
    | 'intro'
    | 'idle'
    | 'telegraph_dash'
    | 'dash'
    | 'telegraph_slam'
    | 'slam'
    | 'telegraph_barrage'
    | 'barrage'
    | 'vulnerable'
    | 'defeated';
  stateTimer: number;
  introBannerTimer: number;
  attackCounter: number;
  hitFlashTimer: number;
  invulnTimer: number;
  animPhase: number;
  defeatTimer: number;
  sealX: number;
  sealY: number;
  sealActive: boolean;
}

export interface ShadowProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  radius: number;
  gravity: number;
  color: string;
  leavesPuddle?: boolean;
}

export interface HazardPuddle {
  active: boolean;
  x: number;
  y: number;
  w: number;
  life: number;
  maxLife: number;
}

export interface ShockwaveRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

export type GameEventType =
  | 'jump'
  | 'double_jump'
  | 'wall_jump'
  | 'dash'
  | 'slide'
  | 'spring_pad'
  | 'shield_activate'
  | 'shield_break'
  | 'invis_activate'
  | 'timeslow_activate'
  | 'land'
  | 'footstep'
  | 'coin'
  | 'gem'
  | 'key'
  | 'secret'
  | 'checkpoint'
  | 'shadow_warn'
  | 'shadow_spawn'
  | 'trap_telegraph'
  | 'sentinel_charge'
  | 'sentinel_fire'
  | 'stalker_blink'
  | 'crusher_slam'
  | 'boss_roar'
  | 'boss_hit'
  | 'boss_defeat'
  | 'hurt'
  | 'gate_unlock'
  | 'victory'
  | 'gameover';

export interface GameEvent {
  type: GameEventType;
  intensity?: number;
}

export type DailyModifierId = 'swift_shadow' | 'no_hit_trial' | 'coin_rush' | 'boss_slayer';

export interface DailyChallengeDef {
  dateKey: string;
  id: string;
  title: string;
  hindiTitle: string;
  description: string;
  hindiDescription: string;
  levelNumber: number;
  modifier: DailyModifierId;
  rewardCoins: number;
  targetCoins?: number;
  maxTimeSec?: number;
}

export interface RunSnapshot {
  outcome: 'victory' | 'gameover';
  levelNumber: number;
  levelTitle: string;
  worldName: string;
  clearTime: number;
  stars: 0 | 1 | 2 | 3;
  xpEarned: number;
  leveledUpTo: number | null;
  coinsCollected: number;
  totalCoins: number;
  gemsCollected: number;
  totalGems: number;
  keysCollected: number;
  totalKeys: number;
  secretsFound: number;
  totalSecrets: number;
  heartsRemaining: number;
  damageTaken: number;
  bossDefeatedName: string | null;
  bossRewardCoins: number;
  bossRewardGems: number;
  defeatReason: string;
  isGrandVictory: boolean;
  newlyUnlockedLevel: number | null;
  newlyUnlockedAbilities: AbilityId[];
  dailyChallengeId: string | null;
  dailyCompleted: boolean;
  dailyRewardCoins: number;
}

export interface HudSnapshot {
  levelNumber: number;
  levelTitle: string;
  worldId: WorldId;
  worldName: string;
  hearts: number;
  maxHearts: number;
  keysCollected: number;
  totalKeys: number;
  coinsCollected: number;
  totalCoins: number;
  gemsCollected: number;
  totalGems: number;
  shadowActive: boolean;
  shadowCountdown: number;
  shadowDistance: number;
  checkpointReached: boolean;
  gateUnlocked: boolean;
  elapsedTime: number;
  airJumpsLeft: number;
  canDoubleJump: boolean;
  canDash: boolean;
  dashCooldown: number;
  dashMaxCooldown: number;
  equippedSpecial: SpecialAbilityId;
  specialUnlocked: boolean;
  specialCooldown: number;
  specialMaxCooldown: number;
  shieldCharges: number;
  invisActive: boolean;
  timeSlowActive: boolean;
  bossName: string | null;
  bossTitle: string | null;
  bossIntroTimer: number;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2 | 3;
  bossVulnerable: boolean;
  dailyTitle: string | null;
}

export interface LevelProgress {
  bestTime: number;
  coinsCollected: number;
  totalCoins: number;
  gemsCollected: number;
  stars: 1 | 2 | 3;
  secretFound: boolean;
}

export interface UpgradeLevels {
  dash_mastery: number;
  shield_fortitude: number;
  phantom_veil: number;
  chrono_warp: number;
  vitality_core: number;
  treasure_magnet: number;
}

export interface SaveData {
  unlockedLevel: number;
  totalCoins: number;
  totalGems: number;
  xp: number;
  playerLevel: number;
  ownedSkins: SkinId[];
  selectedSkin: SkinId;
  unlockedAbilities: AbilityId[];
  equippedSpecial: SpecialAbilityId;
  upgrades: UpgradeLevels;
  completedLevels: Record<number, LevelProgress>;
  bossesDefeated: number[];
  completedDailyDates: string[];
  dailyStreak: number;
  unlockedAchievements: string[];
  claimedAchievements: string[];
  totalAbilitiesUsed: number;
  totalSecretsFound: number;
  lastSavedAt: string;
  soundEnabled: boolean;
  musicEnabled: boolean;
  sfxVolume: number;
  musicVolume: number;
  touchControlsMode: TouchControlsMode;
  reducedShake: boolean;
  language: Language;
}

export interface SimulationConfig {
  skinId: SkinId;
  unlockedAbilities: AbilityId[];
  equippedSpecial: SpecialAbilityId;
  upgrades: UpgradeLevels;
  reducedShake: boolean;
  dailyChallenge: DailyChallengeDef | null;
}

export interface SimulationState {
  level: LevelDef;
  skinId: SkinId;
  unlockedAbilities: Set<AbilityId>;
  upgrades: UpgradeLevels;
  reducedShake: boolean;
  dailyChallenge: DailyChallengeDef | null;
  phase: 'playing' | 'victory' | 'gameover';
  player: PlayerState;
  shadow: ShadowCopyState;
  platforms: RuntimePlatform[];
  hiddenWalls: RuntimeHiddenWall[];
  jumpPads: RuntimeJumpPad[];
  traps: RuntimeTrap[];
  enemies: RuntimeEnemy[];
  boss: RuntimeBoss | null;
  projectiles: ShadowProjectile[];
  puddles: HazardPuddle[];
  shockwaves: ShockwaveRing[];
  dashGhosts: DashGhost[];
  keysCollected: Set<string>;
  coinsCollected: Set<string>;
  gemsCollected: Set<string>;
  checkpointsActivated: Set<string>;
  respawnX: number;
  respawnY: number;
  gateUnlocked: boolean;
  elapsedTime: number;
  worldTimeScale: number;
  damageTaken: number;
  abilitiesUsedThisRun: number;
  hitstopTimer: number;
  trauma: number;
  cameraX: number;
  cameraY: number;
  defeatReason: string;
  endDelayTimer: number;
  pendingEndPhase: 'victory' | 'gameover' | null;
  particles: Particle[];
  particleCursor: number;
  floatingTexts: FloatingText[];
  stepSoundTimer: number;
  events: GameEvent[];
}
