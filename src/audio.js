// 《寸步 · 墨阵》(INKSTEP) — Procedural Web Audio SFX + Adaptive Google Flow Music (Lyria 4) BGM Engine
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
  const SFX_STORAGE_KEY = 'inkstep_muted_v1';
  const BGM_STORAGE_KEY = 'inkstep_bgm_muted_v1';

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

      // Adaptive BGM state
      this.bgmBusFilter = null;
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

    _ensureAudioContextRaw() {
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.noiseBuffer = this._createNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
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

        this.bgmBusGain = ctx.createGain();
        this.bgmBusGain.gain.value = this.musicMuted ? 0.0001 : 1.0;

        this.bgmBusFilter.connect(this.bgmBusGain);
        this.bgmBusGain.connect(ctx.destination);
      }
      return ctx;
    }

    _pickAudioUrl(spec) {
      if (typeof Audio === 'undefined') return spec.mp3;
      try {
        const probe = new Audio();
        if (probe.canPlayType && probe.canPlayType('audio/ogg; codecs="vorbis"')) {
          return spec.ogg;
        }
      } catch (_) {}
      return spec.mp3;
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
            // Browser autoplay gate: will automatically unlock on first user interaction via unlockMusic()
            this.bgmPlaying = false;
            this._notifyMusicState();
          });
      } else {
        this.bgmUnlocked = true;
        this.bgmPlaying = true;
        this._notifyMusicState();
      }

      // Pause inactive tracks gently after crossfade completes so CPU stays quiet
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
      gain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playHover() {
      const nowMs = Date.now();
      if (nowMs - this.lastHoverAt < 55) return;
      this.lastHoverAt = nowMs;
      this._noise(1400, 900, 3.5, 0.022, 0.025);
    }

    playUiClick() {
      this._tone(520, 420, 0.045, 'triangle', 0.06);
      this._noise(1800, 1200, 2.5, 0.025, 0.03);
    }

    playMove() {
      // Crisp wooden shogi/Go piece placement clack
      this._tone(210, 125, 0.065, 'triangle', 0.14);
      this._noise(1650, 720, 2.4, 0.04, 0.08);
    }

    playStrike() {
      // Ink brush slash + taut metallic edge
      this._noise(2800, 580, 1.8, 0.13, 0.16);
      this._tone(740, 280, 0.09, 'triangle', 0.12);
      this._tone(1174.66, 880, 0.12, 'sine', 0.06, 0.015);
    }

    playDash() {
      // Fast silk-and-blade streak across tiles
      this._noise(3400, 700, 1.4, 0.22, 0.18);
      this._tone(587.33, 880, 0.14, 'sine', 0.08, 0.01);
      this._tone(880, 1174.66, 0.16, 'sine', 0.07, 0.06);
    }

    playPulse() {
      // Deep resonant palm/taiko shockwave
      this._tone(125, 44, 0.24, 'sine', 0.26);
      this._tone(240, 90, 0.14, 'triangle', 0.12);
      this._noise(900, 240, 1.2, 0.19, 0.14);
    }

    playSlam() {
      // Stone wall / unit collision crunch
      this._tone(110, 38, 0.16, 'sine', 0.24);
      this._noise(1100, 320, 1.6, 0.09, 0.15);
    }

    playAbyss() {
      // Hollow ink-well drop + muted splash
      this._tone(420, 88, 0.28, 'sine', 0.16);
      this._noise(620, 180, 2.2, 0.22, 0.1, 0.08);
    }

    playKill(comboIndex = 0) {
      const note = PENTATONIC[Math.min(PENTATONIC.length - 1, 4 + (comboIndex % 5))];
      this._tone(note, note * 0.996, 0.28, 'triangle', 0.11);
      this._tone(note * 2, note * 2, 0.2, 'sine', 0.05, 0.01);
    }

    playFriendlyFire() {
      // Crisp celebratory golden twin-chime
      this._tone(783.99, 783.99, 0.34, 'sine', 0.11, 0);
      this._tone(1174.66, 1174.66, 0.4, 'triangle', 0.1, 0.055);
    }

    playGuard() {
      // Jade resonance ping
      this._tone(587.33, 587.33, 0.22, 'sine', 0.08);
      this._tone(880, 880, 0.26, 'sine', 0.07, 0.035);
    }

    playBlock() {
      this._tone(987.77, 1318.5, 0.14, 'sine', 0.12);
      this._noise(2600, 1800, 4.0, 0.05, 0.06);
    }

    playEnemyAttack() {
      this._noise(1500, 460, 1.9, 0.1, 0.1);
      this._tone(310, 150, 0.09, 'sawtooth', 0.05);
    }

    playExplosion() {
      this._tone(100, 32, 0.34, 'sine', 0.28);
      this._noise(900, 140, 0.9, 0.3, 0.22);
    }

    playPlayerHit() {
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

  return { SoundEngine, BGM_TRACKS };
});
