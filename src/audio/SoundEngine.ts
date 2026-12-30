import type { EndingType } from '../engine/types';

interface VoiceProfile {
  pitchHz: number;
  f1Hz: number;
  f2Hz: number;
  breathMix: number;
  syllables: number[];
  stepSec: number;
  jitter: number;
}

const VOICE_PROFILES: Record<string, VoiceProfile> = {
  leyla: {
    pitchHz: 192,
    f1Hz: 520,
    f2Hz: 1680,
    breathMix: 0.72,
    syllables: [0.065, 0.055, 0.08, 0.05],
    stepSec: 0.095,
    jitter: 0.018,
  },
  dilruba: {
    pitchHz: 168,
    f1Hz: 430,
    f2Hz: 1320,
    breathMix: 0.56,
    syllables: [0.085, 0.075, 0.09],
    stepSec: 0.115,
    jitter: 0.012,
  },
  mihrimah: {
    pitchHz: 214,
    f1Hz: 560,
    f2Hz: 1840,
    breathMix: 0.84,
    syllables: [0.055, 0.045, 0.07, 0.045, 0.06],
    stepSec: 0.105,
    jitter: 0.036,
  },
  safiye: {
    pitchHz: 134,
    f1Hz: 350,
    f2Hz: 1140,
    breathMix: 0.78,
    syllables: [0.095, 0.085, 0.12],
    stepSec: 0.138,
    jitter: 0.01,
  },
};

const DEFAULT_VOICE: VoiceProfile = {
  pitchHz: 162,
  f1Hz: 420,
  f2Hz: 1280,
  breathMix: 0.68,
  syllables: [0.07, 0.065, 0.08],
  stepSec: 0.11,
  jitter: 0.015,
};

interface AmbienceHandles {
  gain: GainNode;
  rainFilter: BiquadFilterNode;
  hijazBreathGain: GainNode;
  stops: Array<() => void>;
}

type AudioContextCtor = new () => AudioContext;

