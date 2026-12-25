import { mapAmplitudeToMouthOpen } from './petLogic';

/**
 * Cute Cozy-Game Procedural Web Audio Synthesizer
 * Inspired by Animal Crossing (Animalese formant chirps), Slime Rancher (squishy pitch pops),
 * kalimba/toy-piano chimes, music-box lullabies, and plushie foley!
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private danceTimer: number | null = null;
  private danceStep = 0;

  // Voice recording state
  private stream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private isRecording = false;
  private recordAnalyser: AnalyserNode | null = null;
  private recordSource: MediaStreamAudioSourceNode | null = null;
  private playbackSource: AudioBufferSourceNode | null = null;
  private playbackAnalyser: AnalyserNode | null = null;
  private timeData = new Uint8Array(128);

  // Cached short noise buffer for plushie puffs, shaker, crunch & claps
  private noiseBuffer: AudioBuffer | null = null;

  // Synthetic speaking envelope (when using typed phrases or cute chirps)
  private synthSpeakingUntil = 0;
  private synthSpeakStart = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      // Soft warm compressor so stacked swarm chimes & dance loops never clip
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getDest(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    return this.masterGain ?? ctx.destination;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.35);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.noiseBuffer;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopDanceMusic();
      this.stopPlayback();
      try {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public getMouthAmplitude(nowMs: number): number {
    // 1. Live microphone voice-repeat playback analyser
    if (this.playbackAnalyser && this.playbackSource) {
      this.playbackAnalyser.getByteTimeDomainData(this.timeData);
      let sum = 0;
      for (let i = 0; i < this.timeData.length; i++) {
        const v = (this.timeData[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / this.timeData.length);
      return mapAmplitudeToMouthOpen(rms * 1.45);
    }

    // 2. Synthetic speech mouth envelope (bouncy syllable cadence)
    if (nowMs < this.synthSpeakingUntil) {
      const t = (nowMs - this.synthSpeakStart) / 1000;
      const env = Math.pow(Math.sin(t * 16.5) * 0.5 + 0.5, 0.75);
      const syll = Math.sin(t * 5.8) * 0.28 + 0.72;
      return Math.max(0.14, Math.min(1, env * syll * 0.96));
    }

    return 0;
  }

  public isListeningMic(): boolean {
    return this.isRecording;
  }

  public getMicInputLevel(): number {
    if (!this.isRecording || !this.recordAnalyser) return 0;
    this.recordAnalyser.getByteTimeDomainData(this.timeData);
    let sum = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const v = (this.timeData[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / this.timeData.length) * 3.5);
  }

  public async startMicRecording(onAutoStop?: () => void): Promise<boolean> {
    if (this.isRecording) return true;
    const ctx = this.ensureContext();
    if (!ctx || !navigator.mediaDevices?.getUserMedia) return false;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.recordSource = ctx.createMediaStreamSource(this.stream);
      this.recordAnalyser = ctx.createAnalyser();
      this.recordAnalyser.fftSize = 256;
      this.recordSource.connect(this.recordAnalyser);

      this.recordedChunks = [];
      const recorder = new MediaRecorder(this.stream);
      this.mediaRecorder = recorder;
      this.isRecording = true;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) this.recordedChunks.push(ev.data);
      };
      recorder.start();

      window.setTimeout(() => {
        if (this.isRecording && this.mediaRecorder === recorder) {
          onAutoStop?.();
        }
      }, 5500);

      return true;
    } catch {
      this.cleanupMic();
      return false;
    }
  }

  public async stopMicAndRepeat(): Promise<boolean> {
    if (!this.isRecording || !this.mediaRecorder) return false;
    const recorder = this.mediaRecorder;

    const blob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(this.recordedChunks, { type: recorder.mimeType || 'audio/webm' }));
      };
      recorder.stop();
    });

    this.isRecording = false;
    this.cleanupMic();

    if (blob.size < 400 || this.muted) return false;

    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest) return false;

    try {
      const arrayBuf = await blob.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arrayBuf);
      this.stopPlayback();

      const source = ctx.createBufferSource();
      source.buffer = audioBuf;
      source.playbackRate.value = 1.56;

      const highShelf = ctx.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 1500;
      highShelf.gain.value = 4.5;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;

      source.connect(highShelf);
      highShelf.connect(analyser);
      analyser.connect(dest);

      this.playbackSource = source;
      this.playbackAnalyser = analyser;

      source.onended = () => {
        if (this.playbackSource === source) {
          this.playbackSource = null;
          this.playbackAnalyser = null;
        }
      };

      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  public stopPlayback(): void {
    try {
      this.playbackSource?.stop();
    } catch {
      // Already stopped
    }
    this.playbackSource = null;
    this.playbackAnalyser = null;
  }

  private cleanupMic(): void {
    this.isRecording = false;
    try {
      this.recordSource?.disconnect();
    } catch {
      // Ignore
    }
    this.recordSource = null;
    this.recordAnalyser = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.mediaRecorder = null;
  }

  // -------------------------------------------------------------------------
  // Cozy Cute Instrument Building Blocks
  // -------------------------------------------------------------------------

  /** Soft wooden kalimba / marimba tine note (fundamental + shimmering overtone click). */
  private playKalimba(freq: number, delay = 0, duration = 0.42, volume = 0.14): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;

    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(freq, now);
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(volume, now + 0.008);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const tine = ctx.createOscillator();
    const tineGain = ctx.createGain();
    tine.type = 'triangle';
    tine.frequency.setValueAtTime(freq * 3.0, now);
    tineGain.gain.setValueAtTime(volume * 0.28, now);
    tineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    body.connect(bodyGain);
    tine.connect(tineGain);
    bodyGain.connect(dest);
    tineGain.connect(dest);

    body.start(now);
    tine.start(now);
    body.stop(now + duration + 0.02);
    tine.stop(now + 0.045);
  }

  /** Slime Rancher / Nintendo squishy elastic pop with warm low-pass filter. */
  private playSquishPop(
    startFreq: number,
    endFreq: number,
    delay = 0,
    duration = 0.13,
    volume = 0.18
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(45, endFreq), now + duration);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(startFreq, endFreq) * 2.4, now);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft filtered noise puff for crunchy bites, bubble fizz, shakers & plushie taps. */
  private playNoiseBurst(
    filterFreq: number,
    q: number,
    delay = 0,
    duration = 0.06,
    volume = 0.08,
    filterType: BiquadFilterType = 'bandpass'
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(now);
    src.stop(now + duration + 0.015);
  }

  /**
   * Animal-Crossing-style "Doro-ese" vowel formant chirp!
   * Uses a bright triangle carrier routed through a resonant formant bandpass filter
   * with cute upward-then-downward pitch contour.
   */
  private playDoroSyllable(charCode: number, delay: number, pitchScale = 1.0): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;
    // Cute C-major pentatonic high register
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5];
    const base = notes[charCode % notes.length] * pitchScale;

    // Vowel formant map (gives playful o / a / e / i / u personality!)
    const formants = [950, 1450, 1950, 2350, 1180];
    const f1 = formants[charCode % formants.length];

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base * 0.9, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.032);
    osc.frequency.exponentialRampToValueAtTime(base * 1.06, now + 0.072);

    const vibrato = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vibrato.frequency.value = 18;
    vibGain.gain.value = 14;
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f1, now);
    bp.frequency.exponentialRampToValueAtTime(f1 * 1.22, now + 0.045);
    bp.Q.value = 2.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.011);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.078);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(dest);

    osc.start(now);
    vibrato.start(now);
    osc.stop(now + 0.085);
    vibrato.stop(now + 0.085);
  }

  /**
   * True dual-formant cute mascot vocal syllable (`"do"` / `"ro"` / `"ho"`!)
   * Synthesizes a voiced triangle-plus-sine carrier shaped through two vowel formant bandpass filters
   * so Doro genuinely sounds like she's saying `"Do-ro!"` with pitch emotion!
   */
  private playDoroVocalWord(
    syllable: 'do' | 'ro' | 'ho',
    delay: number,
    startHz: number,
    endHz: number,
    dur = 0.125,
    volume = 0.2
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const dest = this.getDest();
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;

    // Tiny soft consonant puff (`d` plosive or `r` flip or `h` breath)
    if (syllable === 'do') {
      this.playNoiseBurst(920, 2.2, delay, 0.028, volume * 0.22, 'bandpass');
    } else if (syllable === 'ro') {
      this.playNoiseBurst(1350, 2.8, delay, 0.032, volume * 0.16, 'bandpass');
    } else {
      this.playNoiseBurst(1900, 1.4, delay, 0.048, volume * 0.18, 'bandpass');
    }

    // Voiced cute mascot glottal oscillator
    const carrier = ctx.createOscillator();
    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(startHz, now);
    carrier.frequency.exponentialRampToValueAtTime(Math.max(120, endHz), now + dur * 0.85);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(startHz, now);
    sub.frequency.exponentialRampToValueAtTime(Math.max(120, endHz), now + dur * 0.85);

    // Subtle kawaii vibrato
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.value = 11;
    vibGain.gain.value = startHz * 0.022;
    vib.connect(vibGain);
    vibGain.connect(carrier.frequency);
    vibGain.connect(sub.frequency);

    // Dual vowel formants for unmistakable warm round `"o"` (`540Hz + 1080Hz`)
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(syllable === 'ro' ? 580 : 500, now);
    f1.frequency.exponentialRampToValueAtTime(syllable === 'ho' ? 620 : 540, now + dur);
    f1.Q.value = 3.2;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(syllable === 'ro' ? 1240 : 980, now);
    f2.frequency.exponentialRampToValueAtTime(syllable === 'ho' ? 1320 : 1080, now + dur);
    f2.Q.value = 3.6;

    const g1 = ctx.createGain();
    g1.gain.value = 0.72;
    const g2 = ctx.createGain();
    g2.gain.value = 0.48;
    const gSub = ctx.createGain();
    gSub.gain.value = 0.32;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.022);
    env.gain.setValueAtTime(volume * 0.88, now + dur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    carrier.connect(f1);
    carrier.connect(f2);
    f1.connect(g1);
    f2.connect(g2);
    sub.connect(gSub);
    g1.connect(env);
    g2.connect(env);
    gSub.connect(env);
    env.connect(dest);

    carrier.start(now);
    sub.start(now);
    vib.start(now);
    carrier.stop(now + dur + 0.02);
    sub.stop(now + dur + 0.02);
    vib.stop(now + dur + 0.02);
  }

  /** Festive sleigh-bell jingle shimmer for Christmas accessories & holiday voice lines! */
  public playJingle(): void {
    if (this.muted) return;
    [0, 0.09, 0.18].forEach((d, idx) => {
      this.playNoiseBurst(5200 + idx * 900, 1.8, d, 0.085, 0.065, 'highpass');
      this.playKalimba(1760 + idx * 220, d, 0.18, 0.055);
    });
  }

  /**
   * Doro's signature voice: she ONLY says "Doro" in wildly different cute moods!
   */
  public speakDoro(
    mood: 'happy' | 'excited' | 'sleepy' | 'boop' | 'hungry' | 'giggly' | 'festive' | 'proud' | 'bonk'
  ): void {
    const nowMs = performance.now();
    this.synthSpeakStart = nowMs;
    this.synthSpeakingUntil = nowMs + (mood === 'excited' || mood === 'festive' ? 780 : 520);

    if (this.muted) return;

    const j = 0.96 + Math.random() * 0.09;
    switch (mood) {
      case 'happy':
        this.playDoroVocalWord('do', 0.0, 440 * j, 520 * j, 0.12, 0.22);
        this.playDoroVocalWord('ro', 0.11, 560 * j, 690 * j, 0.17, 0.24);
        break;
      case 'excited':
        this.playDoroVocalWord('do', 0.0, 520 * j, 620 * j, 0.09, 0.2);
        this.playDoroVocalWord('do', 0.09, 590 * j, 690 * j, 0.09, 0.21);
        this.playDoroVocalWord('do', 0.19, 640 * j, 760 * j, 0.11, 0.23);
        this.playDoroVocalWord('ro', 0.3, 740 * j, 920 * j, 0.2, 0.26);
        break;
      case 'sleepy':
        this.playDoroVocalWord('do', 0.0, 360 * j, 300 * j, 0.2, 0.14);
        this.playDoroVocalWord('ro', 0.21, 310 * j, 225 * j, 0.28, 0.13);
        break;
      case 'boop':
        this.playDoroVocalWord('do', 0.0, 540 * j, 820 * j, 0.09, 0.22);
        this.playDoroVocalWord('ro', 0.085, 860 * j, 990 * j, 0.14, 0.23);
        break;
      case 'hungry':
        this.playDoroVocalWord('do', 0.0, 420 * j, 380 * j, 0.14, 0.18);
        this.playDoroVocalWord('ro', 0.14, 410 * j, 580 * j, 0.18, 0.2);
        break;
      case 'giggly':
        this.playDoroVocalWord('do', 0.0, 560 * j, 640 * j, 0.08, 0.19);
        this.playDoroVocalWord('ro', 0.08, 630 * j, 720 * j, 0.08, 0.19);
        this.playDoroVocalWord('ro', 0.16, 680 * j, 790 * j, 0.09, 0.2);
        this.playDoroVocalWord('ro', 0.25, 760 * j, 880 * j, 0.13, 0.21);
        break;
      case 'festive':
        this.playJingle();
        this.playDoroVocalWord('do', 0.0, 523 * j, 587 * j, 0.11, 0.22);
        this.playDoroVocalWord('ro', 0.11, 659 * j, 698 * j, 0.11, 0.22);
        this.playDoroVocalWord('ho', 0.23, 587 * j, 784 * j, 0.11, 0.21);
        this.playDoroVocalWord('ho', 0.35, 659 * j, 880 * j, 0.16, 0.22);
        break;
      case 'proud':
        this.playDoroVocalWord('do', 0.0, 523 * j, 659 * j, 0.13, 0.24);
        this.playDoroVocalWord('ro', 0.13, 784 * j, 880 * j, 0.24, 0.26);
        this.playKalimba(1046.5, 0.16, 0.32, 0.09);
        break;
      case 'bonk':
        this.playDoroVocalWord('do', 0.0, 480 * j, 360 * j, 0.13, 0.19);
        this.playDoroVocalWord('ro', 0.12, 340 * j, 220 * j, 0.22, 0.18);
        break;
    }
  }

  /**
   * Maps any typed phrase into expressive "Doro" speech!
   */
  public speakCutePhrase(text: string): void {
    const clean = text.trim() || 'Doro!';
    if (clean.includes('?')) {
      this.speakDoro('boop');
    } else if (clean.toLowerCase().includes('ho') || clean.toLowerCase().includes('xmas') || clean.toLowerCase().includes('santa') || clean.toLowerCase().includes('merry')) {
      this.speakDoro('festive');
    } else if (clean.toLowerCase().includes('zzz') || clean.toLowerCase().includes('sleep') || clean.toLowerCase().includes('nap')) {
      this.speakDoro('sleepy');
    } else if (clean.includes('!!') || clean.includes('★')) {
      this.speakDoro('excited');
    } else if (clean.includes('♪') || clean.includes('~')) {
      this.speakDoro('happy');
    } else {
      this.speakDoro('proud');
    }
  }

  // -------------------------------------------------------------------------
  // Character & UI Sound Effects (plushie, tactile, cohesive kawaii palette!)
  // -------------------------------------------------------------------------

  public playUiPop(pitch = 1.0): void {
    this.playSquishPop(480 * pitch, 820 * pitch, 0, 0.075, 0.11);
  }

  public playPet(): void {
    const j = 0.94 + Math.random() * 0.14;
    this.playNoiseBurst(540, 1.2, 0, 0.05, 0.06, 'lowpass');
    this.playKalimba(659.25 * j, 0.0, 0.28, 0.08);
    this.speakDoro('happy');
  }

  public playBoop(): void {
    const j = 0.94 + Math.random() * 0.12;
    this.playSquishPop(580 * j, 190 * j, 0, 0.09, 0.15);
    this.speakDoro('boop');
  }

  public playGiggle(): void {
    this.speakDoro('giggly');
    this.playKalimba(783.99, 0.14, 0.22, 0.06);
  }

  public playHop(): void {
    this.playSquishPop(260, 740, 0, 0.13, 0.14);
    this.speakDoro('excited');
  }

  public playEat(): void {
    [0, 0.14, 0.28].forEach((d, idx) => {
      this.playNoiseBurst(1600 + idx * 240, 2.0, d, 0.065, 0.11);
      this.playSquishPop(360 + idx * 60, 160, d, 0.08, 0.12);
    });
    this.playKalimba(880, 0.44, 0.28, 0.08);
    window.setTimeout(() => this.speakDoro('proud'), 380);
  }

  public playBath(): void {
    // Effervescent soapy bubble pops climbing upward!
    [0, 0.075, 0.15, 0.23, 0.31, 0.4].forEach((d, idx) => {
      const f = 460 + idx * 125 + Math.random() * 90;
      this.playSquishPop(f * 0.72, f * 1.48, d, 0.085, 0.095);
    });
    this.playNoiseBurst(2600, 1.2, 0.02, 0.26, 0.045, 'highpass');
  }

  public playBounce(): void {
    this.playSquishPop(185, 480, 0, 0.13, 0.17);
    this.playSquishPop(260, 690, 0.15, 0.11, 0.11);
    this.playKalimba(659.25, 0.04, 0.2, 0.07);
  }

  public playLevelUp(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, idx) => {
      this.playKalimba(n, idx * 0.072, 0.48, 0.13);
    });
    this.speakDoro('proud');
  }

  public playStartChime(): void {
    this.playKalimba(523.25, 0.0, 0.32, 0.12);
    this.playKalimba(659.25, 0.08, 0.32, 0.12);
    this.playKalimba(1046.5, 0.17, 0.48, 0.14);
  }

  public playLullaby(): void {
    // Cozy music-box bedtime chord (Twinkle-inspired warm descending chime)
    const notes = [783.99, 659.25, 587.33, 523.25];
    notes.forEach((n, idx) => {
      this.playKalimba(n, idx * 0.17, 0.72, 0.1);
    });
    window.setTimeout(() => this.speakDoro('sleepy'), 220);
  }

  // -------------------------------------------------------------------------
  // Minigame Arcade SFX (Flappy Doro & Doro Catch!)
  // -------------------------------------------------------------------------

  public playFlap(): void {
    this.playSquishPop(310, 680, 0, 0.085, 0.14);
    this.playNoiseBurst(1200, 1.4, 0, 0.045, 0.05, 'bandpass');
  }

  public playPipeScore(combo = 0): void {
    const semitones = Math.min(12, combo);
    const ratio = Math.pow(2, semitones / 12);
    this.playKalimba(587.33 * ratio, 0, 0.22, 0.11);
    this.playKalimba(880 * ratio, 0.045, 0.32, 0.12);
  }

  public playOrangePickup(combo = 0): void {
    const ratio = Math.pow(2, Math.min(10, combo) / 12);
    this.playSquishPop(540 * ratio, 980 * ratio, 0, 0.07, 0.12);
    this.playKalimba(1046.5 * ratio, 0.02, 0.26, 0.1);
  }

  public playCrashBonk(): void {
    // Silly cartoon bonk + expressive sad "Do-ro..."!
    this.playSquishPop(440, 95, 0, 0.22, 0.22);
    this.playNoiseBurst(420, 0.9, 0, 0.12, 0.14, 'lowpass');
    this.speakDoro('bonk');
  }

  public playFeverFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, idx) => this.playKalimba(n, idx * 0.055, 0.36, 0.11));
    this.playJingle();
  }

  // -------------------------------------------------------------------------
  // Bouncy Kawaii Kalimba & Shaker Dance Party BGM (128 BPM!)
  // -------------------------------------------------------------------------

  public startDanceMusic(): void {
    if (this.danceTimer !== null || this.muted) return;
    // Cheerful pastel pop progression: C - G - Am - F
    const bassSeq = [
      130.81, 196.0, 130.81, 196.0,
      196.0, 246.94, 196.0, 246.94,
      220.0, 261.63, 220.0, 261.63,
      174.61, 220.0, 174.61, 220.0,
    ];
    const leadSeq = [
      523.25, 659.25, 783.99, 659.25,
      783.99, 880.0, 783.99, 587.33,
      659.25, 880.0, 1046.5, 880.0,
      783.99, 659.25, 587.33, 523.25,
    ];
    this.danceStep = 0;
    this.danceTimer = window.setInterval(() => {
      if (this.muted) return;
      const step = this.danceStep;
      const b = bassSeq[step % bassSeq.length];
      const l = leadSeq[step % leadSeq.length];

      // Soft bouncy kick + bass on quarter notes
      if (step % 2 === 0) {
        this.playSquishPop(b * 2.0, b * 0.85, 0, 0.13, 0.11);
      } else {
        // Light crisp shaker offbeat
        this.playNoiseBurst(5200, 1.5, 0, 0.038, 0.045, 'highpass');
      }

      // Cute kalimba melody line
      this.playKalimba(l, 0, 0.24, 0.085);

      // Tiny sparkling harmony on phrase starts
      if (step % 4 === 0) {
        this.playKalimba(l * 1.25, 0.01, 0.22, 0.045);
      }

      // Occasional cute Doro cheer chirp!
      if (step % 16 === 15) {
        this.playDoroSyllable(3, 0.04, 1.15);
      }

      this.danceStep++;
    }, 234); // ~128 BPM eighth notes!
  }

  public stopDanceMusic(): void {
    if (this.danceTimer !== null) {
      window.clearInterval(this.danceTimer);
      this.danceTimer = null;
    }
  }

  public dispose(): void {
    this.stopDanceMusic();
    this.stopPlayback();
    this.cleanupMic();
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
