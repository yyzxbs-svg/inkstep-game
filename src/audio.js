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
    strike_2: 'assets/audio/sfx/sfx_strike_2',
    strike_3: 'assets/audio/sfx/sfx_strike_3',
    strike_empowered: 'assets/audio/sfx/sfx_strike_empowered',
    ultimate: 'assets/audio/sfx/sfx_ultimate',
    ult_ink: 'assets/audio/sfx/sfx_ult_ink',
    ult_frost: 'assets/audio/sfx/sfx_ult_frost',
    ult_ember: 'assets/audio/sfx/sfx_ult_ember',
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
    thunder: 'assets/audio/sfx/sfx_thunder',
  });

  const VOICE_MANIFEST = Object.freeze({
    vo_ink_select: 'assets/audio/voice/vo_ink_select',
    vo_ink_atk1: 'assets/audio/voice/vo_ink_atk1',
    vo_ink_atk2: 'assets/audio/voice/vo_ink_atk2',
    vo_ink_skill: 'assets/audio/voice/vo_ink_skill',
    vo_ink_ult: 'assets/audio/voice/vo_ink_ult',
    vo_ink_hit: 'assets/audio/voice/vo_ink_hit',
    vo_ink_win: 'assets/audio/voice/vo_ink_win',
    vo_ink_brilliant: 'assets/audio/voice/vo_ink_brilliant',
    vo_frost_select: 'assets/audio/voice/vo_frost_select',
    vo_frost_atk1: 'assets/audio/voice/vo_frost_atk1',
    vo_frost_atk2: 'assets/audio/voice/vo_frost_atk2',
    vo_frost_skill: 'assets/audio/voice/vo_frost_skill',
    vo_frost_ult: 'assets/audio/voice/vo_frost_ult',
    vo_frost_hit: 'assets/audio/voice/vo_frost_hit',
    vo_frost_win: 'assets/audio/voice/vo_frost_win',
    vo_frost_brilliant: 'assets/audio/voice/vo_frost_brilliant',
    vo_ember_select: 'assets/audio/voice/vo_ember_select',
    vo_ember_atk1: 'assets/audio/voice/vo_ember_atk1',
    vo_ember_atk2: 'assets/audio/voice/vo_ember_atk2',
    vo_ember_skill: 'assets/audio/voice/vo_ember_skill',
    vo_ember_ult: 'assets/audio/voice/vo_ember_ult',
    vo_ember_hit: 'assets/audio/voice/vo_ember_hit',
    vo_ember_win: 'assets/audio/voice/vo_ember_win',
    vo_ember_brilliant: 'assets/audio/voice/vo_ember_brilliant',
    vo_mob_striker_atk: 'assets/audio/voice/vo_mob_striker_atk',
    vo_mob_striker_die: 'assets/audio/voice/vo_mob_striker_die',
    vo_mob_archer_atk: 'assets/audio/voice/vo_mob_archer_atk',
    vo_mob_archer_die: 'assets/audio/voice/vo_mob_archer_die',
    vo_mob_brute_atk: 'assets/audio/voice/vo_mob_brute_atk',
    vo_mob_brute_die: 'assets/audio/voice/vo_mob_brute_die',
    vo_mob_cinder_atk: 'assets/audio/voice/vo_mob_cinder_atk',
    vo_boss_intro: 'assets/audio/voice/vo_boss_intro',
    vo_boss_atk: 'assets/audio/voice/vo_boss_atk',
    vo_boss_die: 'assets/audio/voice/vo_boss_die',
    vo_ally_atk: 'assets/audio/voice/vo_ally_atk',
  });

  const STRIKE_VARIANTS = ['strike', 'strike_2', 'strike_3'];
  const HERO_VOICE_PREFIX = {
    ink_blade: 'ink',
    frost_guqin: 'frost',
    ember_artificer: 'ember',
  };

  // Measured durations & climax impact offsets (seconds) for millisecond-accurate Voice-Synced Pacing
  const VOICE_META = Object.freeze({
    vo_ink_select: { duration: 1.78, impactAt: 0.97 },
    vo_ink_atk1: { duration: 1.22, impactAt: 0.0 },
    vo_ink_atk2: { duration: 0.3, impactAt: 0.0 },
    vo_ink_skill: { duration: 0.75, impactAt: 0.0 },
    vo_ink_ult: { duration: 2.25, impactAt: 0.84 },
    vo_ink_hit: { duration: 0.67, impactAt: 0.0 },
    vo_ink_win: { duration: 1.18, impactAt: 0.68 },
    vo_ink_brilliant: { duration: 1.74, impactAt: 0.0 },
    vo_frost_select: { duration: 1.71, impactAt: 0.98 },
    vo_frost_atk1: { duration: 0.4, impactAt: 0.0 },
    vo_frost_atk2: { duration: 0.34, impactAt: 0.0 },
    vo_frost_skill: { duration: 0.59, impactAt: 0.0 },
    vo_frost_ult: { duration: 1.65, impactAt: 1.19 },
    vo_frost_hit: { duration: 0.21, impactAt: 0.0 },
    vo_frost_win: { duration: 0.96, impactAt: 0.5 },
    vo_frost_brilliant: { duration: 1.31, impactAt: 0.0 },
    vo_ember_select: { duration: 1.85, impactAt: 1.02 },
    vo_ember_atk1: { duration: 0.69, impactAt: 0.0 },
    vo_ember_atk2: { duration: 0.2, impactAt: 0.0 },
    vo_ember_skill: { duration: 0.74, impactAt: 0.0 },
    vo_ember_ult: { duration: 2.52, impactAt: 0.87 },
    vo_ember_hit: { duration: 0.99, impactAt: 0.0 },
    vo_ember_win: { duration: 1.25, impactAt: 0.46 },
    vo_ember_brilliant: { duration: 1.48, impactAt: 0.0 },
    vo_mob_striker_atk: { duration: 0.3, impactAt: 0.0 },
    vo_mob_striker_die: { duration: 0.37, impactAt: 0.0 },
    vo_mob_archer_atk: { duration: 0.29, impactAt: 0.0 },
    vo_mob_archer_die: { duration: 0.3, impactAt: 0.0 },
    vo_mob_brute_atk: { duration: 0.6, impactAt: 0.0 },
    vo_mob_brute_die: { duration: 0.58, impactAt: 0.0 },
    vo_mob_cinder_atk: { duration: 1.36, impactAt: 0.53 },
    vo_boss_intro: { duration: 1.85, impactAt: 0.46 },
    vo_boss_atk: { duration: 0.52, impactAt: 0.0 },
    vo_boss_die: { duration: 2.03, impactAt: 0.85 },
    vo_ally_atk: { duration: 0.4, impactAt: 0.0 },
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

      // Clean Master SFX & Voice buses + decoded sample caches
      this.sfxBusIn = null;
      this.voiceBusIn = null;
      this.sfxBuffers = new Map();
      this.voiceBuffers = new Map();
      this.strikeIndex = 0;
      this.heroAtkVoiceIdx = 0;
      this.activeVoices = new Map();
      this.lastVoiceAt = { hero: 0, mob: 0 };
      // Direct file opens in Chromium have opaque origins. Local media can
      // play through HTMLAudioElement, but fetch and Web Audio cannot read it.
      this.localClips = typeof location !== 'undefined' && location.protocol === 'file:' ? new Map() : null;
      this.localVoiceClips = typeof location !== 'undefined' && location.protocol === 'file:' ? new Map() : null;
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

      // Dedicated Voice Bus: clean vocal clarity without muddy reverb overlap
      const voiceIn = ctx.createGain();
      voiceIn.gain.value = 1.05;
      const voiceHp = ctx.createBiquadFilter();
      voiceHp.type = 'highpass';
      voiceHp.frequency.value = 95;
      const voiceComp = ctx.createDynamicsCompressor();
      voiceComp.threshold.value = -10;
      voiceComp.knee.value = 14;
      voiceComp.ratio.value = 3.2;
      voiceComp.attack.value = 0.005;
      voiceComp.release.value = 0.1;
      voiceIn.connect(voiceHp);
      voiceHp.connect(voiceComp);
      voiceComp.connect(ctx.destination);
      this.voiceBusIn = voiceIn;
    }

    preloadSfx() {
      if (this.sfxLoadStarted || typeof fetch !== 'function') return;
      const ctx = this.ctx;
      if (!ctx) return;
      this.sfxLoadStarted = true;
      const ext = this._canPlayOgg() ? '.ogg' : '.mp3';

      const loadBank = (manifest, bufferMap, localMap) => {
        for (const [id, basePath] of Object.entries(manifest)) {
          const url = basePath + ext;
          if (localMap) {
            const clip = new Audio(url);
            clip.preload = 'auto';
            localMap.set(id, clip);
            continue;
          }
          fetch(url)
            .then((res) => (res.ok ? res.arrayBuffer() : null))
            .then((ab) => (ab ? ctx.decodeAudioData(ab.slice(0)) : null))
            .then((decoded) => {
              if (decoded) bufferMap.set(id, decoded);
            })
            .catch(() => {});
        }
      };

      loadBank(SFX_MANIFEST, this.sfxBuffers, this.localClips);
      loadBank(VOICE_MANIFEST, this.voiceBuffers, this.localVoiceClips);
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

    _stopVoiceChannel(channel, fadeMs = 0) {
      const prev = this.activeVoices.get(channel);
      if (!prev) return;
      this.activeVoices.delete(channel);
      if (typeof prev.resolve === 'function') {
        try { prev.resolve(); } catch (_) {}
      }
      try {
        if (prev.el) {
          // Each HTML voice is its own clone. Fade only the retired clip.
          const el = prev.el;
          const start = Date.now();
          const volume = el.volume;
          const fade = () => {
            const remaining = fadeMs > 0 ? 1 - (Date.now() - start) / fadeMs : 0;
            if (remaining > 0 && !el.paused) {
              el.volume = volume * Math.min(1, remaining);
              setTimeout(fade, 12);
            } else {
              el.pause();
              el.currentTime = 0;
            }
          };
          fade();
        } else if (prev.src && prev.gain && this.ctx) {
          const now = this.ctx.currentTime;
          prev.gain.gain.cancelScheduledValues(now);
          prev.gain.gain.setValueAtTime(Math.max(0.0001, prev.gain.gain.value), now);
          prev.gain.gain.linearRampToValueAtTime(0.0001, now + 0.045);
          prev.src.stop(now + 0.055);
        }
      } catch (_) {}
    }

    stopAllVoices(fadeMs = 0) {
      this._stopVoiceChannel('hero', fadeMs);
      this._stopVoiceChannel('mob', fadeMs);
      if (fadeMs > 0) this.duckBgm(1, 0, 0);
    }

    waitForVoice(channel = 'hero', maxMs = 2400) {
      if (this.muted) return Promise.resolve();
      const active = this.activeVoices.get(channel);
      if (!active) return Promise.resolve();
      const remaining = Math.max(0, active.endsAt - Date.now());
      if (remaining <= 25) return Promise.resolve();
      const cap = Math.min(remaining + 40, maxMs);
      return new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve();
        };
        const timer = setTimeout(finish, cap);
        if (active.donePromise) {
          active.donePromise.then(finish);
        }
      });
    }

    _playVoiceClip(id, { channel = 'hero', priority = 1, gain = 0.88, pan = 0, force = false, cooldownMs = 520, duckDepth = 0.72, duckHold = 0.45 } = {}) {
      if (this.muted || !VOICE_MANIFEST[id]) return null;
      const ctx = this.ensureContext();
      if (!ctx) return null;

      const meta = VOICE_META[id] || { duration: 1.0, impactAt: 0 };
      const nowMs = Date.now();
      const prev = this.activeVoices.get(channel);
      const isPlaying = prev && nowMs < prev.endsAt;

      if (!force) {
        if (isPlaying && prev.priority >= priority) return null;
        if (nowMs - (this.lastVoiceAt[channel] || 0) < cooldownMs && (!prev || prev.priority >= priority)) return null;
      }

      // Dramatic / priority >= 3 lines silence BOTH channels so voices never clash!
      if (priority >= 3) {
        this.stopAllVoices();
      } else {
        this._stopVoiceChannel(channel);
      }
      this.lastVoiceAt[channel] = nowMs;

      if (duckDepth < 0.99) {
        this.duckBgm(duckDepth, Math.max(duckHold, meta.duration * 0.75), 0.34);
      }

      let resolveDone = null;
      const donePromise = new Promise((r) => {
        resolveDone = r;
      });
      const finishEntry = (entry) => {
        const cur = this.activeVoices.get(channel);
        if (cur === entry) this.activeVoices.delete(channel);
        if (resolveDone) resolveDone();
      };

      const local = this.localVoiceClips?.get(id);
      if (local && !local.error) {
        const clip = local.cloneNode();
        clip.currentTime = 0;
        clip.volume = Math.min(1, gain);
        const durSec = local.duration && isFinite(local.duration) ? local.duration : meta.duration;
        const entry = { el: clip, priority, endsAt: nowMs + Math.ceil(durSec * 1000), donePromise, resolve: resolveDone };
        clip.onended = () => finishEntry(entry);
        clip.onerror = () => finishEntry(entry);
        this.activeVoices.set(channel, entry);
        clip.play().catch(() => finishEntry(entry));
        return { played: true, id, duration: durSec, impactAt: meta.impactAt };
      }

      const buf = this.voiceBuffers.get(id);
      if (!buf) {
        if (typeof Audio !== 'undefined') {
          try {
            const ext = this._canPlayOgg() ? '.ogg' : '.mp3';
            const el = new Audio(VOICE_MANIFEST[id] + ext);
            el.volume = Math.min(1, gain);
            const entry = { el, priority, endsAt: nowMs + Math.ceil(meta.duration * 1000), donePromise, resolve: resolveDone };
            el.onended = () => finishEntry(entry);
            el.onerror = () => finishEntry(entry);
            this.activeVoices.set(channel, entry);
            el.play().catch(() => finishEntry(entry));
            return { played: true, id, duration: meta.duration, impactAt: meta.impactAt };
          } catch (_) {}
        }
        return null;
      }

      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, now);

      const dest = this.voiceBusIn || ctx.destination;
      if (pan && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.45, Math.min(0.45, pan * 0.7)), now);
        src.connect(g);
        g.connect(panner);
        panner.connect(dest);
      } else {
        src.connect(g);
        g.connect(dest);
      }

      const durSec = buf.duration || meta.duration;
      const entry = { src, gain: g, priority, endsAt: nowMs + Math.ceil(durSec * 1000), donePromise, resolve: resolveDone };
      this.activeVoices.set(channel, entry);
      src.onended = () => finishEntry(entry);
      src.start(now);
      return { played: true, id, duration: durSec, impactAt: meta.impactAt };
    }

    playHeroVoice(heroId, cue, { pan = 0, force = false, chance = 1.0 } = {}) {
      if (this.muted) return null;
      if (!force && chance < 1.0 && Math.random() > chance) return null;
      const prefix = HERO_VOICE_PREFIX[heroId] || 'ink';
      let clipId = null;
      let priority = 1;
      let gain = 0.86;
      let cooldownMs = 620;
      let duckDepth = 0.82;
      let duckHold = 0.35;

      if (cue === 'select') {
        clipId = `vo_${prefix}_select`;
        priority = 3;
        gain = 0.92;
        cooldownMs = 150;
        duckDepth = 0.62;
        duckHold = 1.0;
      } else if (cue === 'atk') {
        this.heroAtkVoiceIdx = (this.heroAtkVoiceIdx + 1) % 2;
        clipId = `vo_${prefix}_atk${this.heroAtkVoiceIdx + 1}`;
        priority = 1;
        gain = 0.84;
        cooldownMs = 680;
      } else if (cue === 'skill') {
        clipId = `vo_${prefix}_skill`;
        priority = 2;
        gain = 0.9;
        cooldownMs = 420;
        duckDepth = 0.72;
        duckHold = 0.5;
      } else if (cue === 'ult') {
        clipId = `vo_${prefix}_ult`;
        priority = 4;
        gain = 1.0;
        cooldownMs = 0;
        duckDepth = 0.35;
        duckHold = 1.8;
      } else if (cue === 'brilliant') {
        clipId = `vo_${prefix}_brilliant`;
        priority = 3;
        gain = 0.95;
        cooldownMs = 200;
        duckDepth = 0.58;
        duckHold = 0.9;
      } else if (cue === 'hit') {
        clipId = `vo_${prefix}_hit`;
        priority = 2;
        gain = 0.88;
        cooldownMs = 800;
      } else if (cue === 'win') {
        clipId = `vo_${prefix}_win`;
        priority = 3;
        gain = 0.94;
        cooldownMs = 0;
        duckDepth = 0.55;
        duckHold = 1.0;
      }
      if (!clipId) return null;
      return this._playVoiceClip(clipId, { channel: 'hero', priority, gain, pan, force, cooldownMs, duckDepth, duckHold });
    }

    playEnemyVoice(enemyType, cue, { pan = 0, force = false, chance = 1.0 } = {}) {
      if (this.muted) return false;
      if (!force && chance < 1.0 && Math.random() > chance) return false;
      let clipId = null;
      let priority = 1;
      let gain = 0.82;
      let channel = 'mob';
      let cooldownMs = 560;
      let duckDepth = 0.88;
      let duckHold = 0.35;

      if (enemyType === 'boss') {
        clipId = cue === 'intro' ? 'vo_boss_intro' : cue === 'die' ? 'vo_boss_die' : 'vo_boss_atk';
        priority = cue === 'intro' || cue === 'die' ? 4 : 3;
        gain = 0.98;
        cooldownMs = 250;
        duckDepth = cue === 'atk' ? 0.68 : 0.45;
        duckHold = cue === 'atk' ? 0.45 : 1.2;
      } else if (enemyType === 'ally') {
        clipId = 'vo_ally_atk';
        priority = 1;
        gain = 0.78;
        cooldownMs = 750;
      } else if (enemyType === 'cinder') {
        if (cue !== 'atk') return false;
        clipId = 'vo_mob_cinder_atk';
        priority = 3;
        gain = 0.92;
        cooldownMs = 300;
        duckDepth = 0.65;
        duckHold = 0.75;
      } else if (enemyType === 'brute' || enemyType === 'archer' || enemyType === 'striker') {
        clipId = `vo_mob_${enemyType}_${cue === 'die' ? 'die' : 'atk'}`;
        priority = cue === 'die' ? 1 : 2;
        gain = enemyType === 'brute' ? 0.9 : 0.8;
      }
      if (!clipId) return false;
      return this._playVoiceClip(clipId, { channel, priority, gain, pan, force, cooldownMs, duckDepth, duckHold });
    }

    playStrike(pan = 0) {
      this.duckBgm(0.76, 0.06, 0.18);
      const variant = STRIKE_VARIANTS[this.strikeIndex % STRIKE_VARIANTS.length];
      this.strikeIndex++;
      if (this._playSample(variant, { gain: 0.84, jitter: 0.045, pan })) return;
      if (this._playSample('strike', { gain: 0.84, jitter: 0.045, pan })) return;
      this._tone(185, 68, 0.12, 'sine', 0.18);
      this._tone(587.33, 587.33, 0.14, 'triangle', 0.06, 0.015);
    }

    playEmpoweredStrike(pan = 0) {
      this.duckBgm(0.52, 0.16, 0.32);
      if (this._playSample('strike_empowered', { gain: 0.94, jitter: 0.025, pan })) return;
      this.playStrike(pan);
      this.playFriendlyFire(pan);
    }

    // Hero-specific Full-Screen Ultimate Finisher SFX (Ink Blade / Frost Guqin / Ember Artificer)
    playUltimate(panOrHero = 0, maybePan = 0) {
      let heroId = null;
      let pan = 0;
      if (typeof panOrHero === 'string') {
        heroId = panOrHero;
        pan = typeof maybePan === 'number' ? maybePan : 0;
      } else {
        pan = typeof panOrHero === 'number' ? panOrHero : 0;
      }
      const key =
        heroId === 'frost_guqin' ? 'ult_frost' : heroId === 'ember_artificer' ? 'ult_ember' : 'ult_ink';
      this.duckBgm(0.38, 0.65, 0.45);
      if (this._playSample(key, { gain: 0.96, jitter: 0.015, pan })) return;
      if (this._playSample('ultimate', { gain: 0.96, jitter: 0.015, pan })) return;
      this.playEmpoweredStrike(pan);
    }

    playThunder(pan = 0) {
      this.duckBgm(0.55, 0.14, 0.3);
      if (this._playSample('thunder', { gain: 0.9, jitter: 0.03, pan })) return;
      this.playPulse(pan);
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

    playFlourish(level, pan = 0) {
      // Existing combat transients, rising from a soft ring to a closing brush accent.
      const accent = [null, ['block', .20, .84], ['friendly_fire', .37, .97],
        ['synergy', .68, 1], ['strike_empowered', .76, .8]][level];
      if (!accent) return;
      const [key,gain,rate] = accent;
      this._playSample(key, {gain,rate,pan});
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

  return { SoundEngine, BGM_TRACKS, SFX_MANIFEST, VOICE_MANIFEST, VOICE_META };
});
