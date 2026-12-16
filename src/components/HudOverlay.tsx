import React, { useMemo } from 'react';
import { Heart, Pause, Zap } from 'lucide-react';
import type {
  HudSnapshot,
  Language,
  TouchControlMargin,
  TouchControlStyle,
} from '../game/types';
import type { TouchInputBridge } from './GameCanvas';
import { TouchControlsOverlay } from './TouchControlsOverlay';
import { UI } from './uiTokens';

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
        if (hud.shadowEnergy >= 100 && !hud.transformed) {
          touchBridgeRef.current.transformQueued = true;
        } else {
          touchBridgeRef.current.specialQueued = true;
        }
      },
    }),
    [touchBridgeRef, hud.shadowEnergy, hud.transformed],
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

      {/* TOP PERIMETER ROW: Top-Left (Health + Energy Bars) & Top-Right (Pause Icon Only) */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        {/* TOP LEFT: Health Bar + Energy Bar */}
        <div
          className={`flex flex-col gap-2 ${
            hud.gameMode === 'endless_survival' ? 'w-[116px] sm:w-[192px]' : 'w-[156px] sm:w-[192px]'
          }`}
        >
          {/* Health Bar */}
          <div
            data-testid="hud-health-bar"
            aria-label={`Health ${hud.hearts} of ${hud.maxHearts}`}
            className="flex items-center gap-2"
          >
            <Heart className="w-4 h-4 text-[#F43F5E] fill-[#F43F5E] shrink-0" />
            <div className="flex-1 h-2.5 rounded-full bg-[#12131F]/90 border border-white/[0.1] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F43F5E] transition-all duration-150"
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-[#F8FAFC] tabular-nums w-8 text-right hud-text-stroke">
              {hud.hearts}/{hud.maxHearts}
            </span>
          </div>

          {/* Energy Bar */}
          <div
            data-testid="hud-energy-bar"
            aria-label={`Energy ${Math.round(energyPct)}%`}
            className="flex items-center gap-2"
          >
            <Zap
              className={`w-4 h-4 shrink-0 ${
                hud.transformed || transformReady
                  ? 'text-[#A78BFA] fill-[#A78BFA]'
                  : 'text-[#38BDF8] fill-[#38BDF8]'
              }`}
            />
            <div className="flex-1 h-2 rounded-full bg-[#12131F]/90 border border-white/[0.1] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  hud.transformed || transformReady ? 'bg-[#8B5CF6]' : 'bg-[#38BDF8]'
                }`}
                style={{ width: `${energyPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-[#CBD5E1] tabular-nums w-8 text-right hud-text-stroke">
              {Math.round(energyPct)}%
            </span>
          </div>
        </div>

        {/* TOP CENTER: Strictly contextual (Endless Telemetry, Boss Bar, or Timed Clock only) */}
        {!isMultiplayer && hud.gameMode === 'endless_survival' ? (
          <div
            data-testid="endless-hud-bar"
            className="flex items-center gap-2.5 sm:gap-5 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#12131F]/85 border border-white/[0.09] tabular-nums"
          >
            <div className="text-center">
              <div className="text-[10px] uppercase tracking-wider text-[#94A3B8] leading-none">
                {hi ? 'स्कोर' : 'Score'}
              </div>
              <div
                data-testid="endless-hud-score"
                className="font-display text-sm sm:text-base font-bold text-[#38BDF8] leading-tight mt-0.5"
              >
                {(hud.endlessScore ?? 0).toLocaleString()}
              </div>
            </div>
            <div className="w-px h-6 bg-white/[0.08]" aria-hidden="true" />
            <div className="text-center">
              <div className="text-[10px] uppercase tracking-wider text-[#94A3B8] leading-none">
                {hi ? 'दूरी' : 'Distance'}
              </div>
              <div
                data-testid="endless-hud-distance"
                className="font-display text-sm sm:text-base font-bold text-[#F8FAFC] leading-tight mt-0.5"
              >
                {hud.endlessDistanceM ?? 0}m
              </div>
            </div>
            <div className="w-px h-6 bg-white/[0.08]" aria-hidden="true" />
            <div className="text-center">
              <div className="text-[10px] uppercase tracking-wider text-[#94A3B8] leading-none">
                {hi ? 'समय' : 'Time'}
              </div>
              <div
                data-testid="endless-hud-time"
                className="font-display text-sm sm:text-base font-bold text-[#CBD5E1] leading-tight mt-0.5"
              >
                {hud.elapsedTime.toFixed(1)}s
              </div>
            </div>
          </div>
        ) : !isMultiplayer && hud.bossName && hud.bossMaxHp > 0 ? (
          <div
            data-testid="boss-hud-bar"
            className="flex flex-col items-center w-[180px] sm:w-[280px] pt-0.5"
          >
            <div className="w-full flex items-center justify-between text-xs font-semibold text-[#F8FAFC] hud-text-stroke mb-1">
              <span className="truncate">{hud.bossName}</span>
              <span className="tabular-nums text-[#CBD5E1] ml-2">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#12131F]/90 border border-white/[0.12] overflow-hidden">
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
            className={`font-display text-lg sm:text-xl font-bold tabular-nums hud-text-stroke ${
              remainingClock <= 10 ? 'text-[#FB7185]' : 'text-[#38BDF8]'
            }`}
          >
            {remainingClock.toFixed(1)}s
          </div>
        ) : !isMultiplayer ? (
          <div
            data-testid="hud-level-progress"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#12131F]/80 border border-white/[0.08] text-xs font-semibold tabular-nums text-[#F8FAFC]"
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
                    : `Keys ${hud.keysCollected}/${hud.totalKeys}`}
                </span>
              </>
            )}
          </div>
        ) : (
          <div />
        )}

        {/* TOP RIGHT: Pause Icon ONLY */}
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
            className={UI.btnIcon}
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Contextual Boss Introduction Banner (auto-dismissing) */}
      {hud.bossName && (hud.bossIntroTimer > 0 || hud.bossPhaseBannerTimer > 0) && (
        <div
          data-testid="boss-intro-banner"
          className="relative z-10 self-center my-auto text-center px-6 py-3 rounded-2xl bg-[#12131F]/92 border border-[#7C3AED]/50 shadow-2xl"
        >
          <h2 className="font-display text-xl sm:text-3xl font-bold text-[#F8FAFC] tracking-wide">
            {hud.bossName}
          </h2>
        </div>
      )}

      {/* MOBILE / ADJUSTABLE TOUCH CONTROLS */}
      {showTouchControls && (
        <TouchControlsOverlay
          styleMode={touchControlStyle}
          scale={touchSensitivity}
          opacity={touchControlOpacity}
          margin={touchControlMargin}
          dashEnabled={hud.canDash}
          dashCooldown={hud.dashCooldown}
          specialEnabled={hud.specialUnlocked || transformReady}
          specialCooldown={transformReady ? 0 : hud.specialCooldown}
          specialHighlight={transformReady || hud.transformed}
          callbacks={touchCallbacks}
        />
      )}
    </div>
  );
};
