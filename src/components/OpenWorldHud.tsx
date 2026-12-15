import React, { useMemo } from 'react';
import { Heart, Pause, Zap } from 'lucide-react';
import type { OpenWorldHudSnapshot } from '../game/openWorldTypes';
import type { SaveData } from '../game/types';
import type { OpenWorldCanvasHandle } from './OpenWorldCanvas';
import { TouchControlsOverlay } from './TouchControlsOverlay';
import { UI } from './uiTokens';

interface OpenWorldHudProps {
  hud: OpenWorldHudSnapshot;
  save: SaveData;
  showTouchControls: boolean;
  canvasHandleRef: React.MutableRefObject<OpenWorldCanvasHandle | null>;
  onPause: () => void;
}

export const OpenWorldHud: React.FC<OpenWorldHudProps> = ({
  hud,
  save,
  showTouchControls,
  canvasHandleRef,
  onPause,
}) => {
  const hi = save.language === 'hi';
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const manaPct = Math.max(0, Math.min(100, (hud.mana / Math.max(1, hud.maxMana)) * 100));

  const touchCallbacks = useMemo(
    () => ({
      onMoveLeft: (active: boolean) => {
        canvasHandleRef.current?.setHoldInput('left', active);
      },
      onMoveRight: (active: boolean) => {
        canvasHandleRef.current?.setHoldInput('right', active);
      },
      onJump: (active: boolean) => {
        if (active) canvasHandleRef.current?.triggerAction('jumpPressed');
        canvasHandleRef.current?.setHoldInput('jumpHeld', active);
      },
      onAttack: (active: boolean) => {
        if (active) canvasHandleRef.current?.triggerAction('attackPressed');
      },
      onDash: () => {
        canvasHandleRef.current?.triggerAction('dashPressed');
      },
      onSpecial: () => {
        canvasHandleRef.current?.triggerAction('magicPressed');
      },
    }),
    [canvasHandleRef],
  );

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between safe-area-inset select-none">
      {/* TOP PERIMETER: Top-Left (Health & Energy) + Top-Center (Boss only) + Top-Right (Pause icon only) */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        {/* TOP LEFT: Health Bar + Energy Bar */}
        <div className="flex flex-col gap-2 w-[156px] sm:w-[192px]">
          <div
            data-testid="ow-health-bar"
            aria-label={`Health ${hud.hp} of ${hud.maxHp}`}
            className="flex items-center gap-2"
          >
            <Heart className="w-4 h-4 text-[#F43F5E] fill-[#F43F5E] shrink-0" />
            <div className="flex-1 h-2.5 rounded-full bg-[#12131F]/90 border border-white/[0.1] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F43F5E] transition-all duration-150"
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-[#F8FAFC] tabular-nums w-12 text-right hud-text-stroke">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>

          <div
            data-testid="ow-energy-bar"
            aria-label={`Energy ${hud.mana} of ${hud.maxMana}`}
            className="flex items-center gap-2"
          >
            <Zap className="w-4 h-4 text-[#38BDF8] fill-[#38BDF8] shrink-0" />
            <div className="flex-1 h-2 rounded-full bg-[#12131F]/90 border border-white/[0.1] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#38BDF8] transition-all duration-150"
                style={{ width: `${manaPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-[#CBD5E1] tabular-nums w-12 text-right hud-text-stroke">
              {hud.mana}/{hud.maxMana}
            </span>
          </div>
        </div>

        {/* TOP CENTER: Boss Health Bar ONLY when fighting a boss */}
        {hud.bossBar ? (
          <div className="flex flex-col items-center w-[180px] sm:w-[280px] pt-0.5">
            <div className="w-full flex items-center justify-between text-xs font-semibold text-[#F8FAFC] hud-text-stroke mb-1">
              <span className="truncate">{hud.bossBar.name}</span>
              <span className="tabular-nums text-[#CBD5E1] ml-2">
                {hud.bossBar.hp}/{hud.bossBar.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#12131F]/90 border border-white/[0.12] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#8B5CF6] transition-all duration-150"
                style={{
                  width: `${Math.max(0, (hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100)}%`,
                }}
              />
            </div>
          </div>
        ) : (
          <div />
        )}

        {/* TOP RIGHT: Pause Icon ONLY */}
        <div className="pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            data-testid="ow-pause-btn"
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

      {/* Contextual Zone Entry Fade */}
      {hud.zoneBanner && (
        <div
          className="self-center text-center transition-opacity duration-300"
          style={{ opacity: hud.zoneBanner.alpha }}
        >
          <div className="font-display text-lg sm:text-2xl font-bold tracking-wide text-[#F8FAFC] hud-text-stroke">
            {hud.zoneBanner.title}
          </div>
        </div>
      )}

      {/* Contextual Interact Popup ONLY when standing near an NPC / Shrine / Chest / Dungeon */}
      {hud.promptLabel && (
        <div
          className="self-center pointer-events-auto"
          style={{ marginBottom: showTouchControls ? '92px' : '16px' }}
        >
          <button
            type="button"
            data-testid="ow-interact-prompt"
            onClick={() =>
              canvasHandleRef.current?.triggerAction(
                hud.promptKind === 'finisher' ? 'finisherPressed' : 'interactPressed',
              )
            }
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold shadow-lg border cursor-pointer transition-colors ${
              hud.promptKind === 'finisher'
                ? 'bg-[#7C3AED] hover:bg-[#8B5CF6] border-[#C4B5FD] text-white'
                : 'bg-[#12131F]/92 hover:bg-[#1B1D30] border-[#38BDF8]/50 text-[#F8FAFC]'
            }`}
          >
            {hud.promptLabel}
          </button>
        </div>
      )}

      {/* MOBILE / ADJUSTABLE TOUCH CONTROLS */}
      {showTouchControls && (
        <TouchControlsOverlay
          styleMode={save.touchControlStyle ?? 'buttons'}
          scale={save.touchSensitivity}
          opacity={save.touchControlOpacity ?? 0.9}
          margin={save.touchControlMargin ?? 'normal'}
          dashEnabled
          dashCooldown={0}
          specialEnabled
          specialCooldown={hud.spellCooldown}
          callbacks={touchCallbacks}
        />
      )}
    </div>
  );
};
