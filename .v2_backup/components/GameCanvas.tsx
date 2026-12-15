import React, { useEffect, useRef } from 'react';
import { PHYSICS } from '../game/constants';
import { soundEngine } from '../game/audio';
import {
  buildHudSnapshot,
  buildRunSnapshot,
  createSimulation,
  stepSimulation,
} from '../game/engine';
import { getLevel } from '../game/levels';
import { GameRenderer } from '../game/renderer';
import type {
  GamePhase,
  HudSnapshot,
  InputState,
  RunSnapshot,
  SimulationConfig,
  SimulationState,
} from '../game/types';

export interface TouchInputBridge {
  left: boolean;
  right: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpQueued: boolean;
  jumpReleaseQueued: boolean;
  dashQueued: boolean;
  specialQueued: boolean;
  cycleSpecialQueued: boolean;
}

interface GameCanvasProps {
  levelNumber: number;
  runNonce: number;
  phase: GamePhase;
  simConfig: SimulationConfig;
  touchBridgeRef: React.MutableRefObject<TouchInputBridge>;
  onHudUpdate: (hud: HudSnapshot) => void;
  onRunEnd: (snapshot: RunSnapshot, abilitiesUsed: number) => void;
  onPauseToggle: () => void;
  onQuickRestart: () => void;
  onMuteToggle: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  levelNumber,
  runNonce,
  phase,
  simConfig,
  touchBridgeRef,
  onHudUpdate,
  onRunEnd,
  onPauseToggle,
  onQuickRestart,
  onMuteToggle,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SimulationState | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);

  const phaseRef = useRef<GamePhase>(phase);
  const configRef = useRef<SimulationConfig>(simConfig);
  const onHudRef = useRef(onHudUpdate);
  const onRunEndRef = useRef(onRunEnd);
  const onPauseRef = useRef(onPauseToggle);
  const onRestartRef = useRef(onQuickRestart);
  const onMuteRef = useRef(onMuteToggle);
  const endedThisRunRef = useRef(false);

  phaseRef.current = phase;
  configRef.current = simConfig;
  onHudRef.current = onHudUpdate;
  onRunEndRef.current = onRunEnd;
  onPauseRef.current = onPauseToggle;
  onRestartRef.current = onQuickRestart;
  onMuteRef.current = onMuteToggle;

  // Live-update reducedShake & equippedSpecial without restarting level
  useEffect(() => {
    if (simRef.current) {
      simRef.current.reducedShake = simConfig.reducedShake;
      simRef.current.skinId = simConfig.skinId;
    }
  }, [simConfig.reducedShake, simConfig.skinId]);

  // Rebuild simulation whenever levelNumber, runNonce, or active daily challenge changes
  useEffect(() => {
    const level = getLevel(levelNumber);
    const sim = createSimulation(level, configRef.current);
    simRef.current = sim;
    endedThisRunRef.current = false;
    soundEngine.setWorld(level.worldId, Boolean(level.boss));
    onHudRef.current(buildHudSnapshot(sim));
    mountRef.current?.dispatchEvent(new Event('shadowtrap-kick'));
  }, [levelNumber, runNonce, simConfig.dailyChallenge?.id]);

  // Kick renderer loop whenever phase or skin changes
  useEffect(() => {
    mountRef.current?.dispatchEvent(new Event('shadowtrap-kick'));
  }, [phase, simConfig.skinId]);

  useEffect(() => {
    const mount = mountRef.current;
    const canvas = canvasRef.current;
    if (!mount || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!rendererRef.current) {
      rendererRef.current = new GameRenderer();
    }

    let viewW = Math.max(320, mount.clientWidth || window.innerWidth);
    let viewH = Math.max(240, mount.clientHeight || window.innerHeight);

    const resizeCanvas = () => {
      const rect = mount.getBoundingClientRect();
      viewW = Math.max(320, Math.round(rect.width || window.innerWidth));
      viewH = Math.max(240, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (simRef.current) {
        rendererRef.current?.render(ctx, simRef.current, viewW, viewH, configRef.current.skinId);
      }
    };
    resizeCanvas();

    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(mount);

    const heldKeys = new Set<string>();
    let jumpJustPressed = false;
    let jumpJustReleased = false;
    let dashJustPressed = false;
    let specialJustPressed = false;
    let cycleSpecialJustPressed = false;

    const isJumpCode = (code: string) =>
      code === 'Space' || code === 'KeyW' || code === 'ArrowUp';
    const isDashCode = (code: string) =>
      code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK';
    const isSpecialCode = (code: string) => code === 'KeyE' || code === 'KeyJ';

    const clearInputs = () => {
      heldKeys.clear();
      jumpJustPressed = false;
      jumpJustReleased = false;
      dashJustPressed = false;
      specialJustPressed = false;
      cycleSpecialJustPressed = false;
      const tb = touchBridgeRef.current;
      tb.left = false;
      tb.right = false;
      tb.down = false;
      tb.jumpHeld = false;
      tb.jumpQueued = false;
      tb.jumpReleaseQueued = false;
      tb.dashQueued = false;
      tb.specialQueued = false;
      tb.cycleSpecialQueued = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.unlock();

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
          e.preventDefault();
          clearInputs();
          onPauseRef.current();
        }
        return;
      }

      if (e.code === 'KeyR' && phaseRef.current === 'playing') {
        e.preventDefault();
        clearInputs();
        onRestartRef.current();
        return;
      }

      if (e.code === 'KeyM' && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        e.preventDefault();
        onMuteRef.current();
        return;
      }

      if (phaseRef.current !== 'playing') return;

      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      if (isJumpCode(e.code) && !heldKeys.has(e.code)) {
        jumpJustPressed = true;
      }
      if (isDashCode(e.code) && !heldKeys.has(e.code)) {
        dashJustPressed = true;
      }
      if (isSpecialCode(e.code) && !heldKeys.has(e.code)) {
        specialJustPressed = true;
      }
      if (e.code === 'KeyQ' && !heldKeys.has(e.code)) {
        cycleSpecialJustPressed = true;
      }
      heldKeys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isJumpCode(e.code) && heldKeys.has(e.code)) {
        jumpJustReleased = true;
      }
      heldKeys.delete(e.code);
    };

    const onVisibility = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibility);

    let rafId = 0;
    let alive = true;
    let lastTime = performance.now();
    let lastHudKey = '';
    let isRunningLoop = false;

    const frame = (now: number) => {
      if (!alive) return;
      isRunningLoop = false;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const sim = simRef.current;
      if (sim) {
        if (phaseRef.current === 'playing') {
          const tb = touchBridgeRef.current;
          const input: InputState = {
            left: heldKeys.has('ArrowLeft') || heldKeys.has('KeyA') || tb.left,
            right: heldKeys.has('ArrowRight') || heldKeys.has('KeyD') || tb.right,
            down: heldKeys.has('ArrowDown') || heldKeys.has('KeyS') || tb.down,
            jumpHeld:
              heldKeys.has('Space') ||
              heldKeys.has('KeyW') ||
              heldKeys.has('ArrowUp') ||
              tb.jumpHeld,
            jumpJustPressed: jumpJustPressed || tb.jumpQueued,
            jumpJustReleased: jumpJustReleased || tb.jumpReleaseQueued,
            dashJustPressed: dashJustPressed || tb.dashQueued,
            specialJustPressed: specialJustPressed || tb.specialQueued,
            cycleSpecialJustPressed: cycleSpecialJustPressed || tb.cycleSpecialQueued,
          };
          jumpJustPressed = false;
          jumpJustReleased = false;
          dashJustPressed = false;
          specialJustPressed = false;
          cycleSpecialJustPressed = false;
          tb.jumpQueued = false;
          tb.jumpReleaseQueued = false;
          tb.dashQueued = false;
          tb.specialQueued = false;
          tb.cycleSpecialQueued = false;

          const scale = Math.max(0.72, Math.min(1.22, viewH / 720));
          stepSimulation(sim, input, dt, viewW / scale, viewH / scale);

          if (sim.events.length > 0) {
            soundEngine.playEvents(sim.events);
          }

          const countdownBucket = sim.shadow.active
            ? 'active'
            : Math.max(0, sim.level.shadowDelay - sim.shadow.elapsedMoving).toFixed(1);
          const bossBucket = sim.boss
            ? `${sim.boss.hp}|${sim.boss.phase}|${sim.boss.state}|${sim.boss.introBannerTimer > 0 ? 1 : 0}`
            : 'none';
          const abBucket = `${Math.ceil(sim.player.dashCooldown * 2)}|${Math.ceil(sim.player.specialCooldown)}|${sim.player.equippedSpecial}|${sim.player.shieldCharges}|${sim.player.invisTimer > 0 ? 1 : 0}|${sim.player.timeSlowTimer > 0 ? 1 : 0}|${sim.player.airJumpsLeft}`;
          const hudKey = `${sim.player.hearts}|${sim.keysCollected.size}|${sim.coinsCollected.size}|${sim.gemsCollected.size}|${countdownBucket}|${sim.gateUnlocked}|${sim.checkpointsActivated.size}|${bossBucket}|${abBucket}`;
          if (hudKey !== lastHudKey) {
            lastHudKey = hudKey;
            onHudRef.current(buildHudSnapshot(sim));
          }

          if ((sim.phase === 'victory' || sim.phase === 'gameover') && !endedThisRunRef.current) {
            endedThisRunRef.current = true;
            clearInputs();
            onHudRef.current(buildHudSnapshot(sim));
            onRunEndRef.current(buildRunSnapshot(sim, null), sim.abilitiesUsedThisRun);
          }

          rendererRef.current?.render(ctx, sim, viewW, viewH, configRef.current.skinId);
          isRunningLoop = true;
          rafId = window.requestAnimationFrame(frame);
        } else {
          jumpJustPressed = false;
          jumpJustReleased = false;
          dashJustPressed = false;
          specialJustPressed = false;
          cycleSpecialJustPressed = false;
          rendererRef.current?.render(ctx, sim, viewW, viewH, configRef.current.skinId);
        }
      }
    };

    const startLoop = () => {
      if (!alive || isRunningLoop) return;
      lastTime = performance.now();
      isRunningLoop = true;
      rafId = window.requestAnimationFrame(frame);
    };

    const onKick = () => startLoop();
    mount.addEventListener('shadowtrap-kick', onKick);
    startLoop();

    return () => {
      alive = false;
      window.cancelAnimationFrame(rafId);
      mount.removeEventListener('shadowtrap-kick', onKick);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [touchBridgeRef]);

  return (
    <div
      ref={mountRef}
      data-testid="game-canvas-container"
      className="fixed inset-0 w-full h-full bg-[#081016] overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        aria-label="SHADOW TRAP 2D platformer playfield"
        className="block w-full h-full"
      />
    </div>
  );
};

export { PHYSICS };
