import React, { useState } from 'react';
import { CheckCircle2, Compass, Lock, MapPin, Skull, Sparkles, X } from 'lucide-react';
import {
  OPEN_WORLD_QUESTS,
  OPEN_WORLD_ZONES,
  REGIONS,
  SHRINE_REGISTRY,
} from '../game/openWorldData';
import { OPEN_WORLD_DUNGEONS } from '../game/openWorldDungeons';
import { canFastTravelTo, createDefaultOpenWorldSave } from '../game/openWorldSystems';
import type { RegionId } from '../game/openWorldTypes';
import type { SaveData } from '../game/types';

interface WorldMapModalProps {
  save: SaveData;
  currentZoneId: string;
  onFastTravel: (shrineId: string) => { success: boolean; reason?: string };
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  save,
  currentZoneId,
  onFastTravel,
  onClose,
}) => {
  const isHi = save.language === 'hi';
  const ow = save.openWorld ?? createDefaultOpenWorldSave();
  const [selectedRegion, setSelectedRegion] = useState<RegionId>(ow.currentRegionId);
  const [feedback, setFeedback] = useState<string | null>(null);

  const region = REGIONS.find((r) => r.id === selectedRegion) ?? REGIONS[0];
  const isRegionUnlocked = ow.unlockedRegions.includes(region.id);
  const regionZones = OPEN_WORLD_ZONES.filter((z) => z.regionId === region.id);
  const regionShrines = SHRINE_REGISTRY.filter((s) => s.regionId === region.id);
  const regionDungeons = OPEN_WORLD_DUNGEONS.filter((d) => d.regionId === region.id);

  const activeQuestsInRegion = OPEN_WORLD_QUESTS.filter(
    (q) =>
      q.regionId === region.id &&
      (ow.quests[q.id]?.status === 'active' || ow.quests[q.id]?.status === 'ready_to_turn_in'),
  );

  const handleTravel = (shrineId: string) => {
    const res = onFastTravel(shrineId);
    if (res.success) {
      onClose();
    } else {
      setFeedback(res.reason ?? 'Cannot fast travel here yet');
    }
  };

  return (
    <div
      data-testid="world-map-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
    >
      <div className="w-full max-w-5xl max-h-[92vh] overflow-hidden rounded-2xl bg-[#0B101D] border border-amber-500/35 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#0F172A]">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-black text-amber-200 tracking-wide">
                {isHi ? 'खोए हुए शैडो किंगडम का नक्शा' : 'World Map — The Lost Shadow Kingdom'}
              </h2>
              <p className="text-xs text-slate-400">
                {ow.discoveredZones.length}/15 Zones Discovered • {ow.clearedDungeons.length}/10 Dungeons Cleared • {ow.discoveredShrines.length}/10 Fast Travel Shrines
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close World Map"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto">
          {/* Interactive SVG Map */}
          <div className="lg:col-span-7 p-4 bg-[#070B14] border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between">
            <div className="relative w-full aspect-[16/10] rounded-xl bg-gradient-to-br from-[#0F172A] via-[#0B1325] to-[#1A0D26] border border-slate-700/70 overflow-hidden">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* Connecting trade roads between regions */}
                <path
                  d="M 10 72 L 16 60 L 24 54 L 32 46 L 38 38 L 44 46 L 46 74 L 54 78 L 60 68 L 64 38 L 70 28 L 76 36 L 82 56 L 88 48 L 94 56"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="0.9"
                  strokeDasharray="2 1.5"
                />

                {/* Region Halos */}
                {REGIONS.map((reg) => {
                  const unlocked = ow.unlockedRegions.includes(reg.id);
                  const selected = reg.id === selectedRegion;
                  return (
                    <g
                      key={reg.id}
                      onClick={() => setSelectedRegion(reg.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={reg.mapCenter.x}
                        cy={reg.mapCenter.y}
                        r={selected ? 11.5 : 9.5}
                        fill={unlocked ? reg.accentColor : '#1E293B'}
                        fillOpacity={unlocked ? (selected ? 0.24 : 0.14) : 0.35}
                        stroke={selected ? '#FDE047' : unlocked ? reg.accentColor : '#475569'}
                        strokeWidth={selected ? 0.9 : 0.5}
                      />
                      <rect
                        x={reg.mapCenter.x - 13.5}
                        y={reg.mapCenter.y + 12.2}
                        width="27"
                        height="5.2"
                        rx="1.6"
                        fill="#090D16"
                        fillOpacity="0.88"
                      />
                      <text
                        x={reg.mapCenter.x}
                        y={reg.mapCenter.y + 15.8}
                        textAnchor="middle"
                        fontSize="2.7"
                        fontWeight="bold"
                        fill={unlocked ? '#F8FAFC' : '#94A3B8'}
                      >
                        {reg.name}
                      </text>
                    </g>
                  );
                })}

                {/* Zones (Fog-of-war vs Discovered) */}
                {OPEN_WORLD_ZONES.map((z) => {
                  const discovered = ow.discoveredZones.includes(z.id);
                  const isCurrent = z.id === currentZoneId;
                  return (
                    <g
                      key={z.id}
                      onClick={() => setSelectedRegion(z.regionId)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={z.mapPos.x}
                        cy={z.mapPos.y}
                        r={isCurrent ? 2.5 : 1.7}
                        fill={isCurrent ? '#FDE047' : discovered ? '#34D399' : '#334155'}
                        stroke="#090D16"
                        strokeWidth="0.5"
                      />
                    </g>
                  );
                })}

                {/* Dungeon Diamonds */}
                {OPEN_WORLD_DUNGEONS.map((d) => {
                  const cleared = ow.clearedDungeons.includes(d.id);
                  return (
                    <rect
                      key={d.id}
                      x={d.mapPos.x - 1.3}
                      y={d.mapPos.y - 1.3}
                      width="2.6"
                      height="2.6"
                      transform={`rotate(45 ${d.mapPos.x} ${d.mapPos.y})`}
                      fill={cleared ? '#34D399' : '#C084FC'}
                      stroke="#090D16"
                      strokeWidth="0.4"
                      onClick={() => setSelectedRegion(d.regionId)}
                      className="cursor-pointer"
                    />
                  );
                })}
              </svg>

              {/* Map Legend */}
              <div className="absolute bottom-2 left-2 flex flex-wrap gap-2 bg-[#090D16]/90 border border-slate-700 rounded-lg px-2.5 py-1 text-[10px] text-slate-300">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-300" /> You
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" /> Explored
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-600" /> Fog
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rotate-45 bg-violet-400" /> Dungeon
                </span>
              </div>
            </div>

            {/* Region Selector Strip */}
            <div className="grid grid-cols-5 gap-1.5 mt-3">
              {REGIONS.map((r) => {
                const unlocked = ow.unlockedRegions.includes(r.id);
                const shortLabel =
                  r.id === 'abandoned_kingdom'
                    ? 'Kingdom'
                    : r.id === 'underground_empire'
                      ? 'Underground'
                      : r.id === 'haunted_mountains'
                        ? 'Mountains'
                        : r.name;
                return (
                  <button
                    key={r.id}
                    type="button"
                    title={r.name}
                    onClick={() => setSelectedRegion(r.id)}
                    className={`px-1.5 py-2 rounded-lg text-[11px] font-bold border text-center cursor-pointer ${
                      selectedRegion === r.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : unlocked
                          ? 'bg-slate-900 border-slate-700 text-slate-200 hover:border-slate-500'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                    }`}
                  >
                    {!unlocked && <Lock className="w-3 h-3 mx-auto mb-0.5" />}
                    <div className="leading-tight">{shortLabel}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Inspector: Fast Travel Shrines, Dungeons, Quests & Exploration */}
          <div className="lg:col-span-5 p-4 space-y-4 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-white">
                  {isHi ? region.hindiName : region.name}
                </h3>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                    isRegionUnlocked ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'
                  }`}
                >
                  {isRegionUnlocked ? `Lv.${region.recommendedLevel}+` : 'Locked'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{region.description}</p>
              {!isRegionUnlocked && (
                <div className="mt-2 text-xs font-bold text-amber-300 bg-amber-950/50 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                  Unlock: {region.unlockRequirementLabel}
                </div>
              )}
            </div>

            {feedback && (
              <div className="text-xs font-bold text-rose-300 bg-rose-950/70 border border-rose-500/40 rounded-lg px-3 py-2">
                {feedback}
              </div>
            )}

            {/* Fast Travel Shrines */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-sky-300 mb-2 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Fast Travel Shrines
              </h4>
              <div className="space-y-2">
                {regionShrines.map((s) => {
                  const check = canFastTravelTo(ow, s.regionId, s.shrineId);
                  return (
                    <div
                      key={s.shrineId}
                      className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-100">{s.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {check.allowed ? 'Discovered — Ready' : check.reason}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!check.allowed}
                        onClick={() => handleTravel(s.shrineId)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                          check.allowed
                            ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Fast Travel
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Region Dungeons */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-violet-300 mb-2 flex items-center gap-1.5">
                <Skull className="w-3.5 h-3.5" /> Region Dungeons ({regionDungeons.length})
              </h4>
              <div className="space-y-1.5">
                {regionDungeons.map((d) => {
                  const cleared = ow.clearedDungeons.includes(d.id);
                  return (
                    <div
                      key={d.id}
                      className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-lg px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-100">{d.name}</div>
                        <div className="text-[10px] text-slate-400">
                          Mini-Boss: {d.miniBossName} • Boss: {d.finalBossName}
                        </div>
                      </div>
                      {cleared ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <span className="text-[10px] font-bold text-violet-300">Lv.{d.recommendedLevel}+</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Zones & Active Quest Markers */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-300 mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Connected Zones & Quests
              </h4>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {regionZones.map((z) => {
                  const disc = ow.discoveredZones.includes(z.id);
                  return (
                    <span
                      key={z.id}
                      className={`text-[11px] px-2 py-0.5 rounded border ${
                        z.id === currentZoneId
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                          : disc
                            ? 'bg-emerald-950/60 border-emerald-500/30 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                      }`}
                    >
                      {disc ? z.name : 'Unexplored Zone'}
                    </span>
                  );
                })}
              </div>
              {activeQuestsInRegion.length > 0 && (
                <div className="space-y-1">
                  {activeQuestsInRegion.map((q) => (
                    <div key={q.id} className="text-[11px] text-amber-200 bg-amber-950/40 border border-amber-500/25 rounded px-2.5 py-1">
                      ★ {q.title}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
