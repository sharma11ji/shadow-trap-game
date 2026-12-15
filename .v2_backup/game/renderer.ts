import { SKIN_BY_ID, WORLD_BY_ID, WORLDS } from './constants';
import type { SimulationState, SkinId, WorldTheme } from './types';

interface BgCacheEntry {
  img: HTMLImageElement;
  loaded: boolean;
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

export class GameRenderer {
  private bgCache = new Map<string, BgCacheEntry>();
  private bakedBgCanvas: HTMLCanvasElement | null = null;
  private bakedBgKey = '';
  private motes: AmbientMote[];

  constructor() {
    this.motes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 197) % 1600,
      y: (i * 113) % 820,
      r: 1.6 + (i % 3) * 1.0,
      speed: 12 + (i % 5) * 5,
      phase: i * 0.9,
    }));

    if (typeof Image !== 'undefined') {
      for (const w of WORLDS) {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        const entry: BgCacheEntry = { img, loaded: false };
        img.onload = () => {
          entry.loaded = true;
          // Invalidate baked bg so the loaded artwork immediately composites
          this.bakedBgKey = '';
        };
        img.src = w.bgImage;
        this.bgCache.set(w.id, entry);
      }
    }
  }

  private ensureBakedBackground(world: WorldTheme, width: number, height: number): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const cached = this.bgCache.get(world.id);
    const loadedFlag = cached?.loaded ? '1' : '0';
    const key = `${world.id}|${width}|${height}|${loadedFlag}`;
    if (this.bakedBgCanvas && this.bakedBgKey === key) {
      return this.bakedBgCanvas;
    }

    const bakedW = Math.max(width + 240, Math.round(height * 1.9));
    const bakedH = Math.max(240, height);
    const canvas = this.bakedBgCanvas ?? document.createElement('canvas');
    canvas.width = bakedW;
    canvas.height = bakedH;
    const bctx = canvas.getContext('2d');
    if (!bctx) return null;

    // Sky gradient base
    const grad = bctx.createLinearGradient(0, 0, 0, bakedH);
    grad.addColorStop(0, world.skyTop);
    grad.addColorStop(1, world.skyBottom);
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, bakedW, bakedH);

    // Pre-scale generated painterly HD world artwork ONCE into baked buffer
    if (cached && cached.loaded && cached.img.naturalWidth > 0) {
      const img = cached.img;
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const drawH = bakedH;
      const drawW = Math.max(bakedW, Math.round(drawH * imgAspect));
      bctx.save();
      bctx.globalAlpha = 0.74;
      bctx.drawImage(img, 0, 0, drawW, drawH);
      bctx.restore();
    }

    // Bake subtle atmospheric veil so foreground silhouettes pop cleanly
    bctx.fillStyle = world.fogColor;
    bctx.fillRect(0, 0, bakedW, bakedH);

    this.bakedBgCanvas = canvas;
    this.bakedBgKey = key;
    return canvas;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    sim: SimulationState,
    width: number,
    height: number,
    skinId: SkinId,
  ): void {
    const world = WORLD_BY_ID[sim.level.worldId];
    const skin = SKIN_BY_ID[skinId];
    const t = sim.elapsedTime;

    ctx.save();

    // 1. Pre-baked Painterly World Background (Fast 1:1 blit parallax)
    this.drawBackground(ctx, world, sim.cameraX, width, height, t);

    // 2. Camera transform + trauma screen shake
    const shakeMag = sim.trauma * sim.trauma * 13;
    const shakeX = shakeMag > 0.1 ? (Math.sin(t * 97) * 0.7 + Math.cos(t * 53) * 0.3) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.cos(t * 89) * 0.7 + Math.sin(t * 61) * 0.3) * shakeMag : 0;

    const scale = Math.max(0.72, Math.min(1.22, height / 720));
    const viewW = width / scale;
    const viewH = height / scale;

    ctx.scale(scale, scale);

    const camX = Math.max(0, Math.min(Math.max(0, sim.level.width - viewW), sim.cameraX)) + shakeX;
    const camY = Math.max(-40, Math.min(Math.max(0, sim.level.height - viewH), sim.cameraY)) + shakeY;

    ctx.translate(-camX, -camY);

    // 3. Diegetic Signpost on early levels near spawn
    if (sim.level.number <= 2) {
      this.drawSignpost(ctx, sim.level.spawnX + 128, 624);
    }

    // 4. Exit Gate (behind player)
    this.drawExitGate(ctx, sim, world, t);

    // 5. Checkpoints
    this.drawCheckpoints(ctx, sim, t);

    // 6. Foreground Platforms (Cel-shaded 2D HD Cartoon Stone/Moss/Crumble)
    this.drawPlatforms(ctx, sim, world, camX, viewW, t);

    // 7. Hidden Secret Walls & Interactive Spring Jump Pads
    this.drawHiddenWalls(ctx, sim, world, t);
    this.drawJumpPads(ctx, sim, t);

    // 8. Traps (Spikes, Timed Spikes, Swinging Pendulums)
    this.drawTraps(ctx, sim, t);

    // 9. Collectibles (Coins, Shadow Gems & Golden Keys)
    this.drawCollectibles(ctx, sim, t);

    // 10. Shadow Trail Wisps, Blight Puddles & Shadow Copy
    this.drawPuddles(ctx, sim, t);
    this.drawShadowSystem(ctx, sim, t);

    // 11. Shadow Monsters, World Boss & Projectiles
    this.drawEnemies(ctx, sim, t);
    this.drawBoss(ctx, sim, t);
    this.drawProjectiles(ctx, sim, t);

    // 12. Dash Afterimages & Player Hero (with slide, shield, invisibility, lantern glow)
    this.drawDashGhosts(ctx, sim);
    this.drawPlayer(ctx, sim, skin, t);

    // 13. Animated Water / Abyss Liquid Surface & Foreground Effects
    this.drawWaterSurface(ctx, sim, world, camX, viewW, t);
    this.drawShockwaves(ctx, sim);
    this.drawParticles(ctx, sim);
    this.drawFloatingTexts(ctx, sim);

    ctx.restore();

    // 14. Screen-space Time Slow subtle cyan-indigo atmospheric rim
    if (sim.player.timeSlowTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.42)';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, width - 10, height - 10);
      ctx.fillStyle = 'rgba(13, 38, 56, 0.14)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  private drawBackground(
    ctx: CanvasRenderingContext2D,
    world: WorldTheme,
    cameraX: number,
    width: number,
    height: number,
    t: number,
  ): void {
    const baked = this.ensureBakedBackground(world, width, height);
    if (baked) {
      const span = Math.max(1, baked.width - width);
      const sx = Math.floor((cameraX * 0.14) % span);
      ctx.drawImage(baked, sx, 0, width, height, 0, 0, width, height);
    } else {
      ctx.fillStyle = world.skyTop;
      ctx.fillRect(0, 0, width, height);
    }

    // Atmospheric Volumetric Light Shafts (fast angled translucent polygons)
    ctx.save();
    ctx.fillStyle = world.lightShaftColor;
    for (let i = 0; i < 4; i++) {
      const baseX = ((i * 390 - cameraX * 0.18) % (width + 420) + (width + 420)) % (width + 420) - 180;
      const sway = Math.sin(t * 0.6 + i * 1.7) * 16;
      ctx.beginPath();
      ctx.moveTo(baseX + sway, 0);
      ctx.lineTo(baseX + 86 + sway, 0);
      ctx.lineTo(baseX - 95 + sway, height);
      ctx.lineTo(baseX - 185 + sway, height);
      ctx.closePath();
      ctx.fill();
    }

    // Drifting parallax ground fog wisps
    ctx.fillStyle = world.fogColor;
    for (let i = 0; i < 3; i++) {
      const fx =
        ((i * 520 - cameraX * 0.24 - t * (16 + i * 7)) % (width + 520) + (width + 520)) %
          (width + 520) -
        260;
      const fy = height * (0.72 + i * 0.08) + Math.sin(t * 0.8 + i) * 10;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.ellipse(fx + 180, fy, 230, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating ambient fireflies / cavern spores / castle dust
    ctx.fillStyle = world.particleColor;
    for (const m of this.motes) {
      const mx = ((m.x - cameraX * 0.32 + t * m.speed * 0.35) % (width + 60) + width + 60) % (width + 60) - 30;
      const my = (m.y + Math.sin(t * 1.3 + m.phase) * 24) % height;
      ctx.globalAlpha = Math.max(0.1, 0.25 + 0.3 * Math.sin(t * 2.1 + m.phase));
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSignpost(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
    ctx.save();
    ctx.fillStyle = '#4A3628';
    ctx.strokeStyle = '#080D12';
    ctx.lineWidth = 2.2;
    ctx.fillRect(x - 4, groundY - 46, 8, 46);
    ctx.strokeRect(x - 4, groundY - 46, 8, 46);

    // Arrowhead wooden sign pointing right toward key & exit
    ctx.fillStyle = '#6B4E37';
    ctx.beginPath();
    ctx.moveTo(x - 16, groundY - 42);
    ctx.lineTo(x + 14, groundY - 42);
    ctx.lineTo(x + 24, groundY - 33);
    ctx.lineTo(x + 14, groundY - 24);
    ctx.lineTo(x - 16, groundY - 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small lantern gold chevron painted on wood
    ctx.strokeStyle = '#F4B942';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 4, groundY - 37);
    ctx.lineTo(x + 6, groundY - 33);
    ctx.lineTo(x - 4, groundY - 29);
    ctx.stroke();
    ctx.restore();
  }

  private drawPlatforms(
    ctx: CanvasRenderingContext2D,
    sim: SimulationState,
    world: WorldTheme,
    camX: number,
    viewW: number,
    t: number,
  ): void {
    for (const plat of sim.platforms) {
      if (plat.kind === 'crumble' && plat.crumbleState === 'fallen') continue;
      if (plat.x + plat.w < camX - 80 || plat.x > camX + viewW + 80) continue;

      let ox = 0;
      let oy = 0;
      if (plat.kind === 'crumble' && plat.crumbleState === 'shaking') {
        ox = Math.sin(t * 55) * 3.5;
        oy = Math.cos(t * 48) * 2;
      }

      const x = plat.x + ox;
      const y = plat.y + oy;
      const w = plat.w;
      const h = plat.h;

      ctx.save();

      // Cel-shaded stone body (zero per-frame gradient allocation!)
      ctx.fillStyle =
        plat.kind === 'crumble' ? '#3B2840' : plat.kind === 'moving' ? '#253549' : world.tileFill;
      this.roundRect(ctx, x, y, w, h, 6);
      ctx.fill();

      // Lower depth shadow band
      if (h > 36) {
        ctx.fillStyle = world.tileDark;
        ctx.fillRect(x + 2, y + 36, w - 4, h - 38);
      }

      // Clean carved stone block seams (capped depth for speed)
      ctx.strokeStyle = 'rgba(0,0,0,0.26)';
      ctx.lineWidth = 1.5;
      const maxSeamY = y + Math.min(h, 130);
      ctx.beginPath();
      for (let by = y + 24; by < maxSeamY; by += 28) {
        ctx.moveTo(x + 3, by);
        ctx.lineTo(x + w - 3, by);
      }
      ctx.stroke();

      // Top rim cap (moss / stone / crimson trim / moving bronze)
      const capH = Math.min(12, h * 0.45);
      ctx.fillStyle =
        plat.kind === 'crumble' ? '#9F1239' : plat.kind === 'moving' ? '#B45309' : world.tileTop;
      this.roundRect(ctx, x + 1, y + 1, w - 2, capH, 5);
      ctx.fill();

      // Cel-shaded top specular highlight
      ctx.fillStyle =
        plat.kind === 'crumble'
          ? '#FB7185'
          : plat.kind === 'moving'
            ? '#FDE68A'
            : world.tileTopHighlight;
      ctx.fillRect(x + 6, y + 2, Math.max(0, w - 12), 3);

      // Moving platform thruster runes & rivets
      if (plat.kind === 'moving') {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(x + 12, y + h * 0.65, 3.2, 0, Math.PI * 2);
        ctx.arc(x + w - 12, y + h * 0.65, 3.2, 0, Math.PI * 2);
        ctx.fill();

        const glowW = 14 + Math.sin(t * 9) * 3;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.fillRect(x + w * 0.5 - glowW, y + h, glowW * 2, 5);
      }

      // Cracks on crumbling shadow bridges
      if (plat.kind === 'crumble') {
        ctx.strokeStyle = plat.crumbleState === 'shaking' ? '#FDA4AF' : '#1A0F20';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.3, y + 4);
        ctx.lineTo(x + w * 0.35, y + h * 0.55);
        ctx.lineTo(x + w * 0.28, y + h - 3);
        ctx.moveTo(x + w * 0.68, y + 4);
        ctx.lineTo(x + w * 0.62, y + h * 0.6);
        ctx.lineTo(x + w * 0.72, y + h - 3);
        ctx.stroke();
      }

      // Wall-climb grip notches on tall climbable walls
      if (h >= 120 && w <= 72) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let ny = y + 24; ny < y + h - 20; ny += 28) {
          ctx.fillRect(x + 2, ny, 5, 10);
          ctx.fillRect(x + w - 7, ny + 8, 5, 10);
        }
      }

      // Crisp 2D cartoon ink outline
      ctx.strokeStyle = world.inkOutline;
      ctx.lineWidth = 2.6;
      this.roundRect(ctx, x, y, w, h, 6);
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawHiddenWalls(
    ctx: CanvasRenderingContext2D,
    sim: SimulationState,
    world: WorldTheme,
    t: number,
  ): void {
    for (const hw of sim.hiddenWalls) {
      ctx.save();
      ctx.globalAlpha = hw.alpha;
      ctx.fillStyle = world.tileFill;
      this.roundRect(ctx, hw.x, hw.y, hw.w, hw.h, 5);
      ctx.fill();

      // Subtle glowing crack cue so keen players discover hidden paths
      const shimmer = 0.35 + 0.35 * Math.sin(t * 3.2);
      ctx.strokeStyle = hw.revealed
        ? 'rgba(253, 224, 71, 0.55)'
        : `rgba(253, 224, 71, ${shimmer.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hw.x + hw.w * 0.35, hw.y + 8);
      ctx.lineTo(hw.x + hw.w * 0.58, hw.y + hw.h * 0.42);
      ctx.lineTo(hw.x + hw.w * 0.42, hw.y + hw.h * 0.74);
      ctx.lineTo(hw.x + hw.w * 0.62, hw.y + hw.h - 8);
      ctx.stroke();

      ctx.strokeStyle = world.inkOutline;
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, hw.x, hw.y, hw.w, hw.h, 5);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawJumpPads(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    for (const jp of sim.jumpPads) {
      const bounce = jp.bounceTimer > 0 ? Math.sin((jp.bounceTimer / 0.36) * Math.PI) * 9 : 0;
      const cx = jp.x + jp.w * 0.5;
      const baseY = jp.y + 14;
      ctx.save();

      // Glowing aura
      ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 6 - bounce * 0.5, jp.w * 0.58, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stone socket base
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#070B10';
      ctx.lineWidth = 2.2;
      this.roundRect(ctx, jp.x + 2, baseY - 7, jp.w - 4, 8, 3);
      ctx.fill();
      ctx.stroke();

      // Springing emerald runestone cap
      ctx.fillStyle = bounce > 0 ? '#6EE7B7' : '#10B981';
      this.roundRect(ctx, jp.x + 5, baseY - 14 - bounce, jp.w - 10, 8, 4);
      ctx.fill();
      ctx.stroke();

      // Rising chevron signifier
      const chevY = baseY - 22 - bounce - Math.abs(Math.sin(t * 5)) * 4;
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 7, chevY + 4);
      ctx.lineTo(cx, chevY - 2);
      ctx.lineTo(cx + 7, chevY + 4);
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawWaterSurface(
    ctx: CanvasRenderingContext2D,
    sim: SimulationState,
    world: WorldTheme,
    camX: number,
    viewW: number,
    t: number,
  ): void {
    const waterY = sim.level.height - 46;
    const startX = Math.max(0, Math.floor(camX / 48) * 48 - 48);
    const endX = Math.min(sim.level.width + 48, camX + viewW + 96);

    ctx.save();
    ctx.fillStyle = world.waterColor;
    ctx.beginPath();
    ctx.moveTo(startX, sim.level.height + 60);
    for (let x = startX; x <= endX; x += 32) {
      const wave = Math.sin(x * 0.025 + t * 2.8) * 4 + Math.cos(x * 0.05 - t * 1.9) * 2.2;
      ctx.lineTo(x, waterY + wave);
    }
    ctx.lineTo(endX, sim.level.height + 60);
    ctx.closePath();
    ctx.fill();

    // Specular shimmering ripple highlight crest
    ctx.strokeStyle = world.waterHighlight;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += 32) {
      const wave = Math.sin(x * 0.025 + t * 2.8) * 4 + Math.cos(x * 0.05 - t * 1.9) * 2.2;
      if (x === startX) ctx.moveTo(x, waterY + wave);
      else ctx.lineTo(x, waterY + wave);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawDashGhosts(ctx: CanvasRenderingContext2D, sim: SimulationState): void {
    for (const g of sim.dashGhosts) {
      if (!g.active) continue;
      const alpha = (g.life / g.maxLife) * 0.48;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(g.x + 14, g.y + 42);
      ctx.scale(g.facing, 1);
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.moveTo(-12, -8);
      ctx.lineTo(-9, -30);
      ctx.quadraticCurveTo(0, -44, 10, -28);
      ctx.lineTo(12, -8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawTraps(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    for (const trap of sim.traps) {
      if (trap.kind === 'spikes' || trap.kind === 'timed_spikes') {
        const count = Math.max(2, Math.floor(trap.w / 16));
        const sw = trap.w / count;
        const baseY = trap.y + trap.h;

        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#070B10';
        ctx.lineWidth = 2;
        ctx.fillRect(trap.x, baseY - 5, trap.w, 6);
        ctx.strokeRect(trap.x, baseY - 5, trap.w, 6);

        if (trap.state === 'idle') continue;

        const isTelegraph = trap.state === 'telegraph';
        const spikeH = isTelegraph ? trap.h * 0.36 : trap.h;
        const jitterX = isTelegraph ? Math.sin(t * 60) * 1.5 : 0;

        ctx.save();
        for (let i = 0; i < count; i++) {
          const sx = trap.x + i * sw + jitterX;
          ctx.beginPath();
          ctx.moveTo(sx + 1, baseY - 3);
          ctx.lineTo(sx + sw * 0.5, baseY - spikeH);
          ctx.lineTo(sx + sw - 1, baseY - 3);
          ctx.closePath();

          ctx.fillStyle = isTelegraph ? '#F59E0B' : '#CBD5E1';
          ctx.fill();
          ctx.strokeStyle = '#090D12';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = isTelegraph ? '#FEF08A' : '#E11D48';
          ctx.beginPath();
          ctx.moveTo(sx + sw * 0.5, baseY - spikeH);
          ctx.lineTo(sx + sw * 0.35, baseY - spikeH + 6);
          ctx.lineTo(sx + sw * 0.65, baseY - spikeH + 6);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (trap.kind === 'pendulum') {
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#090D12';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(trap.x, trap.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(trap.x, trap.y);
        ctx.lineTo(trap.bobX, trap.bobY);
        ctx.stroke();

        ctx.translate(trap.bobX, trap.bobY);
        ctx.rotate(-trap.angle);
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = '#090D12';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0.2, Math.PI - 0.2);
        ctx.quadraticCurveTo(0, 4, -21, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0.25, Math.PI - 0.25);
        ctx.stroke();

        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#090D12';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  private drawCheckpoints(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    for (const cp of sim.level.checkpoints) {
      const lit = sim.checkpointsActivated.has(cp.id);
      ctx.save();
      const bx = cp.x;
      const by = cp.y;

      if (lit) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        ctx.beginPath();
        ctx.arc(bx, by - 48, 44, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, bx - 8, by - 40, 16, 40, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(bx - 16, by - 44);
      ctx.lineTo(bx + 16, by - 44);
      ctx.lineTo(bx + 10, by - 34);
      ctx.lineTo(bx - 10, by - 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (lit) {
        const flicker = Math.sin(t * 14) * 3;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(bx - 10, by - 44);
        ctx.quadraticCurveTo(bx - 8, by - 64 + flicker, bx, by - 70 - flicker * 0.6);
        ctx.quadraticCurveTo(bx + 9, by - 62 - flicker, bx + 10, by - 44);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.moveTo(bx - 5, by - 44);
        ctx.quadraticCurveTo(bx, by - 60, bx + 5, by - 44);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawExitGate(ctx: CanvasRenderingContext2D, sim: SimulationState, world: WorldTheme, t: number): void {
    const g = sim.level.exitGate;
    const unlocked = sim.gateUnlocked;
    const cx = g.x + g.w * 0.5;
    const cy = g.y + g.h * 0.5;

    ctx.save();

    if (unlocked) {
      const pulse = 68 + Math.sin(t * 4) * 8;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#2B3544';
    ctx.strokeStyle = world.inkOutline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(g.x - 8, g.y + g.h);
    ctx.lineTo(g.x - 8, g.y + 34);
    ctx.arc(cx, g.y + 34, g.w * 0.5 + 8, Math.PI, 0, false);
    ctx.lineTo(g.x + g.w + 8, g.y + g.h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(g.x + 4, g.y + g.h);
    ctx.lineTo(g.x + 4, g.y + 34);
    ctx.arc(cx, g.y + 34, g.w * 0.5 - 4, Math.PI, 0, false);
    ctx.lineTo(g.x + g.w - 4, g.y + g.h);
    ctx.closePath();

    if (unlocked) {
      ctx.fillStyle = '#F59E0B';
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 16 + Math.sin(t * 5) * 2, t * 2, t * 2 + Math.PI * 1.35);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#0F151D';
      ctx.fill();

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      for (let bx = g.x + 16; bx < g.x + g.w - 10; bx += 14) {
        ctx.beginPath();
        ctx.moveTo(bx, g.y + 12);
        ctx.lineTo(bx, g.y + g.h);
        ctx.stroke();
      }
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawCollectibles(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    for (const coin of sim.level.coins) {
      if (sim.coinsCollected.has(coin.id)) continue;
      const bob = Math.sin(t * 4.5 + coin.x * 0.05) * 4;
      const spin = Math.max(0.32, Math.abs(Math.cos(t * 3.8 + coin.x * 0.03)));
      ctx.save();
      ctx.translate(coin.x, coin.y + bob);

      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(spin, 1);
      ctx.fillStyle = '#FBBF24';
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(-2, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Faceted Collectible Shadow Gems
    for (const gem of sim.level.gems ?? []) {
      if (sim.gemsCollected.has(gem.id)) continue;
      const bob = Math.sin(t * 4.2 + gem.x * 0.04) * 5;
      ctx.save();
      ctx.translate(gem.x, gem.y + bob);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#070B10';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(9, -2);
      ctx.lineTo(0, 12);
      ctx.lineTo(-9, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(4.5, -2);
      ctx.lineTo(0, 2);
      ctx.lineTo(-4.5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const key of sim.level.keys) {
      if (sim.keysCollected.has(key.id)) continue;
      const bob = Math.sin(t * 3.6 + key.x * 0.04) * 6;
      ctx.save();
      ctx.translate(key.x, key.y + bob);

      ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(Math.sin(t * 2.5) * 0.14);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 2.4;

      ctx.beginPath();
      ctx.arc(-9, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(-9, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.rect(-2, -2.5, 19, 5);
      ctx.rect(8, 2.5, 3.5, 5.5);
      ctx.rect(13.5, 2.5, 3.5, 4);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  private drawShadowSystem(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    const sh = sim.shadow;
    const p = sim.player;

    if (sh.trail.length > 2) {
      ctx.save();
      const start = Math.max(0, sh.headIndex);
      ctx.fillStyle = '#E11D48';
      for (let i = start; i < sh.trail.length; i += 4) {
        const sample = sh.trail[i];
        const ratio = (i - start) / Math.max(1, sh.trail.length - start);
        ctx.globalAlpha = (1 - ratio) * 0.28;
        ctx.beginPath();
        ctx.arc(sample.x + p.w * 0.5, sample.y + p.h - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (!sh.active && sh.warningTimer > 0) {
      const cx = sh.x + p.w * 0.5;
      const cy = sh.y + p.h * 0.5;
      const prog = Math.min(1, sh.warningTimer / 0.65);
      ctx.save();
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(cx, cy, 28 - prog * 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(225, 29, 72, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, 22 * prog, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (sh.active) {
      const cx = sh.x + p.w * 0.5;
      const bottomY = sh.y + p.h;
      const pulse = Math.sin(sh.pulsePhase) * 2.5;

      ctx.save();
      ctx.fillStyle = 'rgba(225, 29, 72, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, bottomY - 22, 32 + pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(cx, bottomY);
      ctx.scale(sh.facing, 1);

      ctx.fillStyle = '#09050F';
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, -4 + Math.sin(t * 15) * 2);
      ctx.lineTo(-10, -24);
      ctx.quadraticCurveTo(-12, -40, 0, -44);
      ctx.quadraticCurveTo(12, -40, 11, -24);
      ctx.lineTo(15, -4 + Math.cos(t * 14) * 2);
      ctx.lineTo(6, -9);
      ctx.lineTo(0, -3);
      ctx.lineTo(-6, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(4, -30, 3.4, 2.1, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(4.8, -30.2, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    for (const e of sim.enemies) {
      ctx.save();
      const isTelegraph = e.state === 'telegraph';

      // Dynamic contact shadow & AI detection "!" alert marker
      if (e.kind !== 'swooper' && e.kind !== 'crusher') {
        ctx.fillStyle = 'rgba(5, 8, 12, 0.42)';
        ctx.beginPath();
        ctx.ellipse(e.x + 18, e.y + 37, 15, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (e.alertTimer > 0) {
        ctx.fillStyle = '#FDE047';
        ctx.strokeStyle = '#070B10';
        ctx.lineWidth = 3;
        ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        const ax = e.kind === 'swooper' ? e.x : e.x + 18;
        const ay = e.kind === 'swooper' ? e.y - 20 : e.y - 10;
        ctx.strokeText('!', ax, ay);
        ctx.fillText('!', ax, ay);
      }

      if (e.kind === 'prowler') {
        const cx = e.x + 18;
        const cy = e.y + 36;
        const bob = Math.abs(Math.sin(e.animPhase)) * 3;
        ctx.translate(cx, cy);
        ctx.scale(e.facing, 1);

        if (isTelegraph) {
          ctx.scale(1.16, 0.82);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
          ctx.beginPath();
          ctx.arc(0, -16, 26, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#140C1C';
        ctx.strokeStyle = isTelegraph ? '#FB7185' : '#07040A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-18, -8 - bob);
        ctx.quadraticCurveTo(-16, -28 - bob, -2, -30 - bob);
        ctx.lineTo(8, -36 - bob);
        ctx.lineTo(10, -27 - bob);
        ctx.quadraticCurveTo(20, -24 - bob, 18, -10 - bob);
        ctx.lineTo(14, 0);
        ctx.lineTo(6, -6);
        ctx.lineTo(-6, -6);
        ctx.lineTo(-14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isTelegraph ? '#FEF08A' : '#F43F5E';
        ctx.beginPath();
        ctx.arc(9, -20 - bob, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'swooper') {
        ctx.translate(e.x, e.y);
        const wingFlap = Math.sin(t * 14 + e.x) * 10;

        if (isTelegraph) {
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(e.aimX - e.x, e.aimY - e.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = '#1C112B';
        ctx.strokeStyle = isTelegraph ? '#FDE047' : '#09040E';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-18, -16 - wingFlap, -26, -2 + wingFlap * 0.5);
        ctx.lineTo(-12, 8);
        ctx.lineTo(0, 12);
        ctx.lineTo(12, 8);
        ctx.lineTo(26, -2 + wingFlap * 0.5);
        ctx.quadraticCurveTo(18, -16 - wingFlap, 0, 0);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0B0612';
        ctx.beginPath();
        ctx.arc(0, 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isTelegraph ? '#FEF08A' : '#FB7185';
        ctx.beginPath();
        ctx.arc(-4, 1, 2.3, 0, Math.PI * 2);
        ctx.arc(4, 1, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'sentinel') {
        const cx = e.x + 18;
        const cy = e.y + 22;
        const floatY = Math.sin(t * 3.5) * 4;
        ctx.translate(cx, cy + floatY);

        if (isTelegraph) {
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(e.aimX - cx, e.aimY - (cy + floatY));
          ctx.stroke();
        }

        ctx.fillStyle = '#1E152E';
        ctx.strokeStyle = isTelegraph ? '#E879F9' : '#08040D';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(15, -10);
        ctx.lineTo(12, 18);
        ctx.lineTo(0, 24);
        ctx.lineTo(-12, 18);
        ctx.lineTo(-15, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const orbR = isTelegraph ? 8 + Math.sin(t * 28) * 2 : 5.5;
        ctx.fillStyle = isTelegraph ? '#F0ABFC' : '#A855F7';
        ctx.beginPath();
        ctx.arc(0, -6, orbR, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'stalker') {
        // Umbral Stalker with blink rift telegraph
        const cx = e.x + 17;
        const cy = e.y + 38;
        if (isTelegraph) {
          const tx = e.blinkTargetX + 17;
          const ty = e.blinkTargetY + 20;
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(cx, cy - 18);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
          ctx.beginPath();
          ctx.ellipse(tx, ty, 16, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E879F9';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.translate(cx, cy);
        ctx.scale(e.facing, 1);
        const sway = Math.sin(t * 7 + e.animPhase) * 2.5;
        ctx.fillStyle = '#160B24';
        ctx.strokeStyle = isTelegraph ? '#E879F9' : '#08040C';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-13, -4);
        ctx.lineTo(-10, -28 + sway);
        ctx.lineTo(-14, -42 + sway);
        ctx.lineTo(-4, -34 + sway);
        ctx.lineTo(4, -34 + sway);
        ctx.lineTo(14, -42 + sway);
        ctx.lineTo(10, -28 + sway);
        ctx.lineTo(13, -4);
        ctx.lineTo(5, -10);
        ctx.lineTo(0, -2);
        ctx.lineTo(-5, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Twin glowing violet eyes
        ctx.fillStyle = isTelegraph ? '#FFFFFF' : '#D946EF';
        ctx.beginPath();
        ctx.ellipse(4.5, -24 + sway, 3.2, 1.8, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'crusher') {
        // Hanging Gloom Crusher block + iron chain
        const chainTopY = Math.max(0, (e.ceilingY ?? 60) - 80);
        const cx = e.x + 22;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(cx, chainTopY);
        ctx.lineTo(cx, e.y + 4);
        ctx.stroke();
        ctx.setLineDash([]);

        const shakeX = isTelegraph ? Math.sin(t * 68) * 3.5 : 0;
        const bx = e.x + shakeX;
        const by = e.y;

        ctx.fillStyle = isTelegraph ? '#3B1D36' : '#262335';
        ctx.strokeStyle = isTelegraph ? '#FB7185' : '#07050B';
        ctx.lineWidth = 2.8;
        this.roundRect(ctx, bx, by, 44, 42, 6);
        ctx.fill();
        ctx.stroke();

        // Bottom impact teeth
        ctx.fillStyle = '#CBD5E1';
        for (let sx = 6; sx < 40; sx += 11) {
          ctx.beginPath();
          ctx.moveTo(bx + sx - 4, by + 42);
          ctx.lineTo(bx + sx, by + 48);
          ctx.lineTo(bx + sx + 4, by + 42);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Angry crimson eyes
        ctx.fillStyle = isTelegraph || e.state === 'attack' ? '#FEF08A' : '#F43F5E';
        ctx.fillRect(bx + 10, by + 16, 8, 5);
        ctx.fillRect(bx + 26, by + 16, 8, 5);
      } else if (e.kind === 'splitter') {
        // Blight Shade lobbing corrosive orbs
        const cx = e.x + 18;
        const cy = e.y + 38;
        ctx.translate(cx, cy);
        ctx.scale(e.facing, 1);

        const pulse = isTelegraph ? 1 + Math.sin(t * 28) * 0.14 : 1;
        ctx.scale(pulse, 1 / pulse);

        ctx.fillStyle = '#182422';
        ctx.strokeStyle = isTelegraph ? '#4ADE80' : '#060D0B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.quadraticCurveTo(-18, -32, 0, -36);
        ctx.quadraticCurveTo(18, -30, 15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing toxic blight core
        ctx.fillStyle = isTelegraph ? '#BBF7D0' : '#34D399';
        ctx.beginPath();
        ctx.arc(3, -18, isTelegraph ? 7.5 : 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(8, -26, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawPuddles(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    for (const pd of sim.puddles) {
      if (!pd.active) continue;
      const alpha = Math.min(1, pd.life / 0.8);
      ctx.save();
      ctx.globalAlpha = alpha * 0.88;
      ctx.fillStyle = '#10B981';
      ctx.strokeStyle = '#064E3B';
      ctx.lineWidth = 2;
      this.roundRect(ctx, pd.x, pd.y, pd.w, 10, 5);
      ctx.fill();
      ctx.stroke();

      // Bubbling toxic crest
      ctx.fillStyle = '#A7F3D0';
      const b1 = Math.sin(t * 7 + pd.x) * 3;
      const b2 = Math.cos(t * 6 + pd.x * 0.5) * 3;
      ctx.beginPath();
      ctx.arc(pd.x + 14, pd.y - Math.abs(b1), 2.5, 0, Math.PI * 2);
      ctx.arc(pd.x + pd.w - 14, pd.y - Math.abs(b2), 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, sim: SimulationState): void {
    ctx.save();
    for (const sw of sim.shockwaves) {
      if (!sw.active) continue;
      const ratio = Math.max(0, sw.life / sw.maxLife);
      ctx.globalAlpha = ratio * 0.8;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2 + ratio * 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBoss(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    const b = sim.boss;
    if (!b) return;

    // Draw Golden Shadow Seal rune on arena floor when Boss is vulnerable!
    if (b.sealActive && b.state !== 'defeated') {
      const pulse = Math.sin(t * 10) * 4;
      ctx.save();
      // Rising golden beam
      ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
      ctx.fillRect(b.sealX - 24, b.sealY - 140, 48, 140);

      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.beginPath();
      ctx.ellipse(b.sealX, b.sealY - 2, 34 + pulse, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(b.sealX, b.sealY - 2, 26 + pulse * 0.5, 8, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Upward chevron cue
      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SEAL', b.sealX, b.sealY - 22 - Math.abs(pulse));
      ctx.restore();
    }

    const cx = b.x + b.w * 0.5;
    const bottomY = b.y + b.h;

    if (b.state === 'defeated') {
      const fade = Math.max(0, Math.min(1, b.defeatTimer / 0.9));
      if (fade <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(cx, bottomY - b.h * 0.5 - (1 - fade) * 28);
      ctx.scale(1 + (1 - fade) * 0.5, Math.max(0.15, fade));
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();

    // Attack telegraphs drawn in world space before boss body
    if (b.state === 'telegraph_dash') {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
      const dir = b.facing;
      const laneX = dir > 0 ? cx : cx - 320;
      ctx.fillRect(laneX, bottomY - 46, 320, 44);
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2;
      ctx.strokeRect(laneX, bottomY - 46, 320, 44);
    } else if (b.state === 'telegraph_slam') {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
      ctx.fillRect(cx - 46, b.y, 92, Math.max(20, b.floorY - b.y));
    }

    // Dynamic ground contact shadow under boss
    ctx.fillStyle = 'rgba(5, 8, 12, 0.46)';
    ctx.beginPath();
    ctx.ellipse(cx, b.floorY - 1, 38, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aura disc (Phase 3 Eclipse / Phase 2 crimson / Vulnerable gold / Phase 1 world accent)
    const auraColor =
      b.state === 'vulnerable'
        ? 'rgba(250, 204, 21, 0.28)'
        : b.phase === 3
          ? 'rgba(232, 121, 249, 0.34)'
          : b.phase === 2
            ? 'rgba(244, 63, 94, 0.26)'
            : 'rgba(139, 92, 246, 0.2)';
    ctx.fillStyle = auraColor;
    ctx.beginPath();
    ctx.arc(cx, bottomY - b.h * 0.52, (b.phase === 3 ? 64 : 56) + Math.sin(t * 7) * 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, bottomY);
    ctx.scale(b.facing, 1);

    const breathe = Math.sin(b.animPhase) * 3;
    const flash = b.hitFlashTimer > 0;
    const isVuln = b.state === 'vulnerable';

    // Boss heavy cel-shaded cloak/body
    ctx.fillStyle = flash ? '#FFFFFF' : '#120B1C';
    ctx.strokeStyle = isVuln
      ? '#FACC15'
      : b.phase === 3
        ? '#E879F9'
        : b.phase === 2
          ? '#F43F5E'
          : b.accentColor;
    ctx.lineWidth = 3.2;

    ctx.beginPath();
    ctx.moveTo(-34, -4);
    ctx.lineTo(-28, -56 - breathe);
    ctx.quadraticCurveTo(0, -82 - breathe, 28, -56 - breathe);
    ctx.lineTo(34, -4);
    ctx.lineTo(18, -14);
    ctx.lineTo(0, -4);
    ctx.lineTo(-18, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner chest core / armor plate
    ctx.fillStyle = flash ? '#FEF08A' : isVuln ? '#F59E0B' : b.accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -52 - breathe);
    ctx.lineTo(13, -36 - breathe);
    ctx.lineTo(0, -20 - breathe);
    ctx.lineTo(-13, -36 - breathe);
    ctx.closePath();
    ctx.fill();

    // Distinct Crown / Silhouette per World Boss
    ctx.strokeStyle = '#07040B';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = flash ? '#FFFFFF' : b.accentColor;
    if (b.kind === 'forest_warden') {
      // Branching antler crown
      ctx.strokeStyle = b.accentColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, -72 - breathe);
      ctx.lineTo(-26, -96 - breathe);
      ctx.moveTo(-20, -85 - breathe);
      ctx.lineTo(-32, -88 - breathe);
      ctx.moveTo(14, -72 - breathe);
      ctx.lineTo(26, -96 - breathe);
      ctx.moveTo(20, -85 - breathe);
      ctx.lineTo(32, -88 - breathe);
      ctx.stroke();
    } else if (b.kind === 'clockwork_reaper') {
      // Rotating iron gear halo behind head
      ctx.save();
      ctx.translate(0, -68 - breathe);
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.fillRect(Math.cos(a) * 20 - 3, Math.sin(a) * 20 - 3, 6, 6);
      }
      ctx.restore();
    } else if (b.kind === 'abyss_golem') {
      // Crystal spikes rising from shoulders
      ctx.beginPath();
      ctx.moveTo(-26, -64 - breathe);
      ctx.lineTo(-18, -94 - breathe);
      ctx.lineTo(-6, -70 - breathe);
      ctx.moveTo(26, -64 - breathe);
      ctx.lineTo(18, -94 - breathe);
      ctx.lineTo(6, -70 - breathe);
      ctx.fill();
      ctx.stroke();
    } else if (b.kind === 'vampire_sovereign') {
      // Royal crimson collar & golden diadem
      ctx.fillStyle = '#9F1239';
      ctx.beginPath();
      ctx.moveTo(-30, -56 - breathe);
      ctx.lineTo(-22, -88 - breathe);
      ctx.lineTo(-10, -70 - breathe);
      ctx.lineTo(10, -70 - breathe);
      ctx.lineTo(22, -88 - breathe);
      ctx.lineTo(30, -56 - breathe);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (b.kind === 'eclipse_overlord') {
      // Blazing solar eclipse ring above head
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, -86 - breathe, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#09040E';
      ctx.beginPath();
      ctx.arc(0, -86 - breathe, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing Boss Eyes
    ctx.fillStyle = isVuln ? '#FEF08A' : b.phase === 2 ? '#FFFFFF' : '#FB7185';
    ctx.beginPath();
    ctx.ellipse(9, -62 - breathe, 5, 2.8, -0.25, 0, Math.PI * 2);
    ctx.ellipse(-5, -62 - breathe, 4, 2.4, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Vulnerable stagger orbit stars + STOMP cue
    if (isVuln) {
      for (let i = 0; i < 3; i++) {
        const a = t * 5 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 26, -88 + Math.sin(a) * 6, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, sim: SimulationState, t: number): void {
    for (const proj of sim.projectiles) {
      if (!proj.active) continue;
      ctx.save();
      ctx.fillStyle = proj.leavesPuddle ? 'rgba(52, 211, 153, 0.32)' : 'rgba(232, 121, 249, 0.3)';
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FAF5FF';
      ctx.strokeStyle = proj.color || '#9333EA';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius * (0.9 + Math.sin(t * 20) * 0.12), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    sim: SimulationState,
    skin: (typeof SKIN_BY_ID)[SkinId],
    t: number,
  ): void {
    const p = sim.player;
    const cx = p.x + p.w * 0.5;
    const bottomY = p.y + p.h;

    // Checkpoint golden respawn spiral
    if (p.respawnSpiralTimer > 0) {
      const prog = p.respawnSpiralTimer / 0.7;
      ctx.save();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = prog * 0.85;
      ctx.beginPath();
      ctx.arc(cx, bottomY - 22, 18 + (1 - prog) * 24, t * 8, t * 8 + Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, bottomY - 4, 24 * prog, 7 * prog, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Enhanced Victory Portal Ascension Beam
    if (p.animState === 'ascending') {
      const prog = Math.min(1, p.animTimer / 0.85);
      ctx.save();
      const beamW = 36 + prog * 28;
      ctx.fillStyle = `rgba(253, 224, 71, ${(0.18 + prog * 0.16).toFixed(2)})`;
      ctx.fillRect(cx - beamW * 0.5, bottomY - 340, beamW, 350);
      ctx.fillStyle = `rgba(52, 211, 153, ${(0.14 + prog * 0.12).toFixed(2)})`;
      ctx.fillRect(cx - beamW * 0.25, bottomY - 340, beamW * 0.5, 350);
      ctx.restore();
    }

    // Enhanced Death Shatter / Dissolve Animation
    if (p.animState === 'dying') {
      const prog = Math.min(1, p.animTimer / 0.78);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.translate(cx, bottomY - 21 - prog * 18);
      ctx.rotate(prog * Math.PI * 1.4 * p.facing);
      ctx.scale(1 - prog * 0.65, 1 + prog * 0.4);
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 22);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.save();
    if (p.invisTimer > 0) {
      ctx.globalAlpha = 0.34 + Math.sin(t * 14) * 0.08;
    } else if (p.invulnTimer > 0 && Math.floor(t * 16) % 2 === 0 && p.hitFlashTimer <= 0) {
      ctx.globalAlpha = 0.55;
    }

    // Dynamic ground contact shadow directly beneath player
    if (p.onGround) {
      ctx.fillStyle = 'rgba(5, 8, 12, 0.44)';
      ctx.beginPath();
      ctx.ellipse(cx, bottomY + 1, p.isSliding ? 18 : 13, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft warm lantern aura (fast translucent layered discs)
    const lanternX = cx + p.facing * 13;
    const lanternY = bottomY - (p.isSliding ? 12 : 21);
    ctx.fillStyle = p.invisTimer > 0 ? 'rgba(192, 132, 252, 0.14)' : 'rgba(251, 191, 36, 0.12)';
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.invisTimer > 0 ? 'rgba(192, 132, 252, 0.2)' : 'rgba(251, 191, 36, 0.18)';
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 30, 0, Math.PI * 2);
    ctx.fill();

    // Flowing cloth scarf
    if (p.scarfPoints.length > 1) {
      ctx.strokeStyle = '#080C10';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(p.scarfPoints[0].x, p.scarfPoints[0].y);
      for (let i = 1; i < p.scarfPoints.length; i++) {
        ctx.lineTo(p.scarfPoints[i].x, p.scarfPoints[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = skin.scarfColor;
      ctx.lineWidth = 4.2;
      ctx.stroke();
    }

    ctx.translate(cx, bottomY);
    if (p.animState === 'ascending') {
      const lift = Math.sin(p.animTimer * 10) * 2;
      ctx.translate(0, lift);
    }
    const slideScaleY = p.isSliding ? 0.62 : 1;
    const slideScaleX = p.isSliding ? 1.18 : 1;
    ctx.scale(p.facing * p.scaleX * slideScaleX, p.scaleY * slideScaleY);

    const stride = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(p.walkDist * 0.12) * 5.5 : 0;
    const bob = p.onGround && Math.abs(p.vx) > 20 ? Math.abs(Math.cos(p.walkDist * 0.12)) * 2.5 : 0;

    // Boots
    ctx.strokeStyle = '#070B10';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(-4 - stride, -2);
    ctx.moveTo(4, -12);
    ctx.lineTo(4 + stride, -2);
    ctx.stroke();

    // Cloak torso
    const flash = p.hitFlashTimer > 0;
    ctx.fillStyle = flash ? '#FFFFFF' : skin.cloakColor;
    ctx.strokeStyle = '#070B10';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, -9 - bob);
    ctx.lineTo(-9, -28 - bob);
    ctx.lineTo(9, -28 - bob);
    ctx.lineTo(11, -10 - bob);
    ctx.quadraticCurveTo(0, -6 - bob, -12, -9 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      ctx.fillStyle = skin.cloakShade;
      ctx.beginPath();
      ctx.moveTo(-10, -11 - bob);
      ctx.lineTo(-7, -26 - bob);
      ctx.lineTo(-1, -26 - bob);
      ctx.lineTo(-3, -10 - bob);
      ctx.closePath();
      ctx.fill();
    }

    // Head base
    ctx.fillStyle = flash ? '#FFFFFF' : skin.cloakColor;
    ctx.beginPath();
    ctx.moveTo(-11, -26 - bob);
    ctx.quadraticCurveTo(-13, -43 - bob, 1, -44 - bob);
    ctx.quadraticCurveTo(12, -41 - bob, 10, -26 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Face cavity
    ctx.fillStyle = skin.crestStyle === 'mask' ? '#EDE9FE' : '#0B1117';
    ctx.beginPath();
    ctx.ellipse(3.5, -33 - bob, 5.2, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye glow
    ctx.fillStyle = skin.crestStyle === 'mask' ? '#7E22CE' : skin.eyeGlow;
    ctx.beginPath();
    ctx.arc(5.5, -33.5 - bob, 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Signature Character Crest Style
    if (skin.crestStyle === 'ronin_hat') {
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#070B10';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-19, -38 - bob);
      ctx.lineTo(0, -50 - bob);
      ctx.lineTo(19, -38 - bob);
      ctx.quadraticCurveTo(0, -35 - bob, -19, -38 - bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (skin.crestStyle === 'horned_helm') {
      ctx.strokeStyle = '#5EEAD4';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-6, -42 - bob);
      ctx.lineTo(-13, -52 - bob);
      ctx.moveTo(6, -42 - bob);
      ctx.lineTo(13, -52 - bob);
      ctx.stroke();
    } else if (skin.crestStyle === 'halo_crown') {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -50 - bob, 10, 3.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Held lantern (raised high on Victory Ascension!)
    const lanternYOffset = p.animState === 'ascending' ? -36 : -24;
    ctx.fillStyle = skin.lanternColor;
    ctx.strokeStyle = '#070B10';
    ctx.lineWidth = 2;
    this.roundRect(ctx, 9, lanternYOffset - bob, 7.5, 10, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(11.5, lanternYOffset + 3 - bob, 2.5, 4);

    ctx.restore();

    // Shadow Shield Hexagonal Protective Barrier around Hero
    if (p.shieldCharges > 0) {
      const shieldR = 29 + Math.sin(t * 8) * 1.8;
      ctx.save();
      ctx.translate(cx, bottomY - p.h * 0.5);
      ctx.strokeStyle = '#F4B942';
      ctx.fillStyle = 'rgba(244, 185, 66, 0.14)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + t * 0.7;
        const sx = Math.cos(a) * shieldR;
        const sy = Math.sin(a) * shieldR;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, sim: SimulationState): void {
    ctx.save();
    for (const pt of sim.particles) {
      if (!pt.active) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, sim: SimulationState): void {
    ctx.save();
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of sim.floatingTexts) {
      if (!ft.active) continue;
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = 'rgba(7, 11, 16, 0.92)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}
