/**
 * Studio-grade, 100% copyright-free (royalty-free) procedural Web Audio engine
 * for CYBER SIMULATOR 132.
 */

export type MusicTrackId = 'synthwave' | 'cyberpunk' | 'lofi' | 'utopian';

export interface MusicTrackInfo {
  id: MusicTrackId;
  title: string;
  genre: string;
  bpm: number;
  label: string;
}

export const MUSIC_TRACKS: MusicTrackInfo[] = [
  {
    id: 'synthwave',
    title: '01 CYBER PULSE',
    genre: 'Synthwave',
    bpm: 108,
    label: '01 CYBER PULSE',
  },
  {
    id: 'cyberpunk',
    title: '02 NEON MATRIX',
    genre: 'Dark Techno',
    bpm: 124,
    label: '02 NEON MATRIX',
  },
  {
    id: 'utopian',
    title: '03 DATA STREAM',
    genre: 'Utopian Ambient',
    bpm: 92,
    label: '03 DATA STREAM',
  },
];

const TRACK_STORAGE_KEY = 'cyber_sim_132_music_track';
const VOLUME_STORAGE_KEY = 'cyber_sim_132_music_volume';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createReverbImpulse(ctx: AudioContext, durationSec = 2.2, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      data[i] = lp * env;
    }
  }
  return impulse;
}

function createNoiseBuffer(ctx: AudioContext, durationSec = 1.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

interface TrackPattern {
  bpm: number;
  swing: number;
  chords: number[][];
  bassRoots: number[];
  bassPattern: number[];
  arpPattern: Array<number | null>;
  kickPattern: number[];
  snarePattern: number[];
  hatPattern: number[];
  padTone: 'juno' | 'dark' | 'rhodes' | 'celestial';
  leadTone: 'synth' | 'acid' | 'pluck' | 'bell';
}

const PATTERNS: Record<MusicTrackId, TrackPattern> = {
  synthwave: {
    bpm: 108,
    swing: 0.02,
    chords: [
      [57, 60, 64, 67, 71],
      [53, 57, 60, 64, 69],
      [48, 55, 60, 64, 67],
      [55, 59, 62, 64, 67],
    ],
    bassRoots: [33, 29, 36, 31],
    bassPattern: [1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 3, 2, 0],
    arpPattern: [0, 2, 3, 4, 2, 3, 4, 2, 0, 2, 4, 3, 2, 1, 2, 3],
    kickPattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 0.9, 0, 0, 0, 0, 0, 0, 0, 0.95, 0, 0, 0],
    hatPattern: [0.35, 0.2, 0.55, 0.2, 0.35, 0.2, 0.55, 0.25, 0.35, 0.2, 0.55, 0.2, 0.35, 0.25, 0.6, 0.3],
    padTone: 'juno',
    leadTone: 'synth',
  },
  cyberpunk: {
    bpm: 124,
    swing: 0.0,
    chords: [
      [50, 57, 62, 65],
      [46, 53, 58, 62],
      [48, 55, 60, 64],
      [45, 52, 57, 60],
    ],
    bassRoots: [38, 34, 36, 33],
    bassPattern: [1, 1, 2, 1, 1, 0, 2, 1, 1, 1, 3, 1, 2, 1, 0, 1],
    arpPattern: [0, null, 2, 3, null, 2, 1, 3, 0, 3, null, 2, 3, 2, 1, null],
    kickPattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.45, 0],
    snarePattern: [0, 0, 0, 0, 0.75, 0, 0, 0, 0, 0, 0, 0, 0.85, 0, 0, 0.3],
    hatPattern: [0.25, 0.3, 0.65, 0.3, 0.25, 0.3, 0.65, 0.35, 0.25, 0.3, 0.65, 0.3, 0.25, 0.4, 0.7, 0.4],
    padTone: 'dark',
    leadTone: 'acid',
  },
  lofi: {
    bpm: 82,
    swing: 0.14,
    chords: [
      [53, 56, 60, 63, 67],
      [49, 53, 56, 60, 65],
      [46, 49, 53, 56, 60],
      [48, 52, 55, 58, 63],
    ],
    bassRoots: [41, 37, 34, 36],
    bassPattern: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 3, 0, 0, 0, 1, 0],
    arpPattern: [4, null, null, 2, null, 3, null, null, 4, null, 2, null, 1, null, 3, null],
    kickPattern: [0.9, 0, 0, 0, 0, 0, 0, 0.55, 0, 0, 0.8, 0, 0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 0.7, 0, 0, 0, 0, 0, 0, 0, 0.75, 0, 0, 0],
    hatPattern: [0.35, 0, 0.45, 0.2, 0.35, 0, 0.45, 0.2, 0.35, 0, 0.45, 0.25, 0.35, 0, 0.5, 0.2],
    padTone: 'rhodes',
    leadTone: 'pluck',
  },
  utopian: {
    bpm: 92,
    swing: 0.04,
    chords: [
      [48, 55, 58, 62, 63],
      [44, 51, 55, 56, 60],
      [51, 55, 58, 62, 67],
      [46, 53, 58, 62, 67],
    ],
    bassRoots: [36, 32, 39, 34],
    bassPattern: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 3, 0],
    arpPattern: [0, null, 2, null, 4, null, 3, null, 2, null, 4, null, 3, null, 1, null],
    kickPattern: [0.65, 0, 0, 0, 0, 0, 0, 0, 0.55, 0, 0, 0, 0, 0, 0, 0],
    snarePattern: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.35, 0, 0, 0],
    hatPattern: [0.2, 0, 0.3, 0, 0.2, 0, 0.35, 0, 0.2, 0, 0.3, 0, 0.2, 0, 0.35, 0.15],
    padTone: 'celestial',
    leadTone: 'bell',
  },
};

