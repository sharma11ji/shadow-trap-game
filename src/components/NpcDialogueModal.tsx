import React, { useState } from 'react';
import { Coins, MessageSquare, ShoppingBag, Sparkles, X } from 'lucide-react';
import { OPEN_WORLD_QUESTS } from '../game/openWorldData';
import {
  applyDialogueChoice,
  buyShopItem,
  createDefaultOpenWorldSave,
  getReputationTier,
  ITEM_BY_ID,
  sellShopItem,
} from '../game/openWorldSystems';
import type { DialogueChoiceDef, NpcDef } from '../game/openWorldTypes';
import type { SaveData } from '../game/types';

interface NpcDialogueModalProps {
  npc: NpcDef;
  save: SaveData;
  isNight: boolean;
  onSaveChanged: (nextSave: SaveData) => void;
  onOpenForge: () => void;
  onClose: () => void;
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  npc,
  save,
  isNight,
  onSaveChanged,
  onOpenForge,
  onClose,
}) => {
  const isHi = save.language === 'hi';
  const ow = save.openWorld ?? createDefaultOpenWorldSave();
  const [replyText, setReplyText] = useState<string>(
    isHi ? npc.hindiGreeting : isNight ? npc.greetingNight : npc.greetingDay,
  );
  const [showShop, setShowShop] = useState(false);

  const rep = ow.npcReputation[npc.id] ?? 0;
  const repTier = getReputationTier(rep);

  const visibleChoices = npc.choices.filter((c) => {
    if (c.requireNight && !isNight) return false;
    if (c.requireQuestActive) {
      const rt = ow.quests[c.requireQuestActive];
      if (!rt || rt.status !== 'ready_to_turn_in') return false;
    }
    if (c.acceptQuestId && ow.quests[c.acceptQuestId]) {
      return false; // Already accepted or completed
    }
    return true;
  });

  const handleChoice = (choice: DialogueChoiceDef) => {
    if (choice.openForge) {
      onClose();
      onOpenForge();
      return;
    }
    if (choice.openShop) {
      setShowShop(true);
      setReplyText(isHi ? choice.hindiResponse : choice.response);
      return;
    }
    const res = applyDialogueChoice(save, npc.id, choice, OPEN_WORLD_QUESTS, isNight);
    onSaveChanged(res.nextSave);
    setReplyText(`${isHi ? choice.hindiResponse : choice.response} ${res.message !== choice.response ? `(${res.message})` : ''}`);
  };

  const handleBuy = (itemId: string) => {
    const res = buyShopItem(save, itemId);
    if (res.success) {
      onSaveChanged(res.nextSave);
      setReplyText(`Purchased ${ITEM_BY_ID[itemId]?.name}!`);
    } else if (res.reason) {
      setReplyText(res.reason);
    }
  };

  const handleSell = (itemId: string) => {
    const res = sellShopItem(save, itemId);
    if (res.success) {
      onSaveChanged(res.nextSave);
      setReplyText(`Sold ${ITEM_BY_ID[itemId]?.name} for +${ITEM_BY_ID[itemId]?.sellCoins} Coins!`);
    }
  };

  const sellableItems = Object.entries(ow.inventory)
    .filter(([id, qty]) => qty > 0 && (ITEM_BY_ID[id]?.sellCoins ?? 0) > 0)
    .map(([id, qty]) => ({ def: ITEM_BY_ID[id], qty }));

  return (
    <div
      data-testid="npc-dialogue-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-6"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0B101D] border border-amber-500/40 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F172A] border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center border-2"
              style={{ backgroundColor: npc.cloakColor, borderColor: npc.accentColor }}
            >
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white">
                  {isHi ? npc.hindiName : npc.name}
                </h3>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                  {npc.role.replace('_', ' ')}
                </span>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-2">
                <span>{npc.title}</span>
                <span>•</span>
                <span style={{ color: repTier.color }}>
                  Reputation: {rep} ({repTier.label})
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Dialogue"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Speech Box */}
        <div className="p-5 space-y-4 max-h-[72vh] overflow-y-auto">
          <div className="rounded-xl bg-slate-900/90 border border-slate-700/80 p-4 text-sm text-slate-100 leading-relaxed">
            “{replyText}”
          </div>

          {!showShop ? (
            <div className="space-y-2">
              {visibleChoices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  data-testid={`npc-choice-${choice.id}`}
                  onClick={() => handleChoice(choice)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold transition flex items-center justify-between gap-2 cursor-pointer ${
                    choice.storyDecision
                      ? 'bg-amber-950/60 hover:bg-amber-900/70 border-amber-400/60 text-amber-100'
                      : choice.completeQuestId
                        ? 'bg-emerald-950/70 hover:bg-emerald-900/70 border-emerald-400/60 text-emerald-100'
                        : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-100'
                  }`}
                >
                  <span>{isHi ? choice.hindiText : choice.text}</span>
                  {choice.storyDecision && <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />}
                </button>
              ))}
              <button
                type="button"
                onClick={onClose}
                className="w-full text-center px-4 py-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-slate-400 text-xs font-bold cursor-pointer"
              >
                {isHi ? 'विदा लें' : 'Farewell'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-amber-300 flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4" /> Merchant Wares
                </span>
                <span className="text-xs font-bold text-amber-200 flex items-center gap-1">
                  <Coins className="w-4 h-4 text-amber-400" /> {save.totalCoins} Coins
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(npc.shopItemIds ?? []).map((id) => {
                  const item = ITEM_BY_ID[id];
                  if (!item || !item.buyCoins) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-2.5"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{item.name}</div>
                        <div className="text-[10px] text-slate-400">{item.description}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBuy(id)}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-xs shrink-0 cursor-pointer"
                      >
                        {item.buyCoins}c
                      </button>
                    </div>
                  );
                })}
              </div>

              {sellableItems.length > 0 && (
                <div>
                  <div className="text-xs font-black uppercase text-slate-400 mb-2">Sell From Bag</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {sellableItems.slice(0, 6).map(({ def, qty }) => (
                      <div
                        key={def.id}
                        className="flex items-center justify-between bg-slate-900/70 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs"
                      >
                        <span className="text-slate-200">
                          {def.name} <span className="text-slate-400">×{qty}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSell(def.id)}
                          className="px-2 py-1 rounded bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold text-[11px] cursor-pointer"
                        >
                          +{def.sellCoins}c
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowShop(false)}
                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Back to Dialogue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
