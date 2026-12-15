import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eraser,
  FolderOpen,
  Play,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2,
  UploadCloud,
  X,
} from 'lucide-react';
import { WORLDS } from '../game/constants';
import {
  compileCustomLevelToLevelDef,
  createBlankCustomLevel,
  createUndoRedo,
  EDITOR_GRID,
  loadLocalCustomLevels,
  pushUndoState,
  redoState,
  saveLocalCustomLevels,
  undoState,
  validateCustomLevel,
} from '../game/customLevels';
import type {
  CustomLevelDraft,
  CustomLevelEditorData,
  LevelDifficulty,
  PlayerAccountProfile,
} from '../game/onlineTypes';
import type { EnemyKind, Language, LevelDef, WeatherKind, WorldId } from '../game/types';
import { publishCommunityLevelToFirestore } from '../services/cloudService';
import { onlineClient } from '../services/onlineClient';

type EditorTool =
  | 'platform'
  | 'moving'
  | 'crumble'
  | 'spikes'
  | 'sawblade'
  | 'enemy'
  | 'jumppad'
  | 'coin'
  | 'gem'
  | 'key'
  | 'breakable'
  | 'spawn'
  | 'exit'
  | 'erase';

interface LevelEditorModalProps {
  language: Language;
  isOnline: boolean;
  account: PlayerAccountProfile | null;
  initialDraft?: CustomLevelDraft | null;
  onPlaytestLevel: (draft: CustomLevelDraft, compiled: LevelDef) => void;
  onPublished?: () => void;
  onClose: () => void;
}

const TOOLS: Array<{ id: EditorTool; label: string; color: string }> = [
  { id: 'platform', label: 'Platform', color: '#475569' },
  { id: 'moving', label: 'Moving', color: '#38BDF8' },
  { id: 'crumble', label: 'Crumble', color: '#A78BFA' },
  { id: 'spikes', label: 'Spikes', color: '#FB7185' },
  { id: 'sawblade', label: 'Sawblade', color: '#F97316' },
  { id: 'enemy', label: 'Enemy', color: '#EF4444' },
  { id: 'jumppad', label: 'Jump Pad', color: '#2DD4BF' },
  { id: 'coin', label: 'Coin', color: '#FACC15' },
  { id: 'gem', label: 'Gem', color: '#60A5FA' },
  { id: 'key', label: 'Key', color: '#F59E0B' },
  { id: 'breakable', label: 'Crate', color: '#D97706' },
  { id: 'spawn', label: 'Spawn', color: '#34D399' },
  { id: 'exit', label: 'Exit Gate', color: '#F4B942' },
  { id: 'erase', label: 'Erase', color: '#94A3B8' },
];

const ENEMY_CHOICES: EnemyKind[] = ['hunter', 'archer', 'demon', 'guardian', 'assassin', 'prowler'];

