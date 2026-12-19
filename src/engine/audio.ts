import { AudioSettings, TrackBiome, VehicleDef } from '../data/types';
import { DEFAULT_AUDIO_SETTINGS } from './storage';

export type MusicMood =
  | 'startup'
  | 'menu'
  | 'garage'
  | 'track-select'
  | TrackBiome
  | 'victory'
  | 'defeat'
  | 'silent';

interface MusicPattern {
  bpm: number;
  bassNotes: number[];
  leadNotes: number[];
  arpNotes: number[];
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  tropicalPerc: boolean;
  kickPunch: number;
}

const NOTE_FREQ: Record<string, number> = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, Bb5: 932.33, C6: 1046.5,
};

const N = (name: string): number => NOTE_FREQ[name] ?? 0;

const PATTERNS: Record<Exclude<MusicMood, 'silent'>, MusicPattern> = {
  startup: {
    bpm: 108,
    bassNotes: [N('C2'), 0, N('C2'), 0, N('G2'), 0, N('A2'), 0],
    leadNotes: [N('C5'), 0, N('E5'), 0, N('G5'), 0, N('C6'), 0],
    arpNotes: [N('C4'), N('E4'), N('G4'), N('B4'), N('C5'), N('G4'), N('E4'), N('G4')],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    tropicalPerc: true,
    kickPunch: 0.4,
  },
  menu: {
    bpm: 120,
    bassNotes: [N('C2'), N('C3'), N('G2'), N('G2'), N('A2'), N('A2'), N('F2'), N('G2')],
    leadNotes: [N('E5'), 0, N('G5'), N('A5'), 0, N('G5'), N('E5'), N('D5')],
    arpNotes: [N('C5'), N('E5'), N('G5'), N('E5'), N('A4'), N('C5'), N('E5'), N('G5')],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    tropicalPerc: true,
    kickPunch: 0.65,
  },
  garage: {
    bpm: 98,
    bassNotes: [N('A2'), 0, N('E2'), 0, N('F2'), 0, N('G2'), 0],
    leadNotes: [N('A4'), 0, N('C5'), 0, N('E5'), 0, N('D5'), 0],
    arpNotes: [N('A3'), N('C4'), N('E4'), N('G4'), N('F3'), N('A3'), N('C4'), N('E4')],
    leadWave: 'sine',
    bassWave: 'triangle',
    tropicalPerc: false,
    kickPunch: 0.35,
  },
  'track-select': {
    bpm: 126,
    bassNotes: [N('D2'), N('D2'), N('A2'), N('A2'), N('Bb2'), N('Bb2'), N('C2'), N('A2')],
    leadNotes: [N('D5'), N('F5'), N('A5'), 0, N('G5'), N('F5'), N('E5'), 0],
    arpNotes: [N('D4'), N('F4'), N('A4'), N('D5'), N('Bb3'), N('D4'), N('F4'), N('A4')],
    leadWave: 'square',
    bassWave: 'sawtooth',
    tropicalPerc: true,
    kickPunch: 0.72,
  },
  tropical: {
    bpm: 138,
    bassNotes: [N('C2'), N('C3'), N('C2'), N('G2'), N('A2'), N('A2'), N('F2'), N('G2')],
    leadNotes: [N('G5'), N('E5'), N('C5'), N('G5'), N('A5'), N('G5'), N('E5'), N('D5')],
    arpNotes: [N('C5'), N('E5'), N('G5'), N('C6'), N('A4'), N('C5'), N('E5'), N('G5')],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    tropicalPerc: true,
    kickPunch: 0.9,
  },
  jungle: {
    bpm: 140,
    bassNotes: [N('E2'), N('E2'), N('G2'), N('E2'), N('D2'), N('D2'), N('B2'), N('D2')],
    leadNotes: [N('E5'), N('G5'), N('B5'), 0, N('A5'), N('G5'), N('E5'), N('D5')],
    arpNotes: [N('E4'), N('G4'), N('B4'), N('E5'), N('D4'), N('Fs4'), N('A4'), N('D5')],
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    tropicalPerc: true,
    kickPunch: 0.92,
  },
  volcano: {
    bpm: 146,
    bassNotes: [N('D2'), N('D2'), N('D2'), N('F2'), N('G2'), N('G2'), N('C2'), N('C2')],
    leadNotes: [N('D5'), 0, N('F5'), N('G5'), N('A5'), 0, N('Bb5'), N('A5')],
    arpNotes: [N('D4'), N('A4'), N('D5'), N('F5'), N('C4'), N('G4'), N('C5'), N('E5')],
    leadWave: 'sawtooth',
    bassWave: 'square',
    tropicalPerc: false,
    kickPunch: 1.0,
  },
  snow: {
    bpm: 134,
    bassNotes: [N('Eb3'), N('Eb3'), N('Bb2'), N('Bb2'), N('C2'), N('C2'), N('Ab3'), N('Bb2')],
    leadNotes: [N('G5'), N('Eb5'), N('Bb4'), N('Eb5'), N('F5'), N('G5'), N('Bb5'), N('G5')],
    arpNotes: [N('Eb4'), N('G4'), N('Bb4'), N('Eb5'), N('C4'), N('Eb4'), N('G4'), N('C5')],
    leadWave: 'sine',
    bassWave: 'triangle',
    tropicalPerc: false,
    kickPunch: 0.8,
  },
  ruins: {
    bpm: 136,
    bassNotes: [N('A2'), N('A2'), N('Bb2'), N('A2'), N('G2'), N('G2'), N('F2'), N('E2')],
    leadNotes: [N('A4'), N('Bb4'), N('C5'), N('E5'), N('F5'), N('E5'), N('D5'), N('C5')],
    arpNotes: [N('A4'), N('C5'), N('E5'), N('A5'), N('G4'), N('Bb4'), N('D5'), N('G5')],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    tropicalPerc: true,
    kickPunch: 0.86,
  },
  futuristic: {
    bpm: 150,
    bassNotes: [N('C2'), N('C3'), N('Eb3'), N('G2'), N('Ab3'), N('G2'), N('F2'), N('G2')],
    leadNotes: [N('C5'), N('Eb5'), N('G5'), N('Bb5'), N('C6'), N('Bb5'), N('G5'), N('Eb5')],
    arpNotes: [N('C5'), N('G5'), N('Eb5'), N('G5'), N('Ab4'), N('Eb5'), N('C5'), N('Eb5')],
    leadWave: 'square',
    bassWave: 'sawtooth',
    tropicalPerc: false,
    kickPunch: 1.0,
  },
  victory: {
    bpm: 132,
    bassNotes: [N('C2'), N('C3'), N('F2'), N('G2'), N('A2'), N('F2'), N('G2'), N('G2')],
    leadNotes: [N('C5'), N('E5'), N('G5'), N('C6'), N('A5'), N('G5'), N('E5'), N('C5')],
    arpNotes: [N('C5'), N('E5'), N('G5'), N('C6'), N('F5'), N('A5'), N('C6'), N('G5')],
    leadWave: 'triangle',
    bassWave: 'triangle',
    tropicalPerc: true,
    kickPunch: 0.75,
  },
  defeat: {
    bpm: 92,
    bassNotes: [N('A2'), 0, N('F2'), 0, N('D2'), 0, N('E2'), 0],
    leadNotes: [N('E5'), 0, N('C5'), 0, N('A4'), 0, N('B4'), 0],
    arpNotes: [N('A3'), N('C4'), N('E4'), N('C4'), N('D3'), N('F3'), N('A3'), N('F3')],
    leadWave: 'sine',
    bassWave: 'triangle',
    tropicalPerc: false,
    kickPunch: 0.25,
  },
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private engineBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private uiBus: GainNode | null = null;

  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private mood: MusicMood = 'silent';
  private stepTimer: number | null = null;
  private stepIndex = 0;

  // Adaptive racing params
  private intensity = 0.4;
  private nitroLayerActive = false;
  private finalLapMode = false;
  private isPaused = false;

  // Continuous engine oscillators
  private engineOscMain: OscillatorNode | null = null;
  private engineOscSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineProfile: VehicleDef['engineProfile'] = 'buggy';
  private engineStarted = false;

  // Drift tire squeal continuous node
  private driftNoiseGain: GainNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;

  // Ambient surf/wind bed
  private ambientGain: GainNode | null = null;

  private unlocked = false;

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public applySettings(next: AudioSettings): void {
    this.settings = { ...next };
    this.syncMixerGains();
  }

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.setupBuses();
      this.setupContinuousVoices();
      this.startSequencer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
    this.syncMixerGains();
    return true;
  }

  private setupBuses(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;

    this.masterGain = ctx.createGain();
    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 16000;

    this.musicBus = ctx.createGain();
    this.engineBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.ambientBus = ctx.createGain();
    this.uiBus = ctx.createGain();

    this.musicBus.connect(this.musicFilter);
    this.musicFilter.connect(this.masterGain);
    this.engineBus.connect(this.masterGain);
    this.sfxBus.connect(this.masterGain);
    this.ambientBus.connect(this.masterGain);
    this.uiBus.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);
    this.syncMixerGains();
  }

  private setupContinuousVoices(): void {
    if (!this.ctx || !this.engineBus || !this.sfxBus || !this.ambientBus) return;
    const ctx = this.ctx;

    // Engine layered synth
    this.engineOscMain = ctx.createOscillator();
    this.engineOscSub = ctx.createOscillator();
    this.engineFilter = ctx.createBiquadFilter();
    this.engineGain = ctx.createGain();

    this.engineOscMain.type = 'sawtooth';
    this.engineOscSub.type = 'triangle';
    this.engineOscMain.frequency.value = 62;
    this.engineOscSub.frequency.value = 31;
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 380;
    this.engineFilter.Q.value = 2.4;
    this.engineGain.gain.value = 0.0;

    this.engineOscMain.connect(this.engineFilter);
    this.engineOscSub.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.engineBus);
    this.engineOscMain.start();
    this.engineOscSub.start();
    this.engineStarted = true;

    // Shared noise buffer for drift squeal + surf ambient
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const driftSrc = ctx.createBufferSource();
    driftSrc.buffer = noiseBuffer;
    driftSrc.loop = true;
    this.driftFilter = ctx.createBiquadFilter();
    this.driftFilter.type = 'bandpass';
    this.driftFilter.frequency.value = 1150;
    this.driftFilter.Q.value = 4.2;
    this.driftNoiseGain = ctx.createGain();
    this.driftNoiseGain.gain.value = 0;
    driftSrc.connect(this.driftFilter);
    this.driftFilter.connect(this.driftNoiseGain);
    this.driftNoiseGain.connect(this.sfxBus);
    driftSrc.start();

    const ambSrc = ctx.createBufferSource();
    ambSrc.buffer = noiseBuffer;
    ambSrc.loop = true;
    const ambFilter = ctx.createBiquadFilter();
    ambFilter.type = 'lowpass';
    ambFilter.frequency.value = 420;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.08;
    ambSrc.connect(ambFilter);
    ambFilter.connect(this.ambientGain);
    this.ambientGain.connect(this.ambientBus);
    ambSrc.start();
  }

  private syncMixerGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const mutedMult = this.settings.muted ? 0 : 1;
    const pauseMult = this.isPaused ? 0.34 : 1;

    this.masterGain?.gain.setTargetAtTime(this.settings.master * mutedMult, now, 0.04);
    this.musicBus?.gain.setTargetAtTime(this.settings.music * pauseMult * 0.42, now, 0.08);
    this.engineBus?.gain.setTargetAtTime(
      this.settings.engine * (this.isPaused ? 0.05 : 0.36),
      now,
      0.05
    );
    this.sfxBus?.gain.setTargetAtTime(this.settings.sfx * 0.65, now, 0.03);
    this.ambientBus?.gain.setTargetAtTime(this.settings.ambient * 0.45, now, 0.08);
    this.uiBus?.gain.setTargetAtTime(this.settings.ui * 0.55, now, 0.02);

    if (this.musicFilter) {
      this.musicFilter.frequency.setTargetAtTime(this.isPaused ? 750 : 16000, now, 0.12);
    }
  }

  public setMusicMood(mood: MusicMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.stepIndex = 0;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused && this.driftNoiseGain && this.ctx) {
      this.driftNoiseGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    }
    this.syncMixerGains();
  }

  public setRaceAdaptiveState(params: {
    intensity: number;
    nitroActive: boolean;
    finalLap: boolean;
  }): void {
    this.intensity = Math.max(0, Math.min(1, params.intensity));
    this.nitroLayerActive = params.nitroActive;
    this.finalLapMode = params.finalLap;
  }

  public setEngineProfile(profile: VehicleDef['engineProfile']): void {
    this.engineProfile = profile;
    if (!this.engineOscMain || !this.engineOscSub) return;
    if (profile === 'monster') {
      this.engineOscMain.type = 'sawtooth';
      this.engineOscSub.type = 'square';
    } else if (profile === 'hyper') {
      this.engineOscMain.type = 'sine';
      this.engineOscSub.type = 'triangle';
    } else if (profile === 'drift') {
      this.engineOscMain.type = 'sawtooth';
      this.engineOscSub.type = 'triangle';
    } else {
      this.engineOscMain.type = 'square';
      this.engineOscSub.type = 'sawtooth';
    }
  }

  public updateVehicleAudio(params: {
    active: boolean;
    speedNorm: number; // 0..1.3
    rpmNorm: number; // 0..1
    isDrifting: boolean;
    driftTier: number;
    isIdleShowcase?: boolean;
  }): void {
    if (!this.ctx || !this.engineStarted || !this.engineOscMain || !this.engineOscSub || !this.engineFilter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!params.active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.driftNoiseGain?.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const baseFreqs: Record<VehicleDef['engineProfile'], [number, number, number]> = {
      buggy: [56, 175, 1.0],
      monster: [42, 128, 0.5],
      drift: [64, 215, 0.75],
      hyper: [110, 420, 1.5],
    };
    const [idleHz, maxHz, subRatio] = baseFreqs[this.engineProfile];
    const rpm = Math.max(0.06, Math.min(1.25, params.rpmNorm));
    const targetHz = idleHz + (maxHz - idleHz) * rpm;

    this.engineOscMain.frequency.setTargetAtTime(targetHz, now, 0.04);
    this.engineOscSub.frequency.setTargetAtTime(targetHz * subRatio, now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(
      params.isIdleShowcase ? 240 : 280 + rpm * 1250,
      now,
      0.05
    );
    const targetGain = params.isIdleShowcase ? 0.14 : 0.16 + params.speedNorm * 0.16;
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.05);

    if (this.driftNoiseGain && this.driftFilter) {
      const driftLevel = params.isDrifting && params.speedNorm > 0.18 ? 0.14 + params.driftTier * 0.04 : 0;
      this.driftNoiseGain.gain.setTargetAtTime(driftLevel, now, 0.04);
      this.driftFilter.frequency.setTargetAtTime(950 + params.driftTier * 320, now, 0.05);
    }
  }

  private startSequencer(): void {
    if (this.stepTimer !== null) return;
    const tick = () => {
      this.stepTimer = window.setTimeout(tick, this.getStepMs());
      this.playMusicStep();
    };
    this.stepTimer = window.setTimeout(tick, 140);
  }

  private getStepMs(): number {
    if (this.mood === 'silent') return 200;
    const pattern = PATTERNS[this.mood];
    const bpmBoost = this.finalLapMode ? 10 : 0;
    const bpm = pattern.bpm + bpmBoost;
    return Math.round((60_000 / bpm) / 2); // 8th-note grid
  }

  private playMusicStep(): void {
    if (!this.ctx || !this.musicBus || this.mood === 'silent' || this.settings.muted) return;
    if (this.ctx.state !== 'running') return;

    const pattern = PATTERNS[this.mood];
    const step = this.stepIndex % 8;
    const now = this.ctx.currentTime;

    // Kick on even beats
    if (step % 2 === 0 && pattern.kickPunch > 0.2) {
      this.triggerKick(now, pattern.kickPunch * (0.65 + this.intensity * 0.35));
    }
    // Snare/Rim/Tropical shaker on odd steps
    if (step % 2 === 1) {
      this.triggerHat(now, pattern.tropicalPerc ? 0.12 : 0.07);
    }
    if (step === 2 || step === 6) {
      this.triggerSnare(now, pattern.kickPunch * 0.45);
    }

    // Bassline
    const bassFreq = pattern.bassNotes[step];
    if (bassFreq > 0) {
      this.playTone(
        this.musicBus,
        bassFreq,
        pattern.bassWave,
        now,
        0.16,
        0.24,
        460 + this.intensity * 450
      );
    }

    // Lead melody
    const leadFreq = pattern.leadNotes[step];
    if (leadFreq > 0) {
      this.playTone(this.musicBus, leadFreq, pattern.leadWave, now, 0.19, 0.16, 3600);
    }

    // Adaptive Nitro / Intensity Arpeggio layer
    if (this.nitroLayerActive || this.intensity > 0.55 || this.mood === 'victory') {
      const arpFreq = pattern.arpNotes[step];
      if (arpFreq > 0) {
        const oct = this.nitroLayerActive ? 2 : 1;
        this.playTone(this.musicBus, arpFreq * oct, 'sine', now, 0.11, this.nitroLayerActive ? 0.14 : 0.09, 5200);
      }
    }

    this.stepIndex = (this.stepIndex + 1) % 64;
  }

  private playTone(
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
    cutoffHz = 4000
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private triggerKick(startTime: number, gainAmt: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, startTime);
    osc.frequency.exponentialRampToValueAtTime(40, startTime + 0.12);
    g.gain.setValueAtTime(gainAmt * 0.45, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + 0.16);
  }

  private triggerSnare(startTime: number, gainAmt: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, startTime);
    osc.frequency.exponentialRampToValueAtTime(95, startTime + 0.08);
    g.gain.setValueAtTime(gainAmt * 0.25, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + 0.1);
  }

  private triggerHat(startTime: number, gainAmt: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1600 + ((this.stepIndex * 317) % 600), startTime);
    g.gain.setValueAtTime(gainAmt * 0.18, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.035);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + 0.04);
  }

  // --- Sound Effects ---

  public playUiHover(): void {
    if (!this.ctx || !this.uiBus || this.settings.muted) return;
    this.playTone(this.uiBus, 680, 'sine', this.ctx.currentTime, 0.055, 0.12, 3200);
  }

  public playUiClick(): void {
    if (!this.ctx || !this.uiBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(this.uiBus, 520, 'triangle', now, 0.07, 0.22, 4200);
    this.playTone(this.uiBus, 780, 'sine', now + 0.03, 0.08, 0.16, 4800);
  }

  public playStartupSting(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const chord = [N('C4'), N('E4'), N('G4'), N('C5'), N('G5')];
    chord.forEach((f, idx) => {
      this.playTone(this.sfxBus!, f, 'triangle', now + idx * 0.05, 0.55, 0.18, 5200);
    });
  }

  public playEngineRev(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.exponentialRampToValueAtTime(215, now + 0.38);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.85);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.38);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  public playCountdownTick(isGo: boolean): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    if (isGo) {
      this.playTone(this.sfxBus, N('C5'), 'sawtooth', now, 0.25, 0.28, 5000);
      this.playTone(this.sfxBus, N('G5'), 'triangle', now + 0.05, 0.35, 0.3, 6000);
      this.playTone(this.sfxBus, N('C6'), 'sine', now + 0.1, 0.45, 0.26, 7000);
    } else {
      this.playTone(this.sfxBus, N('G4'), 'triangle', now, 0.18, 0.28, 3500);
    }
  }

  public playNitroBurst(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.28);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playLanding(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playCrash(intensity = 0.8): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const amt = Math.max(0.2, Math.min(1, intensity));
    this.playTone(this.sfxBus, 92, 'sawtooth', now, 0.22, 0.34 * amt, 700);
    this.playTone(this.sfxBus, 142, 'square', now, 0.14, 0.24 * amt, 1100);
  }

  public playCoin(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(this.sfxBus, N('B5'), 'sine', now, 0.08, 0.22, 6500);
    this.playTone(this.sfxBus, N('E6') ?? 1318.5, 'sine', now + 0.06, 0.16, 0.24, 7000);
  }

  public playPowerUpPickup(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [N('C5'), N('E5'), N('G5'), N('C6')].forEach((f, idx) => {
      this.playTone(this.sfxBus!, f, 'triangle', now + idx * 0.04, 0.12, 0.2, 6000);
    });
  }

  public playPowerUpActivate(kind: string): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    if (kind === 'shield') {
      this.playTone(this.sfxBus, 320, 'sine', now, 0.32, 0.24, 3000);
      this.playTone(this.sfxBus, 640, 'triangle', now + 0.06, 0.32, 0.2, 4200);
    } else if (kind === 'lightning') {
      this.playTone(this.sfxBus, 980, 'sawtooth', now, 0.22, 0.26, 6500);
      this.playTone(this.sfxBus, 440, 'square', now + 0.08, 0.25, 0.22, 4800);
    } else {
      this.playTone(this.sfxBus, 460, 'sawtooth', now, 0.2, 0.26, 3800);
      this.playTone(this.sfxBus, 240, 'triangle', now + 0.06, 0.24, 0.24, 2400);
    }
  }

  public playExplosion(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(this.sfxBus, 72, 'sawtooth', now, 0.42, 0.42, 480);
    this.playTone(this.sfxBus, 110, 'square', now + 0.03, 0.32, 0.28, 720);
  }

  public playLap(isFinal: boolean): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const notes = isFinal
      ? [N('E5'), N('G5'), N('B5'), N('E6') ?? 1318.5]
      : [N('C5'), N('E5'), N('G5')];
    notes.forEach((f, idx) => {
      this.playTone(this.sfxBus!, f, 'triangle', now + idx * 0.08, 0.22, 0.26, 6000);
    });
  }

  public playOvertake(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.playTone(this.sfxBus, 440, 'sine', now, 0.08, 0.16, 4000);
    this.playTone(this.sfxBus, 660, 'sine', now + 0.05, 0.12, 0.18, 4600);
  }

  public playUnlock(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [N('C5'), N('E5'), N('G5'), N('B5'), N('C6')].forEach((f, idx) => {
      this.playTone(this.sfxBus!, f, 'triangle', now + idx * 0.07, 0.26, 0.22, 6500);
    });
  }

  public playVictoryFanfare(): void {
    if (!this.ctx || !this.sfxBus || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const melody = [
      [N('C5'), 0],
      [N('E5'), 0.12],
      [N('G5'), 0.24],
      [N('C6'), 0.38],
      [N('G5'), 0.56],
      [N('C6'), 0.72],
    ] as const;
    for (const [f, offset] of melody) {
      this.playTone(this.sfxBus, f, 'triangle', now + offset, 0.34, 0.28, 6500);
    }
  }

  public dispose(): void {
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
