// Sound effects made with code (Web Audio), so there are no sound files to download and it works offline.
// Sound only starts after the player clicks or taps, as browsers require.

type Sound = 'jump' | 'land' | 'coin' | 'bonk' | 'shoo' | 'hurt' | 'checkpoint' | 'bounce' | 'crack' | 'swipe' | 'win';

const KEY = 'shadow-paw.muted';

export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = (() => {
    try {
      return localStorage.getItem(KEY) === '1';
    } catch {
      return false;
    }
  })();

  /** Call from a click or key press. */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.35;
    this.master.connect(this.ctx.destination);
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    try {
      localStorage.setItem(KEY, this.muted ? '1' : '0');
    } catch {
      // ignore
    }
    return this.muted;
  }

  private tone(freq: number, to: number, dur: number, type: OscillatorType = 'square', vol = 0.3, delay = 0): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.3, freq = 1200): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  play(s: Sound): void {
    switch (s) {
      case 'jump': return this.tone(320, 640, 0.14, 'square', 0.12);
      case 'land': return this.noise(0.08, 0.25, 400);
      case 'coin': this.tone(988, 988, 0.08, 'square', 0.12); return this.tone(1319, 1319, 0.22, 'square', 0.12, 0.07);
      case 'bonk': return this.tone(500, 180, 0.18, 'triangle', 0.35);
      case 'shoo': this.noise(0.35, 0.25, 1800); return this.tone(400, 1200, 0.3, 'sawtooth', 0.08);
      case 'hurt': return this.tone(440, 110, 0.4, 'sawtooth', 0.15);
      case 'checkpoint': [523, 659, 784].forEach((f, i) => this.tone(f, f, 0.15, 'square', 0.1, i * 0.08)); return;
      case 'bounce': return this.tone(180, 720, 0.25, 'sine', 0.4);
      case 'crack': return this.noise(0.18, 0.3, 2500);
      case 'swipe': return this.noise(0.12, 0.2, 3500);
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, f, 0.18, 'square', 0.11, i * 0.11)); return;
    }
  }
}