function getAudioContextConstructor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * 100% procedural Web Audio API sound engine for The Sultan's Ledger.
 * Gracefully degrades to no-op whenever AudioContext is unavailable or blocked.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private ambience: AmbienceHandles | null = null;
  private muted = false;
  private tensionLevel = 0;
  private heartbeatTimer: number | null = null;
  private ambienceStopTimer: number | null = null;
  private lastSealTickAt = 0;

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = getAudioContextConstructor();
    if (!Ctor) return null;

    try {
      const ctx = new Ctor();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.01, ctx.currentTime);
      compressor.release.setValueAtTime(0.2, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(this.muted ? 0 : 0.78, ctx.currentTime);

      compressor.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.compressor = compressor;
      this.masterGain = master;
      this.noiseBuffer = this.buildWhiteNoiseBuffer(ctx, 2.0);
      this.pinkBuffer = this.buildPinkNoiseBuffer(ctx, 3.0);
      return ctx;
    } catch (error) {
      console.warn('[SoundEngine] Failed to initialize AudioContext.', error);
      return null;
    }
  }

  private buildWhiteNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private buildPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private safeStop(node: AudioScheduledSourceNode, when?: number): void {
    try {
      if (when === undefined) {
        node.stop();
      } else {
        node.stop(when);
      }
    } catch (error) {
      console.warn('[SoundEngine] Source already stopped.', error);
    }
  }

  private getReadyBus(): { ctx: AudioContext; out: AudioNode; now: number } | null {
    const ctx = this.ctx;
    const out = this.compressor;
    if (!ctx || !out || this.muted || ctx.state !== 'running') {
      return null;
    }
    return { ctx, out, now: ctx.currentTime };
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch((error: unknown) => {
        console.warn('[SoundEngine] AudioContext resume deferred.', error);
      });
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.78, this.ctx.currentTime, 0.035);
    }
    if (this.muted) {
      this.clearHeartbeat();
    } else if (this.tensionLevel >= 2) {
      this.scheduleHeartbeat();
    }
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  startAmbience(): void {
    const ctx = this.ensureContext();
    const out = this.compressor;
    if (!ctx || !out || !this.pinkBuffer || !this.noiseBuffer || this.ambience) return;

    const now = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(1, now + 1.8);
    bus.connect(out);

    const stops: Array<() => void> = [];

    // Filtered pink rain bed against closed palace shutters
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = this.pinkBuffer;
    rainSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.setValueAtTime(920, now);
    rainFilter.Q.setValueAtTime(0.6, now);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.32, now);

    const rainLfo = ctx.createOscillator();
    rainLfo.type = 'sine';
    rainLfo.frequency.setValueAtTime(0.075, now);
    const rainLfoDepth = ctx.createGain();
    rainLfoDepth.gain.setValueAtTime(220, now);
    rainLfo.connect(rainLfoDepth);
    rainLfoDepth.connect(rainFilter.frequency);

    rainSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(bus);

    // Subtle rain window-patter whisper band
    const hissSource = ctx.createBufferSource();
    hissSource.buffer = this.pinkBuffer;
    hissSource.loop = true;

    const hissBand = ctx.createBiquadFilter();
    hissBand.type = 'bandpass';
    hissBand.frequency.setValueAtTime(2400, now);
    hissBand.Q.setValueAtTime(0.9, now);

    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.09, now);
    hissSource.connect(hissBand);
    hissBand.connect(hissGain);
    hissGain.connect(bus);

    // Dark minor ney-like drone (D2 + A2 warm foundations)
    const droneD = ctx.createOscillator();
    droneD.type = 'triangle';
    droneD.frequency.setValueAtTime(73.42, now);

    const droneA = ctx.createOscillator();
    droneA.type = 'sine';
    droneA.frequency.setValueAtTime(110.0, now);

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(240, now);
    droneFilter.Q.setValueAtTime(1.4, now);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.046, now);

    const droneLfo = ctx.createOscillator();
    droneLfo.type = 'sine';
    droneLfo.frequency.setValueAtTime(0.11, now);
    const droneVibrato = ctx.createGain();
    droneVibrato.gain.setValueAtTime(0.9, now);
    droneLfo.connect(droneVibrato);
    droneVibrato.connect(droneD.frequency);

    droneD.connect(droneFilter);
    droneA.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(bus);

    // Breathy reed overtone (ney whisper centered at D4, nudging toward Eb4 under tension)
    const neyNoise = ctx.createBufferSource();
    neyNoise.buffer = this.noiseBuffer;
    neyNoise.loop = true;

    const neyFilter = ctx.createBiquadFilter();
    neyFilter.type = 'bandpass';
    neyFilter.frequency.setValueAtTime(293.66, now);
    neyFilter.Q.setValueAtTime(26, now);

    const neyBreathGain = ctx.createGain();
    neyBreathGain.gain.setValueAtTime(0.025, now);

    const neySwell = ctx.createOscillator();
    neySwell.type = 'sine';
    neySwell.frequency.setValueAtTime(0.085, now);
    const neySwellDepth = ctx.createGain();
    neySwellDepth.gain.setValueAtTime(0.015, now);
    neySwell.connect(neySwellDepth);
    neySwellDepth.connect(neyBreathGain.gain);

    neyNoise.connect(neyFilter);
    neyFilter.connect(neyBreathGain);
    neyBreathGain.connect(bus);

    // Tension-reactive Eb4 Hijaz reed layer
    const hijazFilter = ctx.createBiquadFilter();
    hijazFilter.type = 'bandpass';
    hijazFilter.frequency.setValueAtTime(311.13, now);
    hijazFilter.Q.setValueAtTime(28, now);

    const hijazBreathGain = ctx.createGain();
    hijazBreathGain.gain.setValueAtTime(this.tensionLevel >= 2 ? 0.032 : 0.0001, now);
    neyNoise.connect(hijazFilter);
    hijazFilter.connect(hijazBreathGain);
    hijazBreathGain.connect(bus);

    const scheduled: AudioScheduledSourceNode[] = [
      rainSource,
      rainLfo,
      hissSource,
      droneD,
      droneA,
      droneLfo,
      neyNoise,
      neySwell,
    ];
    for (const node of scheduled) {
      node.start(now);
      stops.push(() => this.safeStop(node));
    }

    this.ambience = { gain: bus, rainFilter, hijazBreathGain, stops };
  }

  stopAmbience(): void {
    const active = this.ambience;
    if (!active) return;
    this.ambience = null;

    if (this.ctx) {
      const now = this.ctx.currentTime;
      active.gain.gain.cancelScheduledValues(now);
      active.gain.gain.setValueAtTime(Math.max(0.0001, active.gain.gain.value), now);
      active.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      if (this.ambienceStopTimer !== null) {
        window.clearTimeout(this.ambienceStopTimer);
      }
      this.ambienceStopTimer = window.setTimeout(() => {
        this.ambienceStopTimer = null;
        for (const stop of active.stops) stop();
        active.gain.disconnect();
      }, 420);
    } else {
      for (const stop of active.stops) stop();
      active.gain.disconnect();
    }
  }

  playVoiceMurmur(visitorId: string): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out, now } = bus;
    const profile = VOICE_PROFILES[visitorId] ?? DEFAULT_VOICE;

    let cursor = now + 0.01;
    for (const dur of profile.syllables) {
      const variance = (Math.random() - 0.5) * 2 * profile.jitter;
      const pitch = profile.pitchHz * (1 + variance);

      const carrier = ctx.createOscillator();
      carrier.type = 'sawtooth';
      carrier.frequency.setValueAtTime(pitch, cursor);
      carrier.frequency.exponentialRampToValueAtTime(pitch * 0.94, cursor + dur);

      const voiceEnv = ctx.createGain();
      voiceEnv.gain.setValueAtTime(0.0001, cursor);
      voiceEnv.gain.linearRampToValueAtTime(0.032 * (1 - profile.breathMix * 0.45), cursor + 0.018);
      voiceEnv.gain.exponentialRampToValueAtTime(0.0001, cursor + dur + 0.03);

      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;

      const breathEnv = ctx.createGain();
      breathEnv.gain.setValueAtTime(0.0001, cursor);
      breathEnv.gain.linearRampToValueAtTime(0.068 * profile.breathMix, cursor + 0.015);
      breathEnv.gain.exponentialRampToValueAtTime(0.0001, cursor + dur + 0.025);

      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(profile.f1Hz * (1 + variance * 0.6), cursor);
      f1.Q.setValueAtTime(5.5, cursor);

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(profile.f2Hz * (1 - variance * 0.4), cursor);
      f2.Q.setValueAtTime(7.0, cursor);

      const f2Gain = ctx.createGain();
      f2Gain.gain.setValueAtTime(0.6, cursor);

      const mix = ctx.createGain();
      mix.gain.setValueAtTime(1.0, cursor);

      carrier.connect(voiceEnv);
      voiceEnv.connect(mix);
      breath.connect(breathEnv);
      breathEnv.connect(mix);

      mix.connect(f1);
      mix.connect(f2);
      f1.connect(out);
      f2.connect(f2Gain);
      f2Gain.connect(out);

      const offset = Math.random() * 1.4;
      carrier.start(cursor);
      carrier.stop(cursor + dur + 0.04);
      breath.start(cursor, offset, dur + 0.04);

      cursor += profile.stepSec + Math.random() * 0.022;
    }
  }

  playParchment(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out, now } = bus;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.frequency.exponentialRampToValueAtTime(2850, now + 0.09);
    bp.frequency.exponentialRampToValueAtTime(1180, now + 0.24);
    bp.Q.setValueAtTime(1.3, now);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(750, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.055, now + 0.13);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    src.connect(bp);
    bp.connect(hp);
    hp.connect(env);
    env.connect(out);
    src.start(now, Math.random() * 1.2, 0.27);
  }

  playSealHoldTick(progress: number): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out, now } = bus;
    if (now - this.lastSealTickAt < 0.075) return;
    this.lastSealTickAt = now;

    const clamped = Math.max(0, Math.min(1, progress));
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const baseHz = 86 + clamped * 56;
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.82, now + 0.065);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240 + clamped * 220, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.065 + clamped * 0.05, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(lp);
    lp.connect(env);
    env.connect(out);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playSealThump(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out, now } = bus;

    // Carved walnut desk low body
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(118, now);
    body.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0.0001, now);
    bodyEnv.gain.linearRampToValueAtTime(0.42, now + 0.008);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    // Tactile wax crush burst
    const crush = ctx.createBufferSource();
    crush.buffer = this.noiseBuffer;

    const crushLp = ctx.createBiquadFilter();
    crushLp.type = 'lowpass';
    crushLp.frequency.setValueAtTime(760, now);
    crushLp.frequency.exponentialRampToValueAtTime(210, now + 0.11);

    const crushEnv = ctx.createGain();
    crushEnv.gain.setValueAtTime(0.0001, now);
    crushEnv.gain.linearRampToValueAtTime(0.24, now + 0.006);
    crushEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    // Faint brass seal ring tail
    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(512, now);
    const ringEnv = ctx.createGain();
    ringEnv.gain.setValueAtTime(0.0001, now);
    ringEnv.gain.linearRampToValueAtTime(0.024, now + 0.006);
    ringEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    body.connect(bodyEnv);
    bodyEnv.connect(out);
    crush.connect(crushLp);
    crushLp.connect(crushEnv);
    crushEnv.connect(out);
    ring.connect(ringEnv);
    ringEnv.connect(out);

    body.start(now);
    body.stop(now + 0.26);
    crush.start(now, Math.random() * 1.4, 0.13);
    ring.start(now);
    ring.stop(now + 0.3);
  }

  playContradictionInk(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out, now } = bus;

    // Sharp fountain-nib scratch across parchment
    const nib = ctx.createBufferSource();
    nib.buffer = this.noiseBuffer;

    const nibFilter = ctx.createBiquadFilter();
    nibFilter.type = 'bandpass';
    nibFilter.frequency.setValueAtTime(2800, now);
    nibFilter.frequency.exponentialRampToValueAtTime(5100, now + 0.14);
    nibFilter.frequency.exponentialRampToValueAtTime(3200, now + 0.28);
    nibFilter.Q.setValueAtTime(5.2, now);

    const nibEnv = ctx.createGain();
    nibEnv.gain.setValueAtTime(0.0001, now);
    nibEnv.gain.linearRampToValueAtTime(0.14, now + 0.015);
    nibEnv.gain.exponentialRampToValueAtTime(0.04, now + 0.09);
    nibEnv.gain.linearRampToValueAtTime(0.16, now + 0.14);
    nibEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    nib.connect(nibFilter);
    nibFilter.connect(nibEnv);
    nibEnv.connect(out);
    nib.start(now, Math.random() * 1.0, 0.32);

    // Dark Hijaz minor-second sting (D3 + Eb3)
    const freqs = [146.83, 155.56];
    for (let i = 0; i < freqs.length; i += 1) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i], now + 0.04);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(640, now + 0.04);
      lp.frequency.exponentialRampToValueAtTime(200, now + 0.85);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + 0.04);
      env.gain.linearRampToValueAtTime(i === 0 ? 0.1 : 0.065, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

      osc.connect(lp);
      lp.connect(env);
      env.connect(out);
      osc.start(now + 0.04);
      osc.stop(now + 0.95);
    }
  }

  playContradictionReject(): void {
    const bus = this.getReadyBus();
    if (!bus) return;
    const { ctx, out, now } = bus;

    const taps = [
      { delay: 0, startHz: 158, endHz: 112 },
      { delay: 0.085, startHz: 132, endHz: 94 },
    ];
    for (const tap of taps) {
      const at = now + tap.delay;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(tap.startHz, at);
      osc.frequency.exponentialRampToValueAtTime(tap.endHz, at + 0.065);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, at);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, at);
      env.gain.linearRampToValueAtTime(0.11, at + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, at + 0.075);

      osc.connect(lp);
      lp.connect(env);
      env.connect(out);
      osc.start(at);
      osc.stop(at + 0.085);
    }
  }

  playInspectReveal(isClue: boolean): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out, now } = bus;

    // Soft wick / linen shift common to all reveals
    const cloth = ctx.createBufferSource();
    cloth.buffer = this.noiseBuffer;

    const clothBp = ctx.createBiquadFilter();
    clothBp.type = 'bandpass';
    clothBp.frequency.setValueAtTime(isClue ? 1850 : 980, now);
    clothBp.Q.setValueAtTime(1.8, now);

    const clothEnv = ctx.createGain();
    clothEnv.gain.setValueAtTime(0.0001, now);
    clothEnv.gain.linearRampToValueAtTime(isClue ? 0.075 : 0.055, now + 0.03);
    clothEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    cloth.connect(clothBp);
    clothBp.connect(clothEnv);
    clothEnv.connect(out);
    cloth.start(now, Math.random() * 1.4, 0.24);

    if (!isClue) return;

    // Understated cold harmonic shimmer (does not judge guilt, only marks physical detail)
    const tones = [587.33, 622.25];
    for (let i = 0; i < tones.length; i += 1) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tones[i], now + 0.02);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + 0.02);
      env.gain.linearRampToValueAtTime(i === 0 ? 0.032 : 0.018, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

      osc.connect(env);
      env.connect(out);
      osc.start(now + 0.02);
      osc.stop(now + 0.76);
    }
  }

  private playHeartbeatPulse(): void {
    const bus = this.getReadyBus();
    if (!bus) return;
    const { ctx, out, now } = bus;
    const intensity = this.tensionLevel >= 3 ? 0.21 : 0.14;

    const beats = [
      { delay: 0, startHz: 60, endHz: 32, gain: intensity },
      { delay: 0.21, startHz: 52, endHz: 29, gain: intensity * 0.72 },
    ];
    for (const beat of beats) {
      const at = now + beat.delay;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(beat.startHz, at);
      osc.frequency.exponentialRampToValueAtTime(beat.endHz, at + 0.14);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(120, at);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, at);
      env.gain.linearRampToValueAtTime(beat.gain, at + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, at + 0.19);

      osc.connect(lp);
      lp.connect(env);
      env.connect(out);
      osc.start(at);
      osc.stop(at + 0.22);
    }
  }

  private clearHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleHeartbeat(): void {
    this.clearHeartbeat();
    if (this.muted || this.tensionLevel < 2 || typeof window === 'undefined') return;
    const intervalMs = this.tensionLevel >= 3 ? 740 : 980;
    this.playHeartbeatPulse();
    this.heartbeatTimer = window.setInterval(() => {
      this.playHeartbeatPulse();
    }, intervalMs);
  }

  setTension(level: number): void {
    const clamped = Math.max(0, Math.min(3, Math.round(level)));
    if (clamped === this.tensionLevel) return;
    this.tensionLevel = clamped;

    if (this.ctx && this.ambience) {
      const now = this.ctx.currentTime;
      const targetBreath = clamped >= 3 ? 0.05 : clamped === 2 ? 0.032 : clamped === 1 ? 0.012 : 0.0001;
      this.ambience.hijazBreathGain.gain.setTargetAtTime(targetBreath, now, 0.5);
    }

    if (clamped >= 2) {
      this.scheduleHeartbeat();
    } else {
      this.clearHeartbeat();
    }
  }

  playDagger(): void {
    const bus = this.getReadyBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out, now } = bus;

    // Steel draw friction sweep
    const steelNoise = ctx.createBufferSource();
    steelNoise.buffer = this.noiseBuffer;

    const steelBp = ctx.createBiquadFilter();
    steelBp.type = 'bandpass';
    steelBp.frequency.setValueAtTime(2400, now);
    steelBp.frequency.exponentialRampToValueAtTime(6400, now + 0.24);
    steelBp.Q.setValueAtTime(9.5, now);

    const steelEnv = ctx.createGain();
    steelEnv.gain.setValueAtTime(0.0001, now);
    steelEnv.gain.linearRampToValueAtTime(0.22, now + 0.04);
    steelEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    // Metallic ring shimmer
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(1680, now);
    carrier.frequency.exponentialRampToValueAtTime(1420, now + 0.42);

    const mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(620, now);
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(340, now);
    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    const ringEnv = ctx.createGain();
    ringEnv.gain.setValueAtTime(0.0001, now);
    ringEnv.gain.linearRampToValueAtTime(0.055, now + 0.03);
    ringEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    // Short sharp cut-off thud
    const cut = ctx.createOscillator();
    cut.type = 'triangle';
    cut.frequency.setValueAtTime(135, now + 0.26);
    cut.frequency.exponentialRampToValueAtTime(42, now + 0.38);
    const cutEnv = ctx.createGain();
    cutEnv.gain.setValueAtTime(0.0001, now + 0.26);
    cutEnv.gain.linearRampToValueAtTime(0.22, now + 0.27);
    cutEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    steelNoise.connect(steelBp);
    steelBp.connect(steelEnv);
    steelEnv.connect(out);
    carrier.connect(ringEnv);
    ringEnv.connect(out);
    cut.connect(cutEnv);
    cutEnv.connect(out);

    steelNoise.start(now, Math.random() * 1.1, 0.36);
    carrier.start(now);
    carrier.stop(now + 0.5);
    mod.start(now);
    mod.stop(now + 0.5);
    cut.start(now + 0.26);
    cut.stop(now + 0.44);
  }

  playDawnChord(ending: EndingType): void {
    const bus = this.getReadyBus();
    if (!bus) return;
    const { ctx, out, now } = bus;

    const chordMap: Record<EndingType, { notes: number[]; cutoff: number; dur: number; delay: number }> = {
      // D Hijaz resolve: D3, F#3, A3, D4
      IRON_DAWN: { notes: [146.83, 185.0, 220.0, 293.66], cutoff: 900, dur: 3.4, delay: 0.04 },
      // Suspended precarious dawn: D3, A3, Eb4, G4
      FRAGILE_DAWN: { notes: [146.83, 220.0, 311.13, 392.0], cutoff: 760, dur: 3.0, delay: 0.04 },
      // Fractured ambush tritone: D2, Ab2, Eb3, G3
      DAWN_AMBUSH: { notes: [73.42, 103.83, 155.56, 196.0], cutoff: 520, dur: 2.8, delay: 0.04 },
      // Heavy overthrow swell: D2, F2, Ab2, Bb2
      OVERTHROWN: { notes: [73.42, 87.31, 103.83, 116.54], cutoff: 420, dur: 2.8, delay: 0.04 },
      // Solemn cold D2/Eb2/A2 drone swell (dagger already sounded ~900ms prior on admit)
      ASSASSINATED: { notes: [73.42, 77.78, 110.0], cutoff: 320, dur: 2.25, delay: 0.04 },
    };

    const spec = chordMap[ending];
    const startAt = now + spec.delay;
    const isAssassinated = ending === 'ASSASSINATED';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(spec.cutoff * 0.45, startAt);
    filter.frequency.exponentialRampToValueAtTime(spec.cutoff, startAt + (isAssassinated ? 0.55 : 0.7));
    filter.frequency.exponentialRampToValueAtTime(spec.cutoff * (isAssassinated ? 0.3 : 0.35), startAt + spec.dur);
    filter.Q.setValueAtTime(isAssassinated ? 3.2 : 1.6, startAt);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, startAt);
    chordGain.gain.linearRampToValueAtTime(isAssassinated ? 0.135 : 0.11, startAt + (isAssassinated ? 0.42 : 0.55));
    chordGain.gain.exponentialRampToValueAtTime(0.0001, startAt + spec.dur);

    filter.connect(chordGain);
    chordGain.connect(out);

    for (let i = 0; i < spec.notes.length; i += 1) {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(spec.notes[i], startAt);
      // Slight breath detune for organic bowed/reed shimmer
      osc.detune.setValueAtTime((i - 1.5) * 4.5, startAt);

      const partialGain = ctx.createGain();
      partialGain.gain.setValueAtTime(i === 0 ? 0.55 : 0.32, startAt);

      osc.connect(partialGain);
      partialGain.connect(filter);
      osc.start(startAt);
      osc.stop(startAt + spec.dur + 0.08);
    }

    if (isAssassinated && this.noiseBuffer) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      breath.loop = true;

      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = 'bandpass';
      breathFilter.frequency.setValueAtTime(311.13, startAt);
      breathFilter.frequency.exponentialRampToValueAtTime(220.0, startAt + spec.dur);
      breathFilter.Q.setValueAtTime(8.5, startAt);

      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(0.0001, startAt);
      breathGain.gain.linearRampToValueAtTime(0.05, startAt + 0.45);
      breathGain.gain.exponentialRampToValueAtTime(0.0001, startAt + spec.dur);

      breath.connect(breathFilter);
      breathFilter.connect(breathGain);
      breathGain.connect(out);
      breath.start(startAt, Math.random() * 0.8);
      breath.stop(startAt + spec.dur + 0.08);
    }
  }

  dispose(): void {
    this.clearHeartbeat();
    if (this.ambienceStopTimer !== null) {
      window.clearTimeout(this.ambienceStopTimer);
      this.ambienceStopTimer = null;
    }
    this.tensionLevel = 0;
    this.lastSealTickAt = 0;
    const active = this.ambience;
    if (active) {
      this.ambience = null;
      for (const stop of active.stops) stop();
      active.gain.disconnect();
    }

    if (this.compressor) {
      this.compressor.disconnect();
      this.compressor = null;
    }
    if (this.masterGain) {
      this.masterGain.disconnect();
      this.masterGain = null;
    }

    this.noiseBuffer = null;
    this.pinkBuffer = null;

    if (this.ctx) {
      const oldCtx = this.ctx;
      this.ctx = null;
      void oldCtx.close().catch((error: unknown) => {
        console.warn('[SoundEngine] Error closing AudioContext.', error);
      });
    }
  }
}

export const soundEngine = new SoundEngine();
