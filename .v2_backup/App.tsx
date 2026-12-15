import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { DailyChallengeModal } from './components/DailyChallengeModal';
import { GameCanvas, type TouchInputBridge } from './components/GameCanvas';
import { GameModals } from './components/GameModals';
import { HudOverlay } from './components/HudOverlay';
import { LevelSelectModal } from './components/LevelSelectModal';
import { SaveProgressModal } from './components/SaveProgressModal';
import { SettingsModal } from './components/SettingsModal';
import { SkinsModal } from './components/SkinsModal';
import { TitleScreen } from './components/TitleScreen';
import { UpgradeShopModal } from './components/UpgradeShopModal';
import { soundEngine } from './game/audio';
import { PHYSICS, SKIN_BY_ID, TOTAL_LEVELS, WORLD_BY_ID } from './game/constants';
import { getLevel } from './game/levels';
import {
  awardRunResources,
  claimAchievementReward,
  createDefaultSave,
  loadSaveData,
  persistSaveData,
  purchaseOrEquipSkin,
  purchaseUpgrade,
  recordDailyChallengeCompletion,
  recordLevelVictory,
  toggleLanguage,
  unlockOrEquipAbility,
} from './game/storage';
import type {
  AbilityId,
  DailyChallengeDef,
  GamePhase,
  HudSnapshot,
  Language,
  RunSnapshot,
  SaveData,
  SimulationConfig,
  SkinId,
  UpgradeKey,
} from './game/types';