export const LevelEditorModal: React.FC<LevelEditorModalProps> = ({
  language,
  isOnline,
  account,
  initialDraft,
  onPlaytestLevel,
  onPublished,
  onClose,
}) => {
  const hi = language === 'hi';
  const [savedLevels, setSavedLevels] = useState<CustomLevelDraft[]>(() => loadLocalCustomLevels());
  const [draftMeta, setDraftMeta] = useState<Omit<CustomLevelDraft, 'editorData'>>(() => {
    const base = initialDraft ?? createBlankCustomLevel();
    return {
      id: base.id,
      title: base.title,
      description: base.description,
      difficulty: base.difficulty,
      playTested: base.playTested,
      updatedAt: base.updatedAt,
    };
  });
  const [history, setHistory] = useState(() =>
    createUndoRedo<CustomLevelEditorData>((initialDraft ?? createBlankCustomLevel()).editorData, 50),
  );
  const [tool, setTool] = useState<EditorTool>('platform');
  const [enemyKind, setEnemyKind] = useState<EnemyKind>('hunter');
  const [scrollX, setScrollX] = useState(0);
  const [showSavedList, setShowSavedList] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const data = history.present;
  const validation = useMemo(() => validateCustomLevel(draftMeta.title, data), [draftMeta.title, data]);

  const commitData = (next: CustomLevelEditorData) => {
    setHistory((h) => pushUndoState(h, next));
    setDraftMeta((m) => ({ ...m, playTested: false, updatedAt: new Date().toISOString() }));
  };

  // Render interactive editor canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const scale = h / data.height;
    const world = WORLDS.find((x) => x.id === data.worldId) ?? WORLDS[0];

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = world.skyTop;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-scrollX, 0);

    // Grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= data.width; x += EDITOR_GRID) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, data.height);
      ctx.stroke();
    }
    for (let y = 0; y <= data.height; y += EDITOR_GRID) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(data.width, y);
      ctx.stroke();
    }

    // Platforms
    for (const p of data.platforms) {
      ctx.fillStyle =
        p.kind === 'moving' ? '#0284C7' : p.kind === 'crumble' ? '#7C3AED' : world.tileFill;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle =
        p.kind === 'moving' ? '#38BDF8' : p.kind === 'crumble' ? '#C4B5FD' : world.tileTop;
      ctx.fillRect(p.x, p.y, p.w, 6);
      ctx.strokeStyle = '#091117';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      if (p.kind === 'moving' && p.moveDx) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(p.x + p.w / 2, p.y + p.h / 2);
        ctx.lineTo(p.x + p.w / 2 + p.moveDx, p.y + p.h / 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Jump Pads
    for (const jp of data.jumpPads) {
      ctx.fillStyle = '#2DD4BF';
      ctx.fillRect(jp.x, jp.y, 48, 14);
    }

    // Breakables
    for (const b of data.breakables) {
      ctx.fillStyle = '#B45309';
      ctx.fillRect(b.x, b.y, 36, 40);
      ctx.strokeStyle = '#FCD34D';
      ctx.strokeRect(b.x, b.y, 36, 40);
    }

    // Traps
    for (const t of data.traps) {
      if (t.kind === 'sawblade') {
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(t.x + t.w / 2, t.y + t.h / 2, 18, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FB7185';
        ctx.beginPath();
        for (let sx = t.x; sx < t.x + t.w; sx += 16) {
          ctx.moveTo(sx, t.y + t.h);
          ctx.lineTo(sx + 8, t.y);
          ctx.lineTo(sx + 16, t.y + t.h);
        }
        ctx.fill();
      }
    }

    // Collectibles
    for (const c of data.coins) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(c.x + 12, c.y + 12, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const g of data.gems) {
      ctx.fillStyle = '#60A5FA';
      ctx.beginPath();
      ctx.moveTo(g.x + 12, g.y);
      ctx.lineTo(g.x + 24, g.y + 12);
      ctx.lineTo(g.x + 12, g.y + 24);
      ctx.lineTo(g.x, g.y + 12);
      ctx.closePath();
      ctx.fill();
    }
    for (const k of data.keys) {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(k.x + 4, k.y + 8, 22, 8);
      ctx.beginPath();
      ctx.arc(k.x + 8, k.y + 12, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies
    for (const e of data.enemies) {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(e.x, e.y, 32, 38);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 10px sans-serif';
      ctx.fillText(e.kind.slice(0, 5), e.x, e.y - 4);
    }

    // Player Spawn Point
    ctx.fillStyle = '#34D399';
    ctx.fillRect(data.spawnX, data.spawnY, 28, 44);
    ctx.fillStyle = '#064E3B';
    ctx.font = '700 10px sans-serif';
    ctx.fillText('SPAWN', data.spawnX - 2, data.spawnY - 6);

    // Exit Gate
    ctx.fillStyle = '#F4B942';
    ctx.fillRect(data.exitX, data.exitY, 58, 82);
    ctx.fillStyle = '#091117';
    ctx.font = '700 11px sans-serif';
    ctx.fillText('EXIT', data.exitX + 14, data.exitY + 46);

    ctx.restore();
  }, [data, scrollX]);

  const handleCanvasInteract = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const relY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const scale = canvas.height / data.height;
    const worldX = relX / scale + scrollX;
    const worldY = relY / scale;
    const gx = Math.max(0, Math.min(data.width - EDITOR_GRID, Math.floor(worldX / EDITOR_GRID) * EDITOR_GRID));
    const gy = Math.max(0, Math.min(data.height - EDITOR_GRID, Math.floor(worldY / EDITOR_GRID) * EDITOR_GRID));
    const uid = `it_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

    if (tool === 'erase') {
      const hit = (x: number, y: number, w: number, h: number) =>
        worldX >= x - 8 && worldX <= x + w + 8 && worldY >= y - 8 && worldY <= y + h + 8;
      commitData({
        ...data,
        platforms: data.platforms.filter((p) => !hit(p.x, p.y, p.w, p.h)),
        traps: data.traps.filter((t) => !hit(t.x, t.y, t.w, t.h)),
        enemies: data.enemies.filter((en) => !hit(en.x, en.y, 36, 40)),
        jumpPads: data.jumpPads.filter((jp) => !hit(jp.x, jp.y, 52, 20)),
        coins: data.coins.filter((c) => !hit(c.x, c.y, 28, 28)),
        gems: data.gems.filter((g) => !hit(g.x, g.y, 28, 28)),
        keys: data.keys.filter((k) => !hit(k.x, k.y, 28, 28)),
        breakables: data.breakables.filter((b) => !hit(b.x, b.y, 38, 42)),
      });
      return;
    }

    if (tool === 'spawn') {
      commitData({ ...data, spawnX: gx, spawnY: gy });
    } else if (tool === 'exit') {
      commitData({ ...data, exitX: gx, exitY: Math.max(0, gy - 36) });
    } else if (tool === 'platform') {
      commitData({
        ...data,
        platforms: [...data.platforms, { id: uid, x: gx, y: gy, w: EDITOR_GRID * 3, h: EDITOR_GRID, kind: 'solid' }],
      });
    } else if (tool === 'moving') {
      commitData({
        ...data,
        platforms: [
          ...data.platforms,
          { id: uid, x: gx, y: gy, w: EDITOR_GRID * 3, h: 24, kind: 'moving', moveDx: 144, moveDy: 0, moveSpeed: 1.5 },
        ],
      });
    } else if (tool === 'crumble') {
      commitData({
        ...data,
        platforms: [...data.platforms, { id: uid, x: gx, y: gy, w: EDITOR_GRID * 2, h: 24, kind: 'crumble' }],
      });
    } else if (tool === 'spikes') {
      commitData({
        ...data,
        traps: [...data.traps, { id: uid, kind: 'spikes', x: gx, y: gy + 28, w: EDITOR_GRID * 2, h: 20 }],
      });
    } else if (tool === 'sawblade') {
      commitData({
        ...data,
        traps: [...data.traps, { id: uid, kind: 'sawblade', x: gx, y: gy, w: 38, h: 38, moveDx: 140 }],
      });
    } else if (tool === 'enemy') {
      commitData({
        ...data,
        enemies: [...data.enemies, { id: uid, kind: enemyKind, x: gx, y: gy + 6, patrolRange: 140 }],
      });
    } else if (tool === 'jumppad') {
      commitData({ ...data, jumpPads: [...data.jumpPads, { id: uid, x: gx, y: gy + 34 }] });
    } else if (tool === 'coin') {
      commitData({ ...data, coins: [...data.coins, { id: uid, x: gx + 12, y: gy + 12 }] });
    } else if (tool === 'gem') {
      commitData({ ...data, gems: [...data.gems, { id: uid, x: gx + 12, y: gy + 12 }] });
    } else if (tool === 'key') {
      commitData({ ...data, keys: [...data.keys, { id: uid, x: gx + 10, y: gy + 12 }] });
    } else if (tool === 'breakable') {
      commitData({ ...data, breakables: [...data.breakables, { id: uid, x: gx + 6, y: gy + 8 }] });
    }
  };

  const buildCurrentDraft = (): CustomLevelDraft => ({
    ...draftMeta,
    updatedAt: new Date().toISOString(),
    editorData: data,
  });

  const handleSaveLocal = () => {
    const draft = buildCurrentDraft();
    const next = [draft, ...savedLevels.filter((l) => l.id !== draft.id)];
    setSavedLevels(next);
    saveLocalCustomLevels(next);
    setStatusMsg(hi ? 'कस्टम लेवल लोकली सेव हो गया!' : 'Custom level saved locally!');
  };

  const handleLoadDraft = (draft: CustomLevelDraft) => {
    setDraftMeta({
      id: draft.id,
      title: draft.title,
      description: draft.description,
      difficulty: draft.difficulty,
      playTested: draft.playTested,
      updatedAt: draft.updatedAt,
    });
    setHistory(createUndoRedo(draft.editorData, 50));
    setShowSavedList(false);
    setStatusMsg(`Loaded "${draft.title}"`);
  };

  const handleDeleteLocal = (id: string) => {
    const next = savedLevels.filter((l) => l.id !== id);
    setSavedLevels(next);
    saveLocalCustomLevels(next);
  };

  const handleNewBlank = () => {
    const fresh = createBlankCustomLevel();
    handleLoadDraft(fresh);
  };

  const handlePlaytest = () => {
    if (!validation.valid) {
      setStatusMsg(validation.errors[0]);
      return;
    }
    const draft: CustomLevelDraft = { ...buildCurrentDraft(), playTested: true };
    // Auto-save with playTested flag so returning from playtest allows publishing
    const next = [draft, ...savedLevels.filter((l) => l.id !== draft.id)];
    setSavedLevels(next);
    saveLocalCustomLevels(next);
    setDraftMeta((m) => ({ ...m, playTested: true }));
    const compiled = compileCustomLevelToLevelDef(draft);
    onPlaytestLevel(draft, compiled);
  };

  const handlePublish = async () => {
    if (!isOnline || !account) {
      setStatusMsg('Connect online (Guest or Google Account) to publish to Community Levels.');
      return;
    }
    if (!validation.valid) {
      setStatusMsg(validation.errors[0]);
      return;
    }
    if (!draftMeta.playTested) {
      setStatusMsg('Click "Test Level" first to verify your level before publishing.');
      return;
    }
    setPublishing(true);
    setStatusMsg(null);
    try {
      const published = await onlineClient.publishCommunityLevel({
        id: draftMeta.id,
        title: draftMeta.title,
        description: draftMeta.description,
        difficulty: draftMeta.difficulty,
        playTested: true,
        editorData: data,
      });
      // Mirror to Cloud Firestore when signed into a verified Firebase account
      if (!account.isGuest && account.emailVerified) {
        try {
          await publishCommunityLevelToFirestore(published);
        } catch {
          // Server already published & validated; Firestore mirror is best-effort
        }
      }
      setStatusMsg(`Published "${published.title}" to Community Levels!`);
      onPublished?.();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Publish failed.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050B10]/92 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Custom Level Creator"
    >
      <div className="w-full max-w-6xl max-h-[95vh] bg-[#0B161F] border border-[#294354] rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-4 py-3 border-b border-[#1E3342] flex flex-wrap items-center justify-between gap-2 bg-[#081118]">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#F4B942]">
              {hi ? 'कस्टम लेवल क्रिएटर' : 'Custom Level Creator'}
            </h2>
            <input
              type="text"
              aria-label="Level Title"
              value={draftMeta.title}
              onChange={(e) => setDraftMeta((m) => ({ ...m, title: e.target.value.slice(0, 48) }))}
              placeholder="Level Title"
              className="px-2.5 py-1 rounded bg-[#10212D] border border-[#2B4657] text-xs sm:text-sm text-[#EEF3F6] w-44 sm:w-56"
            />
            <select
              aria-label="World Theme"
              value={data.worldId}
              onChange={(e) => commitData({ ...data, worldId: e.target.value as WorldId })}
              className="px-2 py-1 rounded bg-[#10212D] border border-[#2B4657] text-xs text-[#D6E3EB]"
            >
              {WORLDS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Difficulty"
              value={draftMeta.difficulty}
              onChange={(e) => setDraftMeta((m) => ({ ...m, difficulty: e.target.value as LevelDifficulty }))}
              className="px-2 py-1 rounded bg-[#10212D] border border-[#2B4657] text-xs text-[#D6E3EB]"
            >
              <option value="easy">Easy</option>
              <option value="normal">Normal</option>
              <option value="hard">Hard</option>
              <option value="extreme">Extreme</option>
            </select>
            <select
              aria-label="Weather"
              value={data.weather}
              onChange={(e) => commitData({ ...data, weather: e.target.value as WeatherKind })}
              className="px-2 py-1 rounded bg-[#10212D] border border-[#2B4657] text-xs text-[#D6E3EB]"
            >
              <option value="clear">Clear</option>
              <option value="rain">Rain</option>
              <option value="thunderstorm">Storm</option>
              <option value="fog">Fog</option>
              <option value="ash">Ash</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHistory((h) => undoState(h))}
              disabled={history.past.length === 0}
              aria-label="Undo"
              className="p-1.5 rounded bg-[#132430] hover:bg-[#1C3446] disabled:opacity-35 text-[#D6E3EB] cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setHistory((h) => redoState(h))}
              disabled={history.future.length === 0}
              aria-label="Redo"
              className="p-1.5 rounded bg-[#132430] hover:bg-[#1C3446] disabled:opacity-35 text-[#D6E3EB] cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowSavedList((v) => !v)}
              className="px-2.5 py-1.5 rounded bg-[#132430] hover:bg-[#1C3446] text-xs font-semibold text-[#D6E3EB] flex items-center gap-1 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>My Levels ({savedLevels.length})</span>
            </button>
            <button
              type="button"
              onClick={handleNewBlank}
              className="px-2.5 py-1.5 rounded bg-[#132430] hover:bg-[#1C3446] text-xs font-semibold text-[#D6E3EB] flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Level Editor"
              className="p-1.5 rounded bg-[#132430] hover:bg-[#233B4C] text-[#9FB4C2] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tool Palette */}
        <div className="px-4 py-2 border-b border-[#1E3342] bg-[#0A141D] flex flex-wrap items-center gap-1.5">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id)}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                tool === t.id
                  ? 'bg-[#1D3547] border-[#F4B942] text-white'
                  : 'bg-[#10202C] border-[#223949] text-[#A8BCC9] hover:text-white'
              }`}
            >
              {t.id === 'erase' ? (
                <Eraser className="w-3 h-3" />
              ) : (
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: t.color }} />
              )}
              <span>{t.label}</span>
            </button>
          ))}
          {tool === 'enemy' && (
            <select
              aria-label="Enemy Class"
              value={enemyKind}
              onChange={(e) => setEnemyKind(e.target.value as EnemyKind)}
              className="ml-2 px-2 py-1 rounded bg-[#1D1623] border border-[#EF4444]/60 text-xs text-[#FCA5A5]"
            >
              {ENEMY_CHOICES.map((ek) => (
                <option key={ek} value={ek}>
                  {ek}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Main Workspace */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          <div className="flex-1 flex flex-col p-3 gap-2 min-w-0 overflow-hidden">
            <div className="relative flex-1 min-h-[240px] bg-[#060E14] border border-[#233B4C] rounded-lg overflow-hidden">
              <canvas
                ref={canvasRef}
                data-testid="level-editor-canvas"
                width={960}
                height={420}
                onClick={handleCanvasInteract}
                className="w-full h-full object-contain cursor-crosshair select-none"
              />
            </div>

            {/* Horizontal Camera Scroll Slider */}
            <div className="flex items-center gap-3 text-xs text-[#9FB4C2]">
              <span>Scroll Stage ({Math.round(scrollX)}px / {data.width}px)</span>
              <input
                type="range"
                aria-label="Scroll Stage"
                min={0}
                max={Math.max(0, data.width - 960)}
                step={48}
                value={scrollX}
                onChange={(e) => setScrollX(Number(e.target.value))}
                className="flex-1 accent-[#F4B942]"
              />
            </div>

            {/* Description + Validation Status */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <input
                type="text"
                aria-label="Level Description"
                value={draftMeta.description}
                onChange={(e) =>
                  setDraftMeta((m) => ({ ...m, description: e.target.value.slice(0, 220) }))
                }
                placeholder="Short description for community players..."
                className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded bg-[#10212D] border border-[#2B4657] text-[#D6E3EB]"
              />
              <div className="flex items-center gap-2">
                {validation.valid ? (
                  <span className="text-[#34D399] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {draftMeta.playTested ? 'Validated & Playtested' : 'Structure Valid (Playtest to Publish)'}
                  </span>
                ) : (
                  <span className="text-[#FCA5A5] font-semibold">{validation.errors[0]}</span>
                )}
              </div>
            </div>
            {statusMsg && (
              <div className="text-xs px-3 py-1.5 rounded bg-[#112432] border border-[#2C4B60] text-[#FDE68A]">
                {statusMsg}
              </div>
            )}
          </div>

          {/* Saved Custom Levels Drawer */}
          {showSavedList && (
            <div className="w-full lg:w-72 border-t lg:border-t-0 lg:border-l border-[#1E3342] bg-[#081118] p-3 overflow-y-auto">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#9FB4C2] mb-2">
                Saved Local Custom Levels
              </h3>
              {savedLevels.length === 0 ? (
                <p className="text-xs text-[#7D93A2]">No saved levels yet. Click Save to store your creation.</p>
              ) : (
                <div className="space-y-2">
                  {savedLevels.map((lvl) => (
                    <div
                      key={lvl.id}
                      className="p-2.5 rounded-lg bg-[#0F1E29] border border-[#223949] flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadDraft(lvl)}
                        className="text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <div className="text-xs font-bold text-[#EEF3F6] truncate">{lvl.title}</div>
                        <div className="text-[11px] text-[#8FA5B5]">
                          {lvl.editorData.worldId} · {lvl.difficulty} {lvl.playTested ? '· Tested' : ''}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLocal(lvl.id)}
                        aria-label={`Delete ${lvl.title}`}
                        className="p-1 text-[#9FB4C2] hover:text-[#FB7185] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-[#1E3342] bg-[#081118] flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#8DA4B4]">
            Click grid to place · Undo ({history.past.length}) / Redo ({history.future.length}) · Platforms:{' '}
            {data.platforms.length} · Traps: {data.traps.length} · Enemies: {data.enemies.length}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveLocal}
              className="px-3.5 py-2 rounded-lg bg-[#142735] hover:bg-[#1E384B] border border-[#2E4C60] text-xs font-bold text-[#EEF3F6] flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-[#93C5FD]" />
              <span>Save Local</span>
            </button>
            <button
              type="button"
              onClick={handlePlaytest}
              disabled={!validation.valid}
              className="px-4 py-2 rounded-lg bg-[#2DD4BF] hover:bg-[#5EEAD4] disabled:opacity-40 text-[#071318] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Test Level</span>
            </button>
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing || !validation.valid || !draftMeta.playTested || !isOnline}
              className="px-4 py-2 rounded-lg bg-[#F4B942] hover:bg-[#FACC5A] disabled:opacity-40 text-[#091117] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>{publishing ? 'Publishing...' : 'Publish to Community'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
