import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  CheckCircle2,
  Coins,
  Footprints,
  Gem,
  Hammer,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { OPEN_WORLD_QUESTS } from '../game/openWorldData';
import {
  advanceQuestObjectives,
  ARMOR_BY_ID,
  ARMORS,
  canCraftRecipe,
  completeQuest,
  CRAFTING_RECIPES,
  craftRecipe,
  createDefaultOpenWorldSave,
  getArmorStats,
  getMountStats,
  INVENTORY_ITEMS,
  ITEM_BY_ID,
  MOUNTS,
  STORY_ENDINGS,
  upgradeArmor,
  upgradeMount,
} from '../game/openWorldSystems';
import type { ArmorId, InventoryCategory, MountId, QuestCategory } from '../game/openWorldTypes';
import type { SaveData, WeaponId } from '../game/types';
import { WEAPON_BY_ID } from '../game/v3data';

interface InventoryCraftingModalProps {
  save: SaveData;
  initialTab?: 'inventory' | 'crafting' | 'mounts' | 'quests';
  onSaveChanged: (nextSave: SaveData) => void;
  onClose: () => void;
}

const INV_CATEGORIES: Array<{ id: 'all' | InventoryCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'weapons', label: 'Weapons' },
  { id: 'armor', label: 'Armor' },
  { id: 'potions', label: 'Potions' },
  { id: 'materials', label: 'Materials' },
  { id: 'rare_gems', label: 'Rare Gems' },
  { id: 'keys', label: 'Keys' },
  { id: 'collectibles', label: 'Collectibles' },
];

const QUEST_CAT_LABELS: Record<QuestCategory, string> = {
  main_story: 'Main Story',
  side: 'Side Quest',
  exploration: 'Exploration',
  treasure_hunt: 'Treasure Hunt',
  boss_mission: 'Boss Mission',
  daily_challenge: 'Daily',
};

