import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight, Sparkles, Sword, Zap } from 'lucide-react';
import type { TouchControlMargin, TouchControlStyle } from '../game/types';

export interface TouchControlCallbacks {
  onMoveLeft: (active: boolean) => void;
  onMoveRight: (active: boolean) => void;
  onJump: (active: boolean) => void;
  onAttack: (active: boolean) => void;
  onDash: () => void;
  onSpecial: () => void;
}

interface TouchControlsOverlayProps {
  styleMode: TouchControlStyle;
  scale: number;
  opacity: number;
  margin: TouchControlMargin;
  dashCooldown?: number;
  dashEnabled?: boolean;
  specialCooldown?: number;
  specialEnabled?: boolean;
  specialHighlight?: boolean;
  callbacks: TouchControlCallbacks;
}

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  styleMode,
  scale,
  opacity,
  margin,
  dashCooldown = 0,
  dashEnabled = true,
  specialCooldown = 0,
  specialEnabled = true,
  specialHighlight = false,
  callbacks,
}) => {
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [leftPressed, setLeftPressed] = useState(false);
  const [rightPressed, setRightPressed] = useState(false);
  const [jumpPressed, setJumpPressed] = useState(false);
  const [attackPressed, setAttackPressed] = useState(false);
  const joystickPointerIdRef = useRef<number | null>(null);
  const joystickCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [viewportFactor, setViewportFactor] = useState(1);

  useEffect(() => {
    const computeFactor = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (h < 420) {
        setViewportFactor(0.84);
      } else if (w < 410) {
        setViewportFactor(0.88);
      } else {
        setViewportFactor(1);
      }
    };
    computeFactor();
    window.addEventListener('resize', computeFactor);
    return () => window.removeEventListener('resize', computeFactor);
  }, []);

  const clampedScale = Math.max(0.72, Math.min(1.22, scale * viewportFactor));
  const clampedOpacity = Math.max(0.45, Math.min(1, opacity));
  const btnPx = Math.round(54 * clampedScale);
  const gapPx = Math.round(13 * clampedScale);
  const joySize = Math.round(106 * clampedScale);
  const knobSize = Math.round(44 * clampedScale);
  const maxRadius = Math.round(29 * clampedScale);

  const padBottom =
    margin === 'compact'
      ? 'max(14px, env(safe-area-inset-bottom))'
      : margin === 'wide'
        ? 'max(30px, env(safe-area-inset-bottom))'
        : 'max(22px, env(safe-area-inset-bottom))';
  const padX =
    margin === 'compact'
      ? 'max(16px, env(safe-area-inset-left))'
      : margin === 'wide'
        ? 'max(36px, env(safe-area-inset-left))'
        : 'max(24px, env(safe-area-inset-left))';
  const padRight =
    margin === 'compact'
      ? 'max(16px, env(safe-area-inset-right))'
      : margin === 'wide'
        ? 'max(36px, env(safe-area-inset-right))'
        : 'max(24px, env(safe-area-inset-right))';

  const updateJoystickFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const dx = clientX - joystickCenterRef.current.x;
      const dy = clientY - joystickCenterRef.current.y;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(maxRadius, dist);
      const angle = Math.atan2(dy, dx);
      const nx = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
      const ny = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;
      setKnobOffset({ x: nx, y: ny });

      const deadzone = maxRadius * 0.22;
      const movingLeft = nx < -deadzone;
      const movingRight = nx > deadzone;
      setLeftPressed(movingLeft);
      setRightPressed(movingRight);
      callbacks.onMoveLeft(movingLeft);
      callbacks.onMoveRight(movingRight);
    },
    [callbacks, maxRadius],
  );

  const releaseJoystick = useCallback(() => {
    joystickPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setLeftPressed(false);
    setRightPressed(false);
    callbacks.onMoveLeft(false);
    callbacks.onMoveRight(false);
  }, [callbacks]);

  const iconSize = Math.round(21 * clampedScale);

  return (
    <div
      data-testid="mobile-touch-controls"
      className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between pointer-events-none select-none"
      style={{
        paddingBottom: padBottom,
        paddingLeft: padX,
        paddingRight: padRight,
        opacity: clampedOpacity,
      }}
    >
      {/* BOTTOM LEFT: Virtual Joystick OR Two Movement Buttons */}
      <div className="pointer-events-auto flex items-center" style={{ gap: `${gapPx}px` }}>
        {styleMode === 'joystick' ? (
          <div
            data-testid="touch-joystick"
            role="group"
            aria-label="Movement Joystick"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              joystickPointerIdRef.current = e.pointerId;
              const rect = e.currentTarget.getBoundingClientRect();
              joystickCenterRef.current = {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
              };
              updateJoystickFromPoint(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joystickPointerIdRef.current !== e.pointerId) return;
              e.preventDefault();
              updateJoystickFromPoint(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (joystickPointerIdRef.current !== e.pointerId) return;
              releaseJoystick();
            }}
            onPointerCancel={(e) => {
              if (joystickPointerIdRef.current !== e.pointerId) return;
              releaseJoystick();
            }}
            className="relative rounded-full bg-[#12131F]/80 border border-white/[0.14] shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center touch-none"
            style={{ width: `${joySize}px`, height: `${joySize}px` }}
          >
            <div className="absolute inset-3 rounded-full border border-white/[0.06] pointer-events-none" />
            <div
              className="rounded-full bg-[#1F2235] border border-[#7C3AED]/70 shadow-md pointer-events-none transition-transform duration-75"
              style={{
                width: `${knobSize}px`,
                height: `${knobSize}px`,
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            />
          </div>
        ) : (
          <>
            <button
              type="button"
              data-testid="touch-move-left"
              aria-label="Move Left"
              onPointerDown={(e) => {
                e.preventDefault();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore synthetic pointer events
                }
                setLeftPressed(true);
                callbacks.onMoveLeft(true);
              }}
              onPointerUp={() => {
                setLeftPressed(false);
                callbacks.onMoveLeft(false);
              }}
              onPointerCancel={() => {
                setLeftPressed(false);
                callbacks.onMoveLeft(false);
              }}
              onLostPointerCapture={() => {
                setLeftPressed(false);
                callbacks.onMoveLeft(false);
              }}
              className={`rounded-2xl border flex items-center justify-center touch-none transition-transform duration-75 shadow-[0_6px_18px_rgba(0,0,0,0.4)] ${
                leftPressed
                  ? 'bg-[#7C3AED] border-[#A78BFA] text-white scale-95'
                  : 'bg-[#12131F]/85 border-white/[0.12] text-[#F8FAFC]'
              }`}
              style={{ width: `${btnPx}px`, height: `${btnPx}px` }}
            >
              <ChevronLeft style={{ width: `${iconSize + 3}px`, height: `${iconSize + 3}px` }} />
            </button>

            <button
              type="button"
              data-testid="touch-move-right"
              aria-label="Move Right"
              onPointerDown={(e) => {
                e.preventDefault();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore synthetic pointer events
                }
                setRightPressed(true);
                callbacks.onMoveRight(true);
              }}
              onPointerUp={() => {
                setRightPressed(false);
                callbacks.onMoveRight(false);
              }}
              onPointerCancel={() => {
                setRightPressed(false);
                callbacks.onMoveRight(false);
              }}
              onLostPointerCapture={() => {
                setRightPressed(false);
                callbacks.onMoveRight(false);
              }}
              className={`rounded-2xl border flex items-center justify-center touch-none transition-transform duration-75 shadow-[0_6px_18px_rgba(0,0,0,0.4)] ${
                rightPressed
                  ? 'bg-[#7C3AED] border-[#A78BFA] text-white scale-95'
                  : 'bg-[#12131F]/85 border-white/[0.12] text-[#F8FAFC]'
              }`}
              style={{ width: `${btnPx}px`, height: `${btnPx}px` }}
            >
              <ChevronRight style={{ width: `${iconSize + 3}px`, height: `${iconSize + 3}px` }} />
            </button>
          </>
        )}
      </div>

      {/* BOTTOM RIGHT: 4 Consistent-Size Action Buttons (Dash, Special, Attack, Jump) */}
      <div
        className="pointer-events-auto grid grid-cols-2"
        style={{ gap: `${gapPx}px` }}
        role="group"
        aria-label="Action Controls"
      >
        {/* Top-Left: Dash */}
        <button
          type="button"
          data-testid="touch-dash"
          aria-label="Dash"
          disabled={!dashEnabled || dashCooldown > 0.05}
          onPointerDown={(e) => {
            e.preventDefault();
            if (dashEnabled && dashCooldown <= 0.05) callbacks.onDash();
          }}
          className={`rounded-full border flex flex-col items-center justify-center touch-none transition-colors duration-100 shadow-[0_6px_18px_rgba(0,0,0,0.42)] ${
            dashEnabled && dashCooldown <= 0.05
              ? 'bg-[#12131F]/88 active:bg-[#2563EB] border-[#38BDF8]/55 text-[#38BDF8] active:text-white'
              : 'bg-[#10111B]/72 border-white/[0.07] text-[#64748B]'
          }`}
          style={{ width: `${btnPx}px`, height: `${btnPx}px` }}
        >
          {dashCooldown > 0.05 ? (
            <span className="text-xs font-bold tabular-nums">{dashCooldown.toFixed(1)}</span>
          ) : (
            <Zap style={{ width: `${iconSize}px`, height: `${iconSize}px` }} />
          )}
        </button>

        {/* Top-Right: Special Ability */}
        <button
          type="button"
          data-testid="touch-special"
          aria-label="Special Ability"
          disabled={!specialEnabled || specialCooldown > 0.05}
          onPointerDown={(e) => {
            e.preventDefault();
            if (specialEnabled && specialCooldown <= 0.05) callbacks.onSpecial();
          }}
          className={`rounded-full border flex flex-col items-center justify-center touch-none transition-colors duration-100 shadow-[0_6px_18px_rgba(0,0,0,0.42)] ${
            specialEnabled && specialCooldown <= 0.05
              ? specialHighlight
                ? 'bg-[#7C3AED] border-[#C4B5FD] text-white'
                : 'bg-[#12131F]/88 active:bg-[#7C3AED] border-[#8B5CF6]/60 text-[#C4B5FD] active:text-white'
              : 'bg-[#10111B]/72 border-white/[0.07] text-[#64748B]'
          }`}
          style={{ width: `${btnPx}px`, height: `${btnPx}px` }}
        >
          {specialCooldown > 0.05 ? (
            <span className="text-xs font-bold tabular-nums">{Math.ceil(specialCooldown)}</span>
          ) : (
            <Sparkles style={{ width: `${iconSize}px`, height: `${iconSize}px` }} />
          )}
        </button>

        {/* Bottom-Left: Attack */}
        <button
          type="button"
          data-testid="touch-attack"
          aria-label="Attack"
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore synthetic pointer events
            }
            setAttackPressed(true);
            callbacks.onAttack(true);
          }}
          onPointerUp={() => {
            setAttackPressed(false);
            callbacks.onAttack(false);
          }}
          onPointerCancel={() => {
            setAttackPressed(false);
            callbacks.onAttack(false);
          }}
          onLostPointerCapture={() => {
            setAttackPressed(false);
            callbacks.onAttack(false);
          }}
          className={`rounded-full border flex items-center justify-center touch-none transition-transform duration-75 shadow-[0_6px_18px_rgba(0,0,0,0.42)] ${
            attackPressed
              ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#09090F] scale-95'
              : 'bg-[#161829]/90 border-white/[0.16] text-[#F8FAFC]'
          }`}
          style={{ width: `${btnPx}px`, height: `${btnPx}px` }}
        >
          <Sword style={{ width: `${iconSize}px`, height: `${iconSize}px` }} />
        </button>

        {/* Bottom-Right: Jump */}
        <button
          type="button"
          data-testid="touch-jump"
          aria-label="Jump"
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore synthetic pointer events
            }
            setJumpPressed(true);
            callbacks.onJump(true);
          }}
          onPointerUp={() => {
            setJumpPressed(false);
            callbacks.onJump(false);
          }}
          onPointerCancel={() => {
            setJumpPressed(false);
            callbacks.onJump(false);
          }}
          onLostPointerCapture={() => {
            setJumpPressed(false);
            callbacks.onJump(false);
          }}
          className={`rounded-full border flex items-center justify-center touch-none transition-transform duration-75 shadow-[0_6px_18px_rgba(0,0,0,0.45)] ${
            jumpPressed
              ? 'bg-[#8B5CF6] border-[#DDD6FE] text-white scale-95'
              : 'bg-[#7C3AED]/92 border-[#A78BFA]/70 text-white'
          }`}
          style={{ width: `${btnPx}px`, height: `${btnPx}px` }}
        >
          <ArrowUp style={{ width: `${iconSize + 2}px`, height: `${iconSize + 2}px` }} />
        </button>
      </div>
    </div>
  );
};