function loadSavedTrack(): MusicTrackId {
  try {
    if (typeof window === 'undefined') return 'synthwave';
    const raw = window.localStorage.getItem(TRACK_STORAGE_KEY);
    if (raw === 'synthwave' || raw === 'cyberpunk' || raw === 'lofi' || raw === 'utopian') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'synthwave';
}

function loadSavedVolume(): number {
  try {
    if (typeof window === 'undefined') return 0.55;
    const raw = Number(window.localStorage.getItem(VOLUME_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 0.1 && raw <= 1) return raw;
  } catch {
    // ignore
  }
  return 0.55;
}

class CyberAudioEngine {
  private ctx: AudioContext | null = null;
  private musicEnabled = false;
  private sfxEnabled = true;
  private currentTrack: MusicTrackId = loadSavedTrack();
  private volume: number = loadSavedVolume();

  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.setupMasterBus(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private setupMasterBus(ctx: AudioContext): void {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    compressor.release.setValueAtTime(0.18, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.85, ctx.currentTime);

    const musicBus = ctx.createGain();
    musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);

    const reverbNode = ctx.createConvolver();
    reverbNode.buffer = createReverbImpulse(ctx, 2.3, 2.5);
    const reverbSend = ctx.createGain();
    reverbSend.gain.setValueAtTime(0.32, ctx.currentTime);
    reverbSend.connect(reverbNode);
    reverbNode.connect(musicBus);

    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.setValueAtTime(0.375, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(2400, ctx.currentTime);
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.32, ctx.currentTime);
    const delaySend = ctx.createGain();
    delaySend.gain.setValueAtTime(0.24, ctx.currentTime);

    delaySend.connect(delayNode);
    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(musicBus);

    musicBus.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.masterGain = masterGain;
    this.musicBus = musicBus;
    this.reverbNode = reverbNode;
    this.reverbSend = reverbSend;
    this.delayNode = delayNode;
    this.delayFeedback = delayFeedback;
    this.delaySend = delaySend;
    this.noiseBuffer = createNoiseBuffer(ctx, 1.0);
  }

  public isMusicPlaying(): boolean {
    return this.musicEnabled;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public getCurrentTrack(): MusicTrackId {
    return this.currentTrack;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(nextVolume: number): void {
    const clamped = Math.max(0.1, Math.min(1, nextVolume));
    this.volume = clamped;
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // ignore
    }
    if (this.ctx && this.musicBus && this.musicEnabled) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(0.42 * this.volume, now, 0.08);
    }
  }

  public setTrack(trackId: MusicTrackId, autoPlay = true): boolean {
    this.currentTrack = trackId;
    try {
      window.localStorage.setItem(TRACK_STORAGE_KEY, trackId);
    } catch {
      // ignore
    }

    if (this.musicEnabled || autoPlay) {
      this.startMusic();
      return true;
    }
    return false;
  }

  public toggleMusic(): boolean {
    if (this.musicEnabled) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  public toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    return this.sfxEnabled;
  }

  private startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBus) return;

    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }

    const pattern = PATTERNS[this.currentTrack];
    const stepDuration = 60 / pattern.bpm / 4;
    if (this.delayNode) {
      this.delayNode.delayTime.setValueAtTime(stepDuration * 3, ctx.currentTime);
    }

    const now = ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(Math.max(0.0001, this.musicBus.gain.value), now);
    this.musicBus.gain.linearRampToValueAtTime(0.42 * this.volume, now + 0.5);

    this.currentStep = 0;
    this.nextStepTime = now + 0.06;
    this.musicEnabled = true;

    const scheduleAheadTime = 0.16;
    this.schedulerTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicEnabled) return;
      while (this.nextStepTime < this.ctx.currentTime + scheduleAheadTime) {
        this.scheduleStep(this.currentStep, this.nextStepTime);
        const activePattern = PATTERNS[this.currentTrack];
        const baseSixteenth = 60 / activePattern.bpm / 4;
        const isOddStep = this.currentStep % 2 === 1;
        const swingOffset = isOddStep
          ? baseSixteenth * (1 - activePattern.swing)
          : baseSixteenth * (1 + activePattern.swing);
        this.nextStepTime += swingOffset;
        this.currentStep = (this.currentStep + 1) % 64;
      }
    }, 35);
  }

  public stopMusic(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx && this.musicBus) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(0.0001, now, 0.12);
    }
    this.musicEnabled = false;
  }

  private scheduleStep(step64: number, time: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;

    const pattern = PATTERNS[this.currentTrack];
    const barIndex = Math.floor(step64 / 16) % pattern.chords.length;
    const stepInBar = step64 % 16;
    const stepDur = 60 / pattern.bpm / 4;
    const barDur = stepDur * 16;

    const chord = pattern.chords[barIndex];
    const bassRoot = pattern.bassRoots[barIndex];

    if (stepInBar === 0) {
      this.triggerPadChord(ctx, chord, time, barDur * 0.98, pattern.padTone);
    } else if (pattern.padTone === 'rhodes' && stepInBar === 10) {
      this.triggerPadChord(ctx, chord.slice(1), time, stepDur * 5.5, 'rhodes', 0.65);
    }

    const bassHit = pattern.bassPattern[stepInBar];
    if (bassHit > 0) {
      const midi =
        bassHit === 2 ? bassRoot + 12 : bassHit === 3 ? bassRoot + 7 : bassRoot;
      this.triggerBass(ctx, midiToFreq(midi), time, stepDur * 1.4, pattern.padTone);
    }

    const arpIdx = pattern.arpPattern[stepInBar];
    if (arpIdx !== null && arpIdx !== undefined) {
      const noteMidi = chord[arpIdx % chord.length] + 12;
      this.triggerLead(ctx, midiToFreq(noteMidi), time, stepDur * 1.6, pattern.leadTone);
    }

    const kickVel = pattern.kickPattern[stepInBar];
    if (kickVel > 0) {
      this.triggerKick(ctx, time, kickVel, pattern.padTone === 'rhodes');
    }

    const snareVel = pattern.snarePattern[stepInBar];
    if (snareVel > 0) {
      this.triggerSnare(ctx, time, snareVel, pattern.padTone === 'rhodes');
    }

    const hatVel = pattern.hatPattern[stepInBar];
    if (hatVel > 0) {
      this.triggerHiHat(ctx, time, hatVel);
    }
  }

  private triggerPadChord(
    ctx: AudioContext,
    notes: number[],
    time: number,
    duration: number,
    tone: TrackPattern['padTone'],
    velScale = 1
  ): void {
    if (!this.musicBus || !this.reverbSend) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    const gain = ctx.createGain();
    const peak =
      (tone === 'celestial' ? 0.14 : tone === 'rhodes' ? 0.16 : tone === 'juno' ? 0.12 : 0.1) *
      velScale;

    if (tone === 'rhodes') {
      filter.frequency.setValueAtTime(1900, time);
      filter.frequency.exponentialRampToValueAtTime(650, time + duration);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.025);
      gain.gain.exponentialRampToValueAtTime(peak * 0.35, time + duration * 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    } else if (tone === 'celestial') {
      filter.frequency.setValueAtTime(480, time);
      filter.frequency.linearRampToValueAtTime(1650, time + duration * 0.55);
      filter.frequency.linearRampToValueAtTime(620, time + duration);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + duration * 0.32);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.25);
    } else {
      filter.frequency.setValueAtTime(tone === 'juno' ? 1250 : 950, time);
      filter.frequency.exponentialRampToValueAtTime(520, time + duration);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.18);
      gain.gain.setValueAtTime(peak * 0.85, time + duration * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration + 0.12);
    }

    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.reverbSend);

    const perVoice = 1 / Math.max(1, notes.length);
    for (const midi of notes) {
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(perVoice, time);

      if (tone === 'juno' || tone === 'dark') {
        osc.type = 'sawtooth';
        const osc2 = ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq, time);
        osc2.detune.setValueAtTime(6, time);
        osc2.connect(voiceGain);
        osc2.start(time);
        osc2.stop(time + duration + 0.28);
      } else if (tone === 'rhodes') {
        osc.type = 'sine';
        const overtone = ctx.createOscillator();
        const overGain = ctx.createGain();
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, time);
        overGain.gain.setValueAtTime(perVoice * 0.22, time);
        overGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);
        overtone.connect(overGain);
        overGain.connect(filter);
        overtone.start(time);
        overtone.stop(time + 0.32);
      } else {
        osc.type = 'triangle';
        osc.detune.setValueAtTime((Math.random() - 0.5) * 10, time);
      }

      osc.frequency.setValueAtTime(freq, time);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.28);
    }
  }

  private triggerBass(
    ctx: AudioContext,
    freq: number,
    time: number,
    duration: number,
    tone: TrackPattern['padTone']
  ): void {
    if (!this.musicBus) return;

    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = tone === 'rhodes' || tone === 'celestial' ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(tone === 'dark' ? 5.5 : 2.2, time);
    const startCutoff = tone === 'dark' ? 1100 : tone === 'juno' ? 780 : 340;
    filter.frequency.setValueAtTime(startCutoff, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + duration);

    const peak = tone === 'celestial' ? 0.2 : 0.24;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.55, time);

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);

    osc.start(time);
    sub.start(time);
    osc.stop(time + duration + 0.04);
    sub.stop(time + duration + 0.04);
  }

  private triggerLead(
    ctx: AudioContext,
    freq: number,
    time: number,
    duration: number,
    tone: TrackPattern['leadTone']
  ): void {
    if (!this.musicBus || !this.delaySend || !this.reverbSend) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type =
      tone === 'synth'
        ? 'sawtooth'
        : tone === 'acid'
          ? 'square'
          : tone === 'pluck'
            ? 'triangle'
            : 'sine';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(tone === 'acid' ? 6.5 : 1.5, time);
    filter.frequency.setValueAtTime(tone === 'bell' ? 3200 : 2400, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + duration);

    const peak = tone === 'bell' ? 0.085 : tone === 'pluck' ? 0.095 : 0.075;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    gain.connect(this.delaySend);
    gain.connect(this.reverbSend);

    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private triggerKick(ctx: AudioContext, time: number, velocity: number, soft: boolean): void {
    if (!this.musicBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(soft ? 115 : 155, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + (soft ? 0.14 : 0.11));

    gain.gain.setValueAtTime(0.36 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private triggerSnare(ctx: AudioContext, time: number, velocity: number, rimStyle: boolean): void {
    if (!this.musicBus || !this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(rimStyle ? 1900 : 1450, time);
    filter.Q.setValueAtTime(rimStyle ? 2.2 : 0.85, time);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.16 * velocity, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + (rimStyle ? 0.09 : 0.17));

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.musicBus);
    if (this.reverbSend && !rimStyle) {
      noiseGain.connect(this.reverbSend);
    }

    noise.start(time);
    noise.stop(time + 0.2);

    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(rimStyle ? 340 : 210, time);
    body.frequency.exponentialRampToValueAtTime(110, time + 0.07);
    bodyGain.gain.setValueAtTime(0.14 * velocity, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
    body.connect(bodyGain);
    bodyGain.connect(this.musicBus);
    body.start(time);
    body.stop(time + 0.09);
  }

  private triggerHiHat(ctx: AudioContext, time: number, velocity: number): void {
    if (!this.musicBus || !this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7200, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055 * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicBus);
    noise.start(time);
    noise.stop(time + 0.055);
  }

  public playTone(type: 'command' | 'success' | 'error' | 'complete'): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    if (type === 'command') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.04);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    if (type === 'error') {
      [185, 138].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(920, now);
        const start = now + idx * 0.07;
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.linearRampToValueAtTime(freq * 0.85, start + 0.09);
        gain.gain.setValueAtTime(0.06, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(start);
        osc.stop(start + 0.12);
      });
      return;
    }

    if (type === 'success') {
      const notes = [659.25, 987.77, 1318.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(t);
        osc.stop(t + 0.24);
      });
      return;
    }

    const fanfare = [523.25, 659.25, 783.99, 987.77, 1046.5];
    fanfare.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.065;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.065, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      o.connect(g);
      g.connect(this.masterGain!);
      if (this.reverbNode) {
        const revGain = ctx.createGain();
        revGain.gain.setValueAtTime(0.3, t);
        g.connect(revGain);
        revGain.connect(this.reverbNode);
      }
      o.start(t);
      o.stop(t + 0.5);
    });
  }
}

export const cyberAudio = new CyberAudioEngine();
