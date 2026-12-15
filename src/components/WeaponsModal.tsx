import React from 'react';
import { Check, Flame, Lock, ShieldOff, Sparkles, Sword, TrendingUp, X } from 'lucide-react';
import { getEffectiveWeaponDamage, getWeaponUpgradeCost } from '../game/storage';
import type { SaveData, WeaponDef, WeaponId } from '../game/types';
import { WEAPONS } from '../game/v3data';
import { CoinIcon, GemIcon } from './GameIcons';

interface WeaponsModalProps {
  save: SaveData;
  onBuyOrEquipWeapon: (weaponId: WeaponId) => void;
  onUpgradeWeapon: (weaponId: WeaponId) => void;
  onClose: () => void;
}

function WeaponBladeSvg({ weapon }: { weapon: WeaponDef }) {
  const isScythe = weapon.id === 'void_reaper';
  const isKatana = weapon.id === 'eclipse_katana';
  const isGreatsword =
    weapon.id === 'flame_sword' ||
    weapon.id === 'legendary_shadow_blade' ||
    weapon.id === 'dawnbreaker';

  return (
    <svg
      viewBox="0 0 110 44"
      className="w-28 h-11 shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`wblade-${weapon.id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={weapon.bladeColor} />
          <stop offset="65%" stopColor={weapon.bladeGlow} />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>
      {/* Hilt & Pommel */}
      <rect x="6" y="19" width="16" height="6" rx="2" fill="#1E293B" stroke="#070B10" strokeWidth="1.6" />
      <circle cx="6" cy="22" r="3.6" fill={weapon.hiltColor} stroke="#070B10" strokeWidth="1.5" />
      {/* Crossguard */}
      <path
        d="M21 12 L27 16 L27 28 L21 32 L19 22 Z"
        fill={weapon.hiltColor}
        stroke="#070B10"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Blade silhouette */}
      {isScythe ? (
        <path
          d="M26 20 L82 18 Q98 18 104 34 Q89 27 76 26 L26 25 Z"
          fill={`url(#wblade-${weapon.id})`}
          stroke="#070B10"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ) : isKatana ? (
        <path
          d="M26 20 Q68 18 104 14 L98 22 Q65 24 26 24 Z"
          fill={`url(#wblade-${weapon.id})`}
          stroke="#070B10"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      ) : isGreatsword ? (
        <path
          d="M26 15 L86 15 L104 22 L86 29 L26 29 Z"
          fill={`url(#wblade-${weapon.id})`}
          stroke="#070B10"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M26 17 L88 17 L103 22 L88 27 L26 27 Z"
          fill={`url(#wblade-${weapon.id})`}
          stroke="#070B10"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {/* Center fuller highlight */}
      <line
        x1="31"
        y1="22"
        x2="82"
        y2="22"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const WeaponsModal: React.FC<WeaponsModalProps> = ({
  save,
  onBuyOrEquipWeapon,
  onUpgradeWeapon,
  onClose,
}) => {
  const hi = save.language === 'hi';
  const coreWeapons = WEAPONS.filter((w) => !w.isSecret);
  const secretWeapons = WEAPONS.filter((w) => w.isSecret);

  const renderWeaponCard = (weapon: WeaponDef) => {
    const owned = save.ownedWeapons.includes(weapon.id);
    const equipped = save.equippedWeapon === weapon.id;
    const level = save.weaponLevels[weapon.id] ?? 1;
    const effectiveDmg = getEffectiveWeaponDamage(weapon.id, level);
    const nextDmg = getEffectiveWeaponDamage(weapon.id, Math.min(weapon.maxUpgradeLevel, level + 1));
    const upgradeCost = getWeaponUpgradeCost(weapon.id, level);
    const isMaxed = level >= weapon.maxUpgradeLevel;
    const canAffordBuy =
      !weapon.isSecret && save.totalCoins >= weapon.costCoins && save.totalGems >= weapon.costGems;
    const canAffordUpgrade =
      owned &&
      !isMaxed &&
      save.totalCoins >= upgradeCost.coins &&
      save.totalGems >= upgradeCost.gems;

    return (
      <div
        key={weapon.id}
        data-testid={`weapon-card-${weapon.id}`}
        className={`flex flex-col justify-between p-4 rounded-xl border transition-colors ${
          equipped
            ? 'bg-[#152B39] border-[#F4B942]'
            : weapon.isSecret
              ? 'bg-[#141427] border-[#3F2E5E]'
              : 'bg-[#101F29] border-[#233947]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#F8FAFC] leading-tight">
                {hi ? weapon.hindiName : weapon.name}
              </h3>
              <p className="text-[11px] text-[#94AAB8] mt-0.5 leading-snug">
                {hi ? weapon.hindiTagline : weapon.tagline}
              </p>
            </div>
            {owned && (
              <span className="text-[11px] font-bold text-[#FDE68A] tabular-nums shrink-0">
                Lv.{level}/{weapon.maxUpgradeLevel}
              </span>
            )}
          </div>

          {/* Inline Blade Preview */}
          <div className="my-2.5 px-3 py-2 rounded-lg bg-[#09131A] border border-[#1B2E3B] flex items-center justify-between gap-2">
            <WeaponBladeSvg weapon={weapon} />
            <div className="flex flex-col items-end text-[11px] font-semibold gap-0.5 tabular-nums">
              <span className="text-[#FDA4AF]">
                {hi ? 'क्षति' : 'DMG'} {effectiveDmg}
              </span>
              <span className="text-[#7DD3FC]">
                {hi ? 'गति' : 'SPD'} {Math.round(weapon.attackSpeed * 100)}%
              </span>
              <span className="text-[#FDE68A]">
                {hi ? 'क्रिट' : 'CRIT'} {Math.round(weapon.critChance * 100)}%
              </span>
            </div>
          </div>

          {/* Stat Bars */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px] text-[#9FB4C2]">
            <div>
              <div className="flex justify-between">
                <span>{hi ? 'शक्ति' : 'Power'}</span>
                <span className="tabular-nums text-[#E2EDF4]">{effectiveDmg}</span>
              </div>
              <div className="h-1.5 bg-[#091219] rounded-full overflow-hidden mt-0.5">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, Math.round((effectiveDmg / 85) * 100))}%`,
                    backgroundColor: weapon.bladeGlow,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between">
                <span>{hi ? 'पहुँच' : 'Reach'}</span>
                <span className="tabular-nums text-[#E2EDF4]">{weapon.reach}px</span>
              </div>
              <div className="h-1.5 bg-[#091219] rounded-full overflow-hidden mt-0.5">
                <div
                  className="h-full rounded-full bg-[#38BDF8]"
                  style={{ width: `${Math.min(100, Math.round((weapon.reach / 96) * 100))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Weapon Special & Perks */}
          <div className="mt-2.5 text-[11px] leading-snug text-[#CBD5E1]">
            <div className="flex items-center gap-1.5 font-bold text-[#FDE68A]">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#F4B942]" />
              <span>{hi ? weapon.specialNameHi : weapon.specialName}</span>
              {weapon.armorBreak && (
                <span className="text-[#67E8F9] inline-flex items-center gap-0.5 ml-1">
                  <ShieldOff className="w-3 h-3" />
                </span>
              )}
              {weapon.burnDamage && (
                <span className="text-[#FB923C] inline-flex items-center gap-0.5">
                  <Flame className="w-3 h-3" />
                </span>
              )}
            </div>
            <p className="text-[#94AAB8] mt-0.5">
              {hi ? weapon.specialDescHi : weapon.specialDesc}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-3 pt-2.5 border-t border-[#1D313F] flex flex-col gap-2">
          {!owned && weapon.isSecret ? (
            <div className="text-[11px] text-[#C4B5FD] flex items-start gap-1.5 leading-snug">
              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#A78BFA]" />
              <span>{hi ? weapon.secretHintHi : weapon.secretHint}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={equipped || (!owned && !canAffordBuy)}
                onClick={() => onBuyOrEquipWeapon(weapon.id)}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  equipped
                    ? 'bg-[#1D4037] text-[#6EE7B7] cursor-default'
                    : owned
                      ? 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] cursor-pointer'
                      : canAffordBuy
                        ? 'bg-[#F4B942] hover:bg-[#FACC5A] text-[#091117] cursor-pointer'
                        : 'bg-[#16242E] text-[#64748B] cursor-not-allowed'
                }`}
              >
                {equipped ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{hi ? 'सज्जित' : 'Equipped'}</span>
                  </>
                ) : owned ? (
                  <span>{hi ? 'चुनें' : 'Equip'}</span>
                ) : (
                  <>
                    {!canAffordBuy && <Lock className="w-3.5 h-3.5" />}
                    <span>
                      {weapon.costCoins}c{weapon.costGems > 0 ? ` · ${weapon.costGems}g` : ''}
                    </span>
                  </>
                )}
              </button>

              {owned && (
                <button
                  type="button"
                  disabled={isMaxed || !canAffordUpgrade}
                  onClick={() => onUpgradeWeapon(weapon.id)}
                  title={
                    isMaxed
                      ? 'Max Forge Tier'
                      : `Forge Lv.${level + 1}: ${effectiveDmg} -> ${nextDmg} DMG`
                  }
                  className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap tabular-nums ${
                    isMaxed
                      ? 'bg-[#172834] text-[#6EE7B7] cursor-default'
                      : canAffordUpgrade
                        ? 'bg-[#0284C7] hover:bg-[#38BDF8] text-white cursor-pointer'
                        : 'bg-[#14222C] text-[#64748B] cursor-not-allowed'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>
                    {isMaxed
                      ? hi
                        ? 'पूर्ण'
                        : 'MAX'
                      : `${upgradeCost.coins}c${upgradeCost.gems > 0 ? `+${upgradeCost.gems}g` : ''}`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050A0F]/88"
      role="dialog"
      aria-modal="true"
      aria-label="Weapon Armory"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#0C1720] border border-[#263E4D] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.82)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1D313E]">
          <div className="flex items-center gap-3">
            <Sword className="w-5 h-5 text-[#F4B942]" />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-wide">
                {hi ? 'शस्त्रागार और फोर्ज (8 तलवारें)' : 'Shadow Armory & Forge'}
              </h2>
              <p className="text-xs text-[#94A9B8] mt-0.5">
                {hi
                  ? '5 मुख्य तलवारें खरीदें व 5 स्तर तक अपग्रेड करें · 3 गुप्त अस्त्र खोजें'
                  : 'Unlock, equip, and forge 5 core blades to Tier 5 · Discover 3 Secret Relics'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 text-sm font-bold tabular-nums">
              <span className="flex items-center gap-1.5 text-[#FDE68A]">
                <CoinIcon />
                <span>{save.totalCoins}</span>
              </span>
              <span className="flex items-center gap-1 text-[#7DD3FC]">
                <GemIcon className="w-4 h-4" />
                <span>{save.totalGems}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close armory"
              className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#132430] hover:bg-[#1B3343] text-[#CBD5E1] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex flex-col gap-6">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9FB4C2] mb-3">
              {hi ? 'मुख्य तलवारें (5)' : 'Core Arsenal (5)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {coreWeapons.map(renderWeaponCard)}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#C4B5FD] mb-3">
              {hi ? 'गुप्त पौराणिक अस्त्र (3)' : 'Secret Discoverable Weapons (3)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {secretWeapons.map(renderWeaponCard)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
