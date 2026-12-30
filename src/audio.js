// 《寸步 · 墨阵》(INKSTEP) — Warm Acoustic Xianzhou SFX + Clean Mixing Bus + Adaptive Flow BGM Engine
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
    enemy_move: 'assets/audio/sfx/sfx_enemy_move',
    strike: 'assets/audio/sfx/sfx_strike',
    strike_empowered: 'assets/audio/sfx/sfx_strike_empowered',
    ultimate: 'assets/audio/sfx/sfx_ultimate',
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
      this.lastHoverAt = 0;
      this.muted = false;
      this.musicMuted = false;

      // Clean Master SFX bus & decoded sample cache
      this.sfxBusIn = null;
      this.sfxBuffers = new Map();
      // Direct file opens in Chromium have opaque origins. Local media can
      // play through HTMLAudioElement, but fetch and Web Audio cannot read it.
      this.localClips = typeof location !== 'undefined' && location.protocol === 'file:' ? new Map() : null;
      this.sfxLoadStarted = false;
      this.preferOgg = null;

      // Adaptive BGM state
      this.bgmBusFilter = null;
      this.bgmDuckGain = null;
      this.bgmBusGain = null;
      this.bgmDecks = {};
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
      // Crystal-clear Acoustic Bus: ZERO overdrive fuzz, ZERO white-noise reverb hiss!
      // Input -> Gentle High-Cut Air Tamer (9.5kHz) -> Transparent Compressor -> Dry + Clean Warm 2-Tap Courtyard Delay
      const input = ctx.createGain();
      input.gain.value = 0.92;

      const airTamer = ctx.createBiquadFilter();
      airTamer.type = 'lowpass';
      airTamer.frequency.value = 9500;
      airTamer.Q.value = 0.5;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 3.0;
      comp.attack.value = 0.008;
      comp.release.value = 0.14;

      input.connect(airTamer);
      airTamer.connect(comp);
      comp.connect(ctx.destination);

      // Clean damped stereo courtyard reflection (zero noise floor!)
      try {
        if (typeof ctx.createDelay === 'function') {
          const d1 = ctx.createDelay(0.2);
          d1.delayTime.value = 0.052;
          const d2 = ctx.createDelay(0.2);
          d2.delayTime.value = 0.088;

          const damp = ctx.createBiquadFilter();
          damp.type = 'lowpass';
          damp.frequency.value = 2400;

          const wetGain = ctx.createGain();
          wetGain.gain.value = 0.08;

          comp.connect(d1);
          comp.connect(d2);
          d1.connect(damp);
          d2.connect(damp);
          damp.connect(wetGain);
          wetGain.connect(ctx.destination);
        }
      } catch (_) {}

      this.sfxBusIn = input;
    }

    preloadSfx() {
      if (this.sfxLoadStarted || typeof fetch !== 'function') return;
      const ctx = this.ctx;
      if (!ctx) return;
      this.sfxLoadStarted = true;
      const ext = this._canPlayOgg() ? '.ogg' : '.mp3';

      for (const [id, basePath] of Object.entries(SFX_MANIFEST)) {
        const url = basePath + ext;
        if (this.localClips) {
          const clip = new Audio(url);
          clip.preload = 'auto';
          this.localClips.set(id, clip);
          continue;
        }
        fetch(url)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .then((ab) => (ab ? ctx.decodeAudioData(ab.slice(0)) : null))
          .then((decoded) => {
            if (decoded) this.sfxBuffers.set(id, decoded);
          })
          .catch(() => {});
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

    duckBgm(depth = 0.68, holdSec = 0.09, releaseSec = 0.26) {
      if (this.musicMuted || !this.ctx || !this.bgmDuckGain) return;
      const now = this.ctx.currentTime;
      const g = this.bgmDuckGain.gain;
      const target = Math.max(0.22, Math.min(1.0, depth));
      try {
        g.cancelScheduledValues(now);
        g.setValueAtTime(Math.max(0.22, g.value), now);
        g.linearRampToValueAtTime(target, now + 0.018);
        g.setValueAtTime(target, now + 0.018 + holdSec);
        g.linearRampToValueAtTime(1.0, now + 0.018 + holdSec + releaseSec);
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
      if (!this.localClips) el.crossOrigin = 'anonymous';

      const deck = {
        id: sceneId,
        spec,
        el,
        source: null,
        gain: null,
        useDirectVolume: false,
      };

      const ctx = this._ensureBgmBus();
      if (!this.localClips && ctx && this.bgmBusFilter && typeof ctx.createMediaElementSource === 'function') {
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

    _playSample(id, { gain = 0.68, rate = 1.0, jitter = 0.035, pan = 0, delay = 0 } = {}) {
      const ctx = this.ensureContext();
      if (!ctx) return false;
      const local = this.localClips?.get(id);
      if (local && !local.error) {
        const play = () => {
          if (this.muted) return;
          const clip = local.paused ? local : local.cloneNode();
          clip.currentTime = 0;
          clip.volume = Math.min(1, gain);
          clip.playbackRate = Math.max(.5, Math.min(2.2, rate * (1 + (Math.random()*2-1) * jitter)));
          clip.play().catch(() => {});
        };
        if (delay > 0) setTimeout(play, delay * 1000);
        else play();
        return true;
      }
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
        panner.pan.setValueAtTime(Math.max(-0.65, Math.min(0.65, pan)), now);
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
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.008, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxBusIn || ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    // Whisper-soft warm sandalwood micro-tick (zero static white noise!)
    playHover() {
      const nowMs = Date.now();
      if (nowMs - this.lastHoverAt < 75) return;
      this.lastHoverAt = nowMs;
      this._tone(460, 310, 0.018, 'sine', 0.016);
    }

    // Crisp pure jade pebble click (zero static noise!)
    playUiClick() {
      this._tone(587.33, 440, 0.036, 'sine', 0.048);
      this._tone(1174.66, 880, 0.022, 'sine', 0.018);
    }

    // Authentic Yunzi Go stone on Kaya wood board
    playMove(pan = 0) {
      if (this._playSample('move', { gain: 0.44, jitter: 0.04, pan })) return;
      this._tone(265, 165, 0.045, 'sine', 0.09);
    }

    // Soft grounded muted footstep for enemy repositioning
    playEnemyMove(pan = 0) {
      if (this._playSample('enemy_move', { gain: 0.34, jitter: 0.05, pan })) return;
      this._tone(138, 76, 0.05, 'sine', 0.06);
    }

    playStrike(pan = 0) {
      this.duckBgm(0.8, 0.05, 0.16);
      if (this._playSample('strike', { gain: 0.72, jitter: 0.045, pan })) return;
      this._tone(185, 68, 0.12, 'sine', 0.18);
      this._tone(587.33, 587.33, 0.14, 'triangle', 0.06, 0.015);
    }

    playEmpoweredStrike(pan = 0) {
      this.duckBgm(0.56, 0.14, 0.3);
      if (this._playSample('strike_empowered', { gain: 0.86, jitter: 0.02, pan })) return;
      this.playStrike(pan);
      this.playFriendlyFire(pan);
    }

    // Full-Screen Honkai: Star Rail Finisher Cut-In (Guzheng sweep -> Temple War Drum + Bronze Bell!)
    playUltimate(pan = 0) {
      this.duckBgm(0.45, 0.45, 0.42);
      if (this._playSample('ultimate', { gain: 0.9, jitter: 0.015, pan })) return;
      this.playEmpoweredStrike(pan);
    }

    playDash(pan = 0) {
      this.duckBgm(0.8, 0.06, 0.18);
      if (this._playSample('dash', { gain: 0.66, jitter: 0.04, pan })) return;
      this._tone(587.33, 880, 0.14, 'sine', 0.07);
    }

    playPulse(pan = 0) {
      this.duckBgm(0.6, 0.12, 0.28);
      if (this._playSample('pulse', { gain: 0.82, jitter: 0.03, pan })) return;
      this._tone(146, 42, 0.28, 'sine', 0.22);
    }

    playSlam(pan = 0) {
      this.duckBgm(0.68, 0.08, 0.2);
      if (this._playSample('slam', { gain: 0.78, jitter: 0.05, pan })) return;
      this._tone(132, 48, 0.18, 'sine', 0.2);
    }

    playAbyss(pan = 0) {
      this.duckBgm(0.7, 0.09, 0.22);
      if (this._playSample('abyss', { gain: 0.74, jitter: 0.04, pan })) return;
      this._tone(220, 620, 0.14, 'sine', 0.12, 0.08);
    }

    playKill(comboIndex = 0, pan = 0) {
      this.duckBgm(0.72, 0.08, 0.22);
      const ratio = KILL_COMBO_RATIOS[Math.min(KILL_COMBO_RATIOS.length - 1, Math.max(0, comboIndex))];
      if (this._playSample('kill', { gain: 0.74, rate: ratio, jitter: 0.012, pan })) return;
      const note = PENTATONIC[Math.min(PENTATONIC.length - 1, 4 + (comboIndex % 5))];
      this._tone(note, note * 0.998, 0.28, 'sine', 0.1);
    }

    playFriendlyFire(pan = 0) {
      this.duckBgm(0.72, 0.08, 0.2);
      if (this._playSample('friendly_fire', { gain: 0.72, jitter: 0.015, pan })) return;
      this._tone(783.99, 783.99, 0.3, 'sine', 0.09, 0);
      this._tone(1174.66, 1174.66, 0.36, 'sine', 0.09, 0.065);
    }

    playGuard(pan = 0) {
      if (this._playSample('guard', { gain: 0.64, jitter: 0.02, pan })) return;
      this._tone(587.33, 587.33, 0.24, 'sine', 0.07);
      this._tone(880, 880, 0.28, 'sine', 0.06, 0.045);
    }

    playBlock(pan = 0) {
      this.duckBgm(0.78, 0.06, 0.16);
      if (this._playSample('block', { gain: 0.72, jitter: 0.03, pan })) return;
      this._tone(987.77, 1318.5, 0.16, 'sine', 0.1);
    }

    playEnemyAttack(pan = 0) {
      if (this._playSample('enemy_attack', { gain: 0.62, jitter: 0.05, pan })) return;
      this._tone(152, 62, 0.12, 'sine', 0.14);
    }

    playAllySlash(pan = 0) {
      if (this._playSample('strike', { gain: 0.56, rate: 1.15, jitter: 0.035, pan })) return;
      this.playStrike(pan);
    }

    playAllyBow(pan = 0) {
      if (this._playSample('ally_bow', { gain: 0.64, jitter: 0.04, pan })) return;
      this.playStrike(pan);
    }

    playSynergy(pan = 0) {
      this.duckBgm(0.7, 0.1, 0.24);
      if (this._playSample('synergy', { gain: 0.68, jitter: 0.015, pan })) return;
      this._tone(587.33, 587.33, 0.3, 'sine', 0.08);
      this._tone(880, 880, 0.34, 'sine', 0.07, 0.05);
      this._tone(1174.66, 1174.66, 0.38, 'sine', 0.06, 0.1);
    }

    playExplosion(pan = 0) {
      this.duckBgm(0.52, 0.16, 0.32);
      if (this._playSample('explosion', { gain: 0.88, jitter: 0.03, pan })) return;
      this._tone(122, 32, 0.38, 'sine', 0.24);
    }

    playPlayerHit(pan = 0) {
      this.duckBgm(0.58, 0.12, 0.26);
      if (this._playSample('player_hit', { gain: 0.8, jitter: 0.03, pan })) return;
      this._tone(148, 46, 0.2, 'sine', 0.2);
    }

    playUndo() {
      this._tone(659.25, 440, 0.16, 'sine', 0.075);
      this._tone(493.88, 329.63, 0.18, 'sine', 0.055, 0.05);
    }

    playFloorClear() {
      const notes = [440, 587.33, 659.25, 880];
      notes.forEach((n, idx) => {
        this._tone(n, n, 0.45, 'sine', 0.075, idx * 0.085);
      });
    }

    playVictory() {
      const notes = [293.66, 440, 587.33, 783.99, 880, 1174.66];
      notes.forEach((n, idx) => {
        this._tone(n, n, 0.75, 'sine', 0.08, idx * 0.09);
        this._tone(n * 0.5, n * 0.5, 0.85, 'sine', 0.05, idx * 0.09);
      });
    }

    playDefeat() {
      const notes = [392.0, 329.63, 293.66, 220.0];
      notes.forEach((n, idx) => {
        this._tone(n, n * 0.98, 0.45, 'sine', 0.08, idx * 0.12);
      });
    }
  }

  return { SoundEngine, BGM_TRACKS, SFX_MANIFEST };
});
