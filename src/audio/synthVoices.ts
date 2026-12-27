import type { AgentId } from '../types';

class RetroSynthEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (on) {
      this.unlock();
      this.playTick();
    }
  }

  public playTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Playful Animal-Crossing / Minecraft-inspired retro chatter blips per agent */
  public playAgentChatter(agentId: AgentId, intensity: 'soft' | 'normal' | 'alert' = 'normal'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const profiles: Record<AgentId, { base: number; spread: number; wave: OscillatorType; steps: number; dur: number }> = {
      // VEX: upbeat high-pitched synth chirps
      vex: { base: 640, spread: 280, wave: 'triangle', steps: 4, dur: 0.055 },
      // ARJUN: calm mid-tone methodical blips
      arjun: { base: 340, spread: 120, wave: 'sine', steps: 3, dur: 0.07 },
      // ROHAN: deep punchy closer blips
      rohan: { base: 205, spread: 95, wave: 'sawtooth', steps: 3, dur: 0.06 },
    };

    const p = profiles[agentId];
    const now = ctx.currentTime;
    const vol = intensity === 'soft' ? 0.025 : intensity === 'alert' ? 0.055 : 0.04;

    for (let i = 0; i < p.steps; i++) {
      const start = now + i * (p.dur + 0.025);
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = p.wave;
      filter.type = 'lowpass';
      filter.frequency.value = agentId === 'rohan' ? 900 : 2200;

      const freq = p.base + Math.random() * p.spread + (intensity === 'alert' ? i * 45 : 0);
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * (agentId === 'vex' ? 1.18 : 0.96), start + p.dur);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + p.dur);

      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + p.dur + 0.01);
    }
  }

  public playApproval(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 E5 G5
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playKillSwitch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.42);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.45);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);
  }
}

export const synthVoices = new RetroSynthEngine();
