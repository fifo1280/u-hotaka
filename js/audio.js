// Procedural audio (WebAudio): crowd ambience, fryer sizzle, music box carols, UI sfx
export const Audio = {
  ctx: null, master: null, music: null, sfx: null, sizzleGain: null, started: false,
  init(){
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = this.ctx = new C();
    this.master = ctx.createGain(); this.master.connect(ctx.destination);
    this.music = ctx.createGain(); this.music.connect(this.master);
    this.sfx = ctx.createGain(); this.sfx.connect(this.master);
    // simple reverb via feedback delay
    const d = ctx.createDelay(); d.delayTime.value = .23; const fb = ctx.createGain(); fb.gain.value = .35; const lp = ctx.createBiquadFilter(); lp.frequency.value = 2500;
    d.connect(lp); lp.connect(fb); fb.connect(d); d.connect(this.music); this.reverb = d;
    // noise buffer
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = nb.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < data.length; i++){ const w = Math.random() * 2 - 1; b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0526; data[i] = (b0 + b1 + b2 + w * .1848) * .2; }
    this.noise = nb;
    // crowd murmur: bandpassed pink noise with slow modulation
    const crowd = ctx.createBufferSource(); crowd.buffer = nb; crowd.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = .8;
    const cg = ctx.createGain(); cg.gain.value = .22; const lfo = ctx.createOscillator(); lfo.frequency.value = .13; const lg = ctx.createGain(); lg.gain.value = .08; lfo.connect(lg); lg.connect(cg.gain); lfo.start();
    crowd.connect(bp); bp.connect(cg); cg.connect(this.sfx); crowd.start(); this.crowdGain = cg;
    // fryer sizzle
    const sz = ctx.createBufferSource(); sz.buffer = nb; sz.loop = true; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    this.sizzleGain = ctx.createGain(); this.sizzleGain.gain.value = 0; sz.connect(hp); hp.connect(this.sizzleGain); this.sizzleGain.connect(this.sfx); sz.start();
    // recorded payment sounds (wallet chimes + terminal beep); synth fallbacks stay until they load
    this.samples = {}; for (const [k, v] of [['applepay', 1], ['gpay', 1], ['tapbeep', .8]]){
      fetch('./assets/sfx/' + k + '.mp3?v=10.25.1.1').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(buf => { this.samples[k] = { buf, vol: v }; }).catch(() => {}); }
    this.started = true; this.musicLoop();
  },
  setVolumes(s){ if (!this.ctx) return; this.music.gain.value = s.musicVol * .5; this.sfx.gain.value = s.sfxVol; },
  resume(){ this.ctx?.resume?.(); },
  sizzle(on){ if (this.sizzleGain) this.sizzleGain.gain.setTargetAtTime(on ? .09 + Math.random() * .03 : 0, this.ctx.currentTime, .3); },
  tone(f, t0, dur, type = 'sine', vol = .2, dest){ const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o.connect(g); g.connect(dest || this.sfx); o.start(t0); o.stop(t0 + dur + .05); return g; },
  play(name){
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const sm = this.samples?.[name]; if (sm){ const src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = sm.buf; g.gain.value = sm.vol; src.connect(g); g.connect(this.sfx); src.start(t); return; }
    switch (name){
      case 'click': this.tone(880, t, .06, 'triangle', .08); break;
      case 'cash': [1318, 1760, 2093].forEach((f, i) => this.tone(f, t + i * .07, .4, 'triangle', .12)); break;
      case 'good': [784, 988, 1175].forEach((f, i) => this.tone(f, t + i * .08, .3, 'sine', .12)); break;
      case 'bad': [300, 220].forEach((f, i) => this.tone(f, t + i * .14, .3, 'sawtooth', .06)); break;
      case 'pour': { const s = this.ctx.createBufferSource(); s.buffer = this.noise; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = this.ctx.createGain(); g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .7); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + .8); break; }
      case 'shake': for (let i = 0; i < 6; i++){ const s = this.ctx.createBufferSource(); s.buffer = this.noise; const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5000; const g = this.ctx.createGain(); g.gain.setValueAtTime(.2, t + i * .1); g.gain.exponentialRampToValueAtTime(.001, t + i * .1 + .08); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t + i * .1, Math.random()); s.stop(t + i * .1 + .1); } break;
      case 'bell': [2093, 2637, 3136, 2637].forEach((f, i) => this.tone(f, t + i * .09, .9, 'sine', .07)); break;
      case 'beep': this.tone(2700, t, .16, 'square', .05); this.tone(2700, t, .16, 'sine', .08); break;
      case 'approved': [0, .16].forEach(d => { this.tone(2350, t + d, .11, 'square', .045); this.tone(2350, t + d, .11, 'sine', .07); }); this.tone(3135, t + .34, .35, 'sine', .07); break;
      // phone wallets: a soft bell chime (iOS style) and a bright two-note chirp (Android style), plus the Face ID unlock tick
      case 'applepay': [[1568, 0, .55, .11], [3136, 0, .3, .025], [2093, .085, .7, .1], [4186, .085, .35, .02]].forEach(([f, d, du, v]) => this.tone(f, t + d, du, 'sine', v)); break;
      case 'gpay': [[1319, 0, .12, .09], [1976, .09, .35, .1], [3951, .09, .2, .015]].forEach(([f, d, du, v]) => this.tone(f, t + d, du, 'sine', v)); break;
      case 'tick': this.tone(1500, t, .025, 'square', .025); break;
      case 'decline': [0, .22].forEach(d => { this.tone(220, t + d, .2, 'sawtooth', .06); this.tone(233, t + d, .2, 'square', .03); }); this.tone(155, t + .46, .5, 'sawtooth', .06); break;
      case 'tapbeep': this.play('beep'); break;
      case 'faceid': this.tone(1700, t, .05, 'sine', .05); this.tone(2200, t + .05, .07, 'sine', .04); break;
      case 'key': this.tone(1950, t, .05, 'square', .035); this.tone(1950, t, .05, 'sine', .05); break;
      case 'error': this.tone(330, t, .12, 'square', .05); this.tone(247, t + .13, .2, 'square', .05); break;
      case 'press': this.tone(140, t, .25, 'square', .05); break;
      case 'snip': [0, .07].forEach(d => { const s = this.ctx.createBufferSource(); s.buffer = this.noise; const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3800; f.Q.value = 2; const g = this.ctx.createGain(); g.gain.setValueAtTime(.35, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + .06); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t + d, Math.random()); s.stop(t + d + .08); }); this.tone(2400, t + .07, .05, 'square', .03); break;
      case 'switch': this.tone(420, t, .03, 'square', .09); this.tone(1200, t + .02, .04, 'triangle', .06); break;
      case 'gas': { const s = this.ctx.createBufferSource(); s.buffer = this.noise; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .5); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + .6); this.tone(3000, t, .02, 'square', .05); break; }
      case 'drawer': this.tone(180, t, .12, 'sawtooth', .04); this.tone(2400, t + .12, .25, 'sine', .06); break;
      case 'print': for (let i = 0; i < 8; i++) this.tone(900 + (i % 2) * 140, t + i * .07, .05, 'square', .025); break;
    }
  },
  musicLoop(){
    // music-box carols (public domain): O Tannenbaum & Stille Nacht
    const songs = [
      [[67, 1], [72, .75], [72, .25], [72, 1.5], [74, .5], [76, .75], [76, .25], [76, 1.5], [76, .5], [74, .5], [76, .5], [77, 1], [71, 1], [74, 1], [72, 2]],
      [[67, 1.5], [69, .5], [67, 1], [64, 3], [67, 1.5], [69, .5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3]],
      [[76, .5], [76, .5], [76, 1], [76, .5], [76, .5], [76, 1], [76, .5], [79, .5], [72, .75], [74, .25], [76, 2], [77, .5], [77, .5], [77, .75], [77, .25], [77, .5], [76, .5], [76, .5], [76, .5], [79, .5], [79, .5], [77, .5], [74, .5], [72, 2]],
    ];
    let si = 0;
    const playSong = () => {
      if (!this.ctx) return;
      const song = songs[si++ % songs.length]; const beat = .42; let t = this.ctx.currentTime + .3;
      for (const [n, d] of song){
        const f = 440 * Math.pow(2, (n - 69) / 12);
        const g1 = this.tone(f, t, d * beat * 2.2, 'sine', .09, this.music); g1.connect(this.reverb);
        this.tone(f * 2, t, d * beat * 1.2, 'sine', .025, this.music);
        this.tone(f / 2, t, d * beat * 1.5, 'triangle', .03, this.music);
        t += d * beat;
      }
      setTimeout(playSong, (t - this.ctx.currentTime + 6) * 1000);
    };
    playSong();
  },
};
