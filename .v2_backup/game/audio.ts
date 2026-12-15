import { WORLD_BY_ID } from './constants';
import type { GameEvent, WorldId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private sfxVolume = 0.85;
  private musicVolume = 0.65;
  private musicPlaying = false;
  private isBossTrack = false;
  private currentWorld: WorldId = 'forest';
  private musicTimer: number | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setSettings(
    soundEnabled: boolean,
    musicEnabled: boolean,
    sfxVolume?: number,
    musicVolume?: number,
  ): void {
    this.soundEnabled = soundEnabled;
    this.musicEnabled = musicEnabled;
    if (typeof sfxVolume === 'number') {
      this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    }
    if (typeof musicVolume === 'number') {
      this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    }
    if (!musicEnabled || this.musicVolume <= 0.01) {
      this.pauseMusic();
    } else if (this.musicPlaying && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public setWorld(worldId: WorldId, isBoss = false): void {
    const changed = this.currentWorld !== worldId || this.isBossTrack !== isBoss;
    this.currentWorld = worldId;
    this.isBossTrack = isBoss;
    if (changed && this.musicPlaying && this.musicEnabled && this.musicVolume > 0.01) {
      this.startMusicLoop();
    }
  }

  public startMusic(worldId?: WorldId, isBoss = false): void {
    if (worldId) this.currentWorld = worldId;
    this.isBossTrack = isBoss;
    this.musicPlaying = true;
    if (!this.musicEnabled || this.musicVolume <= 0.01) return;
    this.startMusicLoop();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public pauseMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
    }
    this.stepIndex = 0;
    const intervalMs = this.isBossTrack ? 260 : 460;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.musicPlaying || this.musicVolume <= 0.01) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      if (this.isBossTrack) {
        this.playBossBeat(ctx);
      } else {
        this.playMusicBeat(ctx);
      }
    }, intervalMs);
  }

  private playMusicBeat(ctx: AudioContext): void {
    const world = WORLD_BY_ID[this.currentWorld];
    const notes = world.musicNotes;
    const now = ctx.currentTime;
    const mv = this.musicVolume;

    const pattern = [0, 2, 4, 1, 3, 5, 2, 0];
    const noteIdx = pattern[this.stepIndex % pattern.length];
    const freq = notes[noteIdx % notes.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042 * mv, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);

    if (this.stepIndex % 4 === 0) {
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(notes[0] * 0.5, now);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.linearRampToValueAtTime(0.052 * mv, now + 0.12);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);
      bass.connect(bassGain);
      bassGain.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 1.75);
    }

    this.stepIndex++;
  }

  private playBossBeat(ctx: AudioContext): void {
    const world = WORLD_BY_ID[this.currentWorld];
    const notes = world.musicNotes;
    const now = ctx.currentTime;
    const mv = this.musicVolume;

    // Urgent driving boss battle ostinato + heavy bass drum pulse
    const bossPattern = [0, 0, 3, 2, 0, 4, 5, 3];
    const freq = notes[bossPattern[this.stepIndex % bossPattern.length] % notes.length];

    const lead = ctx.createOscillator();
    const leadGain = ctx.createGain();
    lead.type = 'sawtooth';
    lead.frequency.setValueAtTime(freq * (this.stepIndex % 8 === 6 ? 1.5 : 1), now);
    leadGain.gain.setValueAtTime(0.0001, now);
    leadGain.gain.linearRampToValueAtTime(0.034 * mv, now + 0.015);
    leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    lead.connect(leadGain);
    leadGain.connect(ctx.destination);
    lead.start(now);
    lead.stop(now + 0.24);

    if (this.stepIndex % 2 === 0) {
      const drum = ctx.createOscillator();
      const drumGain = ctx.createGain();
      drum.type = 'triangle';
      drum.frequency.setValueAtTime(notes[0] * 0.55, now);
      drum.frequency.exponentialRampToValueAtTime(48, now + 0.16);
      drumGain.gain.setValueAtTime(0.0001, now);
      drumGain.gain.linearRampToValueAtTime(0.068 * mv, now + 0.01);
      drumGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      drum.connect(drumGain);
      drumGain.connect(ctx.destination);
      drum.start(now);
      drum.stop(now + 0.21);
    }

    this.stepIndex++;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (!this.soundEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const scaledVol = Math.max(0.0002, volume * this.sfxVolume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledVol, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playEvents(events: GameEvent[]): void {
    if (!this.soundEnabled || this.sfxVolume <= 0.01 || events.length === 0) return;
    for (const ev of events) {
      const jitter = 0.94 + Math.random() * 0.12;
      switch (ev.type) {
        case 'jump':
          this.playTone(230 * jitter, 460 * jitter, 0.12, 'triangle', 0.11);
          break;
        case 'double_jump':
          this.playTone(340 * jitter, 720 * jitter, 0.13, 'triangle', 0.12);
          this.playTone(540 * jitter, 880 * jitter, 0.09, 'sine', 0.07, 0.03);
          break;
        case 'wall_jump':
          this.playTone(280 * jitter, 580 * jitter, 0.13, 'triangle', 0.12);
          this.playTone(160 * jitter, 90, 0.06, 'square', 0.04);
          break;
        case 'dash':
          this.playTone(620 * jitter, 180, 0.14, 'sawtooth', 0.09);
          this.playTone(920 * jitter, 320, 0.1, 'triangle', 0.07, 0.02);
          break;
        case 'slide':
          this.playTone(210 * jitter, 95, 0.12, 'triangle', 0.07);
          break;
        case 'spring_pad':
          this.playTone(260, 780, 0.18, 'triangle', 0.13);
          this.playTone(520, 1040, 0.16, 'sine', 0.09, 0.04);
          break;
        case 'shield_activate':
          this.playTone(330, 660, 0.18, 'sine', 0.12);
          this.playTone(495, 880, 0.22, 'triangle', 0.1, 0.06);
          break;
        case 'shield_break':
          this.playTone(720, 240, 0.16, 'triangle', 0.14);
          this.playTone(420, 140, 0.18, 'sawtooth', 0.08, 0.03);
          break;
        case 'invis_activate':
          this.playTone(680, 320, 0.24, 'sine', 0.1);
          this.playTone(960, 520, 0.2, 'triangle', 0.07, 0.04);
          break;
        case 'timeslow_activate':
          this.playTone(520, 140, 0.34, 'sine', 0.13);
          this.playTone(360, 110, 0.36, 'triangle', 0.1, 0.05);
          break;
        case 'land':
          this.playTone(125 * jitter, 65, 0.08, 'sine', 0.09 * (ev.intensity ?? 1));
          break;
        case 'footstep':
          this.playTone(150 * jitter, 95, 0.04, 'triangle', 0.035);
          break;
        case 'coin':
          this.playTone(880 * jitter, 1174 * jitter, 0.09, 'sine', 0.11);
          this.playTone(1318 * jitter, 1568 * jitter, 0.12, 'triangle', 0.09, 0.05);
          break;
        case 'gem':
          this.playTone(740, 1108, 0.12, 'sine', 0.13);
          this.playTone(1108, 1660, 0.2, 'triangle', 0.12, 0.07);
          break;
        case 'key':
          this.playTone(523.25, 659.25, 0.12, 'triangle', 0.14);
          this.playTone(783.99, 1046.5, 0.22, 'sine', 0.14, 0.09);
          break;
        case 'secret':
          this.playTone(440, 554.37, 0.14, 'sine', 0.12);
          this.playTone(659.25, 880, 0.25, 'triangle', 0.12, 0.1);
          break;
        case 'checkpoint':
          this.playTone(392, 587.33, 0.15, 'triangle', 0.13);
          this.playTone(587.33, 783.99, 0.28, 'sine', 0.13, 0.1);
          break;
        case 'shadow_warn':
          this.playTone(180, 260, 0.26, 'sawtooth', 0.06);
          break;
        case 'shadow_spawn':
          this.playTone(240, 92, 0.34, 'sawtooth', 0.11);
          this.playTone(140, 70, 0.36, 'sine', 0.12);
          break;
        case 'trap_telegraph':
          this.playTone(620, 740, 0.06, 'square', 0.045);
          break;
        case 'sentinel_charge':
          this.playTone(260, 520, 0.25, 'sine', 0.06);
          break;
        case 'sentinel_fire':
          this.playTone(460, 180, 0.14, 'sawtooth', 0.08);
          break;
        case 'stalker_blink':
          this.playTone(620 * jitter, 220, 0.14, 'sine', 0.09);
          this.playTone(940 * jitter, 420, 0.1, 'triangle', 0.06, 0.03);
          break;
        case 'crusher_slam':
          this.playTone(115, 38, 0.24, 'sawtooth', 0.16);
          this.playTone(75, 32, 0.28, 'sine', 0.15, 0.02);
          break;
        case 'boss_roar':
          this.playTone(145, 72, 0.42, 'sawtooth', 0.15);
          this.playTone(98, 48, 0.48, 'triangle', 0.14, 0.05);
          break;
        case 'boss_hit':
          this.playTone(320 * jitter, 680 * jitter, 0.12, 'triangle', 0.14);
          this.playTone(140, 62, 0.16, 'square', 0.1, 0.02);
          break;
        case 'boss_defeat':
          this.playTone(220, 440, 0.22, 'sawtooth', 0.13);
          this.playTone(329.63, 659.25, 0.26, 'triangle', 0.14, 0.14);
          this.playTone(523.25, 1046.5, 0.45, 'sine', 0.16, 0.28);
          break;
        case 'hurt':
          this.playTone(185, 62, 0.22, 'sawtooth', 0.16);
          this.playTone(110, 48, 0.26, 'square', 0.09, 0.03);
          break;
        case 'gate_unlock':
          this.playTone(330, 440, 0.14, 'triangle', 0.12);
          this.playTone(554.37, 659.25, 0.18, 'triangle', 0.12, 0.1);
          this.playTone(880, 1108, 0.3, 'sine', 0.13, 0.2);
          break;
        case 'victory':
          this.playTone(523.25, 523.25, 0.14, 'triangle', 0.14);
          this.playTone(659.25, 659.25, 0.14, 'triangle', 0.14, 0.12);
          this.playTone(783.99, 783.99, 0.16, 'triangle', 0.14, 0.24);
          this.playTone(1046.5, 1046.5, 0.38, 'sine', 0.16, 0.38);
          break;
        case 'gameover':
          this.playTone(261.63, 233.08, 0.22, 'sawtooth', 0.11, 0.06);
          this.playTone(207.65, 164.81, 0.36, 'triangle', 0.12, 0.26);
          break;
      }
    }
  }
}

export const soundEngine = new SoundEngine();