function getAutostartConfig(): { autostart: boolean; level: number | null } {
  if (typeof window === 'undefined') return { autostart: false, level: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawLevel = Number(params.get('level'));
  const level =
    Number.isFinite(rawLevel) && rawLevel >= 1 && rawLevel <= TOTAL_LEVELS
      ? Math.floor(rawLevel)
      : null;
  return { autostart, level };
}

function getInitialHud(
  levelNumber: number,
  save: SaveData,
  dailyChallenge: DailyChallengeDef | null = null,
): HudSnapshot {
  const lvl = getLevel(levelNumber);
  const world = WORLD_BY_ID[lvl.worldId];
  const skin = SKIN_BY_ID[save.selectedSkin];
  const maxHearts = 3 + skin.perk.extraHearts + save.upgrades.vitality_core;
  const dashMaxCooldown = Math.max(
    0.65,
    PHYSICS.dashBaseCooldown - save.upgrades.dash_mastery * 0.22,
  );
  const specialUnlocked = save.unlockedAbilities.includes(save.equippedSpecial);
  const specialMaxCooldown =
    save.equippedSpecial === 'shadow_shield'
      ? Math.max(4.5, 8.5 - save.upgrades.shield_fortitude * 0.9)
      : save.equippedSpecial === 'invisibility'
        ? Math.max(5.5, 10.0 - save.upgrades.phantom_veil * 1.0)
        : Math.max(6.5, 11.5 - save.upgrades.chrono_warp * 1.0);

  return {
    levelNumber: lvl.number,
    levelTitle: lvl.title,
    worldId: lvl.worldId,
    worldName: world.name,
    hearts: maxHearts,
    maxHearts,
    keysCollected: 0,
    totalKeys: lvl.keys.length,
    coinsCollected: 0,
    totalCoins: lvl.coins.length,
    gemsCollected: 0,
    totalGems: lvl.gems?.length ?? 0,
    shadowActive: false,
    shadowCountdown: Math.max(
      1.1,
      lvl.shadowDelay +
        skin.perk.shadowDelayBonus -
        (dailyChallenge?.modifier === 'swift_shadow' ? 0.5 : 0),
    ),
    shadowDistance: 999,
    checkpointReached: false,
    gateUnlocked: lvl.keys.length === 0 && !lvl.boss,
    elapsedTime: 0,
    airJumpsLeft: save.unlockedAbilities.includes('double_jump') ? 1 : 0,
    canDoubleJump: save.unlockedAbilities.includes('double_jump'),
    canDash: save.unlockedAbilities.includes('shadow_dash'),
    dashCooldown: 0,
    dashMaxCooldown,
    equippedSpecial: save.equippedSpecial,
    specialUnlocked,
    specialCooldown: 0,
    specialMaxCooldown,
    shieldCharges: 0,
    invisActive: false,
    timeSlowActive: false,
    bossName: lvl.boss ? lvl.boss.name : null,
    bossTitle: lvl.boss ? lvl.boss.title : null,
    bossIntroTimer: 0,
    bossHp: lvl.boss ? lvl.boss.maxHp : 0,
    bossMaxHp: lvl.boss ? lvl.boss.maxHp : 0,
    bossPhase: 1,
    bossVulnerable: false,
    dailyTitle: dailyChallenge ? dailyChallenge.title : null,
  };
}

export default function App() {
  const bootConfig = getAutostartConfig();
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [phase, setPhase] = useState<GamePhase>(() => (bootConfig.autostart ? 'playing' : 'title'));
  const [levelNumber, setLevelNumber] = useState<number>(() => {
    const initial = loadSaveData();
    if (bootConfig.autostart) return bootConfig.level ?? 1;
    return initial.unlockedLevel;
  });
  const [activeDailyChallenge, setActiveDailyChallenge] = useState<DailyChallengeDef | null>(null);
  const [runNonce, setRunNonce] = useState(1);
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const initial = loadSaveData();
    const startLvl = bootConfig.autostart ? bootConfig.level ?? 1 : initial.unlockedLevel;
    return getInitialHud(startLvl, initial, null);
  });
  const [runSnapshot, setRunSnapshot] = useState<RunSnapshot | null>(null);
  const [showLevelsModal, setShowLevelsModal] = useState(false);
  const [showUpgradesModal, setShowUpgradesModal] = useState(false);
  const [showSkinsModal, setShowSkinsModal] = useState(false);
  const [showDailyModal, setShowDailyModal] = useState(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const touchBridgeRef = useRef<TouchInputBridge>({
    left: false,
    right: false,
    down: false,
    jumpHeld: false,
    jumpQueued: false,
    jumpReleaseQueued: false,
    dashQueued: false,
    specialQueued: false,
    cycleSpecialQueued: false,
  });

  // Detect touch / coarse-pointer or compact mobile viewport (including mobile landscape 844x390)
  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const small = window.innerWidth <= 900 || window.innerHeight <= 460;
      setIsMobileViewport(coarse || small);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const showTouchControls =
    save.touchControlsMode === 'on'
      ? true
      : save.touchControlsMode === 'off'
        ? false
        : isMobileViewport;

  const simConfig: SimulationConfig = useMemo(
    () => ({
      skinId: save.selectedSkin,
      unlockedAbilities: save.unlockedAbilities,
      equippedSpecial: save.equippedSpecial,
      upgrades: save.upgrades,
      reducedShake: save.reducedShake,
      dailyChallenge: activeDailyChallenge,
    }),
    [
      save.selectedSkin,
      save.unlockedAbilities,
      save.equippedSpecial,
      save.upgrades,
      save.reducedShake,
      activeDailyChallenge,
    ],
  );

  // Sync audio settings & persist save changes
  useEffect(() => {
    soundEngine.setSettings(
      save.soundEnabled,
      save.musicEnabled,
      save.sfxVolume,
      save.musicVolume,
    );
    persistSaveData(save);
  }, [save]);

  // Mirror state machine to document.body.dataset.state & control BGM lifecycle
  useEffect(() => {
    const mappedState = phase === 'victory' ? 'gameover' : phase;
    document.body.dataset.state = mappedState;
    document.body.dataset.outcome = phase;

    if (phase === 'playing') {
      const lvl = getLevel(levelNumber);
      soundEngine.startMusic(lvl.worldId, Boolean(lvl.boss));
    } else if (phase === 'paused') {
      soundEngine.pauseMusic();
    } else {
      soundEngine.stopMusic();
    }
  }, [phase, levelNumber]);

  const blurActiveButton = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const closeAllSubModals = useCallback(() => {
    setShowLevelsModal(false);
    setShowUpgradesModal(false);
    setShowSkinsModal(false);
    setShowDailyModal(false);
    setShowAchievementsModal(false);
    setShowSettingsModal(false);
    setShowSaveModal(false);
  }, []);

  const launchLevel = useCallback(
    (targetLevel: number, dailyChallenge: DailyChallengeDef | null = null) => {
      soundEngine.unlock();
      blurActiveButton();
      const clamped = Math.max(1, Math.min(TOTAL_LEVELS, targetLevel));
      closeAllSubModals();
      setRunSnapshot(null);
      setActiveDailyChallenge(dailyChallenge);
      setLevelNumber(clamped);
      setHud(getInitialHud(clamped, save, dailyChallenge));
      setRunNonce((n) => n + 1);
      document.body.dataset.state = 'playing';
      setPhase('playing');
    },
    [save, closeAllSubModals],
  );

  const handleStartFromTitle = useCallback(() => {
    launchLevel(save.unlockedLevel, null);
  }, [launchLevel, save.unlockedLevel]);

  const anyOverlayModalOpen =
    showLevelsModal ||
    showUpgradesModal ||
    showSkinsModal ||
    showDailyModal ||
    showAchievementsModal ||
    showSettingsModal ||
    showSaveModal;

  // Bind Enter / Space on Title screen to start immediately (unless a sub-modal is open)
  useEffect(() => {
    if (phase !== 'title' || anyOverlayModalOpen) return;
    const onTitleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleStartFromTitle();
      }
    };
    window.addEventListener('keydown', onTitleKey);
    return () => window.removeEventListener('keydown', onTitleKey);
  }, [phase, anyOverlayModalOpen, handleStartFromTitle]);

  const handleRunEnd = useCallback((snapshot: RunSnapshot, abilitiesUsed: number) => {
    if (snapshot.outcome === 'victory') {
      let enriched: RunSnapshot = snapshot;
      setSave((prev) => {
        const res = recordLevelVictory(
          prev,
          snapshot.levelNumber,
          snapshot.clearTime,
          snapshot.coinsCollected,
          snapshot.totalCoins,
          snapshot.secretsFound > 0,
          Boolean(snapshot.bossDefeatedName),
          {
            gemsCollected: snapshot.gemsCollected,
            damageTaken: snapshot.damageTaken,
            abilitiesUsed,
            secretsFoundCount: snapshot.secretsFound,
          },
        );
        enriched = {
          ...snapshot,
          newlyUnlockedLevel: res.newlyUnlockedLevel,
          stars: res.stars,
          xpEarned: res.xpEarned,
          leveledUpTo: res.leveledUpTo,
          newlyUnlockedAbilities: res.newlyUnlockedAbilities,
        };
        let next = res.nextSave;
        if (snapshot.dailyChallengeId && snapshot.dailyCompleted) {
          const dailyRes = recordDailyChallengeCompletion(
            next,
            snapshot.dailyChallengeId,
            snapshot.dailyRewardCoins,
          );
          next = dailyRes.nextSave;
        }
        return next;
      });
      setRunSnapshot(enriched);
      setPhase('victory');
    } else {
      // Keep coins & gems collected even on defeat so every run builds toward upgrades & unlocks
      setSave((prev) =>
        awardRunResources(prev, snapshot.coinsCollected, snapshot.gemsCollected, abilitiesUsed),
      );
      setRunSnapshot(snapshot);
      setPhase('gameover');
    }
  }, []);

  const handlePauseToggle = useCallback(() => {
    setPhase((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  const handleQuickRestart = useCallback(() => {
    launchLevel(levelNumber, activeDailyChallenge);
  }, [launchLevel, levelNumber, activeDailyChallenge]);

  const handleNextLevel = useCallback(() => {
    launchLevel(Math.min(TOTAL_LEVELS, levelNumber + 1), null);
  }, [launchLevel, levelNumber]);

  const handleReturnTitle = useCallback(() => {
    closeAllSubModals();
    setActiveDailyChallenge(null);
    setRunSnapshot(null);
    setPhase('title');
  }, [closeAllSubModals]);

  const handleToggleSound = useCallback(() => {
    soundEngine.unlock();
    setSave((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleToggleMusic = useCallback(() => {
    soundEngine.unlock();
    setSave((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
  }, []);

  const handleToggleLanguage = useCallback((lang: Language) => {
    setSave((prev) => toggleLanguage(prev, lang));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<SaveData>) => {
    soundEngine.unlock();
    setSave((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUnlockOrEquipAbility = useCallback((abilityId: AbilityId) => {
    soundEngine.unlock();
    setSave((prev) => {
      const res = unlockOrEquipAbility(prev, abilityId);
      if (res.success) soundEngine.playEvents([{ type: 'key' }]);
      return res.nextSave;
    });
  }, []);

  const handlePurchaseUpgrade = useCallback((key: UpgradeKey) => {
    soundEngine.unlock();
    setSave((prev) => {
      const res = purchaseUpgrade(prev, key);
      if (res.success) soundEngine.playEvents([{ type: 'gem' }]);
      return res.nextSave;
    });
  }, []);

  const handleClaimAchievement = useCallback((achievementId: string) => {
    soundEngine.unlock();
    setSave((prev) => {
      const res = claimAchievementReward(prev, achievementId);
      if (res.claimed) soundEngine.playEvents([{ type: 'victory' }]);
      return res.nextSave;
    });
  }, []);

  const handleSelectOrBuySkin = useCallback((skinId: SkinId) => {
    soundEngine.unlock();
    setSave((prev) => {
      const res = purchaseOrEquipSkin(prev, skinId);
      if (res.success) soundEngine.playEvents([{ type: 'coin' }]);
      return res.nextSave;
    });
  }, []);

  const handlePlayDailyChallenge = useCallback(
    (challenge: DailyChallengeDef) => {
      launchLevel(challenge.levelNumber, challenge);
    },
    [launchLevel],
  );

  const handleManualSave = useCallback(() => {
    setSave((prev) => {
      const stamped = { ...prev, lastSavedAt: new Date().toISOString() };
      persistSaveData(stamped);
      return stamped;
    });
  }, []);

  const handleImportSave = useCallback((imported: SaveData) => {
    persistSaveData(imported);
    setSave(imported);
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultSave();
    persistSaveData(fresh);
    setSave(fresh);
    setLevelNumber(1);
    setActiveDailyChallenge(null);
    setShowSaveModal(false);
    setPhase('title');
  }, []);

  const currentLvl = getLevel(levelNumber);
  const currentWorld = WORLD_BY_ID[currentLvl.worldId];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#081016]">
      {/* Game Canvas (mounted when active / paused / end modal) */}
      {phase !== 'title' && (
        <GameCanvas
          levelNumber={levelNumber}
          runNonce={runNonce}
          phase={phase}
          simConfig={simConfig}
          touchBridgeRef={touchBridgeRef}
          onHudUpdate={setHud}
          onRunEnd={handleRunEnd}
          onPauseToggle={handlePauseToggle}
          onQuickRestart={handleQuickRestart}
          onMuteToggle={handleToggleSound}
        />
      )}

      {/* Title Screen */}
      {phase === 'title' && (
        <TitleScreen
          save={save}
          onStartPlay={handleStartFromTitle}
          onOpenLevels={() => setShowLevelsModal(true)}
          onOpenUpgrades={() => setShowUpgradesModal(true)}
          onOpenSkins={() => setShowSkinsModal(true)}
          onOpenDaily={() => setShowDailyModal(true)}
          onOpenAchievements={() => setShowAchievementsModal(true)}
          onOpenSettings={() => setShowSettingsModal(true)}
          onOpenSave={() => setShowSaveModal(true)}
          onToggleLanguage={handleToggleLanguage}
        />
      )}

      {/* Live HUD Overlay during Gameplay */}
      {phase === 'playing' && (
        <HudOverlay
          hud={hud}
          soundEnabled={save.soundEnabled}
          musicEnabled={save.musicEnabled}
          language={save.language}
          showTouchControls={showTouchControls}
          touchBridgeRef={touchBridgeRef}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onRestart={handleQuickRestart}
          onPause={handlePauseToggle}
        />
      )}

      {/* Pause / Victory / Game Over Modals */}
      <GameModals
        phase={phase}
        levelNumber={levelNumber}
        levelTitle={currentLvl.title}
        worldName={currentWorld.name}
        runSnapshot={runSnapshot}
        language={save.language}
        onResume={() => {
          blurActiveButton();
          setPhase('playing');
        }}
        onRestart={handleQuickRestart}
        onNextLevel={handleNextLevel}
        onOpenLevels={() => setShowLevelsModal(true)}
        onOpenUpgrades={() => setShowUpgradesModal(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenSave={() => setShowSaveModal(true)}
        onReturnTitle={handleReturnTitle}
      />

      {/* 5 Worlds / 50 Distinct Levels & 5 Bosses Selector Modal */}
      {showLevelsModal && (
        <LevelSelectModal
          save={save}
          currentLevel={levelNumber}
          onSelectLevel={(lvl) => launchLevel(lvl, null)}
          onClose={() => setShowLevelsModal(false)}
        />
      )}

      {/* Abilities & Permanent Upgrade Shop Modal */}
      {showUpgradesModal && (
        <UpgradeShopModal
          save={save}
          onUnlockOrEquipAbility={handleUnlockOrEquipAbility}
          onPurchaseUpgrade={handlePurchaseUpgrade}
          onClose={() => setShowUpgradesModal(false)}
        />
      )}

      {/* 5 Playable Characters Unlock Modal */}
      {showSkinsModal && (
        <SkinsModal
          save={save}
          onSelectOrBuySkin={handleSelectOrBuySkin}
          onClose={() => setShowSkinsModal(false)}
        />
      )}

      {/* Daily Shadow Trials Modal */}
      {showDailyModal && (
        <DailyChallengeModal
          save={save}
          onPlayChallenge={handlePlayDailyChallenge}
          onClose={() => setShowDailyModal(false)}
        />
      )}

      {/* Achievements & Rewards Modal */}
      {showAchievementsModal && (
        <AchievementsModal
          save={save}
          onClaimAchievement={handleClaimAchievement}
          onClose={() => setShowAchievementsModal(false)}
        />
      )}

      {/* Audio, Controls & Language Settings Modal */}
      {showSettingsModal && (
        <SettingsModal
          save={save}
          onUpdateSettings={handleUpdateSettings}
          onOpenSave={() => {
            setShowSettingsModal(false);
            setShowSaveModal(true);
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* Offline Save Progress & Backup Modal */}
      {showSaveModal && (
        <SaveProgressModal
          save={save}
          onManualSave={handleManualSave}
          onImportSave={handleImportSave}
          onResetProgress={handleResetProgress}
          onClose={() => setShowSaveModal(false)}
        />
      )}
    </div>
  );
}
