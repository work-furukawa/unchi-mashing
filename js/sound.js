// 効果音。音源ファイルは使わず Web Audio で合成する。
window.Sound = (function () {
  'use strict';

  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;

  // ブラウザの制限により、ユーザー操作の中で呼ぶ必要がある。
  function unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctx) {
      ctx = new AudioCtx({ latencyHint: 'interactive' });
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.6;
      const limiter = ctx.createDynamicsCompressor();
      master.connect(limiter).connect(ctx.destination);

      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    // 着信などで止まったあとも、次のタップで復帰させる
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function envelope(start, duration, volume) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(master);
    return gain;
  }

  function tone({ type = 'triangle', from, to = from, delay = 0, duration, volume }) {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    osc.connect(envelope(start, duration, volume));
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function splat(frequency, duration, volume) {
    const start = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(frequency, start);
    filter.frequency.exponentialRampToValueAtTime(120, start + duration);
    source.connect(filter).connect(envelope(start, duration, volume));
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  const ready = () => ctx !== null && !muted;

  function tap(tier) {
    if (!ready()) return;
    // 毎回少し高さを変えて、連打しても単調にならないようにする
    const wobble = 0.88 + Math.random() * 0.24;
    tone({ from: 420 * wobble, to: 130 * wobble, duration: 0.09, volume: 0.5 });
    splat(1400, 0.07, 0.25);

    if (tier === 1) {
      tone({ from: 784, duration: 0.12, volume: 0.35 });
      tone({ from: 1175, delay: 0.07, duration: 0.2, volume: 0.35 });
    } else if (tier === 2) {
      tone({ type: 'sawtooth', from: 170, to: 50, duration: 0.45, volume: 0.4 });
      splat(3500, 0.4, 0.5);
      [523, 659, 784, 1047, 1319].forEach((from, i) => {
        tone({ type: 'square', from, delay: i * 0.07, duration: i === 4 ? 0.5 : 0.14, volume: 0.16 });
      });
    }
  }

  function count() {
    if (ready()) tone({ from: 440, duration: 0.18, volume: 0.45 });
  }

  function go() {
    if (ready()) tone({ from: 880, duration: 0.45, volume: 0.5 });
  }

  function finish(isBest) {
    if (!ready()) return;
    const notes = isBest ? [784, 784, 784, 1047, 1319] : [659, 523];
    notes.forEach((from, i) => {
      tone({ from, delay: i * 0.13, duration: i === notes.length - 1 ? 0.6 : 0.16, volume: 0.4 });
    });
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.6;
  }

  return { unlock, tap, count, go, finish, setMuted };
})();
