import React, { useState } from 'react';
import {
  Check,
  Clock,
  EyeOff,
  Flame,
  Heart,
  Lock,
  Magnet,
  Shield,
  Sparkles,
  Sword,
  TrendingUp,
  User,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ABILITIES, SKINS, UPGRADES } from '../game/constants';
import {
  getEffectiveWeaponDamage,
  getUpgradeCost,
  getWeaponUpgradeCost,
  isMilestoneMetForSkin,
} from '../game/storage';
import type { AbilityId, SaveData, SkinId, UpgradeKey, WeaponId } from '../game/types';
import { WEAPONS } from '../game/v3data';
import { CoinIcon, GemIcon, SkinPortrait, WeaponBladeThumb } from './GameIcons';
import { UI } from './uiTokens';

type ShopTab = 'weapons' | 'heroes' | 'abilities' | 'upgrades';

interface ShopModalProps {
  save: SaveData;
  initialTab?: ShopTab;
  onBuyOrEquipWeapon: (weaponId: WeaponId) => void;
  onUpgradeWeapon: (weaponId: WeaponId) => void;
  onSelectOrBuySkin: (skinId: SkinId) => void;
  onUnlockOrEquipAbility: (abilityId: AbilityId) => void;
  onPurchaseUpgrade: (key: UpgradeKey) => void;
  onClose: () => void;
}

const ABILITY_ICONS: Record<AbilityId, React.ComponentType<{ className?: string }>> = {
  double_jump: Wind,
  shadow_dash: Zap,
  shadow_shield: Shield,
  invisibility: EyeOff,
  time_slow: Clock,
};

