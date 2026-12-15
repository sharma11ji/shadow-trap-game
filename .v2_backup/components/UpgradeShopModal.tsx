import React, { useState } from 'react';
import { Check, Lock, Shield, Sparkles, X, Zap } from 'lucide-react';
import { ABILITIES, UPGRADES } from '../game/constants';
import { getUpgradeCost } from '../game/storage';
import type { AbilityId, SaveData, UpgradeKey } from '../game/types';
import { CoinIcon, GemIcon } from './GameIcons';

interface UpgradeShopModalProps {
  save: SaveData;
  onUnlockOrEquipAbility: (abilityId: AbilityId) => void;
  onPurchaseUpgrade: (key: UpgradeKey) => void;
  onClose: () => void;
}

export const UpgradeShopModal: React.FC<UpgradeShopModalProps> = ({
  save,
  onUnlockOrEquipAbility,
  onPurchaseUpgrade,
  onClose,
}) => {
  const [tab, setTab] = useState<'abilities' | 'upgrades'>('abilities');
  const hi = save.language === 'hi';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Upgrade Shop"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1D313E] gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-wide">
              {hi ? 'शक्तियाँ और अपग्रेड शॉप' : 'Abilities & Upgrade Shop'}
            </h2>
            <p className="text-xs text-[#94A9B8] mt-0.5">
              {hi
                ? 'नई शक्तियाँ अनलॉक करें, विशेष शक्ति चुनें और सिक्कों व रत्नों से अपग्रेड करें।'
                : 'Unlock & equip Shadow Abilities or invest Coins & Shadow Gems into permanent upgrades.'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 text-sm font-bold tabular-nums">
              <span className="flex items-center gap-1.5 text-[#FDE68A]">
                <CoinIcon />
                {save.totalCoins}
              </span>
              <span className="flex items-center gap-1.5 text-[#7DD3FC]">
                <GemIcon />
                {save.totalGems}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close upgrade shop"
              className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-2 px-6 py-3 bg-[#091219] border-b border-[#1A2D39]">
          <button
            type="button"
            onClick={() => setTab('abilities')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center gap-2 ${
              tab === 'abilities'
                ? 'bg-[#F4B942] text-[#091117]'
                : 'bg-[#11202B] text-[#B0C4D1] hover:text-white hover:bg-[#182D3B]'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>{hi ? 'शैडो शक्तियाँ (5)' : 'Shadow Abilities (5)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('upgrades')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center gap-2 ${
              tab === 'upgrades'
                ? 'bg-[#F4B942] text-[#091117]'
                : 'bg-[#11202B] text-[#B0C4D1] hover:text-white hover:bg-[#182D3B]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{hi ? 'स्थायी अपग्रेड (6)' : 'Permanent Upgrades (6)'}</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {tab === 'abilities' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {ABILITIES.map((ab) => {
                const unlocked = save.unlockedAbilities.includes(ab.id);
                const equipped = ab.isSpecial && save.equippedSpecial === ab.id;
                const canAfford =
                  save.totalCoins >= ab.unlockCostCoins && save.totalGems >= ab.unlockCostGems;

                return (
                  <div
                    key={ab.id}
                    className={`flex flex-col justify-between p-4 rounded-xl border transition-colors ${
                      equipped
                        ? 'bg-[#142937] border-[#F4B942]'
                        : unlocked
                          ? 'bg-[#10202B] border-[#264152]'
                          : 'bg-[#0B151D] border-[#1D303D]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: ab.accentColor }}
                            />
                            <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                              {hi ? ab.hindiName : ab.name}
                            </h3>
                          </div>
                          <div className="text-[11px] text-[#8DA4B4] mt-0.5 tabular-nums">
                            {ab.isSpecial
                              ? hi
                                ? `विशेष शक्ति · कुंजी [${ab.keyHint}] · [Q] बदलें`
                                : `Special Ability · Key [${ab.keyHint}] · [Q] Cycle`
                              : hi
                                ? `स्थायी चाल · कुंजी [${ab.keyHint}]`
                                : `Core Move · Key [${ab.keyHint}]`}
                          </div>
                        </div>
                        {unlocked ? (
                          <span className="text-[11px] font-bold text-[#6EE7B7] uppercase tracking-wider">
                            {equipped
                              ? hi
                                ? 'सक्रिय'
                                : 'Equipped'
                              : ab.isSpecial
                                ? hi
                                  ? 'अनलॉक'
                                  : 'Unlocked'
                                : hi
                                  ? 'हमेशा सक्रिय'
                                  : 'Active'}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#94A9B8] flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            {hi ? `लेवल ${ab.unlockLevel}` : `Lv.${ab.unlockLevel}`}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#C2D4DF] mt-2.5 leading-relaxed">
                        {hi ? ab.hindiDescription : ab.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#1C313F] flex items-center justify-between gap-3">
                      {unlocked ? (
                        ab.isSpecial ? (
                          <button
                            type="button"
                            disabled={equipped}
                            onClick={() => onUnlockOrEquipAbility(ab.id)}
                            className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                              equipped
                                ? 'bg-[#1A3544] text-[#FDE68A] cursor-default'
                                : 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] cursor-pointer'
                            }`}
                          >
                            {equipped ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>{hi ? 'चयनित विशेष शक्ति' : 'Equipped as Special [E]'}</span>
                              </>
                            ) : (
                              <>
                                <Shield className="w-3.5 h-3.5" />
                                <span>{hi ? 'इस शक्ति को चुनें' : 'Equip Special [E]'}</span>
                              </>
                            )}
                          </button>
                        ) : (
                          <div className="text-xs font-semibold text-[#6EE7B7]">
                            {hi ? 'अभियान में स्वतः सक्रिय' : 'Always active in campaign'}
                          </div>
                        )
                      ) : (
                        <>
                          <div className="text-xs text-[#9FB4C2] flex items-center gap-2.5 tabular-nums">
                            <span className="flex items-center gap-1 text-[#FDE68A] font-semibold">
                              <CoinIcon />
                              {ab.unlockCostCoins}
                            </span>
                            {ab.unlockCostGems > 0 && (
                              <span className="flex items-center gap-1 text-[#7DD3FC] font-semibold">
                                <GemIcon className="w-4 h-4" />
                                {ab.unlockCostGems}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onUnlockOrEquipAbility(ab.id)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] cursor-pointer'
                                : 'bg-[#14232E] text-[#64748B] cursor-not-allowed'
                            }`}
                          >
                            {hi ? 'जल्दी अनलॉक करें' : 'Unlock Early'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {UPGRADES.map((upg) => {
                const currentTier = save.upgrades[upg.key];
                const isMax = currentTier >= upg.maxLevel;
                const cost = getUpgradeCost(upg.key, currentTier);
                const canAfford =
                  !isMax && save.totalCoins >= cost.coins && save.totalGems >= cost.gems;

                return (
                  <div
                    key={upg.key}
                    className="flex flex-col justify-between p-4 rounded-xl bg-[#10202B] border border-[#243B4A]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                          {hi ? upg.hindiName : upg.name}
                        </h3>
                        <span className="text-xs font-bold tabular-nums text-[#FDE68A]">
                          {currentTier}/{upg.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-[#C2D4DF] mt-1.5 leading-relaxed">
                        {hi ? upg.hindiDescription : upg.description}
                      </p>

                      {/* Tier Progress Bar */}
                      <div className="mt-3 flex items-center gap-1.5">
                        {Array.from({ length: upg.maxLevel }, (_, idx) => (
                          <div
                            key={idx}
                            className="h-2 flex-1 rounded-full transition-colors"
                            style={{
                              backgroundColor: idx < currentTier ? upg.accentColor : '#1B2E3B',
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#1C313F] flex items-center justify-between gap-3">
                      {isMax ? (
                        <div className="text-xs font-bold text-[#34D399] flex items-center gap-1.5">
                          <Check className="w-4 h-4" />
                          <span>{hi ? 'अधिकतम स्तर पूर्ण' : 'Max Level Reached'}</span>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2.5 text-xs font-semibold tabular-nums">
                            <span className="flex items-center gap-1 text-[#FDE68A]">
                              <CoinIcon />
                              {cost.coins}
                            </span>
                            {cost.gems > 0 && (
                              <span className="flex items-center gap-1 text-[#7DD3FC]">
                                <GemIcon className="w-4 h-4" />
                                {cost.gems}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onPurchaseUpgrade(upg.key)}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] cursor-pointer'
                                : 'bg-[#14232E] text-[#64748B] cursor-not-allowed'
                            }`}
                          >
                            {hi ? 'अपग्रेड करें' : 'Upgrade'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
