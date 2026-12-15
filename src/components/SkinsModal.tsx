import React from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import { SKINS } from '../game/constants';
import { isMilestoneMetForSkin } from '../game/storage';
import type { SaveData, SkinId } from '../game/types';
import { CoinIcon, SkinPortrait } from './GameIcons';

interface SkinsModalProps {
  save: SaveData;
  onSelectOrBuySkin: (skinId: SkinId) => void;
  onClose: () => void;
}

export const SkinsModal: React.FC<SkinsModalProps> = ({
  save,
  onSelectOrBuySkin,
  onClose,
}) => {
  const hi = save.language === 'hi';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Characters"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1D313E]">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-wide">
              {hi ? `कैरेक्टर अनलॉक (${SKINS.length})` : `Playable Characters (${SKINS.length})`}
            </h2>
            <p className="text-xs text-[#94A9B8] mt-0.5">
              {hi
                ? 'सिक्कों या गेम चुनौतियों (बॉस / स्मृतियाँ / डेली) से नए योद्धा अनलॉक करें'
                : 'Unlock heroes with Coins or by completing Level, Boss, Memory, and Daily milestones'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#FDE68A] tabular-nums">
              <CoinIcon />
              <span>{save.totalCoins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close characters"
              className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SKINS.map((skin) => {
            const owned = save.ownedSkins.includes(skin.id);
            const equipped = save.selectedSkin === skin.id;
            const milestoneReady = !owned && isMilestoneMetForSkin(save, skin);
            const canAfford = !skin.isSecret && save.totalCoins >= skin.cost;
            const canUnlock = owned || milestoneReady || canAfford;

            return (
              <div
                key={skin.id}
                className={`flex flex-col justify-between p-4 rounded-xl border transition-colors ${
                  equipped
                    ? 'bg-[#162C3A] border-[#F4B942]'
                    : skin.isSecret
                      ? 'bg-[#151327] border-[#4C2D6D]'
                      : 'bg-[#101F29] border-[#233947]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <SkinPortrait skin={skin} size={66} />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[15px] font-bold text-[#F8FAFC] leading-tight">
                      {skin.name}
                    </h3>
                    <div className="text-xs text-[#FDE68A] font-semibold mt-1 flex items-start gap-1 leading-snug">
                      <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{hi ? skin.perkLabelHi : skin.perkLabel}</span>
                    </div>
                    <p className="text-[11px] text-[#94AAB8] mt-1 leading-snug">
                      {hi ? skin.hindiName : skin.tagline}
                    </p>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#1D313F]">
                  {!owned && (
                    <div className="text-[11px] text-[#8DA4B4] mb-2">
                      {hi ? skin.unlockHintHi : skin.unlockHint}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!canUnlock}
                    onClick={() => onSelectOrBuySkin(skin.id)}
                    className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      equipped
                        ? 'bg-[#22443A] text-[#6EE7B7] cursor-default'
                        : owned || milestoneReady
                          ? 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] cursor-pointer'
                          : canAfford
                            ? 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] cursor-pointer'
                            : 'bg-[#16242E] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>{hi ? 'चयनित' : 'Equipped'}</span>
                      </>
                    ) : owned ? (
                      <span>{hi ? 'चुनें' : 'Equip Hero'}</span>
                    ) : milestoneReady ? (
                      <span>{hi ? 'मुफ़्त अनलॉक करें' : 'Claim Milestone Unlock'}</span>
                    ) : skin.isSecret ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>{hi ? 'गुप्त योद्धा (अनलॉक आवश्यक)' : 'Secret Milestone Unlock'}</span>
                      </>
                    ) : (
                      <>
                        {!canAfford && <Lock className="w-3.5 h-3.5" />}
                        <span>
                          {hi ? `${skin.cost} सिक्कों से अनलॉक` : `Unlock · ${skin.cost} Coins`}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
