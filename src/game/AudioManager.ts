import { AudioSettings } from './types';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private started = false;
  private heartbeatTimer = 0;
  private thunderTimer = 14;
  private chasePulseTimer = 0;

  public settings: AudioSettings = {
    masterVolume: 0.75,
    musicVolume: 0.65,
    sfxVolume: 0.85,
    ambienceVolume: 0.7,
    muted: false,
  };

  public ensureStarted(): void {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.masterGain = ctx.createGain();
    this.ambienceGain = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.musicGain = ctx.createGain();

    this.ambienceGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.musicGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    this.applySettings();
    this.startAmbientLayers();
    this.started = true;
  }

  public applySettings(next?: Partial<AudioSettings>): void {
    if (next) {
      this.settings = { ...this.settings, ...next };
    }
    if (!this.ctx || !this.masterGain || !this.ambienceGain || !this.sfxGain || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, t, 0.05);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume, t, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, t, 0.05);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume, t, 0.05);
  }

  private startAmbientLayers(): void {
    if (!this.ctx || !this.ambienceGain) return;

    // Low eerie horror sub-drone
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 44;
    const lp1 = this.ctx.createBiquadFilter();
    lp1.type = 'lowpass';
    lp1.frequency.value = 115;
    const g1 = this.ctx.createGain();
    g1.gain.value = 0.16;
    osc1.connect(lp1).connect(g1).connect(this.ambienceGain);
    osc1.start();

    // Rain & wind filtered noise buffer
    const bufLen = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;

    const rainBp = this.ctx.createBiquadFilter();
    rainBp.type = 'bandpass';
    rainBp.frequency.value = 1400;
    rainBp.Q.value = 0.7;

    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.08;
    rainSrc.connect(rainBp).connect(rainGain).connect(this.ambienceGain);
    rainSrc.start();
  }

  public update(dt: number, monsterDistance: number, isChasing: boolean): void {
    if (!this.started || !this.ctx || this.settings.muted) return;

    // Distant thunder rumble occasionally
    this.thunderTimer -= dt;
    if (this.thunderTimer <= 0) {
      this.thunderTimer = 18 + Math.random() * 24;
      this.playThunder();
    }

    // Heartbeat when monster is close (< 18m)
    if (monsterDistance < 18) {
      const urgency = 1 - Math.min(1, monsterDistance / 18);
      const interval = Math.max(0.36, 1.05 - urgency * 0.65);
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = interval;
        this.playHeartbeat(0.18 + urgency * 0.42);
      }
    }

    // Tense chase music pulse
    if (isChasing) {
      this.chasePulseTimer -= dt;
      if (this.chasePulseTimer <= 0) {
        this.chasePulseTimer = 0.42;
        this.playChasePulse();
      }
    }
  }

  public playFootstep(noiseLevel: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110 + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.08);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.06 + noiseLevel * 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  public playMonsterStep(distance: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const atten = 1 / (1 + distance * 0.14);
    if (atten < 0.04) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(72, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45 * atten, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  public playDoorCreak(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.linearRampToValueAtTime(132, t + 0.24);
    osc.frequency.linearRampToValueAtTime(240, t + 0.45);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520;
    bp.Q.value = 4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(bp).connect(g).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  public playPickup(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.07);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.14, t + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.22);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.24);
    });
  }

  public playPuzzleSuccess(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.08);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.16, t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.35);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.36);
    });
  }

  public playPuzzleError(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.linearRampToValueAtTime(88, t + 0.38);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.44);
  }

  public playJumpscare(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [110, 146.8, 311.1, 622.2].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t + 0.55);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.62);
    });
  }

  private playHeartbeat(vol: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [0, 0.16].forEach((offset, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 58 : 48, t + offset);
      osc.frequency.exponentialRampToValueAtTime(28, t + offset + 0.14);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(vol * (idx === 0 ? 1 : 0.7), t + offset);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.16);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(t + offset);
      osc.stop(t + offset + 0.18);
    });
  }

  private playChasePulse(): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(82.4, t);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(lp).connect(g).connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  private playThunder(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(62, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + 1.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
    osc.connect(g).connect(this.ambienceGain);
    osc.start(t);
    osc.stop(t + 2.0);
  }
}
