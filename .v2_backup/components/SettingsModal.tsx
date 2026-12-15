import React from 'react';
import { Gamepad2, Globe, Music, Save, Sliders, Volume2, X } from 'lucide-react';
import type { Language, SaveData, TouchControlsMode } from '../game/types';

interface SettingsModalProps {
  save: SaveData;
  onUpdateSettings: (patch: Partial<SaveData>) => void;
  onOpenSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  onUpdateSettings,
  onOpenSave,
  onClose,
}) => {
  const hi = save.language === 'hi';

  const touchOptions: Array<{ value: TouchControlsMode; label: string; labelHi: string }> = [
    { value: 'auto', label: 'Auto', labelHi: 'ऑटो' },
    { value: 'on', label: 'Always On', labelHi: 'हमेशा चालू' },
    { value: 'off', label: 'Off', labelHi: 'बंद' },
  ];

  const langOptions: Array<{ value: Language; label: string }> = [
    { value: 'en', label: 'English' },
    { value: 'hi', label: 'हिंदी' },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1D313E]">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-[#F4B942]" />
            <h2 className="font-display text-xl font-bold text-[#F8FAFC] tracking-wide">
              {hi ? 'सेटिंग्स' : 'Settings'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex flex-col gap-5">
          {/* Sound Effects Volume & Toggle */}
          <div className="p-4 rounded-xl bg-[#10202B] border border-[#223947]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#EEF3F6]">
                <Volume2 className="w-4 h-4 text-[#F4B942]" />
                <span>{hi ? 'साउंड इफ़ेक्ट्स (SFX)' : 'Sound Effects (SFX)'}</span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ soundEnabled: !save.soundEnabled })}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                  save.soundEnabled
                    ? 'bg-[#F4B942] text-[#091117]'
                    : 'bg-[#1D2E3A] text-[#94A9B8]'
                }`}
              >
                {save.soundEnabled ? (hi ? 'चालू' : 'ON') : hi ? 'म्यूट' : 'MUTED'}
              </button>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(save.sfxVolume * 100)}
                aria-label="Sound effects volume"
                onChange={(e) =>
                  onUpdateSettings({
                    sfxVolume: Number(e.target.value) / 100,
                    soundEnabled: Number(e.target.value) > 0,
                  })
                }
                className="flex-1 accent-[#F4B942] cursor-pointer"
              />
              <span className="w-10 text-right text-xs font-bold tabular-nums text-[#FDE68A]">
                {Math.round(save.sfxVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Background Music Volume & Toggle */}
          <div className="p-4 rounded-xl bg-[#10202B] border border-[#223947]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#EEF3F6]">
                <Music className="w-4 h-4 text-[#38BDF8]" />
                <span>{hi ? 'बैकग्राउंड और बॉस म्यूज़िक' : 'World & Boss Music'}</span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ musicEnabled: !save.musicEnabled })}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                  save.musicEnabled
                    ? 'bg-[#38BDF8] text-[#08121B]'
                    : 'bg-[#1D2E3A] text-[#94A9B8]'
                }`}
              >
                {save.musicEnabled ? (hi ? 'चालू' : 'ON') : hi ? 'म्यूट' : 'MUTED'}
              </button>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(save.musicVolume * 100)}
                aria-label="Music volume"
                onChange={(e) =>
                  onUpdateSettings({
                    musicVolume: Number(e.target.value) / 100,
                    musicEnabled: Number(e.target.value) > 0,
                  })
                }
                className="flex-1 accent-[#38BDF8] cursor-pointer"
              />
              <span className="w-10 text-right text-xs font-bold tabular-nums text-[#7DD3FC]">
                {Math.round(save.musicVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Mobile Touch Controls Mode */}
          <div className="p-4 rounded-xl bg-[#10202B] border border-[#223947]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#EEF3F6]">
              <Gamepad2 className="w-4 h-4 text-[#6EE7B7]" />
              <span>{hi ? 'मोबाइल टच कंट्रोल' : 'On-Screen Touch Controls'}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {touchOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ touchControlsMode: opt.value })}
                  className={`py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    save.touchControlsMode === opt.value
                      ? 'bg-[#F4B942] text-[#091117]'
                      : 'bg-[#0B161E] border border-[#223947] text-[#B8CAD6] hover:text-white'
                  }`}
                >
                  {hi ? opt.labelHi : opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Language & Screen Shake Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#10202B] border border-[#223947]">
              <div className="flex items-center gap-2 text-xs font-bold text-[#CBD5E1]">
                <Globe className="w-4 h-4 text-[#F4B942]" />
                <span>{hi ? 'भाषा' : 'Language'}</span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                {langOptions.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    onClick={() => onUpdateSettings({ language: l.value })}
                    className={`py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                      save.language === l.value
                        ? 'bg-[#F4B942] text-[#091117]'
                        : 'bg-[#0B161E] text-[#9FB4C2] hover:text-white'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#10202B] border border-[#223947]">
              <div className="text-xs font-bold text-[#CBD5E1]">
                {hi ? 'स्क्रीन शेक' : 'Screen Shake'}
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ reducedShake: false })}
                  className={`py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                    !save.reducedShake
                      ? 'bg-[#F4B942] text-[#091117]'
                      : 'bg-[#0B161E] text-[#9FB4C2] hover:text-white'
                  }`}
                >
                  {hi ? 'पूर्ण' : 'Full'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ reducedShake: true })}
                  className={`py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                    save.reducedShake
                      ? 'bg-[#F4B942] text-[#091117]'
                      : 'bg-[#0B161E] text-[#9FB4C2] hover:text-white'
                  }`}
                >
                  {hi ? 'कम' : 'Reduced'}
                </button>
              </div>
            </div>
          </div>

          {/* Offline Save & Backup Shortcut */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSave();
            }}
            className="w-full py-2.5 px-4 rounded-lg bg-[#142532] hover:bg-[#1C3344] border border-[#284252] text-[#E6EFF4] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4 text-[#F4B942]" />
            <span>{hi ? 'ऑफ़लाइन सेव और बैकअप प्रबंधित करें' : 'Manage Offline Save & Backup Code'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
