import React from 'react';
import { Clock, EyeOff, Music, Pause, RotateCcw, Shield, Volume2, VolumeX, Zap } from 'lucide-react';
import { ABILITY_BY_ID } from '../game/constants';
import type { HudSnapshot, Language } from '../game/types';
import { CoinIcon, GemIcon, HeartIcon, KeyIcon, ShadowEyeIcon } from './GameIcons';
import type { TouchInputBridge } from './GameCanvas';

interface HudOverlayProps {
  hud: HudSnapshot;
  soundEnabled: boolean;
  musicEnabled: boolean;
  language: Language;
  showTouchControls: boolean;
  touchBridgeRef: React.MutableRefObject<TouchInputBridge>;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onRestart: () => void;
  onPause: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  soundEnabled,
  musicEnabled,
  language,
  showTouchControls,
  touchBridgeRef,
  onToggleSound,
  onToggleMusic,
  onRestart,
  onPause,
}) => {
  const hi = language === 'hi';
  const specialDef = ABILITY_BY_ID[hud.equippedSpecial];

  const setTouchDir = (dir: 'left' | 'right' | 'down', active: boolean) => {
    touchBridgeRef.current[dir] = active;
  };

  const setTouchJump = (active: boolean) => {
    if (active) {
      touchBridgeRef.current.jumpHeld = true;
      touchBridgeRef.current.jumpQueued = true;
    } else {
      touchBridgeRef.current.jumpHeld = false;
      touchBridgeRef.current.jumpReleaseQueued = true;
    }
  };

  const triggerTouchDash = () => {
    touchBridgeRef.current.dashQueued = true;
  };

  const triggerTouchSpecial = () => {
    touchBridgeRef.current.specialQueued = true;
  };

  const SpecialGlyph =
    hud.equippedSpecial === 'invisibility'
      ? EyeOff
      : hud.equippedSpecial === 'time_slow'
        ? Clock
        : Shield;

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Lightweight peripheral vignette */}
      <div
        className="fixed inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          background:
            hud.hearts <= 1
              ? 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 48%, rgba(159,18,57,0.42) 100%)'
              : 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 56%, rgba(4,9,14,0.36) 100%)',
        }}
      />

      {/* Top Perimeter Row */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        {/* Top-Left Vitality, Keys, Coins, Gems & Stage Readout */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {/* Vitality Hearts */}
            <div className="flex items-center gap-1" aria-label={`Health ${hud.hearts} of ${hud.maxHearts}`}>
              {Array.from({ length: hud.maxHearts }, (_, i) => (
                <HeartIcon key={i} full={i < hud.hearts} />
              ))}
            </div>

            {/* Keys */}
            <div
              className="flex items-center gap-1.5"
              aria-label={`Keys ${hud.keysCollected} of ${hud.totalKeys}`}
            >
              {Array.from({ length: hud.totalKeys }, (_, i) => (
                <KeyIcon key={i} collected={i < hud.keysCollected} />
              ))}
            </div>

            {/* Coins */}
            <div
              className="flex items-center gap-1 text-sm sm:text-base font-bold text-[#FDE68A] tabular-nums hud-text-stroke"
              aria-label={`Coins ${hud.coinsCollected}`}
            >
              <CoinIcon />
              <span>
                {hud.coinsCollected}/{hud.totalCoins}
              </span>
            </div>

            {/* Shadow Gems */}
            {hud.totalGems > 0 && (
              <div
                className="flex items-center gap-1 text-sm sm:text-base font-bold text-[#7DD3FC] tabular-nums hud-text-stroke"
                aria-label={`Gems ${hud.gemsCollected}`}
              >
                <GemIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>
                  {hud.gemsCollected}/{hud.totalGems}
                </span>
              </div>
            )}
          </div>

          {/* Unboxed Stage & Ability Status Line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-[13px] font-semibold text-[#D6E2EA] hud-text-stroke">
            <span>{hud.worldName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {hi ? `लेवल ${hud.levelNumber}` : `Level ${hud.levelNumber}`}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="text-[#A8BDC9] hidden sm:inline">{hud.levelTitle}</span>
            {hud.dailyTitle && (
              <>
                <span aria-hidden="true" className="hidden md:inline">·</span>
                <span className="text-[#FDE047] hidden md:inline">{hud.dailyTitle}</span>
              </>
            )}
          </div>

          {/* Compact Desktop Ability Cooldown Line (Hidden when mobile touch controls are shown) */}
          {!showTouchControls && (
            <div className="hidden sm:flex items-center gap-3 text-[11px] font-bold tracking-wide hud-text-stroke mt-0.5">
              {hud.canDash && (
                <span className={hud.dashCooldown <= 0 ? 'text-[#7DD3FC]' : 'text-[#8DA4B4] tabular-nums'}>
                  {hud.dashCooldown <= 0
                    ? hi
                      ? 'डैश [Shift] तैयार'
                      : 'Dash [Shift] Ready'
                    : `Dash ${hud.dashCooldown.toFixed(1)}s`}
                </span>
              )}
              {hud.specialUnlocked && (
                <>
                  <span className="text-[#5C7484]" aria-hidden="true">·</span>
                  <span
                    className={
                      hud.shieldCharges > 0 || hud.invisActive || hud.timeSlowActive
                        ? 'text-[#FEF08A]'
                        : hud.specialCooldown <= 0
                          ? 'text-[#F4B942]'
                          : 'text-[#8DA4B4] tabular-nums'
                    }
                  >
                    {hud.shieldCharges > 0
                      ? `${hi ? 'शील्ड' : 'Shield'} ×${hud.shieldCharges}`
                      : hud.invisActive
                        ? hi
                          ? 'अदृश्य सक्रिय'
                          : 'Shadow Veil Active'
                        : hud.timeSlowActive
                          ? hi
                            ? 'समय धीमा सक्रिय'
                            : 'Time Slow Active'
                          : hud.specialCooldown <= 0
                            ? `${hi ? specialDef.hindiName : specialDef.name} [E]`
                            : `${specialDef.name} ${Math.ceil(hud.specialCooldown)}s`}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Top-Center Boss Health Bar OR Compact Diegetic Shadow / Gate Cue */}
        {hud.bossName && hud.bossMaxHp > 0 ? (
          <div
            data-testid="boss-hud-bar"
            className="flex flex-col items-center min-w-[200px] sm:min-w-[260px] max-w-[340px] w-full pt-0.5"
          >
            <div className="w-full flex items-center justify-between text-xs font-bold hud-text-stroke mb-1">
              <span className="text-[#FEF3C7] tracking-wide uppercase">
                {hud.bossName}
                {hud.bossPhase === 3 ? ' · III' : hud.bossPhase === 2 ? ' · II' : ''}
              </span>
              <span className="tabular-nums text-[#FDA4AF]">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#090D14]/90 border border-[#3B2133] rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%`,
                  background: hud.bossVulnerable
                    ? 'linear-gradient(90deg, #F59E0B 0%, #FEF08A 100%)'
                    : hud.bossPhase === 3
                      ? 'linear-gradient(90deg, #A21CAF 0%, #F472B6 100%)'
                      : hud.bossPhase === 2
                        ? 'linear-gradient(90deg, #BE123C 0%, #FB7185 100%)'
                        : 'linear-gradient(90deg, #9F1239 0%, #F43F5E 100%)',
                }}
              />
            </div>
            <div className="mt-1 text-[11px] font-semibold hud-text-stroke hidden sm:block">
              {hud.bossVulnerable ? (
                <span className="text-[#FEF08A]">
                  {hi
                    ? 'अभी हमला करें: बॉस पर कूदें या सुनहरी SEAL पर जाएँ!'
                    : 'VULNERABLE · Stomp Boss or Step on Golden SEAL!'}
                </span>
              ) : (
                <span className="text-[#CBD5E1]">
                  {hi ? 'हमलों से बचें और अवसर का इंतज़ार करें' : 'Dodge Boss Attacks · Wait for Golden Seal'}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-2.5 pt-0.5 text-xs font-semibold tracking-wide hud-text-stroke">
            <ShadowEyeIcon active={hud.shadowActive} />
            {hud.gateUnlocked ? (
              <span className="text-[#6EE7B7]">
                {hi ? 'दरवाजा खुल गया — बाहर निकलें!' : 'Gate Unlocked · Reach the Exit'}
              </span>
            ) : hud.shadowActive ? (
              <span className="text-[#FDA4AF] tabular-nums">
                {hi ? 'Shadow Copy पीछा कर रही है!' : 'Shadow Copy Hunting You'}
              </span>
            ) : (
              <span className="text-[#CBD5E1] tabular-nums">
                {hi
                  ? `Shadow Copy: ${hud.shadowCountdown.toFixed(1)}s`
                  : `Shadow Copy in ${hud.shadowCountdown.toFixed(1)}s`}
              </span>
            )}
          </div>
        )}

        {/* Top-Right Square Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title="Sound Effects [M]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            className={`w-10 h-10 flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              soundEnabled
                ? 'bg-[#0C1821]/90 border-[#284252] text-[#E2EDF4] hover:bg-[#152836]'
                : 'bg-[#1D1219]/90 border-[#5B2335] text-[#FDA4AF]'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={musicEnabled ? 'Mute background music' : 'Enable background music'}
            title="Background Music"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMusic();
            }}
            className={`hidden sm:flex w-10 h-10 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              musicEnabled
                ? 'bg-[#0C1821]/90 border-[#284252] text-[#F4B942] hover:bg-[#152836]'
                : 'bg-[#0C1821]/80 border-[#243540] text-[#64748B]'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart level"
            title="Restart [R]"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#0C1821]/90 hover:bg-[#152836] border border-[#284252] text-[#E2EDF4] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            title="Pause [Esc]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#0C1821]/90 hover:bg-[#152836] border border-[#284252] text-[#E2EDF4] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Cinematic World Boss Introduction Banner */}
      {hud.bossName && hud.bossIntroTimer > 0 && (
        <div
          data-testid="boss-intro-banner"
          className="relative z-10 self-center my-auto flex flex-col items-center text-center px-8 py-4 rounded-xl bg-[#090B12]/90 border-y-2 border-[#F43F5E] shadow-[0_16px_48px_rgba(0,0,0,0.85)]"
        >
          <span className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-[#FB7185]">
            {hi ? 'वर्ल्ड बॉस प्रवेश' : 'WORLD BOSS ENCOUNTER'}
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#FEF3C7] tracking-wide mt-1">
            {hud.bossName}
          </h2>
          {hud.bossTitle && (
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">{hud.bossTitle}</p>
          )}
        </div>
      )}

      {/* Professional Ergonomic Mobile Touch Controls */}
      {showTouchControls && (
        <div
          data-testid="mobile-touch-controls"
          className="relative z-10 flex items-end justify-between pb-1 px-0.5 pointer-events-none select-none"
        >
          {/* Left Thumb Cluster: Move Left, Move Right, Crouch/Slide */}
          <div className="flex items-end gap-2.5 pointer-events-auto">
            <button
              type="button"
              aria-label="Move Left"
              onPointerDown={(e) => {
                e.preventDefault();
                setTouchDir('left', true);
              }}
              onPointerUp={() => setTouchDir('left', false)}
              onPointerCancel={() => setTouchDir('left', false)}
              onPointerLeave={() => setTouchDir('left', false)}
              className="w-14 h-14 rounded-xl bg-[#0B161E]/85 active:bg-[#F4B942] active:text-[#091117] border-2 border-[#314E61] text-[#EEF3F6] text-xl font-bold flex items-center justify-center touch-none"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Move Right"
              onPointerDown={(e) => {
                e.preventDefault();
                setTouchDir('right', true);
              }}
              onPointerUp={() => setTouchDir('right', false)}
              onPointerCancel={() => setTouchDir('right', false)}
              onPointerLeave={() => setTouchDir('right', false)}
              className="w-14 h-14 rounded-xl bg-[#0B161E]/85 active:bg-[#F4B942] active:text-[#091117] border-2 border-[#314E61] text-[#EEF3F6] text-xl font-bold flex items-center justify-center touch-none"
            >
              ▶
            </button>
            <button
              type="button"
              aria-label="Slide or Crouch"
              onPointerDown={(e) => {
                e.preventDefault();
                setTouchDir('down', true);
              }}
              onPointerUp={() => setTouchDir('down', false)}
              onPointerCancel={() => setTouchDir('down', false)}
              onPointerLeave={() => setTouchDir('down', false)}
              className="w-12 h-12 rounded-xl bg-[#0B161E]/85 active:bg-[#6EE7B7] active:text-[#091117] border-2 border-[#2A4758] text-[#B8CAD6] text-sm font-bold flex items-center justify-center touch-none"
            >
              ▼
            </button>
          </div>

          {/* Right Thumb Cluster: Special Ability, Shadow Dash, Jump / Double Jump */}
          <div className="flex items-end gap-2.5 pointer-events-auto">
            {hud.specialUnlocked && (
              <button
                type="button"
                aria-label="Special Ability"
                disabled={hud.specialCooldown > 0}
                onPointerDown={(e) => {
                  e.preventDefault();
                  triggerTouchSpecial();
                }}
                className={`w-13 h-13 rounded-full border-2 font-extrabold text-[11px] flex flex-col items-center justify-center touch-none shadow-[0_4px_14px_rgba(0,0,0,0.45)] ${
                  hud.specialCooldown <= 0
                    ? 'bg-[#7E22CE]/90 active:bg-[#C084FC] border-[#E9D5FF] text-white'
                    : 'bg-[#121C26]/80 border-[#334155] text-[#94A3B8]'
                }`}
              >
                <SpecialGlyph className="w-4 h-4" />
                <span className="text-[10px] leading-none mt-0.5 tabular-nums">
                  {hud.specialCooldown > 0 ? `${Math.ceil(hud.specialCooldown)}s` : hi ? 'शक्ति' : 'SPEC'}
                </span>
              </button>
            )}

            {hud.canDash && (
              <button
                type="button"
                aria-label="Shadow Dash"
                disabled={hud.dashCooldown > 0}
                onPointerDown={(e) => {
                  e.preventDefault();
                  triggerTouchDash();
                }}
                className={`w-14 h-14 rounded-full border-2 font-extrabold text-[11px] flex flex-col items-center justify-center touch-none shadow-[0_4px_14px_rgba(0,0,0,0.45)] ${
                  hud.dashCooldown <= 0
                    ? 'bg-[#0284C7]/90 active:bg-[#38BDF8] border-[#BAE6FD] text-white'
                    : 'bg-[#121C26]/80 border-[#334155] text-[#94A3B8]'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span className="text-[10px] leading-none mt-0.5 tabular-nums">
                  {hud.dashCooldown > 0 ? `${hud.dashCooldown.toFixed(1)}s` : hi ? 'डैश' : 'DASH'}
                </span>
              </button>
            )}

            <button
              type="button"
              aria-label="Jump and Double Jump"
              onPointerDown={(e) => {
                e.preventDefault();
                setTouchJump(true);
              }}
              onPointerUp={() => setTouchJump(false)}
              onPointerCancel={() => setTouchJump(false)}
              onPointerLeave={() => setTouchJump(false)}
              className="relative w-16 h-16 rounded-full bg-[#F4B942]/95 active:bg-[#FEF08A] border-2 border-[#081016] text-[#091117] font-extrabold text-xs tracking-wide flex flex-col items-center justify-center touch-none shadow-[0_4px_14px_rgba(0,0,0,0.5)]"
            >
              <span>{hi ? 'कूदें' : 'JUMP'}</span>
              {hud.canDoubleJump && hud.airJumpsLeft > 0 && (
                <span className="text-[10px] font-black text-[#0F3D2E] leading-none mt-0.5">2×</span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
