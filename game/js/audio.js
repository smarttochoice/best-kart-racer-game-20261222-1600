// Tiny WebAudio synth: engine hum, item chime, boost whoosh. No files.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function audioInit() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator(); engineOsc.type = "sawtooth";
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filt).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch (e) { ctx = null; }
}
export function audioEngine(speedRatio, drifting) {
  if (!ctx || muted) return;
  engineOsc.frequency.value = 55 + speedRatio * 165 + (drifting ? 30 : 0);
  engineGain.gain.value = 0.015 + speedRatio * 0.03;
}
export function audioStop() { if (engineGain) engineGain.gain.value = 0; }
export function audioMuteToggle() { muted = !muted; if (muted) audioStop(); return muted; }
export function beep(freq, dur = 0.12, type = "square", vol = 0.05) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}
export const sfx = {
  item: () => { beep(880, 0.09); setTimeout(() => beep(1320, 0.12), 70); },
  boost: () => beep(300, 0.3, "sawtooth", 0.04),
  hit: () => beep(140, 0.25, "square", 0.07),
  lap: () => { beep(660, 0.1); setTimeout(() => beep(990, 0.16), 90); },
  count: (go) => beep(go ? 1180 : 520, go ? 0.35 : 0.15, "square", 0.06),
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, "triangle", 0.06), i * 130)),
};
