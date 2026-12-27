// 音效與震動。全部用 Web Audio 現場合成，沒有音檔。預設關閉，開關存在 localStorage.goshsnd。
const Snd = (() => {
  let on = false, ac = null;
  try { on = localStorage.goshsnd === '1'; } catch (e) {}
  const ctx = () => { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac ??= new A(); if (ac.state === 'suspended') ac.resume(); return ac; };
  const env = (a, t, peak, len) => { const g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(a.destination); return g; };
  const osc = (a, type, f, t, len, out) => { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(out); o.start(t); o.stop(t + len); return o; };
  const noise = (a, t, len, out) => { const b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; s.connect(out); s.start(t); };
  const FX = {
    whistle(a, t) { const g = env(a, t, .12, .8); [2150, 2280].forEach(f => { const o = osc(a, 'square', f, t, .8, g), l = a.createOscillator(), m = a.createGain(); l.frequency.value = 32; m.gain.value = 90; l.connect(m); m.connect(o.frequency); l.start(t); l.stop(t + .8); }); },
    flush(a, t) { const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(220, t + 1.8); f.connect(env(a, t, .5, 1.9)); noise(a, t, 1.9, f); },
    shot(a, t) { [0, .16].forEach(d => { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; f.connect(env(a, t + d, .7, .13)); noise(a, t + d, .13, f); }); },
    step(a, t) { osc(a, 'sine', 90, t, .1, env(a, t, .55, .1)); },
    scrub(a, t) { const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.connect(env(a, t, .22, .1)); noise(a, t, .1, f); },
    knock(a, t) { [0, .17, .34].forEach(d => { osc(a, 'sine', 130, t + d, .12, env(a, t + d, .6, .12)); }); },
    plop(a, t) { const o = osc(a, 'sine', 520, t, .22, env(a, t, .5, .22)); o.frequency.exponentialRampToValueAtTime(110, t + .18); const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900; f.connect(env(a, t + .12, .16, .25)); noise(a, t + .12, .25, f); },
    burst(a, t) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(300, t + .9); f.connect(env(a, t, .6, .95)); noise(a, t, .95, f); this.fart(a, t); },
    fart(a, t) { const o = osc(a, 'sawtooth', 95, t, .5, env(a, t, .22, .5)); for (let i = 1; i < 10; i++) o.frequency.linearRampToValueAtTime(65 + Math.random() * 60, t + i * .05); }
  };
  return {
    get on() { return on; },
    toggle() { on = !on; try { localStorage.goshsnd = on ? '1' : '0'; } catch (e) {} if (on) this.play('whistle'); return on; },
    play(k) { if (!on) return; try { const a = ctx(); if (a) FX[k](a, a.currentTime + .01); } catch (e) {} },
    buzz(p) { if (on && navigator.vibrate) navigator.vibrate(p); }
  };
})();
