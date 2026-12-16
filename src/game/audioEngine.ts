export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private hornOsc1: OscillatorNode | null = null;
  private hornOsc2: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private volume = 0.75;
  private initialized = false;
  private lastDjStep = -1;

  public init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();

      // Engine diesel/petrol dual oscillator
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 46;

      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 23;

      this.engineOsc.connect(filter);
      this.engineSubOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);

      this.engineOsc.start();
      this.engineSubOsc.start();

      // Dual-tone Indian truck/tractor horn
      this.hornGain = this.ctx.createGain();
      this.hornGain.gain.value = 0;
      this.hornOsc1 = this.ctx.createOscillator();
      this.hornOsc2 = this.ctx.createOscillator();
      this.hornOsc1.type = 'sawtooth';
      this.hornOsc2.type = 'sawtooth';
      this.hornOsc1.frequency.value = 340;
      this.hornOsc2.frequency.value = 425;
      this.hornOsc1.connect(this.hornGain);
      this.hornOsc2.connect(this.hornGain);
      this.hornGain.connect(this.ctx.destination);
      this.hornOsc1.start();
      this.hornOsc2.start();

      // Indian Police PCR Jeep Siren
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'triangle';
      this.sirenOsc.frequency.value = 640;
      this.sirenOsc.connect(this.sirenGain);
      this.sirenGain.connect(this.ctx.destination);
      this.sirenOsc.start();

      // Procedural white-noise rain loop
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1100;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;

      whiteNoise.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.ctx.destination);
      whiteNoise.start();

      this.initialized = true;
    } catch {
      // AudioContext unavailable in headless environment
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
  }

  public updateEngine(rpmNormalized: number, isDriving: boolean, isTractor: boolean) {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const baseFreq = isTractor ? 34 : 52;
    const freq = baseFreq + rpmNormalized * (isTractor ? 58 : 115);
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.06);
    const targetGain = isDriving ? (0.045 + rpmNormalized * 0.055) * this.volume : 0;
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
  }

  public setHorn(active: boolean) {
    if (!this.ctx || !this.hornGain) return;
    this.hornGain.gain.setTargetAtTime(active ? 0.14 * this.volume : 0, this.ctx.currentTime, 0.02);
  }

  public setSiren(active: boolean, elapsedSec = 0) {
    if (!this.ctx || !this.sirenGain || !this.sirenOsc) return;
    const now = this.ctx.currentTime;
    if (active) {
      const wave = 0.5 + 0.5 * Math.sin(elapsedSec * 5.2);
      this.sirenOsc.frequency.setTargetAtTime(620 + wave * 260, now, 0.04);
      this.sirenGain.gain.setTargetAtTime(0.065 * this.volume, now, 0.05);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  public updateDjBeat(active: boolean, elapsedSec: number) {
    if (!active) {
      this.lastDjStep = -1;
      return;
    }
    if (!this.ctx || this.volume <= 0.01) return;
    // 140 BPM 8th-note Indian Dhol & Bass groove
    const step = Math.floor(elapsedSec / 0.214);
    if (step === this.lastDjStep) return;
    this.lastDjStep = step;

    const patternIdx = step % 8;
    const now = this.ctx.currentTime;

    // Heavy Dhol bass hit on 0, 3, 4, 6
    if (patternIdx === 0 || patternIdx === 3 || patternIdx === 4 || patternIdx === 6) {
      const kick = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(patternIdx === 0 ? 128 : 108, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      kGain.gain.setValueAtTime(0.18 * this.volume, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      kick.connect(kGain);
      kGain.connect(this.ctx.destination);
      kick.start(now);
      kick.stop(now + 0.17);
    }

    // Punjabi tumbi/synth accent on off-beats
    if (patternIdx === 2 || patternIdx === 5 || patternIdx === 7) {
      const notes = [293.66, 329.63, 392.0];
      const note = notes[patternIdx % notes.length];
      const synth = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      synth.type = 'triangle';
      synth.frequency.setValueAtTime(note, now);
      sGain.gain.setValueAtTime(0.07 * this.volume, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      synth.connect(sGain);
      sGain.connect(this.ctx.destination);
      synth.start(now);
      synth.stop(now + 0.15);
    }
  }

  public setRainLevel(level: number) {
    if (!this.ctx || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(level * 0.08 * this.volume, this.ctx.currentTime, 0.3);
  }

  public playChime(type: 'cash' | 'impact' | 'thunder' | 'win' | 'lose' | 'firework') {
    if (!this.ctx || this.volume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (type === 'cash') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.14 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    } else if (type === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.18 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    } else if (type === 'lose') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.45);
      gain.gain.setValueAtTime(0.14 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'firework') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(1250, now + 0.18);
      gain.gain.setValueAtTime(0.09 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === 'impact') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.18);
      gain.gain.setValueAtTime(0.22 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(65, now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.75);
      gain.gain.setValueAtTime(0.25 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.82);
    }
  }

  public dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.initialized = false;
    }
  }
}
