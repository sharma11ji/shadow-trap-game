import React from 'react';
import {
  Download,
  Gamepad2,
  Globe,
  LogOut,
  Monitor,
  Music,
  Save,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  GraphicsQuality,
  Language,
  ParticleDensity,
  SaveData,
  TouchControlMargin,
  TouchControlsMode,
  TouchControlStyle,
} from '../game/types';
import { UI } from './uiTokens';

interface SettingsModalProps {
  save: SaveData;
  onUpdateSettings: (patch: Partial<SaveData>) => void;
  onOpenSave: () => void;
  showInstallApp?: boolean;
  isInstallPromptReady?: boolean;
  onInstallApp?: () => void;
  signedInEmail?: string | null;
  onSignOut?: () => Promise<void>;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  onUpdateSettings,
  onOpenSave,
  showInstallApp = false,
  isInstallPromptReady = false,
  onInstallApp,
  signedInEmail = null,
  onSignOut,
  onClose,
}) => {
  const hi = save.language === 'hi';
  const controlStyle: TouchControlStyle = save.touchControlStyle ?? 'buttons';
  const controlOpacity = save.touchControlOpacity ?? 0.9;
  const controlMargin: TouchControlMargin = save.touchControlMargin ?? 'normal';
  const particleDensity: ParticleDensity = save.particleDensity ?? 'high';

  const qualityOptions: Array<{ value: GraphicsQuality; label: string; labelHi: string }> = [
    { value: 'low', label: 'Low', labelHi: 'कम' },
    { value: 'medium', label: 'Medium', labelHi: 'मध्यम' },
    { value: 'high', label: 'High', labelHi: 'उच्च' },
  ];

  const particleOptions: Array<{ value: ParticleDensity; label: string; labelHi: string }> = [
    { value: 'low', label: 'Low', labelHi: 'कम' },
    { value: 'medium', label: 'Medium', labelHi: 'मध्यम' },
    { value: 'high', label: 'High', labelHi: 'उच्च' },
  ];

  const langOptions: Array<{ value: Language; label: string }> = [
    { value: 'en', label: 'English' },
    { value: 'hi', label: 'हिंदी' },
  ];

  const touchModeOptions: Array<{ value: TouchControlsMode; label: string; labelHi: string }> = [
    { value: 'auto', label: 'Auto', labelHi: 'ऑटो' },
    { value: 'on', label: 'On', labelHi: 'चालू' },
    { value: 'off', label: 'Off', labelHi: 'बंद' },
  ];

  const styleOptions: Array<{ value: TouchControlStyle; label: string; labelHi: string }> = [
    { value: 'buttons', label: 'Buttons', labelHi: 'बटन' },
    { value: 'joystick', label: 'Joystick', labelHi: 'जॉयस्टिक' },
  ];

  const marginOptions: Array<{ value: TouchControlMargin; label: string; labelHi: string }> = [
    { value: 'compact', label: 'Compact', labelHi: 'कम' },
    { value: 'normal', label: 'Normal', labelHi: 'सामान्य' },
    { value: 'wide', label: 'Wide', labelHi: 'अधिक' },
  ];

  return (
    <div
      className={UI.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'सेटिंग्स' : 'Settings'}
      data-testid="settings-modal"
    >
      <div className={`${UI.panel} max-w-md max-h-[92dvh]`}>
        {/* Header */}
        <div className={UI.panelHeader}>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F8FAFC]">
            {hi ? 'सेटिंग्स' : 'Settings'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={hi ? 'बंद करें' : 'Close settings'}
            className={UI.btnIcon}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Minimal Settings Controls */}
        <div className="p-5 sm:p-6 overflow-y-auto flex flex-col gap-5">
          {/* Music Volume */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="settings-music-slider"
                className="flex items-center gap-2 text-sm font-medium text-[#F8FAFC]"
              >
                <Music className="w-4 h-4 text-[#38BDF8]" />
                <span>{hi ? 'संगीत' : 'Music'}</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tabular-nums text-[#94A3B8] w-9 text-right">
                  {save.musicEnabled ? `${Math.round(save.musicVolume * 100)}%` : '0%'}
                </span>
                <button
                  type="button"
                  aria-label={save.musicEnabled ? 'Mute music' : 'Unmute music'}
                  onClick={() => onUpdateSettings({ musicEnabled: !save.musicEnabled })}
                  className="w-8 h-8 rounded-lg bg-[#1A1C2B] hover:bg-[#23263A] flex items-center justify-center text-[#CBD5E1] cursor-pointer"
                >
                  {save.musicEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#38BDF8]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#64748B]" />
                  )}
                </button>
              </div>
            </div>
            <input
              id="settings-music-slider"
              type="range"
              min={0}
              max={100}
              value={save.musicEnabled ? Math.round(save.musicVolume * 100) : 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                onUpdateSettings({ musicVolume: v / 100, musicEnabled: v > 0 });
              }}
              className="w-full st-slider st-slider-blue cursor-pointer"
            />
          </div>

          {/* Sound Volume */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="settings-sfx-slider"
                className="flex items-center gap-2 text-sm font-medium text-[#F8FAFC]"
              >
                <Volume2 className="w-4 h-4 text-[#A78BFA]" />
                <span>{hi ? 'ध्वनि' : 'Sound'}</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tabular-nums text-[#94A3B8] w-9 text-right">
                  {save.soundEnabled ? `${Math.round(save.sfxVolume * 100)}%` : '0%'}
                </span>
                <button
                  type="button"
                  aria-label={save.soundEnabled ? 'Mute sound' : 'Unmute sound'}
                  onClick={() => onUpdateSettings({ soundEnabled: !save.soundEnabled })}
                  className="w-8 h-8 rounded-lg bg-[#1A1C2B] hover:bg-[#23263A] flex items-center justify-center text-[#CBD5E1] cursor-pointer"
                >
                  {save.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#A78BFA]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#64748B]" />
                  )}
                </button>
              </div>
            </div>
            <input
              id="settings-sfx-slider"
              type="range"
              min={0}
              max={100}
              value={save.soundEnabled ? Math.round(save.sfxVolume * 100) : 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                onUpdateSettings({ sfxVolume: v / 100, soundEnabled: v > 0 });
              }}
              className="w-full st-slider cursor-pointer"
            />
          </div>

          <div className="h-px bg-white/[0.06]" />

          {/* Graphics Quality */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[#F8FAFC]">
              <Monitor className="w-4 h-4 text-[#38BDF8]" />
              <span>{hi ? 'ग्राफ़िक्स' : 'Graphics'}</span>
            </div>
            <div className={`${UI.tabTrack} grid grid-cols-3`} role="group" aria-label="Graphics Quality">
              {qualityOptions.map((q) => (
                <button
                  key={q.value}
                  type="button"
                  onClick={() => onUpdateSettings({ graphicsQuality: q.value })}
                  className={
                    save.graphicsQuality === q.value
                      ? `${UI.tabActive} justify-center`
                      : `${UI.tabIdle} justify-center`
                  }
                >
                  {hi ? q.labelHi : q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Particle Density (Mobile Performance Optimization) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[#F8FAFC]">
                <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                <span>{hi ? 'पार्टिकल घनत्व' : 'Particle Density'}</span>
              </div>
              <span className="text-[11px] text-[#94A3B8]">
                {hi ? 'मोबाइल प्रदर्शन' : 'Performance'}
              </span>
            </div>
            <div
              className={`${UI.tabTrack} grid grid-cols-3`}
              role="group"
              aria-label={hi ? 'पार्टिकल घनत्व' : 'Particle Density'}
            >
              {particleOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  data-testid={`particle-density-${opt.value}`}
                  aria-pressed={particleDensity === opt.value}
                  onClick={() => onUpdateSettings({ particleDensity: opt.value })}
                  className={
                    particleDensity === opt.value
                      ? `${UI.tabActive} justify-center`
                      : `${UI.tabIdle} justify-center`
                  }
                >
                  {hi ? opt.labelHi : opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[#F8FAFC]">
              <Globe className="w-4 h-4 text-[#A78BFA]" />
              <span>{hi ? 'भाषा' : 'Language'}</span>
            </div>
            <div className={`${UI.tabTrack} grid grid-cols-2`} role="group" aria-label="Language">
              {langOptions.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => onUpdateSettings({ language: l.value })}
                  className={
                    save.language === l.value
                      ? `${UI.tabActive} justify-center`
                      : `${UI.tabIdle} justify-center`
                  }
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-white/[0.06]" />

          {/* Control Customization */}
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2 text-sm font-medium text-[#F8FAFC]">
              <Gamepad2 className="w-4 h-4 text-[#38BDF8]" />
              <span>{hi ? 'कंट्रोल सेटअप' : 'Controls'}</span>
            </div>

            {/* Touch Visibility */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#94A3B8]">{hi ? 'टच कंट्रोल' : 'Touch UI'}</span>
              <div className={`${UI.tabTrack} grid grid-cols-3 w-48`}>
                {touchModeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid={`touch-mode-${opt.value}`}
                    onClick={() => onUpdateSettings({ touchControlsMode: opt.value })}
                    className={
                      save.touchControlsMode === opt.value
                        ? `${UI.tabActive} justify-center px-2 py-1.5 text-xs`
                        : `${UI.tabIdle} justify-center px-2 py-1.5 text-xs`
                    }
                  >
                    {hi ? opt.labelHi : opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Movement Style: Buttons vs Virtual Joystick */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#94A3B8]">{hi ? 'मूवमेंट' : 'Movement'}</span>
              <div className={`${UI.tabTrack} grid grid-cols-2 w-48`}>
                {styleOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    data-testid={`touch-style-${opt.value}`}
                    onClick={() => onUpdateSettings({ touchControlStyle: opt.value })}
                    className={
                      controlStyle === opt.value
                        ? `${UI.tabActive} justify-center px-2 py-1.5 text-xs`
                        : `${UI.tabIdle} justify-center px-2 py-1.5 text-xs`
                    }
                  >
                    {hi ? opt.labelHi : opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Edge Spacing */}
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#94A3B8]">{hi ? 'किनारे से दूरी' : 'Edge Margin'}</span>
              <div className={`${UI.tabTrack} grid grid-cols-3 w-48`}>
                {marginOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdateSettings({ touchControlMargin: opt.value })}
                    className={
                      controlMargin === opt.value
                        ? `${UI.tabActive} justify-center px-1.5 py-1.5 text-xs`
                        : `${UI.tabIdle} justify-center px-1.5 py-1.5 text-xs`
                    }
                  >
                    {hi ? opt.labelHi : opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Button Scale Slider */}
            <div className="flex items-center gap-3">
              <label htmlFor="settings-scale-slider" className="text-xs text-[#94A3B8] w-20 shrink-0">
                {hi ? 'बटन साइज़' : 'Size'}
              </label>
              <input
                id="settings-scale-slider"
                type="range"
                min={80}
                max={125}
                value={Math.round(save.touchSensitivity * 100)}
                onChange={(e) =>
                  onUpdateSettings({ touchSensitivity: Number(e.target.value) / 100 })
                }
                className="flex-1 st-slider cursor-pointer"
              />
              <span className="text-xs font-semibold tabular-nums text-[#CBD5E1] w-10 text-right">
                {Math.round(save.touchSensitivity * 100)}%
              </span>
            </div>

            {/* Control Opacity Slider */}
            <div className="flex items-center gap-3">
              <label htmlFor="settings-opacity-slider" className="text-xs text-[#94A3B8] w-20 shrink-0">
                {hi ? 'पारदर्शिता' : 'Opacity'}
              </label>
              <input
                id="settings-opacity-slider"
                type="range"
                min={50}
                max={100}
                value={Math.round(controlOpacity * 100)}
                onChange={(e) =>
                  onUpdateSettings({ touchControlOpacity: Number(e.target.value) / 100 })
                }
                className="flex-1 st-slider st-slider-blue cursor-pointer"
              />
              <span className="text-xs font-semibold tabular-nums text-[#CBD5E1] w-10 text-right">
                {Math.round(controlOpacity * 100)}%
              </span>
            </div>
          </div>

          <div className="h-px bg-white/[0.06]" />

          {/* Install PWA App Button (hidden when already installed in standalone mode) */}
          {showInstallApp && onInstallApp && (
            <button
              type="button"
              data-testid="settings-install-app-btn"
              onClick={onInstallApp}
              className={`${UI.btnPrimarySm} w-full h-11 text-sm`}
            >
              <Download className="w-4 h-4" />
              <span>
                {isInstallPromptReady
                  ? hi
                    ? 'ऐप इंस्टॉल करें'
                    : 'Install App'
                  : hi
                    ? 'इंस्टॉल गाइड'
                    : 'Install App'}
              </span>
            </button>
          )}

          {/* Save & Backup Link */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSave();
            }}
            className={`${UI.btnSecondarySm} w-full h-11`}
          >
            <Save className="w-4 h-4 text-[#94A3B8]" />
            <span>{hi ? 'सेव बैकअप' : 'Save & Backup'}</span>
          </button>

          {/* Firebase Account Sign Out */}
          {onSignOut && (
            <button
              type="button"
              data-testid="settings-signout-btn"
              onClick={() => {
                onClose();
                void onSignOut();
              }}
              className={`${UI.btnSecondarySm} w-full h-11 text-rose-300 hover:text-rose-200 border-rose-500/25`}
            >
              <LogOut className="w-4 h-4" />
              <span className="truncate">
                {signedInEmail
                  ? `${hi ? 'लॉगआउट' : 'Log Out'} · ${signedInEmail}`
                  : hi
                    ? 'लॉगआउट'
                    : 'Log Out'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
