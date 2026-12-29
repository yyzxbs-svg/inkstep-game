// 《寸步 · 墨阵》(INKSTEP) — Sampled DSP Combat SFX + Master Mixing Bus + Adaptive Flow BGM Engine
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') {
    root.InkstepAudio = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // D Major / D-Zhi Pentatonic frequencies for harmonious chimes (aligned with the D-pentatonic Flow Music BGM)
  const PENTATONIC = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 1174.66];
  // Pitch multipliers relative to D5 (587.33Hz) for ascending pentatonic kill combos: D5, E5, G5, A5, B5, D6
  const KILL_COMBO_RATIOS = [1.0, 1.1225, 1.3348, 1.4983, 1.6818, 2.0];

  const SFX_STORAGE_KEY = 'inkstep_muted_v1';
  const BGM_STORAGE_KEY = 'inkstep_bgm_muted_v1';

  const SFX_MANIFEST = Object.freeze({
    move: 'assets/audio/sfx/sfx_move',
    strike: 'assets/audio/sfx/sfx_strike',
    strike_empowered: 'assets/audio/sfx/sfx_strike_empowered',
    dash: 'assets/audio/sfx/sfx_dash',
    pulse: 'assets/audio/sfx/sfx_pulse',
    slam: 'assets/audio/sfx/sfx_slam',
    abyss: 'assets/audio/sfx/sfx_abyss',
    kill: 'assets/audio/sfx/sfx_kill',
    friendly_fire: 'assets/audio/sfx/sfx_friendly_fire',
    guard: 'assets/audio/sfx/sfx_guard',
    block: 'assets/audio/sfx/sfx_block',
    enemy_attack: 'assets/audio/sfx/sfx_enemy_attack',
    explosion: 'assets/audio/sfx/sfx_explosion',
    player_hit: 'assets/audio/sfx/sfx_player_hit',
    synergy: 'assets/audio/sfx/sfx_synergy',
    ally_bow: 'assets/audio/sfx/sfx_ally_bow',
  });

  const BGM_TRACKS = Object.freeze({
    sanctuary: {
      id: 'sanctuary',
      title: '墨阵古刹',
      ogg: 'assets/audio/bgm_sanctuary.ogg',
      mp3: 'assets/audio/bgm_sanctuary.mp3',
      baseGain: 0.42,
    },
    boss: {
      id: 'boss',
      title: '墨王终局',
      ogg: 'assets/audio/bgm_boss.ogg',
      mp3: 'assets/audio/bgm_boss.mp3',
      baseGain: 0.46,
    },
  });

  const MOOD_PROFILES = Object.freeze({
    lobby: { gain: 0.72, cutoff: 6200, ramp: 0.65 },
    battle: { gain: 1.0, cutoff: 20000, ramp: 0.55 },
    codex: { gain: 0.72, cutoff: 3400, ramp: 0.4 },
    relic: { gain: 0.52, cutoff: 1450, ramp: 0.55 },
    victory: { gain: 0.28, cutoff: 2800, ramp: 0.7 },
    defeat: { gain: 0.22, cutoff: 950, ramp: 0.85 },
  });

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.lastHoverAt = 0;
      this.muted = false;
      this.musicMuted = false;

      // Master SFX bus & decoded sample cache
      this.sfxBusIn = null;
      this.sfxBuffers = new Map();
      this.sfxLoadStarted = false;
      this.preferOgg = null;

      // Adaptive BGM state
      this.bgmBusFilter = null;
      this.bgmDuckGain = null;
      this.bgmBusGain = null;
      this.bgmDecks = {}; // id -> { el, source, gain, useDirectVolume }
      this.bgmScene = 'sanctuary';
      this.bgmMood = 'battle';
      this.bgmUnlocked = false;
      this.bgmPlaying = false;
      this.bgmStateListener = null;

      try {
        if (typeof localStorage !== 'undefined') {
          this.muted = localStorage.getItem(SFX_STORAGE_KEY) === '1';
          this.musicMuted = localStorage.getItem(BGM_STORAGE_KEY) === '1';
        }
      } catch (_) {
        this.muted = false;
        this.musicMuted = false;
      }
    }

    onMusicStateChange(fn) {
      this.bgmStateListener = typeof fn === 'function' ? fn : null;
    }

    _notifyMusicState() {
      if (this.bgmStateListener) {
        try {
          this.bgmStateListener(this.getMusicState());
        } catch (_) {}
      }
    }

    getMusicState() {
      const track = BGM_TRACKS[this.bgmScene] || BGM_TRACKS.sanctuary;
      return {
        muted: this.musicMuted,
        playing: this.bgmPlaying && !this.musicMuted,
        unlocked: this.bgmUnlocked,
        trackId: track.id,
        trackTitle: track.title,
        mood: this.bgmMood,
      };
    }

    _canPlayOgg() {
      if (this.preferOgg !== null) return this.preferOgg;
      this.preferOgg = false;
      if (typeof Audio !== 'undefined') {
        try {
          const probe = new Audio();
          if (probe.canPlayType && probe.canPlayType('audio/ogg; codecs="vorbis"')) {
            this.preferOgg = true;
          }
        } catch (_) {}
      }
      return this.preferOgg;
    }

    _ensureAudioContextRaw() {
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.noiseBuffer = this._createNoiseBuffer(this.ctx);
        this._buildSfxBus(this.ctx);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.sfxLoadStarted) {
        this.preloadSfx();
      }
      return this.ctx;
    }

    _buildSfxBus(ctx) {
      // Master Combat SFX Bus: Input -> Soft-Clip Saturation -> Tight Compressor -> Dry + Courtyard Room Reverb
      const input = ctx.createGain();
      input.gain.value = 0.96;

      // Subtle warm saturation curve so impacts feel cohesive and punchy
      const shaper = ctx.createWaveShaper();
      const samples = 512;
      const curve = new Float32Array(samples);
      for (let i = 0; i < samples; i++) {
        const x = (i * 2) / samples - 1;
        curve[i] = Math.tanh(x * 1.18) / Math.tanh(1.18);
      }
      shaper.curve = curve;
      shaper.oversample = '2x';

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4.2;
      comp.attack.value = 0.004;
      comp.release.value = 0.095;

      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.94;

      input.connect(shaper);
      shaper.connect(comp);
      comp.connect(dryGain);
      dryGain.connect(ctx.destination);

      // Lightweight algorithmic courtyard early-reflection reverb (240ms)
      try {
        if (typeof ctx.createConvolver === 'function') {
          const convolver = ctx.createConvolver();
          convolver.buffer = this._createCourtyardImpulse(ctx, 0.26);
          const wetFilter = ctx.createBiquadFilter();
          wetFilter.type = 'lowpass';
          wetFilter.frequency.value = 4400;
          const wetGain = ctx.createGain();
          wetGain.gain.value = 0.14;

          comp.connect(convolver);
          convolver.connect(wetFilter);
          wetFilter.connect(wetGain);
          wetGain.connect(ctx.destination);
        }
      } catch (_) {}

      this.sfxBusIn = input;
    }

    _createCourtyardImpulse(ctx, seconds = 0.26) {
      const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, 2.7);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.45 + white * 0.55;
          data[i] = lp * env * 0.42;
        }
      }
      return buf;
    }

    preloadSfx() {
      if (this.sfxLoadStarted || typeof fetch !== 'function') return;
      const ctx = this.ctx;
      if (!ctx) return;
      this.sfxLoadStarted = true;
      const ext = this._canPlayOgg() ? '.ogg' : '.mp3';

      for (const [id, basePath] of Object.entries(SFX_MANIFEST)) {
        const url = basePath + ext;
        fetch(url)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .then((ab) => (ab ? ctx.decodeAudioData(ab.slice(0)) : null))
          .then((decoded) => {
            if (decoded) this.sfxBuffers.set(id, decoded);
          })
          .catch(() => {
            // Silent fallback to procedural synthesis if offline/file missing
          });
      }
    }

    ensureContext() {
      if (this.muted) return null;
      return this._ensureAudioContextRaw();
    }

    _ensureBgmBus() {
      const ctx = this._ensureAudioContextRaw();
      if (!ctx) return null;
      if (!this.bgmBusFilter) {
        this.bgmBusFilter = ctx.createBiquadFilter();
        this.bgmBusFilter.type = 'lowpass';
        this.bgmBusFilter.frequency.value = 20000;
        this.bgmBusFilter.Q.value = 0.7;

        // Dedicated transient sidechain ducking node (independent of mood gain ramps!)
        this.bgmDuckGain = ctx.createGain();
        this.bgmDuckGain.gain.value = 1.0;

        this.bgmBusGain = ctx.createGain();
        this.bgmBusGain.gain.value = this.musicMuted ? 0.0001 : 1.0;

        this.bgmBusFilter.connect(this.bgmDuckGain);
        this.bgmDuckGain.connect(this.bgmBusGain);
        this.bgmBusGain.connect(ctx.destination);
      }
      return ctx;
    }

    // Briefly dips BGM volume on heavy combat impacts so slashes/explosions punch cleanly through
    duckBgm(depth = 0.65, holdSec = 0.09, releaseSec = 0.24) {
      if (this.musicMuted || !this.ctx || !this.bgmDuckGain) return;
      const now = this.ctx.currentTime;
      const g = this.bgmDuckGain.gain;
      const target = Math.max(0.2, Math.min(1.0, depth));
      try {
        g.cancelScheduledValues(now);
        g.setValueAtTime(Math.max(0.2, g.value), now);
        g.linearRampToValueAtTime(target, now + 0.012);
        g.setValueAtTime(target, now + 0.012 + holdSec);
        g.linearRampToValueAtTime(1.0, now + 0.012 + holdSec + releaseSec);
      } catch (_) {}
    }

    _pickAudioUrl(spec) {
      return this._canPlayOgg() ? spec.ogg : spec.mp3;
    }

    _getOrCreateDeck(sceneId) {
      if (typeof Audio === 'undefined') return null;
      if (this.bgmDecks[sceneId]) return this.bgmDecks[sceneId];
      const spec = BGM_TRACKS[sceneId];
      if (!spec) return null;

      const el = new Audio();
      el.src = this._pickAudioUrl(spec);
      el.loop = true;
      el.preload = 'auto';
      el.crossOrigin = 'anonymous';

      const deck = {
        id: sceneId,
        spec,
        el,
        source: null,
        gain: null,
        useDirectVolume: false,
      };

      const ctx = this._ensureBgmBus();
      if (ctx && this.bgmBusFilter && typeof ctx.createMediaElementSource === 'function') {
        try {
          deck.source = ctx.createMediaElementSource(el);
          deck.gain = ctx.createGain();
          deck.gain.gain.value = 0.0001;
          deck.source.connect(deck.gain);
          deck.gain.connect(this.bgmBusFilter);
        } catch (_) {
          deck.useDirectVolume = true;
          el.volume = 0;
        }
      } else {
        deck.useDirectVolume = true;
        el.volume = 0;
      }

      this.bgmDecks[sceneId] = deck;
      return deck;
    }

    _applyDeckGains(fadeSeconds = 1.0) {
      const ctx = this.ctx;
      const profile = MOOD_PROFILES[this.bgmMood] || MOOD_PROFILES.battle;
      const now = ctx ? ctx.currentTime : 0;

      if (ctx && this.bgmBusFilter && this.bgmBusGain) {
        const targetBusGain = this.musicMuted ? 0.0001 : profile.gain;
        const ramp = Math.max(0.05, profile.ramp);
        try {
          this.bgmBusFilter.frequency.cancelScheduledValues(now);
          this.bgmBusFilter.frequency.setValueAtTime(this.bgmBusFilter.frequency.value, now);
          this.bgmBusFilter.frequency.exponentialRampToValueAtTime(profile.cutoff, now + ramp);

          this.bgmBusGain.gain.cancelScheduledValues(now);
          this.bgmBusGain.gain.setValueAtTime(Math.max(0.0001, this.bgmBusGain.gain.value), now);
          this.bgmBusGain.gain.linearRampToValueAtTime(targetBusGain, now + Math.min(ramp, fadeSeconds));
        } catch (_) {}
      }

      for (const id of Object.keys(this.bgmDecks)) {
        const deck = this.bgmDecks[id];
        const isActive = id === this.bgmScene && !this.musicMuted;
        const targetGain = isActive ? deck.spec.baseGain : 0.0001;
        if (deck.gain && ctx) {
          try {
            deck.gain.gain.cancelScheduledValues(now);
            deck.gain.gain.setValueAtTime(Math.max(0.0001, deck.gain.gain.value), now);
            deck.gain.gain.linearRampToValueAtTime(targetGain, now + fadeSeconds);
          } catch (_) {}
        } else {
          deck.el.volume = isActive ? Math.min(1, deck.spec.baseGain * profile.gain) : 0;
        }
      }
    }

    _playActiveDeck(fadeSeconds = 0.9) {
      if (this.musicMuted || typeof Audio === 'undefined') {
        this.bgmPlaying = false;
        this._notifyMusicState();
        return;
      }
      const deck = this._getOrCreateDeck(this.bgmScene);
      if (!deck) return;

      this._applyDeckGains(fadeSeconds);

      const playPromise = deck.el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.bgmUnlocked = true;
            this.bgmPlaying = true;
            this._applyDeckGains(fadeSeconds);
            this._notifyMusicState();
          })
          .catch(() => {
            this.bgmPlaying = false;
            this._notifyMusicState();
          });
      } else {
        this.bgmUnlocked = true;
        this.bgmPlaying = true;
        this._notifyMusicState();
      }

      for (const id of Object.keys(this.bgmDecks)) {
        if (id === this.bgmScene) continue;
        const other = this.bgmDecks[id];
        const delayMs = Math.ceil((fadeSeconds + 0.15) * 1000);
        setTimeout(() => {
          if (this.bgmScene !== id && !other.el.paused) {
            try {
              other.el.pause();
            } catch (_) {}
          }
        }, delayMs);
      }
    }

    unlockMusic() {
      if (typeof window === 'undefined') return;
      this._ensureBgmBus();
      if (this.musicMuted) {
        this.bgmUnlocked = true;
        this._notifyMusicState();
        return;
      }
      if (!this.bgmPlaying) {
        this._playActiveDeck(0.8);
      }
    }

    setMusicScene(sceneId) {
      const next = BGM_TRACKS[sceneId] ? sceneId : 'sanctuary';
      const changed = next !== this.bgmScene;
      this.bgmScene = next;
      if (this.musicMuted) {
        this._notifyMusicState();
        return;
      }
      if (changed || !this.bgmPlaying) {
        this._playActiveDeck(changed ? 1.15 : 0.7);
      } else {
        this._notifyMusicState();
      }
    }

    setMusicMood(mood) {
      const next = MOOD_PROFILES[mood] ? mood : 'battle';
      if (next === this.bgmMood) return;
      this.bgmMood = next;
      this._applyDeckGains(MOOD_PROFILES[next].ramp);
      this._notifyMusicState();
    }

    setMusicMuted(val) {
      this.musicMuted = Boolean(val);
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(BGM_STORAGE_KEY, this.musicMuted ? '1' : '0');
        }
      } catch (_) {}

      if (this.musicMuted) {
        this._applyDeckGains(0.22);
        this.bgmPlaying = false;
        setTimeout(() => {
          if (!this.musicMuted) return;
          for (const deck of Object.values(this.bgmDecks)) {
            try {
              deck.el.pause();
            } catch (_) {}
          }
        }, 260);
      } else {
        this._playActiveDeck(0.45);
      }
      this._notifyMusicState();
      return this.musicMuted;
    }

    toggleMusic() {
      return this.setMusicMuted(!this.musicMuted);
    }

    _createNoiseBuffer(ctx) {
      const length = Math.floor(ctx.sampleRate * 0.6);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setMuted(val) {
      this.muted = Boolean(val);
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(SFX_STORAGE_KEY, this.muted ? '1' : '0');
        }
      } catch (_) {}
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    _playSample(id, { gain = 0.72, rate = 1.0, jitter = 0.045, pan = 0, delay = 0 } = {}) {
      const ctx = this.ensureContext();
      if (!ctx) return false;
      const buf = this.sfxBuffers.get(id);
      if (!buf) return false;

      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const spread = jitter > 0 ? 1 + (Math.random() * 2 - 1) * jitter : 1;
      src.playbackRate.setValueAtTime(Math.max(0.5, Math.min(2.2, rate * spread)), now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, now);

      const dest = this.sfxBusIn || ctx.destination;
      if (pan && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.7, Math.min(0.7, pan)), now);
        src.connect(g);
        g.connect(panner);
        panner.connect(dest);
      } else {
        src.connect(g);
        g.connect(dest);
      }
      src.start(now);
      return true;
    }

    _tone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.012, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxBusIn || ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _noise(freqStart, freqEnd, q, duration, gainPeak, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(q, now);
      filter.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + duration);
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.01, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBusIn || ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playHover() {
      const nowMs = Date.now();
      if (nowMs - this.lastHoverAt < 55) return;
      this.lastHoverAt = nowMs;
      this._noise(1400, 900, 3.5, 0.022, 0.022);
    }

    playUiClick() {
      this._tone(587.33, 440, 0.045, 'triangle', 0.055);
      this._noise(1900, 1100, 2.6, 0.025, 0.028);
    }

    playMove(pan = 0) {
      if (this._playSample('move', { gain: 0.52, jitter: 0.06, pan })) return;
      this._tone(210, 125, 0.065, 'triangle', 0.14);
      this._noise(1650, 720, 2.4, 0.04, 0.08);
    }

    playStrike(pan = 0) {
      this.duckBgm(0.78, 0.05, 0.16);
      if (this._playSample('strike', { gain: 0.78, jitter: 0.055, pan })) return;
      this._noise(2800, 580, 1.8, 0.13, 0.16);
      this._tone(740, 280, 0.09, 'triangle', 0.12);
      this._tone(1174.66, 880, 0.12, 'sine', 0.06, 0.015);
    }

    playEmpoweredStrike(pan = 0) {
      this.duckBgm(0.52, 0.13, 0.28);
      if (this._playSample('strike_empowered', { gain: 0.92, jitter: 0.03, pan })) return;
      this.playStrike(pan);
      this.playFriendlyFire(pan);
    }

    playDash(pan = 0) {
      this.duckBgm(0.76, 0.06, 0.18);
      if (this._playSample('dash', { gain: 0.76, jitter: 0.05, pan })) return;
      this._noise(3400, 700, 1.4, 0.22, 0.18);
      this._tone(587.33, 880, 0.14, 'sine', 0.08, 0.01);
      this._tone(880, 1174.66, 0.16, 'sine', 0.07, 0.06);
    }

    playPulse(pan = 0) {
      this.duckBgm(0.56, 0.12, 0.26);
      if (this._playSample('pulse', { gain: 0.88, jitter: 0.04, pan })) return;
      this._tone(125, 44, 0.24, 'sine', 0.26);
      this._tone(240, 90, 0.14, 'triangle', 0.12);
      this._noise(900, 240, 1.2, 0.19, 0.14);
    }

    playSlam(pan = 0) {
      this.duckBgm(0.64, 0.08, 0.2);
      if (this._playSample('slam', { gain: 0.86, jitter: 0.06, pan })) return;
      this._tone(110, 38, 0.16, 'sine', 0.24);
      this._noise(1100, 320, 1.6, 0.09, 0.15);
    }

    playAbyss(pan = 0) {
      this.duckBgm(0.68, 0.09, 0.22);
      if (this._playSample('abyss', { gain: 0.8, jitter: 0.04, pan })) return;
      this._tone(420, 88, 0.28, 'sine', 0.16);
      this._noise(620, 180, 2.2, 0.22, 0.1, 0.08);
    }

    playKill(comboIndex = 0, pan = 0) {
      this.duckBgm(0.66, 0.08, 0.2);
      const ratio = KILL_COMBO_RATIOS[Math.min(KILL_COMBO_RATIOS.length - 1, Math.max(0, comboIndex))];
      if (this._playSample('kill', { gain: 0.78, rate: ratio, jitter: 0.015, pan })) return;
      const note = PENTATONIC[Math.min(PENTATONIC.length - 1, 4 + (comboIndex % 5))];
      this._tone(note, note * 0.996, 0.28, 'triangle', 0.11);
      this._tone(note * 2, note * 2, 0.2, 'sine', 0.05, 0.01);
    }

    playFriendlyFire(pan = 0) {
      this.duckBgm(0.68, 0.08, 0.2);
      if (this._playSample('friendly_fire', { gain: 0.78, jitter: 0.02, pan })) return;
      this._tone(783.99, 783.99, 0.34, 'sine', 0.11, 0);
      this._tone(1174.66, 1174.66, 0.4, 'triangle', 0.1, 0.055);
    }

    playGuard(pan = 0) {
      if (this._playSample('guard', { gain: 0.7, jitter: 0.025, pan })) return;
      this._tone(587.33, 587.33, 0.22, 'sine', 0.08);
      this._tone(880, 880, 0.26, 'sine', 0.07, 0.035);
    }

    playBlock(pan = 0) {
      this.duckBgm(0.75, 0.06, 0.16);
      if (this._playSample('block', { gain: 0.8, jitter: 0.04, pan })) return;
      this._tone(987.77, 1318.5, 0.14, 'sine', 0.12);
      this._noise(2600, 1800, 4.0, 0.05, 0.06);
    }

    playEnemyAttack(pan = 0) {
      if (this._playSample('enemy_attack', { gain: 0.68, jitter: 0.07, pan })) return;
      this._noise(1500, 460, 1.9, 0.1, 0.1);
      this._tone(310, 150, 0.09, 'sawtooth', 0.05);
    }

    playAllySlash(pan = 0) {
      if (this._playSample('strike', { gain: 0.64, rate: 1.18, jitter: 0.04, pan })) return;
      this.playStrike(pan);
    }

    playAllyBow(pan = 0) {
      if (this._playSample('ally_bow', { gain: 0.72, jitter: 0.05, pan })) return;
      this.playStrike(pan);
    }

    playSynergy(pan = 0) {
      this.duckBgm(0.68, 0.1, 0.24);
      if (this._playSample('synergy', { gain: 0.74, jitter: 0.02, pan })) return;
      this._tone(587.33, 587.33, 0.3, 'sine', 0.09);
      this._tone(880, 880, 0.34, 'triangle', 0.08, 0.04);
      this._tone(1174.66, 1174.66, 0.38, 'sine', 0.07, 0.08);
    }

    playExplosion(pan = 0) {
      this.duckBgm(0.48, 0.15, 0.32);
      if (this._playSample('explosion', { gain: 0.94, jitter: 0.04, pan })) return;
      this._tone(100, 32, 0.34, 'sine', 0.28);
      this._noise(900, 140, 0.9, 0.3, 0.22);
    }

    playPlayerHit(pan = 0) {
      this.duckBgm(0.55, 0.12, 0.26);
      if (this._playSample('player_hit', { gain: 0.88, jitter: 0.04, pan })) return;
      this._tone(150, 58, 0.2, 'triangle', 0.22);
      this._noise(520, 180, 1.5, 0.14, 0.14);
    }

    playUndo() {
      this._tone(659.25, 440, 0.16, 'sine', 0.09);
      this._tone(493.88, 329.63, 0.18, 'triangle', 0.07, 0.05);
    }

    playFloorClear() {
      const notes = [440, 587.33, 659.25, 880];
      notes.forEach((n, idx) => {
        this._tone(n, n, 0.45, 'triangle', 0.09, idx * 0.075);
      });
    }

    playVictory() {
      const notes = [293.66, 440, 587.33, 783.99, 880, 1174.66];
      notes.forEach((n, idx) => {
        this._tone(n, n, 0.75, 'sine', 0.09, idx * 0.085);
        this._tone(n * 0.5, n * 0.5, 0.85, 'triangle', 0.06, idx * 0.085);
      });
    }

    playDefeat() {
      const notes = [392.0, 329.63, 293.66, 220.0];
      notes.forEach((n, idx) => {
        this._tone(n, n * 0.98, 0.45, 'triangle', 0.09, idx * 0.11);
      });
    }
  }

  return { SoundEngine, BGM_TRACKS, SFX_MANIFEST };
});
