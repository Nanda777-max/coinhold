// All sound is synthesised, so there are no audio files to load.
export class Sound {
  constructor() { this.on = true; this.music = true; this.last = {}; this.streak = 0; }
  start() { // browsers only allow this after a tap or key press
    if (this.c) { if (this.c.state === 'suspended') this.c.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      const c = this.c = new AC(); this.out = c.createDynamicsCompressor(); this.out.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.gain.value = this.on ? 0.5 : 0; this.sfx.connect(this.out);
      this.mus = c.createGain(); this.mus.gain.value = this.music ? 0.16 : 0; this.mus.connect(this.out);
      const b = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.step = 0; this.next = c.currentTime + 0.1;
    } catch { this.c = null; }
  }
  set(on, music) { this.on = on; this.music = music; if (this.c) { this.sfx.gain.value = on ? 0.5 : 0; this.mus.gain.value = music ? 0.16 : 0; } }
  ok(k, gap) { const t = this.c ? this.c.currentTime : 0; if (!this.c || !this.on || t - (this.last[k] ?? -9) < gap) return false; this.last[k] = t; return true; }
  tone(f, len, vol = 0.3, type = 'triangle', to = f, at = 0, dest = this.sfx) { const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len + 0.02); }
  hiss(len, vol, f, q = 1, to = f, at = 0, dest = this.sfx) { const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(b).connect(g).connect(dest); s.start(t, Math.random() * 0.7, len + 0.05); }
  event(e) {
    if (!this.c) return;
    const now = this.c.currentTime;
    switch (e.type) {
      case 'coin': case 'collect': if (this.ok('coin', 0.045)) { this.streak = now - (this.sAt || 0) < 0.5 ? Math.min(14, this.streak + 1) : 0; this.sAt = now; const f = 880 * Math.pow(2, this.streak / 12); this.tone(f, 0.09, 0.16, 'square'); this.tone(f * 1.5, 0.13, 0.13, 'triangle', f * 1.5, 0.04); } break;
      case 'pay': if (this.ok('pay', 0.05)) { const f = 420 + 520 * (e.pad.paid / e.pad.cost); this.tone(f, 0.07, 0.18, 'triangle'); } break;
      case 'build': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 0.24, 'triangle', f, i * 0.06)); this.hiss(0.25, 0.3, 300, 1, 120); break;
      case 'shoot': if (e.k === 'ball') { if (this.ok('ball', 0.09)) { this.tone(130, 0.22, 0.4, 'sine', 45); this.hiss(0.18, 0.3, 500, 0.7, 120); } } else if (this.ok('shot' + e.from, e.from === 'hero' ? 0.05 : 0.09)) this.hiss(0.07, e.from === 'hero' ? 0.2 : 0.08, 2600, 2, 900); break;
      case 'zap': if (this.ok('zap', 0.09)) { this.hiss(0.14, 0.24, 5200, 1.5, 1500); this.tone(900, 0.1, 0.07, 'sawtooth', 200); } break;
      case 'hit': if (this.ok('hit', 0.05)) this.tone(e.k === 'orb' ? 1300 : 240, 0.06, 0.12, 'triangle', e.k === 'orb' ? 700 : 120); break;
      case 'kill': if (this.ok('kill', 0.05)) { this.tone(300, 0.13, 0.2, 'triangle', 90); this.hiss(0.08, 0.14, 900, 1, 300); } break;
      case 'melee': if (this.ok('melee', 0.08)) this.hiss(0.06, e.big ? 0.3 : 0.11, e.k === 'gate' ? 420 : 3200, 3, e.k === 'gate' ? 160 : 2100); break;
      case 'boom': case 'slam': if (this.ok('boom', 0.1)) { this.tone(110, 0.45, 0.6, 'sine', 30); this.hiss(0.4, 0.5, 420, 0.6, 70); } break;
      case 'breaker': if (this.ok('breaker', 1.5)) for (let i = 0; i < 3; i++) { this.tone(880, 0.13, 0.26, 'square', 880, i * 0.32); this.tone(587, 0.15, 0.26, 'square', 587, i * 0.32 + 0.15); } break;
      case 'fuse': if (this.ok('fuse', 0.6)) { this.hiss(1.3, 0.26, 4200, 1.2, 7600); this.hiss(0.2, 0.3, 2200, 2, 5200); } break;
      case 'breach': if (this.ok('breach', 0.4)) { this.tone(95, 1.1, 0.7, 'sine', 24); this.tone(140, 0.7, 0.35, 'square', 30); this.hiss(1.2, 0.8, 900, 0.6, 60); this.hiss(0.8, 0.35, 2600, 0.8, 300, 0.12); } break;
      case 'breakerDown': if (this.ok('down', 0.3)) [392, 523, 659, 1047].forEach((f, i) => this.tone(f, i === 3 ? 0.4 : 0.16, 0.24, 'triangle', f, i * 0.09)); break;
      case 'gateBreak': this.hiss(0.5, 0.7, 700, 0.8, 110); this.tone(90, 0.4, 0.5, 'square', 35); break;
      case 'freeze': if (this.ok('ice', 0.2)) [1900, 2400, 3000].forEach((f, i) => this.tone(f, 0.2, 0.08, 'sine', f * 0.8, i * 0.04)); break;
      case 'join': this.tone(440 + e.n * 70, 0.1, 0.22, 'triangle', 520 + e.n * 90); break;
      case 'lend': this.tone(700, 0.09, 0.22, 'triangle', 940); this.tone(1050, 0.16, 0.18, 'triangle', 1050, 0.08); break;
      case 'feed': if (this.ok('feed', 0.22)) this.tone(150, 0.16, 0.26, 'sine', 330); break;
      case 'weak': if (this.ok('weak', 0.12)) this.tone(980, 0.08, 0.1, 'square', 1480); break;
      case 'omen': if (this.ok('omen', 0.4)) [294, 415, 392].forEach((f, i) => this.tone(f, 0.34, 0.2, 'triangle', f, i * 0.14)); break;
      case 'shift': [220, 330, 494].forEach((f, i) => this.tone(f, 0.4, 0.22, 'sawtooth', f * 1.5, i * 0.07)); break;
      case 'wave': [196, 262, e.boss ? 185 : 330].forEach((f, i) => this.tone(f, 0.42, 0.24, 'sawtooth', f, i * 0.16)); break;
      case 'chop': if (this.ok('chop', 0.08)) { this.tone(e.down ? 150 : 260, 0.09, 0.3, 'triangle', 90); this.hiss(0.05, 0.3, 1500, 1.5, 500); if (e.down) this.hiss(0.4, 0.3, 500, 0.8, 140, 0.05); } break;
      case 'cast': if (this.ok('forge', 0.4)) { this.tone(880, 0.26, 0.14, 'triangle', 820); this.tone(1320, 0.2, 0.07, 'triangle', 1250); this.hiss(0.2, 0.1, 2400, 1, 900); } break;
      case 'prick': if (this.ok('prick', 0.12)) { this.tone(240, 0.12, 0.14, 'triangle', 130); this.hiss(0.08, 0.12, 1600, 1, 500); } break;
      case 'spikesGone': this.tone(170, 0.35, 0.25, 'square', 70); this.hiss(0.35, 0.3, 1100, 0.8, 250); break;
      case 'part': [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.26, 0.22, 'triangle', f, i * 0.09)); this.tone(98, 0.7, 0.3, 'square', 60); break;
      case 'fuseLit': this.hiss(1.2, 0.2, 4200, 2, 5200); break;
      case 'cannonFire': this.tone(110, 0.9, 0.6, 'square', 28); this.hiss(0.9, 0.7, 700, 0.6, 70); break;
      case 'crack': this.tone(330, 0.7, 0.35, 'sawtooth', 70); this.tone(1240, 0.8, 0.2, 'triangle', 900); this.hiss(0.6, 0.45, 1500, 0.8, 200); break;
      case 'forge': if (this.ok('forge', 0.5)) { this.tone(1180, 0.22, 0.12, 'triangle', 1120); this.tone(1770, 0.16, 0.06, 'triangle', 1700); } break;
      case 'dig': if (this.ok('dig', 0.4)) { this.tone(700, 0.06, 0.12, 'square', 420); this.hiss(0.08, 0.14, 1800, 2, 700); } break;
      case 'chew': if (this.ok('chew', 0.2)) { this.tone(520, 0.12, 0.16, 'sawtooth', 240); this.hiss(0.12, 0.24, 3400, 3, 1500); } break;
      case 'gnaw': for (let i = 0; i < 3; i++) this.tone(740, 0.12, 0.24, 'square', 740, i * 0.22); break;
      case 'railBreak': this.tone(190, 0.6, 0.45, 'square', 50); this.tone(1400, 0.4, 0.16, 'triangle', 500); this.hiss(0.5, 0.5, 900, 0.8, 130); break;
      case 'railFix': [392, 523, 784].forEach((f, i) => this.tone(f, 0.2, 0.22, 'triangle', f, i * 0.08)); break;
      case 'joined': case 'train': [0, 0.5].forEach((at, i) => { for (const f of [523, 622, 784]) this.tone(f, i ? 0.9 : 0.35, 0.13, 'triangle', f * 0.98, at); this.hiss(i ? 0.8 : 0.3, 0.12, 1600, 1, 1100, at); }); break;
      case 'haul': if (!e.far && this.ok('haul', 0.06)) this.tone(e.good === 'meat' ? 330 : 440, 0.05, 0.13, 'triangle', e.good === 'meat' ? 250 : 360); break;
      case 'sale': if (this.ok('sale', 0.1)) { this.tone(1319, 0.12, 0.2, 'triangle'); this.tone(1760, 0.3, 0.2, 'triangle', 1760, 0.09); } break;
      case 'saw': if (this.ok('saw', 0.3)) { this.tone(420, 0.28, 0.09, 'sawtooth', 620); this.hiss(0.3, 0.14, 2600, 3, 3400); } break;
      case 'steal': [880, 660, 494].forEach((f, i) => this.tone(f, 0.12, 0.26, 'square', f * 0.9, i * 0.09)); break;
      case 'escape': this.tone(330, 0.5, 0.26, 'sawtooth', 110); break;
      case 'huff': if (this.ok('huff', 0.3)) this.tone(260, 0.35, 0.22, 'sawtooth', 120); break;
      case 'bonus': [0, 0.45].forEach((at) => { this.tone(1047, 0.9, 0.3, 'sine', 1040, at); this.tone(2510, 0.5, 0.1, 'sine', 2500, at); }); break;
      case 'alarm': [0, 0.75].forEach((at) => { this.tone(147, 0.7, 0.32, 'sawtooth', 156, at); this.tone(220, 0.7, 0.2, 'sawtooth', 233, at); }); break;
      case 'raid': [196, 262, e.boss ? 185 : 330].forEach((f, i) => this.tone(f, 0.42, 0.24, 'sawtooth', f, i * 0.16)); break;
      case 'calm': [523, 659, 784].forEach((f, i) => this.tone(f, 0.3, 0.22, 'triangle', f, i * 0.09)); break;
      case 'goal': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, 0.26, 'triangle', f, i * 0.1)); break;
      case 'horn': this.tone(147, 0.7, 0.3, 'sawtooth', 156); break;
      case 'heroHurt': if (this.ok('ouch', 0.15)) this.tone(210, 0.12, 0.3, 'square', 110); break;
      case 'heroDown': this.tone(330, 0.6, 0.35, 'triangle', 80); break;
      case 'hallHit': if (this.ok('hall', 0.4)) { this.tone(160, 0.25, 0.4, 'square', 70); this.tone(660, 0.14, 0.18, 'square', 660, 0.05); } break;
      case 'win': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.5, 0.26, 'triangle', f, i * 0.11)); break;
      case 'lose': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.55, 0.28, 'triangle', f * 0.97, i * 0.2)); break;
      case 'click': this.tone(620, 0.06, 0.2, 'triangle', 820); break;
      case 'buy': [660, 880, 1320].forEach((f, i) => this.tone(f, 0.18, 0.22, 'triangle', f, i * 0.06)); break;
      case 'no': this.tone(200, 0.12, 0.2, 'square', 160); break;
    }
  }
  tick(heat) { // a small march; drums join when raiders are on the field
    if (!this.c || !this.music) { if (this.c) this.next = this.c.currentTime + 0.05; return; }
    const c = this.c, sp = 0.17; if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.12) {
      const s = this.step++, at = this.next - c.currentTime, bar = Math.floor(s / 16) % 8, roots = [0, 0, -4, -2, 0, 3, -4, -5], root = roots[bar], N = (n) => 220 * Math.pow(2, (root + n) / 12);
      const arp = [0, 7, 12, 15, 12, 7, 3, 7][s % 8]; if (s % 2 === 0 || heat) this.tone(N(arp), 0.3, 0.26, 'triangle', N(arp), at, this.mus);
      if (s % 8 === 0) this.tone(N(-12), 0.8, 0.5, 'triangle', N(-12), at, this.mus);
      const tune = [null, 19, null, null, 15, null, 14, 12, null, null, 7, null, 12, null, 14, null][s % 16]; if (tune !== null && bar % 4 > 1) this.tone(N(tune), 0.4, 0.2, 'square', N(tune), at, this.mus);
      if (heat) { if (s % 4 === 0) this.tone(110, 0.14, 0.75, 'sine', 45, at, this.mus); if (s % 8 === 4) this.hiss(0.11, 0.5, 1700, 0.8, 900, at, this.mus); if (s % 2) this.hiss(0.03, 0.16, 7000, 2, 6000, at, this.mus); }
      this.next += sp;
    }
  }
}
