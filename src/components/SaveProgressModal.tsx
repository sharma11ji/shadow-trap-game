import React, { useState } from 'react';
import { Check, Copy, Download, RotateCcw, Save, Upload, X } from 'lucide-react';
import { SKINS, TOTAL_LEVELS } from '../game/constants';
import { exportSaveCode, importSaveCode } from '../game/storage';
import type { SaveData } from '../game/types';

interface SaveProgressModalProps {
  save: SaveData;
  onManualSave: () => void;
  onImportSave: (nextSave: SaveData) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SaveProgressModal: React.FC<SaveProgressModalProps> = ({
  save,
  onManualSave,
  onImportSave,
  onResetProgress,
  onClose,
}) => {
  const hi = save.language === 'hi';
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const exportCode = exportSaveCode(save);
  const completedCount = Object.keys(save.completedLevels).length;
  const formattedTime = (() => {
    try {
      return new Date(save.lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Now';
    }
  })();

  const handleSaveClick = () => {
    onManualSave();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(exportCode);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      setCopiedNotice(false);
    }
  };

  const handleImportSubmit = () => {
    const res = importSaveCode(importInput);
    if (!res.ok) {
      setImportStatus({ type: 'err', text: res.error });
      return;
    }
    onImportSave(res.save);
    setImportInput('');
    setImportStatus({
      type: 'ok',
      text: hi ? 'प्रोग्रेस सफलतापूर्वक लोड हो गई!' : 'Progress restored successfully!',
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Save Progress"
    >
      <div className="w-full max-w-xl max-h-[92dvh] flex flex-col bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-[#1D313E]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC] tracking-wide">
              {hi ? 'प्रोग्रेस सेव और बैकअप' : 'Save Progress & Backup'}
            </h2>
            <p className="text-xs text-[#94A9B8] mt-0.5 tabular-nums">
              {hi ? `अंतिम सेव: ${formattedTime} · ऑफ़लाइन सुरक्षित` : `Last saved: ${formattedTime} · Offline local storage`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save progress"
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-4">
          {/* Campaign Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-lg bg-[#101F2A] border border-[#213847]">
              <div className="text-[11px] text-[#8DA4B4]">{hi ? 'लेवल पूर्ण' : 'Levels'}</div>
              <div className="text-lg font-bold text-[#F8FAFC] tabular-nums">
                {completedCount}/{TOTAL_LEVELS}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#101F2A] border border-[#213847]">
              <div className="text-[11px] text-[#8DA4B4]">{hi ? 'बॉस हराए' : 'Bosses'}</div>
              <div className="text-lg font-bold text-[#FB7185] tabular-nums">
                {save.bossesDefeated.length}/5
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#101F2A] border border-[#213847]">
              <div className="text-[11px] text-[#8DA4B4]">{hi ? 'कैरेक्टर' : 'Heroes'}</div>
              <div className="text-lg font-bold text-[#6EE7B7] tabular-nums">
                {save.ownedSkins.length}/{SKINS.length}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#101F2A] border border-[#213847]">
              <div className="text-[11px] text-[#8DA4B4]">{hi ? 'डेली स्ट्रीक' : 'Daily Streak'}</div>
              <div className="text-lg font-bold text-[#FDE68A] tabular-nums">
                {save.dailyStreak}
              </div>
            </div>
          </div>

          {/* Instant Manual Save */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-[#11232E] border border-[#243E4F]">
            <div className="text-xs text-[#C7D7E2]">
              {hi
                ? 'आपकी प्रोग्रेस हर लेवल के बाद अपने-आप सेव होती है।'
                : 'Your campaign auto-saves offline after every level, boss, and unlock.'}
            </div>
            <button
              type="button"
              onClick={handleSaveClick}
              className="px-4 py-2 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            >
              {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{savedNotice ? (hi ? 'सेव हो गया!' : 'Saved!') : hi ? 'अभी सेव करें' : 'Save Now'}</span>
            </button>
          </div>

          {/* Export Save Code */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="export-save-code" className="text-xs font-semibold text-[#D6E3EB] flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-[#F4B942]" />
                <span>{hi ? 'बैकअप कोड (Export Save Code)' : 'Backup Save Code (Export)'}</span>
              </label>
              <button
                type="button"
                onClick={handleCopyCode}
                className="text-xs font-semibold text-[#F4B942] hover:text-[#FEF08A] flex items-center gap-1 cursor-pointer"
              >
                {copiedNotice ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedNotice ? (hi ? 'कॉपी हो गया' : 'Copied') : hi ? 'कॉपी करें' : 'Copy Code'}</span>
              </button>
            </div>
            <textarea
              id="export-save-code"
              readOnly
              rows={2}
              value={exportCode}
              className="w-full p-2.5 rounded-lg bg-[#081016] border border-[#1E3340] text-[11px] font-mono text-[#94AAB8] resize-none focus:outline-none"
            />
          </div>

          {/* Import Save Code */}
          <div>
            <label htmlFor="import-save-code" className="text-xs font-semibold text-[#D6E3EB] flex items-center gap-1.5 mb-1.5">
              <Upload className="w-3.5 h-3.5 text-[#6EE7B7]" />
              <span>{hi ? 'सेव कोड रीस्टोर करें (Import)' : 'Restore Save Code (Import)'}</span>
            </label>
            <div className="flex gap-2">
              <input
                id="import-save-code"
                type="text"
                value={importInput}
                onChange={(e) => {
                  setImportInput(e.target.value);
                  setImportStatus(null);
                }}
                placeholder={hi ? 'यहाँ बैकअप कोड पेस्ट करें...' : 'Paste SHADOW TRAP backup code here...'}
                className="flex-1 px-3 py-2 rounded-lg bg-[#081016] border border-[#1E3340] text-xs font-mono text-[#EEF3F6] placeholder-[#5B7282] focus:outline-none focus:border-[#F4B942]"
              />
              <button
                type="button"
                onClick={handleImportSubmit}
                className="px-4 py-2 rounded-lg bg-[#162C3A] hover:bg-[#1F3B4D] border border-[#2C4B5E] text-[#E6EFF4] font-semibold text-xs cursor-pointer whitespace-nowrap"
              >
                {hi ? 'लोड करें' : 'Restore'}
              </button>
            </div>
            {importStatus && (
              <p
                className={`mt-1.5 text-xs font-semibold ${
                  importStatus.type === 'ok' ? 'text-[#6EE7B7]' : 'text-[#FDA4AF]'
                }`}
              >
                {importStatus.text}
              </p>
            )}
          </div>

          {/* Guarded Two-Step Reset */}
          <div className="pt-3 border-t border-[#1D313E] flex items-center justify-between gap-3">
            <span className="text-xs text-[#8DA4B4]">
              {confirmReset
                ? hi
                  ? 'क्या आप पक्का सभी प्रोग्रेस मिटाना चाहते हैं?'
                  : 'Are you sure? This erases all unlocked levels & coins.'
                : hi
                  ? 'नई शुरुआत के लिए डेटा रीसेट करें'
                  : 'Erase local save to start a fresh campaign'}
            </span>
            {confirmReset ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#142532] text-xs text-[#CBD5E1] cursor-pointer"
                >
                  {hi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#BE123C] hover:bg-[#E11D48] text-xs font-bold text-white cursor-pointer"
                >
                  {hi ? 'हाँ, मिटाएँ' : 'Confirm Reset'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3 py-1.5 rounded-lg bg-[#24131D] hover:bg-[#361A2A] border border-[#5B2236] text-[#FDA4AF] text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{hi ? 'प्रोग्रेस रीसेट' : 'Reset Save'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