const UPGRADE_ICONS: Record<UpgradeKey, React.ComponentType<{ className?: string }>> = {
  dash_mastery: Zap,
  shield_fortitude: Shield,
  phantom_veil: EyeOff,
  chrono_warp: Clock,
  vitality_core: Heart,
  treasure_magnet: Magnet,
};

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  initialTab = 'weapons',
  onBuyOrEquipWeapon,
  onUpgradeWeapon,
  onSelectOrBuySkin,
  onUnlockOrEquipAbility,
  onPurchaseUpgrade,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const hi = save.language === 'hi';

  const tabs: Array<{ id: ShopTab; label: string; labelHi: string; icon: React.ReactNode }> = [
    { id: 'weapons', label: 'Weapons', labelHi: 'अस्त्र', icon: <Sword className="w-4 h-4" /> },
    { id: 'heroes', label: 'Heroes', labelHi: 'योद्धा', icon: <User className="w-4 h-4" /> },
    { id: 'abilities', label: 'Abilities', labelHi: 'शक्तियाँ', icon: <Zap className="w-4 h-4" /> },
    { id: 'upgrades', label: 'Upgrades', labelHi: 'अपग्रेड', icon: <Flame className="w-4 h-4" /> },
  ];

  return (
    <div
      className={UI.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'शॉप' : 'Shop'}
      data-testid="shop-modal"
    >
      <div className={`${UI.panel} max-w-4xl max-h-[92dvh]`}>
        {/* Minimal Header with Currency Readout */}
        <div className={UI.panelHeader}>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#F8FAFC]">
            {hi ? 'शॉप' : 'Shop'}
          </h2>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-3 text-sm font-semibold tabular-nums">
              <span className="flex items-center gap-1.5 text-[#F8FAFC]">
                <CoinIcon />
                <span>{save.totalCoins}</span>
              </span>
              <span className="flex items-center gap-1 text-[#38BDF8]">
                <GemIcon className="w-4 h-4" />
                <span>{save.totalGems}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={hi ? 'बंद करें' : 'Close shop'}
              className={UI.btnIcon}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Segmented Category Tabs */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-white/[0.06] bg-[#0F101A] overflow-x-auto">
          <div className={`${UI.tabTrack} inline-flex`} role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                data-testid={`shop-tab-${t.id}`}
                onClick={() => setTab(t.id)}
                className={tab === t.id ? UI.tabActive : UI.tabIdle}
              >
                {t.icon}
                <span>{hi ? t.labelHi : t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Clean Item Cards Grid (Section 7: Image, Name, Price/Status, Equip/Purchase Button) */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1">
          {tab === 'weapons' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {WEAPONS.map((w) => {
                const owned = save.ownedWeapons.includes(w.id);
                const equipped = save.equippedWeapon === w.id;
                const lvl = save.weaponLevels[w.id] ?? 1;
                const dmg = getEffectiveWeaponDamage(w.id, lvl);
                const isMax = lvl >= w.maxUpgradeLevel;
                const upgCost = getWeaponUpgradeCost(w.id, lvl);
                const canBuy = !w.isSecret && save.totalCoins >= w.costCoins && save.totalGems >= w.costGems;
                const canUpgrade =
                  owned && !isMax && save.totalCoins >= upgCost.coins && save.totalGems >= upgCost.gems;

                return (
                  <div
                    key={w.id}
                    data-testid={`shop-weapon-${w.id}`}
                    className={`${equipped ? UI.cardActive : UI.card} p-4 flex flex-col justify-between gap-3`}
                  >
                    {/* Item Visual */}
                    <div className="h-20 rounded-lg bg-[#10111C] flex items-center justify-center px-3">
                      <WeaponBladeThumb
                        id={w.id}
                        bladeColor={w.bladeColor}
                        bladeGlow={w.bladeGlow}
                        hiltColor={w.hiltColor}
                        className="w-28 h-12"
                      />
                    </div>

                    {/* Item Name & Status / Price */}
                    <div>
                      <div className="text-[13px] font-semibold text-[#F8FAFC] leading-snug tracking-tight">
                        {hi ? w.hindiName : w.name}
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                        {owned
                          ? `Lv.${lvl} · ${dmg} DMG`
                          : w.isSecret
                            ? hi
                              ? 'लॉक'
                              : 'Locked'
                            : `${w.costCoins} Coins${
                                w.costGems > 0
                                  ? ` · ${w.costGems} ${w.costGems === 1 ? 'Gem' : 'Gems'}`
                                  : ''
                              }`}
                      </div>
                    </div>

                    {/* Action Row */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={equipped || (!owned && !canBuy)}
                        onClick={() => onBuyOrEquipWeapon(w.id)}
                        className={`flex-1 ${
                          equipped
                            ? UI.btnSecondarySm
                            : owned || canBuy
                              ? UI.btnPrimarySm
                              : UI.btnDisabledSm
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#38BDF8]" />
                            <span>{hi ? 'चयनित' : 'Equipped'}</span>
                          </>
                        ) : owned ? (
                          <span>{hi ? 'चुनें' : 'Equip'}</span>
                        ) : w.isSecret ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>{hi ? 'गुप्त' : 'Secret'}</span>
                          </>
                        ) : (
                          <span>{hi ? 'खरीदें' : 'Buy'}</span>
                        )}
                      </button>

                      {owned && !isMax && (
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onUpgradeWeapon(w.id)}
                          title={`${upgCost.coins} Coins${upgCost.gems > 0 ? ` + ${upgCost.gems} Gems` : ''}`}
                          aria-label={`Upgrade ${w.name}`}
                          className={`px-2.5 ${canUpgrade ? UI.btnAccentBlueSm : UI.btnDisabledSm}`}
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'heroes' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SKINS.map((skin) => {
                const owned = save.ownedSkins.includes(skin.id);
                const equipped = save.selectedSkin === skin.id;
                const milestoneReady = !owned && isMilestoneMetForSkin(save, skin);
                const canAfford = !skin.isSecret && save.totalCoins >= skin.cost;
                const canAct = !equipped && (owned || milestoneReady || canAfford);

                return (
                  <div
                    key={skin.id}
                    data-testid={`shop-hero-${skin.id}`}
                    className={`${equipped ? UI.cardActive : UI.card} p-4 flex flex-col justify-between gap-3`}
                  >
                    <div className="h-24 rounded-lg bg-[#10111C] flex items-center justify-center">
                      <SkinPortrait skin={skin} size={74} />
                    </div>

                    <div>
                      <div className="text-sm font-semibold text-[#F8FAFC] truncate">
                        {hi ? skin.hindiName : skin.name}
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                        {equipped
                          ? hi
                            ? 'चयनित'
                            : 'Equipped'
                          : owned
                            ? hi
                              ? 'अनलॉक'
                              : 'Unlocked'
                            : milestoneReady
                              ? hi
                                ? 'दावा तैयार'
                                : 'Ready to Claim'
                              : skin.isSecret
                                ? hi
                                  ? 'लॉक'
                                  : 'Locked'
                                : `${skin.cost} Coins`}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => onSelectOrBuySkin(skin.id)}
                      className={`w-full ${
                        equipped
                          ? UI.btnSecondarySm
                          : canAct
                            ? UI.btnPrimarySm
                            : UI.btnDisabledSm
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span>{hi ? 'चयनित' : 'Equipped'}</span>
                        </>
                      ) : owned ? (
                        <span>{hi ? 'चुनें' : 'Equip'}</span>
                      ) : milestoneReady ? (
                        <span>{hi ? 'अनलॉक' : 'Claim'}</span>
                      ) : skin.isSecret ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>{hi ? 'लॉक' : 'Locked'}</span>
                        </>
                      ) : (
                        <span>{hi ? 'खरीदें' : 'Buy'}</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'abilities' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {ABILITIES.map((ab) => {
                const Icon = ABILITY_ICONS[ab.id] ?? Sparkles;
                const unlocked = save.unlockedAbilities.includes(ab.id);
                const equipped = ab.isSpecial && save.equippedSpecial === ab.id;
                const canAfford =
                  save.totalCoins >= ab.unlockCostCoins && save.totalGems >= ab.unlockCostGems;

                return (
                  <div
                    key={ab.id}
                    className={`${equipped ? UI.cardActive : UI.card} p-4 flex flex-col justify-between gap-3`}
                  >
                    <div className="h-16 rounded-lg bg-[#10111C] flex items-center justify-center">
                      <Icon className="w-7 h-7 text-[#38BDF8]" />
                    </div>

                    <div>
                      <div className="text-sm font-semibold text-[#F8FAFC]">
                        {hi ? ab.hindiName : ab.name}
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                        {unlocked
                          ? ab.isSpecial
                            ? equipped
                              ? hi
                                ? 'सक्रिय'
                                : 'Equipped'
                              : hi
                                ? 'अनलॉक'
                                : 'Unlocked'
                            : hi
                              ? 'सक्रिय'
                              : 'Active'
                          : `${ab.unlockCostCoins} Coins${ab.unlockCostGems > 0 ? ` · ${ab.unlockCostGems} Gems` : ''}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        (unlocked && (!ab.isSpecial || equipped)) || (!unlocked && !canAfford)
                      }
                      onClick={() => onUnlockOrEquipAbility(ab.id)}
                      className={`w-full ${
                        unlocked && (!ab.isSpecial || equipped)
                          ? UI.btnSecondarySm
                          : unlocked || canAfford
                            ? UI.btnPrimarySm
                            : UI.btnDisabledSm
                      }`}
                    >
                      {unlocked ? (
                        !ab.isSpecial || equipped ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#38BDF8]" />
                            <span>{hi ? 'सक्रिय' : 'Equipped'}</span>
                          </>
                        ) : (
                          <span>{hi ? 'चुनें' : 'Equip'}</span>
                        )
                      ) : (
                        <span>{hi ? 'खरीदें' : 'Buy'}</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {UPGRADES.map((upg) => {
                const Icon = UPGRADE_ICONS[upg.key] ?? Sparkles;
                const tier = save.upgrades[upg.key];
                const isMax = tier >= upg.maxLevel;
                const cost = getUpgradeCost(upg.key, tier);
                const canAfford =
                  !isMax && save.totalCoins >= cost.coins && save.totalGems >= cost.gems;

                return (
                  <div
                    key={upg.key}
                    className={`${UI.card} p-4 flex flex-col justify-between gap-3`}
                  >
                    <div className="h-16 rounded-lg bg-[#10111C] flex items-center justify-center">
                      <Icon className="w-7 h-7 text-[#A78BFA]" />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#F8FAFC] truncate">
                          {hi ? upg.hindiName : upg.name}
                        </span>
                        <span className="text-xs font-semibold text-[#38BDF8] tabular-nums">
                          {tier}/{upg.maxLevel}
                        </span>
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-0.5 tabular-nums">
                        {isMax
                          ? hi
                            ? 'अधिकतम'
                            : 'Maxed'
                          : `${cost.coins} Coins${cost.gems > 0 ? ` · ${cost.gems} Gems` : ''}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isMax || !canAfford}
                      onClick={() => onPurchaseUpgrade(upg.key)}
                      className={`w-full ${
                        isMax
                          ? UI.btnSecondarySm
                          : canAfford
                            ? UI.btnPrimarySm
                            : UI.btnDisabledSm
                      }`}
                    >
                      {isMax ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span>MAX</span>
                        </>
                      ) : (
                        <span>{hi ? 'अपग्रेड' : 'Upgrade'}</span>
                      )}
                    </button>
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
