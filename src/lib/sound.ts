"use client";

import type { SignalTier } from "@/lib/signals";

/**
 * Tactile Arcade Web Audio Synthesizer for BRIDGE.
 * Zero external audio assets — all percussion, beats, clicks, and tier stingers
 * are synthesized in real time via Web Audio API.
 */
class BridgeSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;

  // Dynamic round beat scheduler state
  private beatTimer: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private getSecondsLeftFn: (() => number) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /**
   * Must be called synchronously inside a user gesture (e.g. START button click)
   * so iOS Safari and Android Chrome unlock audio playback reliably.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    // Play a 1-sample silent buffer to guarantee iOS Safari hardware unlock
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // ignore unlock edge cases
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.72,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Subtle mechanical key-click when typing */
  public playKeyClick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(1150 + Math.random() * 180, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.022);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  /** Tiny tactile buzz for client-side validation rejection */
  public playValidationError(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.09);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Crisp signal-send whoosh on answer submission */
  public playSubmitWhoosh(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== "running") return;

    const now = ctx.currentTime;

    // Ascending synth chirp
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.16);
    oscGain.gain.setValueAtTime(0.11, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);

    // Filtered noise sweep
    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(3600, now + 0.15);
    filter.Q.value = 2.2;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.12, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now);
  }

  /**
   * Starts the Kahoot-style escalating 25-second round pulse:
   * - 25s–12s: 116 BPM minimalist synth pulse
   * - 12s–6s:  140 BPM tightened arcade groove
   * - 6s–0s:   170 BPM urgent pulse + sharp sonar ticks
   */
  public startRoundBeat(getSecondsLeft: () => number): void {
    this.stopRoundBeat();
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    this.getSecondsLeftFn = getSecondsLeft;
    this.stepIndex = 0;
    this.nextStepTime = ctx.currentTime + 0.06;

    const scheduleAheadTime = 0.12;
    this.beatTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || !this.getSecondsLeftFn) return;
      if (this.ctx.state !== "running") return;

      while (this.nextStepTime < this.ctx.currentTime + scheduleAheadTime) {
        const secs = this.getSecondsLeftFn();
        if (secs <= 0) {
          this.stopRoundBeat();
          return;
        }
        const bpm = secs > 12 ? 116 : secs > 6 ? 140 : 170;
        const isUrgent = secs <= 6;
        const isMid = secs <= 12 && secs > 6;

        this.scheduleBeatStep(this.nextStepTime, this.stepIndex, isMid, isUrgent);

        // Advance by 1 eighth-note step
        const secondsPerEighth = 60 / bpm / 2;
        this.nextStepTime += secondsPerEighth;
        this.stepIndex = (this.stepIndex + 1) % 8;
      }
    }, 30);
  }

  public stopRoundBeat(): void {
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
    this.getSecondsLeftFn = null;
  }

  private scheduleBeatStep(
    time: number,
    step: number,
    isMid: boolean,
    isUrgent: boolean
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;

    // 1. Minimalist sub-kick on quarter notes (steps 0, 2, 4, 6)
    if (step % 2 === 0) {
      const kick = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kick.type = "sine";
      kick.frequency.setValueAtTime(isUrgent ? 132 : 112, time);
      kick.frequency.exponentialRampToValueAtTime(42, time + 0.085);

      kickGain.gain.setValueAtTime(isUrgent ? 0.18 : 0.13, time);
      kickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.095);

      kick.connect(kickGain);
      kickGain.connect(this.masterGain);
      kick.start(time);
      kick.stop(time + 0.1);
    }

    // 2. Crisp minimalist synth bass pluck (8-step pattern)
    const bassPattern = [110, 0, 110, 130.81, 146.83, 0, 130.81, 98];
    const freq = bassPattern[step];
    if (freq > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(isUrgent ? freq * 1.122 : freq, time);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(isUrgent ? 1400 : isMid ? 950 : 620, time);

      gain.gain.setValueAtTime(isMid || isUrgent ? 0.085 : 0.06, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.12);
    }

    // 3. Crisp off-beat tactile tick (steps 1, 3, 5, 7)
    if (step % 2 === 1) {
      const tick = this.ctx.createOscillator();
      const tickGain = this.ctx.createGain();
      tick.type = "square";
      tick.frequency.setValueAtTime(isUrgent ? 980 : 680, time);
      tickGain.gain.setValueAtTime(isMid ? 0.032 : 0.02, time);
      tickGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.024);

      tick.connect(tickGain);
      tickGain.connect(this.masterGain);
      tick.start(time);
      tick.stop(time + 0.028);
    }

    // 4. Final 6s urgent sharp sonar ping on every quarter-note beat
    if (isUrgent && step % 2 === 0) {
      const sonar = this.ctx.createOscillator();
      const sonarGain = this.ctx.createGain();
      sonar.type = "sine";
      sonar.frequency.setValueAtTime(step === 0 || step === 4 ? 1760 : 1480, time);

      sonarGain.gain.setValueAtTime(0.11, time);
      sonarGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

      sonar.connect(sonarGain);
      sonarGain.connect(this.masterGain);
      sonar.start(time);
      sonar.stop(time + 0.095);
    }
  }

  /** Distinct audio signature for each of the 6 Signal Tiers */
  public playTierReveal(tier: SignalTier): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== "running") return;

    const now = ctx.currentTime;

    switch (tier) {
      case "BROKEN": {
        // Heavy glass/metal snap (burst of filtered noise) + low crimson buzz
        const snapLen = Math.floor(ctx.sampleRate * 0.14);
        const snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
        const data = snapBuf.getChannelData(0);
        for (let i = 0; i < snapLen; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / snapLen, 2.2);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = snapBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(1900, now);
        const snapGain = ctx.createGain();
        snapGain.gain.setValueAtTime(0.32, now);
        snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        noise.connect(hp);
        hp.connect(snapGain);
        snapGain.connect(this.masterGain);
        noise.start(now);

        // Low structural collapse buzz
        const buzz = ctx.createOscillator();
        const buzzFilter = ctx.createBiquadFilter();
        const buzzGain = ctx.createGain();
        buzz.type = "sawtooth";
        buzz.frequency.setValueAtTime(104, now + 0.02);
        buzz.frequency.exponentialRampToValueAtTime(58, now + 0.38);
        buzzFilter.type = "lowpass";
        buzzFilter.frequency.setValueAtTime(420, now);
        buzzGain.gain.setValueAtTime(0.22, now + 0.02);
        buzzGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
        buzz.connect(buzzFilter);
        buzzFilter.connect(buzzGain);
        buzzGain.connect(this.masterGain);
        buzz.start(now + 0.02);
        buzz.stop(now + 0.42);
        break;
      }

      case "SURFACE": {
        // Flat neutral damped thud
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(196, now);
        osc.frequency.exponentialRampToValueAtTime(138, now + 0.16);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      }

      case "SOLID": {
        // Clean ascending 2-note harmonic chime (C5 -> G5)
        this.playNote(523.25, now, 0.22, "triangle", 0.16);
        this.playNote(783.99, now + 0.085, 0.28, "triangle", 0.18);
        break;
      }

      case "SHARP": {
        // Crisp 4-note ascending harmonic chime (D5 -> F#5 -> A5 -> D6)
        const notes = [587.33, 739.99, 880.0, 1174.66];
        notes.forEach((freq, idx) => {
          this.playNote(freq, now + idx * 0.065, 0.26, "triangle", 0.15);
          this.playNote(freq * 2, now + idx * 0.065, 0.18, "sine", 0.05);
        });
        break;
      }

      case "DEEP_CUT": {
        // Shimmering warm amber chord (Fmaj9)
        const chord = [349.23, 440.0, 523.25, 659.25, 783.99];
        chord.forEach((freq, idx) => {
          this.playNote(freq, now + idx * 0.032, 0.58, "triangle", 0.12);
          this.playNote(freq * 1.004, now + idx * 0.032, 0.56, "sine", 0.08);
        });
        // High metallic sparkle
        this.playNote(1567.98, now + 0.14, 0.42, "sine", 0.085);
        break;
      }

      case "GENIUS": {
        // Euphoric brassy synth arpeggio (Cmaj9 -> G6)
        const arp = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
        arp.forEach((freq, idx) => {
          const t = now + idx * 0.055;
          this.playBrassyVoice(freq, t, idx === arp.length - 1 ? 0.65 : 0.26, 0.14);
        });
        // Warm sub-bass triumph swell
        this.playNote(130.81, now, 0.72, "sine", 0.2);
        break;
      }
    }
  }

  private playNote(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playBrassyVoice(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 1.005, startTime);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, startTime);
    filter.frequency.exponentialRampToValueAtTime(4200, startTime + 0.06);
    filter.frequency.exponentialRampToValueAtTime(1600, startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.03);
    osc2.stop(startTime + duration + 0.03);
  }
}

export const soundEngine = new BridgeSoundEngine();
