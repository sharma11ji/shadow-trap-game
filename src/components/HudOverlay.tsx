import React, { useMemo, useRef } from 'react';
import { Heart, Pause, Zap } from 'lucide-react';
import type {
  HudSnapshot,
  Language,
  TouchControlMargin,
  TouchControlStyle,
} from '../game/types';
import type { TouchInputBridge } from './GameCanvas';
import { TouchControlsOverlay } from './TouchControlsOverlay';

interface HudOverlayProps {
  hud: HudSnapshot;
  language: Language;
  showTouchControls: boolean;
  touchSensitivity: number;
  touchControlStyle: TouchControlStyle;
  touchControlOpacity: number;
  touchControlMargin: TouchControlMargin;
  isMultiplayer?: boolean;
  touchBridgeRef: React.MutableRefObject<TouchInputBridge>;
  onPause: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  language,
  showTouchControls,
  touchSensitivity,
  touchControlStyle,
  touchControlOpacity,
  touchControlMargin,
  isMultiplayer = false,
  touchBridgeRef,
  onPause,
}) => {
  const hi = language === 'hi';
  const hpPct = Math.max(0, Math.min(100, (hud.hearts / Math.max(1, hud.maxHearts)) * 100));
  const energyPct = hud.transformed
    ? Math.max(0, Math.min(100, (hud.transformTimer / 12) * 100))
    : Math.max(0, Math.min(100, hud.shadowEnergy));
  const transformReady = hud.shadowEnergy >= 100 && !hud.transformed;
  const remainingClock =
    hud.timeLimitSec !== null ? Math.max(0, hud.timeLimitSec - hud.elapsedTime) : null;

  const hudActionRef = useRef({
    shadowEnergy: hud.shadowEnergy,
    transformed: hud.transformed,
  });
  hudActionRef.current = {
    shadowEnergy: hud.shadowEnergy,
    transformed: hud.transformed,
  };

  const touchCallbacks = useMemo(
    () => ({
      onMoveLeft: (active: boolean) => {
        touchBridgeRef.current.left = active;
      },
      onMoveRight: (active: boolean) => {
        touchBridgeRef.current.right = active;
      },
      onJump: (active: boolean) => {
        if (active) {
          touchBridgeRef.current.jumpHeld = true;
          touchBridgeRef.current.jumpQueued = true;
        } else {
          touchBridgeRef.current.jumpHeld = false;
          touchBridgeRef.current.jumpReleaseQueued = true;
        }
      },
      onAttack: (active: boolean) => {
        if (active) {
          touchBridgeRef.current.attackHeld = true;
          touchBridgeRef.current.attackQueued = true;
        } else {
          touchBridgeRef.current.attackHeld = false;
          touchBridgeRef.current.attackReleaseQueued = true;
        }
      },
      onDash: () => {
        touchBridgeRef.current.dashQueued = true;
      },
      onSpecial: () => {
        const { shadowEnergy, transformed } = hudActionRef.current;
        if (shadowEnergy >= 100 || transformed) {
          touchBridgeRef.current.transformQueued = true;
        } else {
          touchBridgeRef.current.specialQueued = true;
        }
      },
    }),
    [touchBridgeRef],
  );

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between safe-area-inset">
      {/* Low-HP / Shadow Form subtle edge cue */}
      {(hud.hearts <= 1 || hud.transformed) && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background: hud.transformed
              ? 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 56%, rgba(124,58,237,0.28) 100%)'
              : 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 56%, rgba(225,29,72,0.34) 100%)',
          }}
        />
      )}

      {/* TOP PERIMETER ROW: Ultra-compact Health/Energy, Center Telemetry, and Pause */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        {/* TOP LEFT: Slim Health Bar + Energy Bar */}
        <div
          className={`flex flex-col gap-1 ${
            hud.gameMode === 'endless_survival' ? 'w-[104px] sm:w-[140px]' : 'w-[116px] sm:w-[148px]'
          }`}
        >
          {/* Health Bar */}
          <div
            data-testid="hud-health-bar"
            aria-label={`Health ${hud.hearts} of ${hud.maxHearts}`}
            className="flex items-center gap-1.5"
          >
            <Heart className="w-3.5 h-3.5 text-[#F43F5E] fill-[#F43F5E] shrink-0" />
            <div className="flex-1 h-2 rounded-full bg-[#0B0C14]/80 border border-white/[0.1] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F43F5E] transition-all duration-150"
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#F8FAFC] tabular-nums w-6 text-right hud-text-stroke">
              {hud.hearts}/{hud.maxHearts}
            </span>
          </div>

          {/* Energy Bar */}
          <div
            data-testid="hud-energy-bar"
            aria-label={`Energy ${Math.round(energyPct)}%`}
            className="flex items-center gap-1.5"
          >
            <Zap
              className={`w-3.5 h-3.5 shrink-0 ${
                hud.transformed || transformReady
                  ? 'text-[#A78BFA] fill-[#A78BFA]'
                  : 'text-[#38BDF8] fill-[#38BDF8]'
              }`}
            />
            <div className="flex-1 h-1.5 rounded-full bg-[#0B0C14]/80 border border-white/[0.1] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  hud.transformed || transformReady ? 'bg-[#8B5CF6]' : 'bg-[#38BDF8]'
                }`}
                style={{ width: `${energyPct}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#CBD5E1] tabular-nums w-6 text-right hud-text-stroke">
              {Math.round(energyPct)}%
            </span>
          </div>
        </div>

        {/* TOP CENTER: Compact contextual telemetry */}
        {!isMultiplayer && hud.gameMode === 'endless_survival' ? (
          <div
            data-testid="endless-hud-bar"
            className="flex items-center gap-2 sm:gap-3.5 px-2.5 py-1 rounded-lg bg-[#0B0C14]/65 border border-white/[0.08] tabular-nums"
          >
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-wider text-[#94A3B8] leading-none">
                {hi ? 'स्कोर' : 'Score'}
              </div>
              <div
                data-testid="endless-hud-score"
                className="font-display text-xs sm:text-sm font-bold text-[#38BDF8] leading-tight"
              >
                {(hud.endlessScore ?? 0).toLocaleString()}
              </div>
            </div>
            <div className="w-px h-4 bg-white/[0.08]" aria-hidden="true" />
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-wider text-[#94A3B8] leading-none">
                {hi ? 'दूरी' : 'Dist'}
              </div>
              <div
                data-testid="endless-hud-distance"
                className="font-display text-xs sm:text-sm font-bold text-[#F8FAFC] leading-tight"
              >
                {hud.endlessDistanceM ?? 0}m
              </div>
            </div>
            <div className="w-px h-4 bg-white/[0.08]" aria-hidden="true" />
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-wider text-[#94A3B8] leading-none">
                {hi ? 'समय' : 'Time'}
              </div>
              <div
                data-testid="endless-hud-time"
                className="font-display text-xs sm:text-sm font-bold text-[#CBD5E1] leading-tight"
              >
                {hud.elapsedTime.toFixed(1)}s
              </div>
            </div>
          </div>
        ) : !isMultiplayer && hud.bossName && hud.bossMaxHp > 0 ? (
          <div
            data-testid="boss-hud-bar"
            className="flex flex-col items-center w-[148px] sm:w-[236px]"
          >
            <div className="w-full flex items-center justify-between text-[11px] font-semibold text-[#F8FAFC] hud-text-stroke mb-0.5">
              <span className="truncate">{hud.bossName}</span>
              <span className="tabular-nums text-[#CBD5E1] ml-1.5">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#0B0C14]/80 border border-white/[0.1] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#8B5CF6] transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%`,
                }}
              />
            </div>
          </div>
        ) : !isMultiplayer && remainingClock !== null ? (
          <div
            data-testid="time-attack-hud"
            className={`font-display text-sm sm:text-base font-bold tabular-nums hud-text-stroke ${
              remainingClock <= 10 ? 'text-[#FB7185]' : 'text-[#38BDF8]'
            }`}
          >
            {remainingClock.toFixed(1)}s
          </div>
        ) : !isMultiplayer ? (
          <div
            data-testid="hud-level-progress"
            className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#0B0C14]/55 border border-white/[0.08] text-[11px] font-semibold tabular-nums text-[#F8FAFC]"
          >
            <span className="text-[#38BDF8]">
              {hi ? `लेवल ${hud.levelNumber}` : `Lv.${hud.levelNumber}`}
            </span>
            {hud.totalKeys > 0 && (
              <>
                <span className="text-white/20">·</span>
                <span className="text-[#CBD5E1]">
                  {hi
                    ? `चाबी ${hud.keysCollected}/${hud.totalKeys}`
                    : `${hud.keysCollected}/${hud.totalKeys}`}
                </span>
              </>
            )}
          </div>
        ) : (
          <div />
        )}

        {/* TOP RIGHT: Compact Circular Pause Icon */}
        <div className="pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-pause-btn"
            aria-label={hi ? 'पॉज़' : 'Pause'}
            title={hi ? 'पॉज़' : 'Pause'}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="relative w-9 h-9 rounded-full bg-[#090B12]/48 hover:bg-[#7C3AED]/30 active:bg-[#7C3AED]/48 active:border-[#A78BFA] active:scale-90 border border-white/22 text-white shadow-[0_2px_10px_rgba(0,0,0,0.42)] flex items-center justify-center transition-all cursor-pointer before:content-[''] before:absolute before:-inset-1"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contextual Boss Introduction Banner (compact, auto-dismissing) */}
      {hud.bossName && (hud.bossIntroTimer > 0 || hud.bossPhaseBannerTimer > 0) && (
        <div
          data-testid="boss-intro-banner"
          className="relative z-10 self-center my-auto text-center px-4 py-2 rounded-xl bg-[#0B0C14]/88 border border-[#7C3AED]/45"
        >
          <h2 className="font-display text-base sm:text-xl font-bold text-[#F8FAFC] tracking-wide">
            {hud.bossName}
          </h2>
        </div>
      )}

      {/* MOBILE / ADJUSTABLE COMPACT TOUCH CONTROLS */}
      {showTouchControls && (
        <TouchControlsOverlay
          styleMode={touchControlStyle}
          scale={touchSensitivity}
          opacity={touchControlOpacity}
          margin={touchControlMargin}
          dashEnabled={hud.canDash}
          dashCooldown={hud.dashCooldown}
          specialEnabled={hud.specialUnlocked || transformReady || hud.transformed}
          specialCooldown={transformReady || hud.transformed ? 0 : hud.specialCooldown}
          specialHighlight={
            transformReady ||
            hud.transformed ||
            hud.shieldCharges > 0 ||
            hud.invisActive ||
            hud.timeSlowActive
          }
          callbacks={touchCallbacks}
        />
      )}
    </div>
  );
};