export const InventoryCraftingModal: React.FC<InventoryCraftingModalProps> = ({
  save,
  initialTab = 'inventory',
  onSaveChanged,
  onClose,
}) => {
  const isHi = save.language === 'hi';
  const ow = save.openWorld ?? createDefaultOpenWorldSave();
  const [tab, setTab] = useState<'inventory' | 'crafting' | 'mounts' | 'quests'>(initialTab);
  const [catFilter, setCatFilter] = useState<'all' | InventoryCategory>('all');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleEquipWeapon = (wId: WeaponId) => {
    onSaveChanged({ ...save, equippedWeapon: wId, lastSavedAt: new Date().toISOString() });
    setStatusMsg(`Equipped ${WEAPON_BY_ID[wId].name}`);
  };

  const handleEquipArmor = (aId: ArmorId) => {
    onSaveChanged({
      ...save,
      openWorld: { ...ow, equippedArmor: aId },
      lastSavedAt: new Date().toISOString(),
    });
    setStatusMsg(`Equipped ${ARMOR_BY_ID[aId].name}`);
  };

  const handleUpgradeArmor = (aId: ArmorId) => {
    const res = upgradeArmor(save, aId);
    if (res.success) {
      soundEngine.playEvents([{ type: 'craft_anvil' }]);
      onSaveChanged(res.nextSave);
      setStatusMsg(`Upgraded ${ARMOR_BY_ID[aId].name} to Lv.${res.nextSave.openWorld?.armorLevels[aId]}!`);
    } else if (res.reason) {
      setStatusMsg(res.reason);
    }
  };

  const handleCraft = (recipeId: string) => {
    const res = craftRecipe(save, recipeId);
    if (res.success) {
      soundEngine.playEvents([{ type: 'craft_anvil' }]);
      // Advance any 'craft_item' quests
      let nextSave = res.nextSave;
      if (nextSave.openWorld) {
        const qRes = advanceQuestObjectives(nextSave.openWorld, OPEN_WORLD_QUESTS, 'craft_item', recipeId, 1);
        nextSave = { ...nextSave, openWorld: qRes.nextOw };
      }
      onSaveChanged(nextSave);
      const rName = CRAFTING_RECIPES.find((r) => r.id === recipeId)?.name ?? 'Item';
      setStatusMsg(`Crafted ${rName}!`);
    } else if (res.reason) {
      setStatusMsg(res.reason);
    }
  };

  const handleToggleMount = (mId: MountId) => {
    const nextActive = ow.activeMount === mId ? null : mId;
    if (nextActive) soundEngine.playEvents([{ type: 'mount_summon' }]);
    onSaveChanged({
      ...save,
      openWorld: { ...ow, activeMount: nextActive },
      lastSavedAt: new Date().toISOString(),
    });
    setStatusMsg(nextActive ? `Summoned ${mId.replace('_', ' ')}` : 'Mount dismissed');
  };

  const handleUpgradeMount = (mId: MountId) => {
    const res = upgradeMount(save, mId);
    if (res.success) {
      soundEngine.playEvents([{ type: 'craft_anvil' }]);
      onSaveChanged(res.nextSave);
      setStatusMsg(`Upgraded mount to Lv.${res.nextSave.openWorld?.mountLevels[mId]}!`);
    } else if (res.reason) {
      setStatusMsg(res.reason);
    }
  };

  const handleTrackQuest = (questId: string) => {
    onSaveChanged({
      ...save,
      openWorld: { ...ow, trackedQuestId: questId },
    });
  };

  const handleTurnInQuest = (questId: string) => {
    const q = OPEN_WORLD_QUESTS.find((x) => x.id === questId);
    if (!q) return;
    const res = completeQuest(save, q);
    if (res.completed) {
      soundEngine.playEvents([{ type: 'victory' }]);
      onSaveChanged(res.nextSave);
      setStatusMsg(`Quest Complete! ${res.rewardSummary}`);
    }
  };

  const bagItems = INVENTORY_ITEMS.filter(
    (item) =>
      (ow.inventory[item.id] ?? 0) > 0 &&
      (catFilter === 'all' || item.category === catFilter),
  );

  return (
    <div
      data-testid="inventory-crafting-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06060B]/85 p-3 sm:p-6"
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-[#12131F] border border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.7)] flex flex-col">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 bg-[#12131F] border-b border-white/[0.07]">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC] tracking-wide">
              {isHi ? 'बैग और फोर्ज' : 'Inventory & Forge'}
            </h2>
            <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#181A29] text-[#F59E0B] border border-white/10">
                <Coins className="w-3.5 h-3.5" /> {save.totalCoins}
              </span>
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#181A29] text-[#A78BFA] border border-white/10">
                <Gem className="w-3.5 h-3.5" /> {save.totalGems}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#181A29] text-[#38BDF8] border border-white/10">
                Lv.{save.playerLevel}
              </span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Inventory and Forge"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#181A29] hover:bg-[#22253A] border border-white/10 text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 bg-[#0D0E18] border-b border-white/[0.06] overflow-x-auto">
          {[
            { id: 'inventory', label: isHi ? 'इन्वेंट्री' : 'Gear & Bag', icon: Backpack },
            { id: 'crafting', label: isHi ? 'फोर्ज' : 'Forge', icon: Hammer },
            { id: 'mounts', label: isHi ? 'माउंट्स' : 'Mounts', icon: Footprints },
            { id: 'quests', label: isHi ? 'मिशन' : 'Quests', icon: BookOpen },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`ow-tab-${t.id}`}
                onClick={() => {
                  setTab(t.id as typeof tab);
                  setStatusMsg(null);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-[#7C3AED]/20 border-[#7C3AED]/60 text-white'
                    : 'bg-[#181A29] border-white/[0.07] text-[#94A3B8] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {statusMsg && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-[#7C3AED]/15 border border-[#7C3AED]/40 text-xs font-semibold text-[#E2E8F0]">
            {statusMsg}
          </div>
        )}

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: INVENTORY & ARMOR */}
          {tab === 'inventory' && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {INV_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCatFilter(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      catFilter === c.id
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#F8FAFC]'
                        : 'bg-[#181A29] border-white/[0.07] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {(catFilter === 'all' || catFilter === 'weapons') && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8] mb-2.5 flex items-center gap-1.5">
                    <Swords className="w-4 h-4 text-[#A78BFA]" /> Weapons ({save.ownedWeapons.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {save.ownedWeapons.map((wId) => {
                      const def = WEAPON_BY_ID[wId];
                      const active = save.equippedWeapon === wId;
                      return (
                        <div
                          key={wId}
                          className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 ${
                            active ? 'bg-[#1D1B30] border-[#7C3AED]/60' : 'bg-[#181A29] border-white/[0.08]'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-bold text-[#F8FAFC]">{def.name}</div>
                            <div className="text-[11px] text-[#94A3B8] tabular-nums">
                              Lv.{save.weaponLevels[wId] ?? 1} · DMG {def.baseDamage}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleEquipWeapon(wId)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                              active ? 'bg-[#7C3AED] text-white' : 'bg-[#22253A] hover:bg-[#2C304A] text-[#E2E8F0]'
                            }`}
                          >
                            {active ? 'Equipped' : 'Equip'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(catFilter === 'all' || catFilter === 'armor') && (
                <div>
                  <h3 className="text-xs font-black uppercase text-sky-300 mb-2 flex items-center gap-1.5">
                    <Shield className="w-4 h-4" /> Armor Sets ({ow.ownedArmors.length}/{ARMORS.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ow.ownedArmors.map((aId) => {
                      const def = ARMOR_BY_ID[aId];
                      const lvl = ow.armorLevels[aId] ?? 1;
                      const st = getArmorStats(aId, lvl);
                      const active = ow.equippedArmor === aId;
                      return (
                        <div
                          key={aId}
                          className={`p-3 rounded-xl border space-y-2 ${
                            active ? 'bg-sky-950/40 border-sky-400' : 'bg-slate-900 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-xs font-black text-white">
                                {def.name} <span className="text-sky-300">Lv.{lvl}</span>
                              </div>
                              <div className="text-[11px] text-slate-400">
                                DEF {st.defense}% • +{st.bonusHp} HP • +{st.bonusMana} MP
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleEquipArmor(aId)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                  active ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                                }`}
                              >
                                {active ? 'Equipped' : 'Equip'}
                              </button>
                              {lvl < def.maxUpgradeLevel && (
                                <button
                                  type="button"
                                  onClick={() => handleUpgradeArmor(aId)}
                                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-[11px] cursor-pointer"
                                >
                                  Upgrade ({55 + lvl * 45}c)
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Items, Potions, Materials, Gems, Keys, Collectibles */}
              {catFilter !== 'weapons' && catFilter !== 'armor' && (
                <div>
                  <h3 className="text-xs font-black uppercase text-emerald-300 mb-2">
                    Bag Items ({bagItems.length})
                  </h3>
                  {bagItems.length === 0 ? (
                    <div className="text-xs text-slate-500 bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                      No items in this category yet. Explore chests, defeat monsters, or craft at the Forge!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {bagItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-start justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                              {item.name}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{item.description}</div>
                          </div>
                          <span className="text-xs font-black text-amber-300 bg-slate-950 px-2 py-0.5 rounded">
                            ×{ow.inventory[item.id]}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB 2: CRAFTING FORGE */}
          {tab === 'crafting' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CRAFTING_RECIPES.map((recipe) => {
                const check = canCraftRecipe(save, recipe.id);
                return (
                  <div
                    key={recipe.id}
                    className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-white">{recipe.name}</span>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                          {recipe.outputCategory}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{recipe.description}</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {Object.entries(recipe.requiredMaterials).map(([matId, need]) => {
                          const have = ow.inventory[matId] ?? 0;
                          return (
                            <span
                              key={matId}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                have >= need
                                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                                  : 'bg-rose-950/50 border-rose-500/30 text-rose-200'
                              }`}
                            >
                              {ITEM_BY_ID[matId]?.name ?? matId}: {have}/{need}
                            </span>
                          );
                        })}
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/30 text-amber-200">
                          {recipe.requiredCoins} Coins{recipe.requiredGems ? ` + ${recipe.requiredGems} Gems` : ''}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`craft-btn-${recipe.id}`}
                      disabled={!check.canCraft}
                      onClick={() => handleCraft(recipe.id)}
                      className={`w-full py-2 rounded-lg text-xs font-black ${
                        check.canCraft
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {check.canCraft ? `Forge ${recipe.outputQty > 1 ? `(×${recipe.outputQty})` : ''}` : check.reason}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: MOUNT STABLE */}
          {tab === 'mounts' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {MOUNTS.map((m) => {
                const unlocked = ow.unlockedMounts.includes(m.id);
                const lvl = ow.mountLevels[m.id] ?? 1;
                const st = getMountStats(m.id, lvl);
                const active = ow.activeMount === m.id;
                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                      active
                        ? 'bg-emerald-950/35 border-emerald-400'
                        : unlocked
                          ? 'bg-slate-900 border-slate-700'
                          : 'bg-slate-950 border-slate-800 opacity-80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-white">{m.name}</h3>
                        <span
                          className="w-3.5 h-3.5 rounded-full"
                          style={{ backgroundColor: m.accentColor }}
                        />
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{m.description}</p>
                      <div className="mt-3 space-y-1 text-xs">
                        <div className="flex justify-between text-slate-300">
                          <span>Move Speed Bonus</span>
                          <span className="font-bold text-emerald-300">+{st.speedBonusPct}%</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span>Jump Boost</span>
                          <span className="font-bold text-sky-300">+{st.jumpBonusPct}%</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span>Tier</span>
                          <span className="font-bold text-amber-300">
                            {unlocked ? `Lv.${lvl}/${m.maxLevel}` : 'Locked'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleMount(m.id)}
                          className={`w-full py-2 rounded-lg text-xs font-black cursor-pointer ${
                            active
                              ? 'bg-rose-700 hover:bg-rose-600 text-white'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          }`}
                        >
                          {active ? 'Dismount' : 'Summon Mount'}
                        </button>
                        {lvl < m.maxLevel && (
                          <button
                            type="button"
                            onClick={() => handleUpgradeMount(m.id)}
                            className="w-full py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
                          >
                            Upgrade ({70 + lvl * 55} Coins)
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="text-[11px] font-bold text-amber-300 bg-amber-950/40 border border-amber-500/25 rounded-lg p-2">
                        Unlock: {m.unlockHint}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: QUESTS & STORY ENDINGS */}
          {tab === 'quests' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {OPEN_WORLD_QUESTS.map((q) => {
                  const rt = ow.quests[q.id];
                  const isTracked = ow.trackedQuestId === q.id;
                  return (
                    <div
                      key={q.id}
                      className={`p-3.5 rounded-xl border ${
                        rt?.status === 'completed'
                          ? 'bg-emerald-950/25 border-emerald-500/30'
                          : rt?.status === 'ready_to_turn_in'
                            ? 'bg-amber-950/35 border-amber-400/70'
                            : rt
                              ? 'bg-slate-900 border-sky-500/40'
                              : 'bg-slate-950/80 border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-white">{q.title}</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                          {QUEST_CAT_LABELS[q.category]}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{q.description}</p>
                      <div className="mt-2 space-y-1">
                        {q.objectives.map((obj) => {
                          const cur = rt?.objectiveCounts[obj.id] ?? 0;
                          return (
                            <div key={obj.id} className="text-[11px] flex justify-between text-slate-300">
                              <span>• {obj.label}</span>
                              <span className={cur >= obj.requiredCount ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
                                {rt?.status === 'completed' ? 'Done' : `${cur}/${obj.requiredCount}`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-[11px]">
                        <span className="text-amber-300 font-bold">
                          +{q.rewards.xp} XP • +{q.rewards.coins}c
                        </span>
                        {rt?.status === 'completed' ? (
                          <span className="flex items-center gap-1 text-emerald-400 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                          </span>
                        ) : rt?.status === 'ready_to_turn_in' ? (
                          <button
                            type="button"
                            onClick={() => handleTurnInQuest(q.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                          >
                            Claim Reward
                          </button>
                        ) : rt ? (
                          <button
                            type="button"
                            onClick={() => handleTrackQuest(q.id)}
                            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                              isTracked ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-200'
                            }`}
                          >
                            {isTracked ? 'Tracked' : 'Track'}
                          </button>
                        ) : (
                          <span className="text-slate-500">Speak to NPC in {q.regionId.replace('_', ' ')}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Story Decisions & 4 Endings */}
              <div className="rounded-xl bg-slate-900/90 border border-amber-500/25 p-4">
                <h3 className="text-xs font-black uppercase text-amber-300 mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Story Endings Unlocked ({ow.unlockedEndings.length}/{STORY_ENDINGS.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {STORY_ENDINGS.map((end) => {
                    const got = ow.unlockedEndings.includes(end.id);
                    return (
                      <div
                        key={end.id}
                        className={`p-2.5 rounded-lg border text-xs ${
                          got ? 'bg-amber-950/35 border-amber-400/60' : 'bg-slate-950 border-slate-800 text-slate-500'
                        }`}
                      >
                        <div className="font-black" style={{ color: got ? end.accentColor : '#64748B' }}>
                          {end.isSecret && !got ? '??? Secret Ending' : end.title}
                        </div>
                        <div className="text-[10px] mt-0.5">
                          {got ? end.subtitle : 'Defeat The Shadow King in Shadow Realm'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
