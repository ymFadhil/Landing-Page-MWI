"use client";
import type { GameSound } from "@/three/game";

/** Small synthesised sounds, so there are no audio files to download. */
export class Sounds {
  private ctx: AudioContext | null = null;
  private hiss: { gain: GainNode; src: AudioBufferSourceNode } | null = null;
  private wantHiss = false;
  enabled = false;

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on) {
      this.ctx ??= new AudioContext();
      void this.ctx.resume();
      if (this.wantHiss) this.startHiss();
    } else this.stopHiss();
  }
  private tone(f: number, at: number, len: number, vol: number, type: OscillatorType = "sine", to = f) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  private startHiss() {
    if (this.hiss || !this.ctx) return;
    const c = this.ctx, buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
    let crackle = 0;
    for (let i = 0; i < d.length; i++) {
      if (Math.random() < 0.0009) crackle = 1;
      crackle *= 0.985;
      d[i] = (Math.random() * 2 - 1) * (0.22 + crackle);
    }
    const src = c.createBufferSource(), f = c.createBiquadFilter(), gain = c.createGain();
    src.buffer = buf;
    src.loop = true;
    f.type = "highpass";
    f.frequency.value = 3200;
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(0.09, c.currentTime + 0.4);
    src.connect(f).connect(gain).connect(c.destination);
    src.start();
    this.hiss = { gain, src };
  }
  private stopHiss() {
    if (!this.hiss || !this.ctx) return;
    const { gain, src } = this.hiss, t = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.25);
    src.stop(t + 0.3);
    this.hiss = null;
  }
  play(s: GameSound) {
    if (s === "sizzle-on") this.wantHiss = true;
    if (s === "sizzle-off") this.wantHiss = false;
    if (!this.enabled || !this.ctx) return;
    if (s === "sizzle-on") this.startHiss();
    else if (s === "sizzle-off") this.stopHiss();
    else if (s === "tap") this.tone(210, 0, 0.09, 0.16, "sine", 130);
    else if (s === "good") { this.tone(523, 0, 0.16, 0.12, "triangle"); this.tone(784, 0.09, 0.24, 0.12, "triangle"); }
    else if (s === "bad") this.tone(170, 0, 0.2, 0.12, "triangle", 110);
    else if (s === "flip") { this.tone(300, 0, 0.3, 0.1, "sine", 900); this.tone(120, 0.55, 0.12, 0.2, "sine", 70); }
    else if (s === "win") [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.11, 0.42, 0.11, "triangle"));
  }
  dispose() {
    this.stopHiss();
    void this.ctx?.close();
    this.ctx = null;
  }
}
