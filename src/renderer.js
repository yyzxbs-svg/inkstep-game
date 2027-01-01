// 《寸步 · 墨阵》(INKSTEP) — Ecological HD-2D Sanctuary Diorama Renderer with Animated Full-Body Sprites
(function (root, factory) {
  const constants =
    typeof module !== 'undefined' && module.exports
      ? require('./constants.js')
      : root.InkstepConstants;
  const engine =
    typeof module !== 'undefined' && module.exports
      ? require('./engine.js')
      : root.InkstepEngine;
  const api = factory(constants, engine);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') {
    root.InkstepRenderer = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C, E) {
  const { BOARD_SIZE, TILE, ENEMY_TYPES, PALETTE } = C;

  const SPRITE_FILES = Object.freeze({
    hero: 'assets/sprites/hero.png',
    hero_frost: 'assets/sprites/hero_frost.png',
    hero_ember: 'assets/sprites/hero_ember.png',
    striker: 'assets/sprites/striker.png',
    archer: 'assets/sprites/archer.png',
    brute: 'assets/sprites/brute.png',
    cinder: 'assets/sprites/cinder.png',
    boss: 'assets/sprites/boss.png',
    prop_maple: 'assets/sprites/prop_maple.png',
    blender_pillar: 'assets/maps/tile_pillar.png',
    ult_ink: 'assets/ui/ult_ink.jpg',
    ult_frost: 'assets/ui/ult_frost.jpg',
    ult_ember: 'assets/ui/ult_ember.jpg',
    skin_classic: 'assets/skins/skin_classic.jpg',
    skin_spring: 'assets/skins/skin_spring.jpg',
    skin_summer: 'assets/skins/skin_summer.jpg',
    skin_autumn: 'assets/skins/skin_autumn.jpg',
    skin_winter: 'assets/skins/skin_winter.jpg',
  });

  // 4 distinct ecological sanctuary biomes across the 7 floors + Endless
  const BIOMES = Object.freeze([
    {
      name: 'autumn_courtyard',
      skyTop: '#EAE1D2',
      skyMid: '#DED4C2',
      skyBot: '#C9C4B6',
      mountainFar: 'rgba(110, 122, 118, 0.22)',
      mountainNear: 'rgba(78, 92, 88, 0.26)',
      cliffLit: '#6D655B',
      cliffMid: '#4C4740',
      cliffDark: '#302C28',
      moss: '#4D6B53',
      mossBright: '#6A8A68',
      stoneLight: ['#E9E1CF', '#DDD4BF'],
      stoneAlt: ['#E0D7C3', '#D2C7B0'],
      waterDeep: '#10272A',
      waterMid: '#1C4448',
      waterFoam: 'rgba(235, 245, 240, 0.34)',
      sunbeam: 'rgba(255, 244, 210, 0.16)',
      leafColors: ['#C73B29', '#D95D39', '#E2953B'],
      fireflyColor: 'rgba(255, 224, 130, 0.85)',
    },
    {
      name: 'jade_bamboo',
      skyTop: '#DEE7E1',
      skyMid: '#CEDBD4',
      skyBot: '#B4C6BE',
      mountainFar: 'rgba(72, 108, 102, 0.24)',
      mountainNear: 'rgba(48, 82, 76, 0.28)',
      cliffLit: '#5A6660',
      cliffMid: '#3E4944',
      cliffDark: '#262E2B',
      moss: '#3B6E5C',
      mossBright: '#528F77',
      stoneLight: ['#E2E6DC', '#D4DBCE'],
      stoneAlt: ['#D7DDD1', '#C8D0C1'],
      waterDeep: '#0D2A2E',
      waterMid: '#195057',
      waterFoam: 'rgba(220, 248, 245, 0.38)',
      sunbeam: 'rgba(225, 250, 238, 0.16)',
      leafColors: ['#4E8466', '#679E7B', '#C74430'],
      fireflyColor: 'rgba(180, 255, 218, 0.88)',
    },
    {
      name: 'crimson_cliff',
      skyTop: '#EBD9C5',
      skyMid: '#DEC2A7',
      skyBot: '#C49F8A',
      mountainFar: 'rgba(130, 86, 78, 0.24)',
      mountainNear: 'rgba(92, 58, 54, 0.28)',
      cliffLit: '#6E5A4E',
      cliffMid: '#4C3D35',
      cliffDark: '#2F2520',
      moss: '#635C44',
      mossBright: '#857752',
      stoneLight: ['#E8DAC5', '#DAC8AE'],
      stoneAlt: ['#DFCEB6', '#CFBC9E'],
      waterDeep: '#1E151B',
      waterMid: '#3A2329',
      waterFoam: 'rgba(255, 216, 185, 0.3)',
      sunbeam: 'rgba(255, 210, 150, 0.18)',
      leafColors: ['#C73828', '#E05B2E', '#E8A43C'],
      fireflyColor: 'rgba(255, 198, 115, 0.9)',
    },
    {
      name: 'crimson_altar',
      skyTop: '#D8CFC6',
      skyMid: '#BFB4AA',
      skyBot: '#9B8E88',
      mountainFar: 'rgba(74, 62, 66, 0.28)',
      mountainNear: 'rgba(48, 40, 44, 0.34)',
      cliffLit: '#4E4744',
      cliffMid: '#342F2D',
      cliffDark: '#1E1B1A',
      moss: '#4A564D',
      mossBright: '#6C7568',
      stoneLight: ['#DBD2C5', '#CCC0B0'],
      stoneAlt: ['#CFC5B6', '#BFB3A2'],
      waterDeep: '#170E14',
      waterMid: '#3B1920',
      waterFoam: 'rgba(255, 195, 140, 0.32)',
      sunbeam: 'rgba(255, 218, 145, 0.2)',
      leafColors: ['#C73828', '#E56233', '#D4A13E'],
      fireflyColor: 'rgba(255, 206, 108, 0.92)',
    },
  ]);

  function getBiomeIndex(st) {
    if (!st) return 0;
    if (st.isBossFloor) return 3;
    if (st.floor <= 2) return 0;
    if (st.floor <= 4) return 1;
    return 2;
  }

  function getBiomeForState(st) {
    return BIOMES[getBiomeIndex(st)];
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutBack(t) {
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function hash2(x, y, seed = 1) {
    let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function getSpriteHeightRatio(unit) {
    if (unit.id === 'player') return 1.88;
    if (unit.isAlly) return 1.76;
    switch (unit.type) {
      case 'boss':
        return 2.45;
      case 'brute':
        return 2.02;
      case 'cinder':
        return 1.66;
      case 'archer':
        return 1.84;
      default:
        return 1.8;
    }
  }

  class BoardRenderer {
    constructor(canvas, audio) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.audio = audio;

      this.logicalW = 430;
      this.logicalH = 820;
      this.boardGeom = { cx: 215, topY: 220, botY: 540, frontW: 400, backW: 312, h: 320 };
      this.tw = 32;
      this.th = 26;
      this.cliffDepth = 34;
      this.skinPreference = 'auto'; // 'auto' | 'classic' | 'spring' | 'summer' | 'autumn' | 'winter'
      this.stageIntro = null;
      this.lightningBolts = [];
      this.tethers = [];

      this.state = null;
      this.displayState = null;
      this.validActions = [];
      this.tileHints = [];
      this.activeMode = 'default';
      this.hoverTile = null;
      this.preview = null;
      this.inspectedEnemyId = null;
      this.armedAction = null;
      this.dragVisual = null;
      this.aiBeacon = null;

      this.time = 0;
      this.inkEffects = [];
      this.ultimateSeen = false;
      this.hitstopClock = 0;
      this.lastFrameTs = 0;
      this.hitstopRemaining = 0;
      this.shakeMag = 0;
      this.shakeTime = 0;
      this.shakeDuration = 0.16;
      this.camKickX = 0;
      this.camKickY = 0;
      this.camZoom = 1;
      this.camFocusX = 220;
      this.camFocusY = 380;
      this.screenFlash = null;
      this.paceScale = 1.0; // 1.0 = deliberate readable pace, 0.62 = 1.5x brisk pace
      this.actingUnitId = null;
      this.activeActorListener = null;
      this.phaseBanner = null;
      this.cutIn = null;

      this.sprites = {};
      this.whiteSprites = {};
      this.blenderBackdrop = null;
      this._loadSprites();

      this.unitVisuals = new Map();
      this.slashes = [];
      this.ripples = [];
      this.particles = [];
      this.popups = [];
      this.bursts = [];
      this.afterimages = [];
      this.decals = [];
      this.projectiles = [];
      this.geysers = [];
      this.reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.ambientLeaves = this._createAmbientLeaves(24);
      this.fireflies = this._createFireflies(14);
      this.activeTelegraphFlash = null;
      this.isAnimating = false;
      this.rafId = null;

      this.resize();
      this.startLoop();
    }

    _loadSprites() {
      if (typeof Image === 'undefined') return;
      for (const [key, src] of Object.entries(SPRITE_FILES)) {
        const img = new Image();
        img.onload = () => {
          this.sprites[key] = img;
          if (src.startsWith('assets/sprites/')) {
            this.whiteSprites[key] = this._buildWhiteFlashSprite(img);
          }
        };
        img.src = src;
      }
    }

    // Optional hook to mount a Blender-rendered 3D ecological terrain backdrop seamlessly
    loadBlenderBackdrop(url) {
      if (typeof Image === 'undefined') return;
      const img = new Image();
      img.onload = () => {
        this.blenderBackdrop = img;
      };
      img.src = url;
    }

    _buildWhiteFlashSprite(img) {
      if (typeof document === 'undefined') return null;
      const off = document.createElement('canvas');
      off.width = img.naturalWidth || img.width;
      off.height = img.naturalHeight || img.height;
      const octx = off.getContext('2d');
      octx.drawImage(img, 0, 0);
      octx.globalCompositeOperation = 'source-atop';
      octx.fillStyle = '#FFF9EE';
      octx.fillRect(0, 0, off.width, off.height);
      return off;
    }

    _createAmbientLeaves(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random() * this.logicalW,
          y: Math.random() * this.logicalH,
          vx: 14 + Math.random() * 20,
          vy: 10 + Math.random() * 16,
          size: 3.2 + Math.random() * 3.5,
          phase: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 3.2,
          colorIdx: i % 3,
        });
      }
      return list;
    }

    _createFireflies(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          gx: -0.6 + Math.random() * (BOARD_SIZE + 1.2),
          gy: -0.6 + Math.random() * (BOARD_SIZE + 1.2),
          z: 10 + Math.random() * 55,
          phase: Math.random() * Math.PI * 2,
          speed: 0.7 + Math.random() * 0.9,
        });
      }
      return list;
    }

    setBoardSkin(skinId) {
      if (skinId === 'auto' || (C.BOARD_SKINS && C.BOARD_SKINS[skinId])) {
        this.skinPreference = skinId;
      }
    }

    _resolveSkin(st) {
      const skins = C.BOARD_SKINS || {};
      if (this.skinPreference && this.skinPreference !== 'auto' && skins[this.skinPreference]) {
        return skins[this.skinPreference];
      }
      if (!st) return skins.classic || BIOMES[0];
      const step = st.useBranchingMap ? (st.journeyStep || st.floor || 1) : (st.floor || 1);
      if (st.isBossFloor && step >= 7) return skins.autumn || skins.classic;
      const cycle = ['classic', 'spring', 'summer', 'autumn', 'winter'];
      const key = cycle[(Math.max(1, step) - 1) % cycle.length];
      return skins[key] || skins.classic;
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const cssW = Math.max(1, Math.floor(rect.width || window.innerWidth || 430));
      const cssH = Math.max(1, Math.floor(rect.height || window.innerHeight || 820));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      this.logicalW = cssW;
      this.logicalH = cssH;

      // Reserve the actual HUD boxes, including notches, before fitting the apron.
      const shell = this.canvas.parentElement;
      const panelHeight = (selector, fallback) => shell?.querySelector(selector)?.offsetHeight || fallback;
      const topSafe = panelHeight('.hud-top-stack', cssH * .177);
      const bottomSafe = panelHeight('.hud-bottom-dock', cssH * .183);
      const availH = Math.max(190, cssH - topSafe - bottomSafe);
      const frontW = Math.min(cssW * .894, availH * .89);
      const backW = frontW * .81;
      // Leave space for the temporary step selector without covering row six.
      const bottomGap = Math.min(82, availH * .21);
      const boardH = Math.min(availH * .72, frontW * .965, availH - bottomGap - frontW * .14);
      const boardTopY = Math.round(topSafe + Math.min((availH - boardH) * .48, availH - boardH - bottomGap));
      this.hudTop = topSafe;
      this.hudBottom = bottomSafe;
      this.boardLayer = null;

      this.boardGeom = {
        cx: cssW * 0.5,
        topY: boardTopY,
        botY: boardTopY + boardH,
        frontW,
        backW,
        h: boardH,
      };

      const avgW = (frontW + backW) * 0.5;
      this.tw = avgW / (BOARD_SIZE * 2);
      this.th = boardH / (BOARD_SIZE * 2);
      this.cliffDepth = Math.max(16, Math.round(boardH * .078));

      this.camFocusX = this.logicalW * 0.5;
      this.camFocusY = boardTopY + boardH * 0.5;
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _depthScale(gy) {
      const v = Math.max(0, Math.min(1, gy / BOARD_SIZE));
      return 0.80 + 0.22 * v;
    }

    // Front-facing 2.5D perspective projection: gx left->right, gy far(top)->near(bottom)!
    project(gx, gy, z = 0) {
      const g = this.boardGeom;
      const v = gy / BOARD_SIZE;
      const t = v * (0.82 + 0.18 * v);
      const rowW = g.backW + (g.frontW - g.backW) * t;
      const zScale = 0.82 + 0.20 * Math.max(0, Math.min(1, t));
      return {
        x: g.cx + (gx / BOARD_SIZE - 0.5) * rowW,
        y: g.topY + g.h * t - z * zScale,
      };
    }

    tileCenter(gx, gy, z = 0) {
      return this.project(gx + 0.5, gy + 0.5, z);
    }

    // Match the front-facing perspective, including fractional CSS pixel bounds.
    screenToTile(clientX, clientY, gridOnly = false) {
      const rect = this.canvas.getBoundingClientRect();
      const px = (clientX - rect.left) * this.logicalW / rect.width;
      const py = (clientY - rect.top) * this.logicalH / rect.height;
      const g = this.boardGeom;
      const t = (py - g.topY) / g.h;
      // Invert t = .18v² + .82v. Keep the center of every tile reachable
      // even where the row below projects a tall sprite over it.
      let tile = null;
      if (t >= 0 && t < 1) {
        const gy = (-.82 + Math.sqrt(.82 ** 2 + .72 * t)) / .36 * BOARD_SIZE;
        const gx = ((px - g.cx) / (g.backW + (g.frontW - g.backW) * t) + .5) * BOARD_SIZE;
        if (gx >= 0 && gx < BOARD_SIZE) {
          tile = { x: Math.floor(gx), y: Math.floor(gy) };
          if (gridOnly || this.dragVisual || this.activeMode === 'dash' || gy % 1 < .62) return tile;
        }
      }
      if (gridOnly) return tile;
      // At press time the torso of a piece can extend over the near edge
      // of the tile directly above. Drag destinations use only the grid.
      const st = this.displayState || this.state;
      if (st && !this.isAnimating) {
        const units = [st.player, ...(st.allies || []), ...st.enemies]
          .filter(u => u && u.hp > 0).sort((a, b) => b.y - a.y);
        for (const u of units) {
          const foot = this.tileCenter(u.x, u.y);
          const h = this.tw * getSpriteHeightRatio(u) * 1.18 * this._depthScale(u.y + .5);
          if (Math.abs(px - foot.x) < h * .27 && py > foot.y - h && py <= foot.y + 8) {
            return { x: u.x, y: u.y };
          }
        }
      }
      return tile;
    }

    startLoop() {
      const lobby = this.canvas.parentElement?.querySelector('.lobby-overlay');
      const tick = (ts) => {
        if (!this.lastFrameTs) this.lastFrameTs = ts;
        const rawDt = Math.min(0.05, (ts - this.lastFrameTs) / 1000);
        this.lastFrameTs = ts;
        this.update(rawDt);
        if (!lobby || lobby.classList.contains('hidden')) this.render();
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }

    destroy() {
      this.skipIntro();
      if (this.rafId) window.cancelAnimationFrame(this.rafId);
    }

    _setDisplayState(state) {
      this.displayState = E.cloneState(state);
      // The ribbon starts with the hero and living allies, then the enemy queue.
      this.enemyOrderOffset = 1 + E.getLivingAllies(state).length;
    }

    syncState(state, validActions = []) {
      this.skipIntro();
      this.state = state;
      this._setDisplayState(state);
      this.validActions = validActions;
      // Run the same simulation used by hover once per position, never per frame.
      this.tileHints = [];
      this.skillHints = new Map();
      for (const act of validActions) {
        if (act.stance) continue; // A plain move must not inherit its variant's warning.
        const pv = E.simulatePlayerAction(state, act);
        const mark = pv?.damageTakenByPlayer > 0 ? '危' : pv?.extraTurn ? '再' : pv?.chainBlast ? '爆' : '';
        if (!mark) continue;
        if (['guard', 'pulse', 'ultimate'].includes(act.type)) {
          this.skillHints.set(act.type, mark);
        } else {
          this.tileHints.push({ act, mark });
          if (act.type === 'dash' && mark !== '危' && this.skillHints.get('dash') !== '再') {
            this.skillHints.set('dash', mark);
          }
        }
      }
      const prevFacings = new Map();
      for (const [id, v] of this.unitVisuals.entries()) {
        prevFacings.set(id, v.facing);
      }
      this.unitVisuals.clear();
      this._registerVisual(this.displayState.player, prevFacings.get('player') || 1);
      for (const a of this.displayState.allies || []) {
        if (a.hp > 0) {
          this._registerVisual(a, prevFacings.get(a.id) || 1);
        }
      }
      for (const e of this.displayState.enemies) {
        if (e.hp > 0) {
          const defaultFacing = this._facingToward(e.x, e.y, this.displayState.player.x, this.displayState.player.y);
          this._registerVisual(e, prevFacings.get(e.id) || defaultFacing);
        }
      }
    }

    _facingToward(fromX, fromY, toX, toY) {
      const a = this.tileCenter(fromX, fromY, 0);
      const b = this.tileCenter(toX, toY, 0);
      return b.x >= a.x ? 1 : -1;
    }

    _registerVisual(unit, facing = 1) {
      this.unitVisuals.set(unit.id, {
        id: unit.id,
        x: unit.x,
        y: unit.y,
        fromX: unit.x,
        fromY: unit.y,
        toX: unit.x,
        toY: unit.y,
        z: 0,
        hopHeight: 0,
        moveT: 1,
        moveDur: 0.16,
        facing,
        scale: 1,
        alpha: 1,
        tilt: 0,
        falling: false,
        fallT: 0,
        hitFlash: 0,
        squashX: 1,
        squashY: 1,
        jitterMag: 0,
        bumpX: 0,
        bumpY: 0,
        bumpT: 1,
        phase: (unit.x * 1.7 + unit.y * 2.3) % (Math.PI * 2),
      });
    }

    setInteraction({ activeMode, hoverTile, preview, inspectedEnemyId, armedAction, dragVisual, aiBeacon, validActions }) {
      if (activeMode !== undefined) this.activeMode = activeMode;
      if (hoverTile !== undefined) {
        this.hoverTile = hoverTile;
        // Hero subtly turns to face hovered action target
        if (hoverTile && this.displayState && !this.isAnimating) {
          const pvis = this.unitVisuals.get('player');
          if (pvis && (hoverTile.x !== this.displayState.player.x || hoverTile.y !== this.displayState.player.y)) {
            pvis.facing = this._facingToward(this.displayState.player.x, this.displayState.player.y, hoverTile.x, hoverTile.y);
          }
        }
      }
      if (preview !== undefined) this.preview = preview;
      if (inspectedEnemyId !== undefined) this.inspectedEnemyId = inspectedEnemyId;
      if (armedAction !== undefined) this.armedAction = armedAction;
      if (dragVisual !== undefined) this.dragVisual = dragVisual;
      if (aiBeacon !== undefined) this.aiBeacon = aiBeacon;
      if (validActions !== undefined) this.validActions = validActions;
    }

    _tilePan(gx, gy) {
      const c = this.tileCenter(gx, gy, 0);
      const norm = (c.x - this.logicalW * 0.5) / Math.max(180, this.logicalW * 0.36);
      return Math.max(-0.62, Math.min(0.62, norm));
    }

    triggerShake(mag = 5, duration = 0.16) {
      this.shakeMag = Math.max(this.shakeMag, mag);
      this.shakeTime = Math.max(this.shakeTime, duration);
      this.shakeDuration = Math.max(this.shakeDuration, duration);
    }

    triggerCameraKick(fromGx, fromGy, toGx, toGy, mag = 8) {
      const a = this.tileCenter(fromGx, fromGy, 0);
      const b = this.tileCenter(toGx, toGy, 0);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      this.camKickX = Math.max(-16, Math.min(16, this.camKickX + (dx / len) * mag));
      this.camKickY = Math.max(-12, Math.min(12, this.camKickY + (dy / len) * mag * 0.72));
    }

    triggerScreenFlash(color = '#FFF4D4', alpha = 0.22, maxLife = 0.14, mode = 'full') {
      this.screenFlash = { color, alpha, life: 0, maxLife, mode };
    }

    triggerHitstop(duration = 0.045) {
      this.hitstopRemaining = Math.max(this.hitstopRemaining, duration);
    }

    spawnParticles(gx, gy, count, color, speed = 120, sizeRange = [2.2, 5.2], zStart = 20, shape = 'circle') {
      const c = this.tileCenter(gx, gy, zStart);
      const floorY = this.tileCenter(gx, gy, 0).y + 4;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = speed * (0.38 + Math.random() * 0.88);
        const isSoul = shape === 'soul';
        const isSpark = shape === 'spark';
        this.particles.push({
          x: c.x + (Math.random() - 0.5) * 14,
          y: c.y + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * spd * (isSoul ? 0.35 : 1.0),
          vy: isSoul
            ? -(48 + Math.random() * 68)
            : Math.sin(angle) * spd * 0.62 - (isSpark ? 72 + Math.random() * 95 : 48 + Math.random() * 72),
          gravity: isSoul ? -28 : isSpark ? 340 : 270,
          floorY,
          r: sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]),
          color,
          shape,
          rot: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 11,
          life: 0,
          maxLife: isSoul ? 0.55 + Math.random() * 0.35 : 0.28 + Math.random() * 0.26,
        });
      }
    }

    spawnPopup(gx, gy, text, color = PALETTE.vermilion, scale = 1, z = 78) {
      const c = this.tileCenter(gx, gy, z);
      this.popups.push({
        x: c.x + (Math.random() - 0.5) * 12,
        y: c.y,
        text,
        color,
        scale,
        life: 0,
        maxLife: 0.92,
      });
    }

    spawnSlash(fromGx, fromGy, toGx, toGy, color = PALETTE.vermilion, width = 12, z = 36, opts = {}) {
      const a = this.tileCenter(fromGx, fromGy, z);
      const b = this.tileCenter(toGx, toGy, z);
      const baseAngle = Math.atan2(b.y - a.y, b.x - a.x);
      const dist = Math.max(46, Math.hypot(b.x - a.x, b.y - a.y));

      if (opts.style === 'cross') {
        // Dramatic Xianzhou dual-arc X-slash centered on impact tile for Empowered Strike!
        const cx = b.x;
        const cy = b.y - 6;
        const rad = Math.max(this.tw * 0.96, 52);
        this.slashes.push({
          kind: 'crescent',
          cx,
          cy,
          radius: rad,
          startAngle: baseAngle - 1.35,
          endAngle: baseAngle + 1.25,
          color,
          coreColor: '#FFFDF5',
          inkColor: '#1F1814',
          width: width * 1.12,
          life: 0,
          maxLife: 0.34,
        });
        this.slashes.push({
          kind: 'crescent',
          cx: cx + 2,
          cy: cy - 2,
          radius: rad * 0.92,
          startAngle: baseAngle + Math.PI - 1.2,
          endAngle: baseAngle + Math.PI + 1.15,
          color: opts.secondaryColor || PALETTE.vermilionBright,
          coreColor: '#FFFDF5',
          inkColor: '#1F1814',
          width: width * 0.85,
          life: -0.045,
          maxLife: 0.32,
        });
        return;
      }

      if (opts.style === 'arc') {
        // Crisp curved calligraphy crescent blade sweeping across the target
        const cx = a.x * 0.22 + b.x * 0.78;
        const cy = a.y * 0.22 + b.y * 0.78 - 6;
        const rad = Math.max(this.tw * 0.82, Math.min(dist * 0.85, 68));
        const flip = opts.flip ? -1 : 1;
        this.slashes.push({
          kind: 'crescent',
          cx,
          cy,
          radius: rad,
          startAngle: baseAngle - 1.18 * flip,
          endAngle: baseAngle + 1.12 * flip,
          color,
          coreColor: '#FFFDF8',
          inkColor: '#1E1A17',
          width,
          life: 0,
          maxLife: 0.27,
        });
        return;
      }

      // Piercing streak slash (for Dash / Ray sweeps)
      this.slashes.push({
        kind: 'streak',
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        color,
        width,
        life: 0,
        maxLife: opts.maxLife || 0.29,
      });
    }

    spawnStarburst(gx, gy, color = '#FFF5D6', radius = 34, spikes = 4, z = 40) {
      const c = this.tileCenter(gx, gy, z);
      this.bursts.push({
        x: c.x,
        y: c.y,
        color,
        radius,
        spikes,
        angle: (Math.random() - 0.5) * 0.45,
        life: 0,
        maxLife: 0.19,
      });
    }

    spawnAfterimages(unit, fromGx, fromGy, toGx, toGy, count = 4, tint = '#47C9A6') {
      if (!unit) return;
      const spriteKey = unit.id === 'player' ? E.getHeroSpec(this.displayState || this.state).sprite : unit.isAlly ? (unit.sprite || 'striker') : unit.type;
      const vis = this.unitVisuals.get(unit.id);
      const facing = vis ? vis.facing : 1;
      for (let k = 0; k < count; k++) {
        const u = k / Math.max(1, count);
        const gx = fromGx + (toGx - fromGx) * u;
        const gy = fromGy + (toGy - fromGy) * u;
        const z = Math.sin(u * Math.PI) * 20;
        this.afterimages.push({
          gx,
          gy,
          z,
          spriteKey,
          heightRatio: getSpriteHeightRatio(unit),
          facing,
          tint,
          life: -k * 0.022,
          maxLife: 0.28,
        });
      }
    }

    spawnDecal(gx, gy, kind = 'ink', color = 'rgba(26, 22, 20, 0.42)', radius = 0.52, maxLife = 2.6) {
      this.decals.push({
        gx,
        gy,
        kind,
        color,
        radius,
        seed: Math.random() * 100,
        life: 0,
        maxLife,
      });
      if (this.decals.length > 18) this.decals.shift();
    }

    spawnProjectile(fromGx, fromGy, toGx, toGy, color = '#47C9A6', coreColor = '#F4FFF9', maxLife = 0.14, z = 38) {
      const a = this.tileCenter(fromGx, fromGy, z);
      const b = this.tileCenter(toGx, toGy, z);
      this.projectiles.push({
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        color,
        coreColor,
        life: 0,
        maxLife,
      });
    }

    spawnGeyser(gx, gy, color = '#1A4549', foamColor = '#DDF4F0') {
      const c = this.tileCenter(gx, gy, -2);
      this.geysers.push({
        x: c.x,
        y: c.y,
        color,
        foamColor,
        maxH: this.tw * 1.45,
        life: 0,
        maxLife: 0.42,
      });
    }

    spawnRipple(gx, gy, maxRadius, color = PALETTE.inkDeep, z = 2, lineWidth = 4.5) {
      const c = this.tileCenter(gx, gy, z);
      this.ripples.push({
        x: c.x,
        y: c.y,
        maxRadius,
        color,
        lineWidth,
        life: 0,
        maxLife: 0.38,
      });
    }

    _animateUnitSlide(unitId, toX, toY, dur = 0.14, hopHeight = 14) {
      const vis = this.unitVisuals.get(unitId);
      if (!vis) return;
      if (toX !== vis.x || toY !== vis.y) {
        vis.facing = this._facingToward(vis.x, vis.y, toX, toY);
      }
      vis.fromX = vis.x;
      vis.fromY = vis.y;
      vis.toX = toX;
      vis.toY = toY;
      vis.hopHeight = hopHeight;
      vis.moveT = 0;
      vis.moveDur = dur;
    }

    _animateUnitBump(unitId, dx, dy) {
      const vis = this.unitVisuals.get(unitId);
      if (!vis) return;
      if (dx !== 0 || dy !== 0) {
        vis.facing = this._facingToward(vis.x, vis.y, vis.x + dx, vis.y + dy);
      }
      vis.bumpX = dx * 0.42;
      vis.bumpY = dy * 0.42;
      vis.bumpT = 0;
    }

    _findDisplayUnit(id) {
      if (!this.displayState) return null;
      if (id === 'player') return this.displayState.player;
      const ally = (this.displayState.allies || []).find((a) => a.id === id);
      if (ally) return ally;
      return this.displayState.enemies.find((e) => e.id === id) || null;
    }

    setPaceScale(scale) {
      this.paceScale = Math.max(0.5, Math.min(1.5, Number(scale) || 1.0));
    }

    onActiveActorChange(fn) {
      this.activeActorListener = typeof fn === 'function' ? fn : null;
    }

    _setActingUnit(unitId) {
      if (this.actingUnitId === unitId) return;
      this.actingUnitId = unitId || null;
      if (this.activeActorListener) {
        try {
          this.activeActorListener(this.actingUnitId);
        } catch (_) {}
      }
    }

    _wait(ms) {
      return this._delay(Math.max(24, Math.round(ms * this.paceScale)));
    }

    showPhaseBanner(text, sub = '', accent = '#F8DC88', maxLife = 0.62) {
      this.phaseBanner = {
        text,
        sub,
        accent,
        life: 0,
        maxLife: Math.max(0.38, maxLife * this.paceScale),
      };
    }

    spawnLightning(gx, gy, color = '#FFE588') {
      const pt = this.tileCenter(gx, gy, 4);
      const segs = [];
      let curX = pt.x + (Math.random() - 0.5) * 26;
      const topY = Math.max(0, pt.y - 260);
      const steps = 8;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const y = topY + (pt.y - topY) * u;
        const x = i === steps ? pt.x : curX + (pt.x - curX) * (u * 0.55) + (Math.random() - 0.5) * 28 * (1 - u);
        segs.push({ x, y });
        curX = x;
      }
      this.lightningBolts.push({ segs, color, life: 0, maxLife: 0.32 });
    }

    spawnEnergyTether(fromGx, fromGy, toGx, toGy, color = '#82F2FF', maxLife = 0.34) {
      const a = this.tileCenter(fromGx, fromGy, 32);
      const b = this.tileCenter(toGx, toGy, 32);
      this.tethers.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, color, life: 0, maxLife });
    }

    // Resolve the pending wait as well as settling the pieces. An old intro
    // must never unlock input in the middle of a subsequent turn.
    skipIntro() {
      if (!this.stageIntro) return false;
      this.audio.stopAllVoices?.(60);
      this.shakeTime = 0;
      this.ripples.length = 0;
      this._finishIntro();
      return true;
    }

    _finishIntro() {
      const intro = this.stageIntro;
      this.stageIntro = null;
      window.clearTimeout(intro.timer);
      intro.resume?.();
      for (const vis of this.unitVisuals.values()) {
        vis.z = vis.dropStartZ = 0;
        vis.alpha = vis.dropT = vis.squashX = vis.squashY = 1;
      }
      this.isAnimating = false;
      this.cinematic = false;
      this.canvas.classList.remove('cinematic');
    }

    // Atmospheric Stage Intro / Boss Warning Cutscene with staggered Go-stone chess-piece drop-in!
    async playStageIntro(st) {
      if (!st) return;
      this.skipIntro();
      this.isAnimating = true;
      // Do not inherit the previous encounter's floor marks during the scroll.
      this.decals.length = 0;
      this.phaseBanner = null;
      const skin = this._resolveSkin(st);
      const affixInfo = C.BOARD_AFFIXES && st.affix && st.affix !== 'none' ? C.BOARD_AFFIXES[st.affix] : null;
      const isBoss = Boolean(st.isBossFloor);

      // Lift all units above the board so they drop into place like real chess pieces!
      const dropUnits = [];
      for (const [id, vis] of this.unitVisuals.entries()) {
        vis.z = 115;
        vis.alpha = 0;
        dropUnits.push({ id, vis });
      }

      const duration = Math.max(dropUnits.length * .062 + .24, (isBoss ? 1.15 : .92) * this.paceScale);
      const intro = {
        startedAt: performance.now(),
        title: isBoss ? '墨王临阵 · 终局对弈' : st.floorTitle || `第 ${st.floor} 阵`,
        subtitle: affixInfo ? `${affixInfo.name} · ${affixInfo.tag}` : st.floorSubtitle || skin.name,
        tag: isBoss ? 'BOSS WARNING' : skin.seasonTag || '仙舟棋局',
        accent: isBoss ? '#FF6B57' : skin.accent || '#F8DC88',
        isBoss,
        life: 0,
        maxLife: duration,
      };
      this.stageIntro = intro;
      const pause = (ms) => new Promise((resolve) => {
        intro.resume = resolve;
        intro.timer = window.setTimeout(resolve, ms);
      });

      let voiceDur = 0;
      if (isBoss) {
        this.audio.playPulse(0);
        if (typeof this.audio.playEnemyVoice === 'function') {
          const vo = this.audio.playEnemyVoice('boss', 'intro', { force: true });
          if (vo && vo.duration) voiceDur = vo.duration;
        }
        this.triggerShake(7, 0.22);
      } else if (st.floor === 1 && typeof this.audio.playHeroVoice === 'function') {
        const hero = E.getHeroSpec(st);
        this.audio.playHeroVoice(hero.id, 'select', { chance: 0.95 });
      }
      if (isBoss && voiceDur > 0) {
        intro.maxLife = Math.max(intro.maxLife, voiceDur + 0.18);
      }

      // Drop pieces onto the board one by one with crisp Yunzi Go-stone placement clacks!
      for (let i = 0; i < dropUnits.length; i++) {
        const { vis } = dropUnits[i];
        vis.alpha = 1;
        vis.fromX = vis.x;
        vis.fromY = vis.y;
        vis.toX = vis.x;
        vis.toY = vis.y;
        vis.dropStartZ = 92;
        vis.dropT = 0;
        vis.squashX = 1.18;
        vis.squashY = 0.84;
        if (i < 6) {
          this.audio.playMove(this._tilePan(vis.x, vis.y));
        }
        this.spawnRipple(vis.x, vis.y, this.tw * 0.85, skin.accent || '#E5C680', 1, 2.2);
        await pause(62);
        if (this.stageIntro !== intro) return;
      }

      await pause(Math.max(120, intro.maxLife * 1000 - (performance.now() - intro.startedAt)));
      if (this.stageIntro !== intro) return;
      if (isBoss && typeof this.audio.waitForVoice === 'function') {
        await Promise.race([
          this.audio.waitForVoice('mob', 800),
          new Promise((resolve) => { intro.resume = resolve; }),
        ]);
        if (this.stageIntro !== intro) return;
      }
      this._finishIntro();
    }

    // Full-width illustration with voice-synced climax impact!
    async playStarRailCutIn({ title, subtitle, gx, gy, accent = '#F8DC88', secondary = '#E64E3D', pan = 0, heroId = null, isUltimate = false }) {
      const pt = this.tileCenter(gx, gy, 36);
      const st = this.displayState || this.state;
      const hero = (heroId && C.HEROES && C.HEROES[heroId]) || E.getHeroSpec(st);
      const ultKey = hero.id === 'frost_guqin' ? 'ult_frost' : hero.id === 'ember_artificer' ? 'ult_ember' : 'ult_ink';
      this.camFocusX = pt.x;
      this.camFocusY = pt.y;

      let vo = null;
      if (typeof this.audio.playUltimate === 'function') {
        this.audio.playUltimate(hero.id, pan);
      } else if (typeof this.audio.playEmpoweredStrike === 'function') {
        this.audio.playEmpoweredStrike(pan);
      }
      if (typeof this.audio.playHeroVoice === 'function') {
        vo = this.audio.playHeroVoice(hero.id, isUltimate ? 'ult' : 'skill', { pan, force: true });
      }

      // Sync cut-in total duration & climax slash beat directly to the spoken line!
      const baseDur = Math.max(0.76, (isUltimate ? 1.35 : 0.88) * this.paceScale);
      const totalDur = vo && vo.duration ? Math.max(baseDur, Math.min(2.65, vo.duration + 0.14)) : baseDur;
      const impactSec =
        isUltimate && vo && vo.impactAt > 0.25
          ? Math.min(totalDur * 0.72, vo.impactAt)
          : totalDur * 0.48;

      this.cutIn = {
        startedAt: performance.now(),
        title,
        subtitle,
        accent,
        secondary,
        ultKey,
        heroSpriteKey: hero.sprite || 'hero',
        isUltimate,
        targetX: pt.x,
        targetY: pt.y,
        life: 0,
        maxLife: totalDur,
        slashFired: false,
      };

      // Wait until the exact climax syllable of the voice line!
      await this._delay(Math.round(impactSec * 1000));

      this.triggerScreenFlash('#FFF6D6', isUltimate ? 0.5 : 0.38, 0.18, 'full');
      this.triggerShake(isUltimate ? 13 : 10, 0.26);
      this.triggerHitstop(isUltimate ? 0.105 : 0.085);
      this.spawnStarburst(gx, gy, accent, isUltimate ? 86 : 68, 8, 42);
      this.spawnRipple(gx, gy, this.tw * 2.6, accent, 10, 6);
      this.spawnRipple(gx, gy, this.tw * 1.65, '#FFFFFF', 16, 3.5);
      this.spawnParticles(gx, gy, isUltimate ? 36 : 26, accent, 260, [2.6, 5.8], 40, 'spark');
      this.spawnParticles(gx, gy, 14, '#1B1614', 165, [2.8, 6.2], 32, 'ink');

      const remainMs = Math.max(240, Math.round((totalDur - impactSec) * 1000));
      await this._delay(remainMs);
    }

    _delay(ms) {
      return new Promise((resolve) => window.setTimeout(resolve, ms));
    }

    async playTurnResult(prevState, turnResult, onEvent) {
      this.skipIntro();
      this.isAnimating = true;
      this.preview = null;
      this._setDisplayState(prevState);
      const prevFacings = new Map();
      for (const [id, v] of this.unitVisuals.entries()) prevFacings.set(id, v.facing);

      this.unitVisuals.clear();
      this._registerVisual(this.displayState.player, prevFacings.get('player') || 1);
      for (const a of this.displayState.allies || []) {
        if (a.hp > 0) this._registerVisual(a, prevFacings.get(a.id) || 1);
      }
      for (const e of this.displayState.enemies) {
        if (e.hp > 0) {
          this._registerVisual(e, prevFacings.get(e.id) || this._facingToward(e.x, e.y, this.displayState.player.x, this.displayState.player.y));
        }
      }

      const events = turnResult.events || [];
      const flourish = events.find((ev) => ev.type === 'flourish');
      let step = null;
      if (flourish) this.displayState.flourish = Math.max(prevState.flourish || 0, flourish.level);
      const trace = [{x:prevState.player.x,y:prevState.player.y}];
      for (const ev of events) {
        if (['damage','kill','flank_break','jar_explode','cinder_chain_boom','ink_seal','slam','collision','abyss_drop'].includes(ev.type)) {
          if (trace.at(-1).x !== ev.x || trace.at(-1).y !== ev.y) trace.push({x:ev.x,y:ev.y});
        }
      }
      let killCombo = 0;
      const ultimate = events.some((ev) => ev.type === 'hero_ultimate');
      let allyPhaseShown = false;
      let enemyPhaseShown = false;

      const heroSpec = E.getHeroSpec(this.displayState);
      const heroId = heroSpec ? heroSpec.id : 'ink_blade';

      this._setActingUnit('player');

      for (let i = 0; i < events.length; i++) {
        const ev = events[i];

        // Clear, readable turn-phase transition beats + banners
        if ((ev.type === 'ally_move' || ev.type === 'ally_attack') && !allyPhaseShown) {
          allyPhaseShown = true;
          this._setActingUnit(null);
          await this._wait(240);
          this.showPhaseBanner('弈子协战', 'ALLY PHASE', '#6CE7C6', 0.56);
          await this._wait(220);
        } else if ((ev.type === 'enemy_attack' || ev.type === 'enemy_move') && !enemyPhaseShown) {
          enemyPhaseShown = true;
          this._setActingUnit(null);
          if (typeof this.audio.waitForVoice === 'function') {
            await this.audio.waitForVoice('hero', 380);
          }
          await this._wait(260);
          this.showPhaseBanner('敌阵应对', 'ENEMY COUNTER', '#F07360', 0.6);
          await this._wait(240);
        }

        onEvent?.(ev, i);
        if (ev.type === 'flourish') {
          if (ev.level <= 2 && ev.level > (prevState.flourish || 0)) {
            this.audio.playFlourish?.(ev.level, this._tilePan(ev.x,ev.y));
            this.showPhaseBanner(ev.level===1 ? '起势' : '成势', '', '#e8c788', .46);
          } else if (ev.level===4) {
            this.audio.playFlourish?.(4,0);
            this._inkEffect('finish', {trace}, 920);
            await this._delay(920);
          }
        } else if (ev.type === 'stance_step') {
          step = ev;
          const pan = this._tilePan(ev.x,ev.y);
          if (ev.stance === 'poise') {
            this.displayState.player.shield = Math.min(3,(this.displayState.player.shield||0)+1);
            this.spawnRipple(ev.x,ev.y,this.tw*1.18,'#e7c67a',8,3);
            this.audio.playGuard(pan);
          } else {
            const pull = ev.stance === 'pull';
            this._inkEffect(pull ? 'sleeve' : 'shove', ev, pull ? 375 : 285);
            if (pull) this.audio.playDash(pan);
            else {
              this.audio.playPulse(pan);
              this.triggerCameraKick(ev.fromX,ev.fromY,ev.sideX,ev.sideY,4);
            }
            await this._wait(pull?58:45);
          }
        } else if (ev.type === 'ink_open') {
          (this.displayState.inkRifts ||= []).push({x:ev.x,y:ev.y,turnsLeft:1});
          this.spawnRipple(ev.x,ev.y,this.tw*1.38,'#98709c',4,3);
        } else if (ev.type === 'ink_seal' || ev.type === 'ink_spawn') {
          this.displayState.inkRifts = this.displayState.inkRifts.filter((r)=>r.x!==ev.x || r.y!==ev.y);
          const pan = this._tilePan(ev.x,ev.y);
          this._inkEffect('vortex',ev,510);
          if (ev.type === 'ink_spawn') {
            this.audio.playAbyss(pan);
            const enemy = turnResult.state.enemies.find((e)=>e.id===ev.enemyId);
            if (enemy) {
              const arrival = {...enemy,hp:2,x:ev.x,y:ev.y,intent:null};
              this.displayState.enemies.push(arrival);
              this._registerVisual(arrival,1);
            }
            this.spawnPopup(ev.x,ev.y,'援卒入阵','#efcbff',1.16,78);
          } else {
            this.audio.playBlock(pan);
            this.triggerHitstop(.046);
            this.spawnPopup(ev.x,ev.y,ev.hostile?'封口压杀 +12玉':'以身封口','#ffdfa0',1.15,82);
          }
          await this._wait(395);
        } else if (ev.type === 'player_move') {
          this._setActingUnit('player');
          this.displayState.player.x = ev.toX;
          this.displayState.player.y = ev.toY;
          this._animateUnitSlide('player', ev.toX, ev.toY, 0.21 * this.paceScale, 15);
          this.audio.playMove(this._tilePan(ev.toX, ev.toY));
          this.spawnParticles(ev.toX, ev.toY, 6, 'rgba(130, 120, 105, 0.5)', 58, [1.6, 3.2], 4, 'ink');
          await this._wait(220);
        } else if (ev.type === 'player_guard') {
          this._setActingUnit('player');
          this.displayState.player.shield = ev.shield;
          this.audio.playGuard(this._tilePan(ev.x, ev.y));
          this.spawnDecal(ev.x, ev.y, 'rune', 'rgba(71, 201, 166, 0.52)', 0.62, 1.8);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.25, PALETTE.jadeBright, 8, 4);
          this.spawnRipple(ev.x, ev.y, this.tw * 0.86, '#D9FFF4', 14, 2.5);
          this.spawnParticles(ev.x, ev.y, 12, '#7AF0CE', 85, [2.0, 4.2], 24, 'soul');
          this.spawnPopup(ev.x, ev.y, `护盾 +${ev.shield}`, PALETTE.jade, 1.08, 86);
          await this._wait(240);
        } else if (ev.type === 'player_strike') {
          this._setActingUnit('player');
          const pan = this._tilePan(ev.toX, ev.toY);
          this._animateUnitBump('player', ev.dx, ev.dy);
          if (ev.empowered) {
            this.audio.playEmpoweredStrike(pan);
            this.spawnAfterimages(this.displayState.player, ev.fromX, ev.fromY, ev.toX, ev.toY, 3, '#F6CF75');
            this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, PALETTE.goldBright, 17, 42, {
              style: 'cross',
              secondaryColor: PALETTE.vermilionBright,
            });
            this.spawnDecal(ev.toX, ev.toY, 'crack', 'rgba(34, 26, 22, 0.5)', 0.68, 3.2);
            this.triggerCameraKick(ev.fromX, ev.fromY, ev.toX, ev.toY, 11);
            this.spawnPopup(ev.toX, ev.toY, '破势斩!', PALETTE.goldBright, 1.32, 104);
            this.triggerHitstop(.066);
            await this._wait(245);
          } else {
            this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, PALETTE.vermilionBright, 13, 38, {
              style: 'arc',
              flip: (ev.toX + ev.toY) % 2 === 0,
            });
            this.spawnStarburst(ev.toX, ev.toY, '#FFE7D4', 34, 4, 38);
            this.spawnDecal(ev.toX, ev.toY, 'ink', 'rgba(26, 22, 20, 0.34)', 0.44, 2.2);
            this.triggerCameraKick(ev.fromX, ev.fromY, ev.toX, ev.toY, 5.5);
            this.triggerHitstop(0.036);
            this.audio.playStrike(pan);
            if (typeof this.audio.playHeroVoice === 'function') {
              this.audio.playHeroVoice(heroId, 'atk', { pan, chance: 0.68 });
            }
            this.spawnParticles(ev.toX, ev.toY, 12, PALETTE.vermilionBright, 175, [2.2, 4.8], 34, 'spark');
            this.spawnParticles(ev.toX, ev.toY, 7, '#1F1B18', 115, [2.4, 4.8], 28, 'ink');
            await this._wait(195);
          }
        } else if (ev.type === 'player_dash') {
          this._setActingUnit('player');
          const pan = this._tilePan(ev.toX, ev.toY);
          this.spawnAfterimages(this.displayState.player, ev.fromX, ev.fromY, ev.toX, ev.toY, 4, '#47C9A6');
          this.displayState.player.x = ev.toX;
          this.displayState.player.y = ev.toY;
          this._animateUnitSlide('player', ev.toX, ev.toY, 0.22 * this.paceScale, 26);
          this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, PALETTE.vermilionBright, 14, 40, { style: 'streak' });
          this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, '#7AF0CE', 6, 44, { style: 'streak', maxLife: 0.28 });
          this.spawnRipple(ev.toX, ev.toY, this.tw * 0.95, '#7AF0CE', 4, 3.2);
          this.triggerCameraKick(ev.fromX, ev.fromY, ev.toX, ev.toY, 7);
          this.audio.playDash(pan);
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'skill', { pan, chance: 0.9 });
          }
          this.spawnParticles(ev.toX, ev.toY, 12, '#7AF0CE', 160, [2.0, 4.4], 20, 'spark');
          this.spawnParticles(ev.toX, ev.toY, 9, PALETTE.inkDeep, 120, [2.2, 5.0], 18, 'ink');
          await this._wait(230);
        } else if (ev.type === 'hero_swap') {
          this._setActingUnit('player');
          const pan = this._tilePan(ev.toX, ev.toY);
          const target = this._findDisplayUnit(ev.targetId);
          this.audio.playSynergy(pan);
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'skill', { pan, chance: 0.95 });
          }
          this.spawnDecal(ev.fromX, ev.fromY, 'rune', '#82F2FF', 0.65, 2.0);
          this.spawnDecal(ev.toX, ev.toY, 'rune', '#82F2FF', 0.65, 2.0);
          this.spawnEnergyTether(ev.fromX, ev.fromY, ev.toX, ev.toY, '#82F2FF', 0.36);
          this.spawnRipple(ev.fromX, ev.fromY, this.tw * 1.4, '#82F2FF', 8, 4);
          this.spawnRipple(ev.toX, ev.toY, this.tw * 1.4, '#82F2FF', 8, 4);
          this.spawnParticles(ev.fromX, ev.fromY, 14, '#82F2FF', 165, [2.2, 4.8], 30, 'soul');
          this.spawnParticles(ev.toX, ev.toY, 14, '#82F2FF', 165, [2.2, 4.8], 30, 'soul');
          this.displayState.player.x = ev.toX;
          this.displayState.player.y = ev.toY;
          this._animateUnitSlide('player', ev.toX, ev.toY, 0.24 * this.paceScale, 34);
          if (target) {
            target.x = ev.fromX;
            target.y = ev.fromY;
            this._animateUnitSlide(target.id, ev.fromX, ev.fromY, 0.24 * this.paceScale, 34);
          }
          this.triggerScreenFlash('#9AEFFF', 0.16, 0.14, 'full');
          this.spawnPopup(ev.toX, ev.toY, '移星换斗!', '#82F2FF', 1.2, 96);
          await this._wait(290);
        } else if (ev.type === 'hero_pull') {
          this._setActingUnit('player');
          const pan = this._tilePan(ev.x, ev.y);
          this.audio.playSynergy(pan);
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'skill', { pan, chance: 0.95 });
          }
          this.spawnDecal(ev.x, ev.y, 'rune', '#82F2FF', 0.9, 2.2);
          this.spawnRipple(ev.x, ev.y, this.tw * 2.2, '#82F2FF', 10, 4.5);
          for (const tid of ev.targetIds || []) {
            const tu = this._findDisplayUnit(tid);
            if (tu) {
              this.spawnEnergyTether(ev.x, ev.y, tu.x, tu.y, '#82F2FF', 0.36);
              this.spawnStarburst(tu.x, tu.y, '#B8FAFF', 34, 6, 36);
            }
          }
          this.spawnPopup(ev.x, ev.y, '寒音引!', '#82F2FF', 1.2, 98);
          await this._wait(240);
        } else if (ev.type === 'hero_leap') {
          this._setActingUnit('player');
          const pan = this._tilePan(ev.toX, ev.toY);
          this.spawnAfterimages(this.displayState.player, ev.fromX, ev.fromY, ev.toX, ev.toY, 4, '#FFB85C');
          this.displayState.player.x = ev.toX;
          this.displayState.player.y = ev.toY;
          this._animateUnitSlide('player', ev.toX, ev.toY, 0.26 * this.paceScale, 68);
          this.audio.playDash(pan);
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'skill', { pan, chance: 0.9 });
          }
          await this._wait(220);
          this.audio.playPulse(pan);
          this.triggerShake(9, 0.22);
          this.triggerHitstop(0.052);
          this.triggerScreenFlash('#FF984F', 0.2, 0.15, 'vignette');
          this.spawnDecal(ev.toX, ev.toY, 'scorch', 'rgba(42, 18, 12, 0.56)', 0.9, 2.8);
          this.spawnRipple(ev.toX, ev.toY, this.tw * 2.1, '#FF8C42', 10, 5.5);
          this.spawnStarburst(ev.toX, ev.toY, '#FFE099', 50, 8, 34);
          this.spawnParticles(ev.toX, ev.toY, 22, '#FF9E44', 220, [2.4, 5.4], 26, 'spark');
          this.spawnPopup(ev.toX, ev.toY, '烈焰跃斩!', '#FFB85C', 1.22, 98);
          await this._wait(220);
        } else if (ev.type === 'hero_nova') {
          this._setActingUnit('player');
          const pan = this._tilePan(ev.x, ev.y);
          this.audio.playExplosion(pan);
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'skill', { pan, chance: 0.95 });
          }
          this.triggerShake(10, 0.24);
          this.triggerHitstop(0.056);
          this.triggerScreenFlash('#FF7B3A', 0.24, 0.18, 'vignette');
          this.spawnDecal(ev.x, ev.y, 'scorch', 'rgba(48, 20, 14, 0.58)', 1.25, 3.0);
          this.spawnRipple(ev.x, ev.y, this.tw * 2.8, '#FF7B3A', 10, 6);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.9, '#FFE299', 16, 4);
          this.spawnStarburst(ev.x, ev.y, '#FFE5A0', 60, 8, 36);
          this.spawnParticles(ev.x, ev.y, 26, '#FF8A3D', 235, [2.5, 5.6], 30, 'spark');
          this.spawnPopup(ev.x, ev.y, '聚火引爆!', '#FFC46B', 1.24, 100);
          await this._wait(250);
        } else if (ev.type === 'hero_ultimate') {
          this._setActingUnit('player');
          const fast = this.ultimateSeen;
          this.ultimateSeen = true;
          const hero = (C.HEROES && C.HEROES[ev.heroId]) || E.getHeroSpec(this.displayState);
          const pan = this._tilePan(ev.x, ev.y);
          this.spawnDecal(ev.x, ev.y, 'rune', hero.accent, 1.3, 3.2);
          if (!fast) {
            await this.playStarRailCutIn({
              title: hero.ult.name, subtitle: hero.ult.en, gx: ev.x, gy: ev.y,
              accent: hero.accent, secondary: hero.secondary, pan, heroId: hero.id, isUltimate: true,
            });
          } else {
            this.audio.playUltimate(hero.id,pan);
          }
          const duration = fast ? 850 : 720;
          this._inkEffect('ultimate',ev,duration);
          await this._delay(duration*.52);
          for (const tid of ev.targetIds || []) {
            const tu = this._findDisplayUnit(tid);
            if (tu) {
              this.spawnStarburst(tu.x, tu.y, hero.accent, 44, 6, 38);
              this.spawnParticles(tu.x, tu.y, 14, hero.accent, 190, [2.2, 5.0], 34, 'spark');
            }
          }
          await this._delay(duration*.48);
        } else if (ev.type === 'thunder_strike') {
          const pan = this._tilePan(ev.x, ev.y);
          if (typeof this.audio.playThunder === 'function') this.audio.playThunder(pan);
          else this.audio.playPulse(pan);
          this.spawnLightning(ev.x, ev.y, '#FFE88A');
          this.triggerShake(8, 0.18);
          this.triggerHitstop(0.048);
          this.triggerScreenFlash('#FFF6C2', 0.22, 0.13, 'full');
          this.spawnStarburst(ev.x, ev.y, '#FFF2A8', 46, 8, 36);
          this.spawnParticles(ev.x, ev.y, 18, '#FFE88A', 210, [2.2, 4.8], 34, 'spark');
          this.spawnPopup(ev.x, ev.y, `天雷 -${ev.dmg}!`, '#FFE88A', 1.24, 96);
          await this._wait(210);
        } else if (ev.type === 'enemy_frozen') {
          this.spawnRipple(ev.x, ev.y, this.tw * 1.1, '#82F2FF', 10, 3.5);
          this.spawnParticles(ev.x, ev.y, 12, '#B8FAFF', 120, [2.4, 4.8], 34, 'shard');
          this.spawnPopup(ev.x, ev.y, '冰封断攻!', '#82F2FF', 1.15, 96);
          await this._wait(120);
        } else if (ev.type === 'player_pulse') {
          this._setActingUnit('player');
          const pan = this._tilePan(ev.x, ev.y);
          this.audio.playPulse(pan);
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'skill', { pan, chance: 0.9 });
          }
          this.triggerShake(8.2, 0.22);
          this.triggerHitstop(0.05);
          this.triggerScreenFlash('#F5E6C8', 0.16, 0.14, 'full');
          this.spawnDecal(ev.x, ev.y, 'rune', 'rgba(216, 56, 40, 0.45)', 0.95, 2.6);
          this.spawnDecal(ev.x, ev.y, 'crack', 'rgba(28, 24, 21, 0.46)', 0.85, 3.0);
          this.spawnRipple(ev.x, ev.y, this.tw * 2.35, PALETTE.inkDeep, 6, 6);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.7, PALETTE.vermilionBright, 12, 4.2);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.15, PALETTE.goldBright, 18, 2.8);
          this.spawnStarburst(ev.x, ev.y, '#FFE5B4', 44, 8, 28);
          this.spawnParticles(ev.x, ev.y, 16, PALETTE.goldBright, 200, [2.2, 4.8], 26, 'spark');
          this.spawnParticles(ev.x, ev.y, 12, '#6A6156', 165, [3.2, 6.0], 18, 'shard');
          await this._wait(210);
        } else if (ev.type === 'push_move') {
          const u = this._findDisplayUnit(ev.targetId);
          if (u) {
            u.x = ev.toX;
            u.y = ev.toY;
          }
          const vis = this.unitVisuals.get(ev.targetId);
          const keepFacing = vis ? vis.facing : 1;
          const variant = step?.targetId === ev.targetId ? step.stance : null;
          this._animateUnitSlide(ev.targetId, ev.toX, ev.toY,
            (variant==='pull' ? .24 : variant==='shove' ? .115 : .17) * this.paceScale,
            variant==='pull' ? 2 : variant==='shove' ? 5 : 11);
          if (vis) vis.facing = keepFacing;
          this.spawnParticles(ev.toX, ev.toY, 5, 'rgba(138, 126, 108, 0.5)', 75, [1.8, 3.5], 6, 'ink');
          await this._wait(variant==='pull' ? 240 : variant==='shove' ? 115 : 155);
          if (variant) step=null;
        } else if (ev.type === 'slam') {
          const pan = this._tilePan(ev.x, ev.y);
          this._animateUnitBump(ev.targetId, ev.dx, ev.dy);
          this.audio.playSlam(pan);
          this.triggerCameraKick(ev.x - (ev.dx || 0), ev.y - (ev.dy || 0), ev.x, ev.y, 8.5);
          this.triggerShake(7.5, 0.18);
          this.triggerHitstop(0.048);
          this.spawnStarburst(ev.x, ev.y, '#FFE6A8', 38, 6, 36);
          this.spawnDecal(ev.x, ev.y, 'crack', 'rgba(32, 26, 22, 0.48)', 0.56, 2.8);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.15, PALETTE.goldBright, 8, 4.2);
          this.spawnParticles(ev.x, ev.y, 12, PALETTE.goldBright, 185, [2.2, 4.8], 32, 'spark');
          this.spawnParticles(ev.x, ev.y, 10, '#786D5F', 155, [3.2, 6.2], 26, 'shard');
          this.spawnPopup(ev.x, ev.y, `撞击 -${ev.dmg}`, PALETTE.gold, 1.12, 86);
          await this._wait(210);
        } else if (ev.type === 'abyss_resist') {
          const pan = this._tilePan(ev.x, ev.y);
          this._animateUnitBump(ev.targetId, ev.abyssX - ev.x, ev.abyssY - ev.y);
          this.audio.playSlam(pan);
          this.triggerShake(8, 0.2);
          this.triggerHitstop(0.05);
          this.spawnStarburst(ev.x, ev.y, '#FFE39E', 40, 6, 40);
          this.spawnParticles(ev.x, ev.y, 14, PALETTE.goldBright, 175, [2.4, 5.2], 40, 'spark');
          this.spawnParticles(ev.x, ev.y, 9, '#6C6256', 145, [3.2, 5.8], 30, 'shard');
          this.spawnPopup(ev.x, ev.y, `霸体抗渊 -${ev.dmg}`, PALETTE.gold, 1.1, 104);
          await this._wait(230);
        } else if (ev.type === 'collision') {
          const pan = this._tilePan(ev.x, ev.y);
          this._animateUnitBump(ev.unitId, ev.dx, ev.dy);
          this.audio.playSlam(pan);
          this.triggerCameraKick(ev.x - (ev.dx || 0), ev.y - (ev.dy || 0), ev.x, ev.y, 8);
          this.triggerShake(7.8, 0.19);
          this.triggerHitstop(0.048);
          this.spawnStarburst(ev.x, ev.y, '#FFE7AC', 40, 6, 36);
          this.spawnDecal(ev.x, ev.y, 'crack', 'rgba(32, 26, 22, 0.44)', 0.54, 2.6);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.25, PALETTE.goldBright, 10, 4.2);
          this.spawnParticles(ev.x, ev.y, 14, PALETTE.goldBright, 185, [2.4, 5.0], 32, 'spark');
          this.spawnParticles(ev.x, ev.y, 9, '#766A5D', 150, [3.0, 5.8], 26, 'shard');
          this.spawnPopup(ev.x, ev.y, `相撞 -${ev.dmg}`, PALETTE.gold, 1.12, 88);
          await this._wait(220);
        } else if (ev.type === 'abyss_drop') {
          const pan = this._tilePan(ev.x, ev.y);
          const u = this._findDisplayUnit(ev.targetId);
          const vis = this.unitVisuals.get(ev.targetId);
          if (vis) {
            vis.falling = true;
            vis.fallT = 0;
            vis.x = ev.x;
            vis.y = ev.y;
            vis.toX = ev.x;
            vis.toY = ev.y;
            vis.moveT = 1;
          }
          this.audio.playAbyss(pan);
          if (u && ev.targetId !== 'player' && typeof this.audio.playEnemyVoice === 'function') {
            this.audio.playEnemyVoice(u.type, 'die', { pan, chance: 0.72 });
          }
          this.triggerHitstop(0.055);
          this.spawnGeyser(ev.x, ev.y, '#19474C', '#E4FAF6');
          this.spawnRipple(ev.x, ev.y, this.tw * 1.35, '#DDF4F0', -2, 4.5);
          this.spawnRipple(ev.x, ev.y, this.tw * 0.88, '#66B9B4', -1, 3.0);
          this.spawnParticles(ev.x, ev.y, 14, '#DDF4F0', 135, [2.4, 5.2], 8, 'ink');
          this.spawnParticles(ev.x, ev.y, 10, '#1C484D', 120, [2.8, 5.8], 10, 'ink');
          this.spawnPopup(ev.x, ev.y, '坠渊!', PALETTE.vermilion, 1.26, 48);
          await this._wait(340);
          if (u) u.hp = 0;
        } else if (ev.type === 'block') {
          const pan = this._tilePan(ev.x, ev.y);
          const u = this._findDisplayUnit(ev.targetId);
          if (u) u.shield = Math.max(0, u.shield - ev.amount);
          this.audio.playBlock(pan);
          this.triggerHitstop(0.042);
          this.spawnStarburst(ev.x, ev.y, '#B4FFE8', 36, 4, 38);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.18, PALETTE.jadeBright, 16, 4.2);
          this.spawnParticles(ev.x, ev.y, 10, '#8CF5D5', 160, [2.5, 5.2], 34, 'shard');
          this.spawnPopup(ev.x, ev.y, `格挡 ${ev.amount}`, PALETTE.jade, 1.12, 86);
          await this._wait(195);
        } else if (ev.type === 'damage') {
          const pan = this._tilePan(ev.x, ev.y);
          const u = this._findDisplayUnit(ev.targetId);
          if (u) u.hp = Math.max(0, u.hp - ev.amount);
          const vis = this.unitVisuals.get(ev.targetId);
          if (vis) {
            vis.hitFlash = 1;
            vis.squashX = 1.24;
            vis.squashY = 0.78;
            vis.jitterMag = 5.5;
            vis.tilt = (vis.facing || 1) * -0.2;
          }
          if (ev.targetId === 'player') {
            this.audio.playPlayerHit(pan);
            if (typeof this.audio.playHeroVoice === 'function') {
              this.audio.playHeroVoice(heroId, 'hit', { pan, chance: 0.72 });
            }
            this.triggerShake(9, 0.22);
            this.triggerHitstop(0.052);
            this.triggerScreenFlash('#D83828', 0.32, 0.22, 'vignette');
            this.spawnStarburst(ev.x, ev.y, '#FFABA0', 38, 6, 36);
            this.spawnParticles(ev.x, ev.y, 14, PALETTE.vermilionBright, 165, [2.2, 4.8], 34, 'spark');
            this.spawnPopup(ev.x, ev.y, `-${ev.amount}`, PALETTE.vermilion, 1.26, 88);
            await this._wait(220);
          } else {
            if (ev.friendlyFire) {
              this.audio.playFriendlyFire(pan);
              this.spawnStarburst(ev.x, ev.y, '#FFF2B8', 42, 6, 40);
              this.spawnPopup(ev.x, ev.y, `误伤 -${ev.amount}`, PALETTE.gold, 1.22, 90);
            } else {
              this.spawnPopup(ev.x, ev.y, `-${ev.amount}`, PALETTE.vermilion, 1.12, 86);
            }
            this.spawnParticles(ev.x, ev.y, 10, ev.friendlyFire ? PALETTE.goldBright : PALETTE.vermilionBright, 155, [2.0, 4.6], 34, 'spark');
            this.spawnParticles(ev.x, ev.y, 7, PALETTE.inkDeep, 115, [2.4, 5.0], 30, 'ink');
            await this._wait(155);
          }
        } else if (ev.type === 'kill') {
          const pan = this._tilePan(ev.x, ev.y);
          const u = this._findDisplayUnit(ev.targetId);
          killCombo++;
          const isBossKill = Boolean(u && u.type === 'boss');
          // A full illustration belongs to the first ultimate. Kills stay on the board.
          this.audio.playKill(killCombo - 1, pan);
          if (u && ev.targetId !== 'player' && typeof this.audio.playEnemyVoice === 'function') {
            this.audio.playEnemyVoice(u.type, 'die', { pan, force: isBossKill, chance: isBossKill ? 1.0 : 0.58 });
          }
          this.triggerHitstop(0.06);
          this.triggerScreenFlash(ev.friendlyFire ? '#FFEAA8' : '#F8F2E4', 0.16, 0.13, 'full');
          this.spawnStarburst(ev.x, ev.y, ev.friendlyFire ? '#FFF1B2' : '#FFF8EA', 46, 8, 38);
          this.spawnDecal(ev.x, ev.y, 'ink', 'rgba(22, 18, 16, 0.48)', 0.64, 3.2);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.35, ev.friendlyFire ? PALETTE.goldBright : PALETTE.inkDeep, 8, 4);
          this.spawnParticles(ev.x, ev.y, 16, PALETTE.inkDeep, 175, [2.6, 6.2], 32, 'ink');
          this.spawnParticles(ev.x, ev.y, 12, ev.friendlyFire ? PALETTE.goldBright : '#B2F5E0', 110, [2.2, 4.4], 36, 'soul');
          if (ev.friendlyFire) {
            this.spawnPopup(ev.x, ev.y, '诱杀!', PALETTE.goldBright, 1.32, 104);
          }
          await this._wait(ultimate ? 92 : 180);
          if (u) u.hp = 0;
        } else if (ev.type === 'enemy_attack') {
          this._setActingUnit(ev.enemyId);
          const pan = this._tilePan(ev.fromX, ev.fromY);
          const attacker = this._findDisplayUnit(ev.enemyId);
          if (attacker?.type==='brute') attacker.shieldDir={dx:ev.dx,dy:ev.dy};
          // Clear pre-attack telegraph anticipation so player sees WHO is attacking WHERE!
          this.activeTelegraphFlash = { tiles: ev.tiles, alpha: 1 };
          if (attacker && typeof this.audio.playEnemyVoice === 'function') {
            const mustSpeak = attacker.type === 'boss' || attacker.type === 'cinder';
            this.audio.playEnemyVoice(attacker.type, 'atk', { pan, force: mustSpeak, chance: mustSpeak ? 1.0 : 0.65 });
          }
          await this._wait(200);

          if (ev.pattern === 'detonate') {
            this.audio.playExplosion(pan);
            this.triggerShake(10.5, 0.28);
            this.triggerHitstop(0.068);
            this.triggerScreenFlash('#FF6B3D', 0.34, 0.24, 'vignette');
            this.spawnDecal(ev.fromX, ev.fromY, 'scorch', 'rgba(28, 18, 14, 0.62)', 1.1, 3.6);
            this.spawnStarburst(ev.fromX, ev.fromY, '#FFE3A0', 64, 8, 36);
            this.spawnRipple(ev.fromX, ev.fromY, this.tw * 2.45, PALETTE.vermilionBright, 10, 6);
            this.spawnRipple(ev.fromX, ev.fromY, this.tw * 1.65, '#FFD37A', 16, 4);
            this.spawnParticles(ev.fromX, ev.fromY, 26, '#FF7D3B', 240, [2.6, 5.8], 30, 'spark');
            this.spawnParticles(ev.fromX, ev.fromY, 14, '#594D46', 180, [3.4, 6.8], 24, 'shard');
          } else {
            if (ev.pattern === 'ray' && typeof this.audio.playAllyBow === 'function') {
              this.audio.playAllyBow(pan);
            } else {
              this.audio.playEnemyAttack(pan);
            }
            this._animateUnitBump(ev.enemyId, ev.dx || 0, ev.dy || 0);
            if (ev.tiles.length > 0) {
              const last = ev.tiles[ev.tiles.length - 1];
              if (ev.pattern === 'ray') {
                this.spawnProjectile(ev.fromX, ev.fromY, last.x, last.y, PALETTE.vermilionBright, '#FFF4E6', 0.18, 38);
                this.spawnStarburst(last.x, last.y, '#FFB09B', 28, 4, 38);
              } else {
                this.spawnSlash(ev.fromX, ev.fromY, last.x, last.y, PALETTE.vermilionBright, 11, 36, { style: 'arc' });
              }
            }
          }
          await this._wait(260);
          this.activeTelegraphFlash = null;
        } else if (ev.type === 'cinder_self_destruct') {
          const u = this._findDisplayUnit(ev.enemyId);
          if (u) u.hp = 0;
          await this._wait(140);
        } else if (ev.type === 'ally_move') {
          this._setActingUnit(ev.allyId);
          const u = this._findDisplayUnit(ev.allyId);
          if (u) {
            u.x = ev.toX;
            u.y = ev.toY;
          }
          this._animateUnitSlide(ev.allyId, ev.toX, ev.toY, 0.2 * this.paceScale, 12);
          this.audio.playMove(this._tilePan(ev.toX, ev.toY));
          await this._wait(200);
        } else if (ev.type === 'ally_attack') {
          this._setActingUnit(ev.allyId);
          const pan = this._tilePan(ev.toX, ev.toY);
          if (typeof this.audio.playEnemyVoice === 'function') {
            this.audio.playEnemyVoice('ally', 'atk', { pan, chance: 0.55 });
          }
          await this._wait(110);
          this._animateUnitBump(ev.allyId, ev.dx || 0, ev.dy || 0);
          if (ev.pattern === 'ray') {
            if (typeof this.audio.playAllyBow === 'function') this.audio.playAllyBow(pan);
            else this.audio.playStrike(pan);
            this.spawnProjectile(ev.fromX, ev.fromY, ev.toX, ev.toY, '#47C9A6', '#ECFFF9', 0.17, 38);
            this.spawnStarburst(ev.toX, ev.toY, '#B8FFF0', 34, 4, 38);
          } else {
            if (typeof this.audio.playAllySlash === 'function') this.audio.playAllySlash(pan);
            else this.audio.playStrike(pan);
            this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, '#47C9A6', 12, 36, { style: 'arc' });
            this.spawnStarburst(ev.toX, ev.toY, '#B8FFF0', 34, 4, 38);
          }
          this.spawnParticles(ev.toX, ev.toY, 12, '#6CE8C6', 165, [2.0, 4.4], 34, 'spark');
          await this._wait(220);
        } else if (ev.type === 'synergy_trigger') {
          const pan = this._tilePan(ev.x, ev.y);
          const pInfo = C.PATHS && C.PATHS[ev.path];
          const col = pInfo ? pInfo.color : PALETTE.goldBright;
          const label = pInfo ? `${pInfo.short}共鸣!` : '命途共鸣!';
          if (typeof this.audio.playSynergy === 'function') this.audio.playSynergy(pan);
          this.spawnDecal(ev.x, ev.y, 'rune', col, 0.78, 2.0);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.6, col, 12, 4.5);
          this.spawnStarburst(ev.x, ev.y, col, 42, 6, 44);
          this.spawnParticles(ev.x, ev.y, 12, col, 95, [2.2, 4.6], 30, 'soul');
          this.triggerScreenFlash(col, 0.12, 0.14, 'full');
          this.spawnPopup(ev.x, ev.y, label, col, 1.18, 96);
          await this._wait(180);
        } else if (ev.type === 'enemy_move') {
          this._setActingUnit(ev.enemyId);
          // Brief anticipation beat before enemy steps so movement never feels abrupt or teleporty!
          await this._wait(110);
          const u = this._findDisplayUnit(ev.enemyId);
          if (u) {
            if (u.type==='brute') u.shieldDir={dx:ev.toX-ev.fromX,dy:ev.toY-ev.fromY};
            u.x = ev.toX;
            u.y = ev.toY;
          }
          this._animateUnitSlide(ev.enemyId, ev.toX, ev.toY, 0.25 * this.paceScale, 11);
          if (typeof this.audio.playEnemyMove === 'function') {
            this.audio.playEnemyMove(this._tilePan(ev.toX, ev.toY));
          } else {
            this.audio.playMove(this._tilePan(ev.toX, ev.toY));
          }
          await this._wait(220);
        } else if (ev.type === 'heal') {
          this.audio.playGuard(this._tilePan(ev.x, ev.y));
          this.spawnParticles(ev.x, ev.y, 10, '#7AF0CE', 80, [2.0, 4.2], 26, 'soul');
          this.spawnPopup(ev.x, ev.y, `回春 +${ev.amount}`, PALETTE.jade, 1.15, 90);
          await this._wait(180);
        } else if (ev.type === 'star_claim') {
          const pan = this._tilePan(ev.x, ev.y);
          this.displayState.board[ev.y][ev.x] = TILE.FLOOR;
          this.displayState.player.momentum = ev.momentum;
          this.displayState.player.shield = ev.shield;
          this.audio.playSynergy(pan);
          this.spawnDecal(ev.x, ev.y, 'rune', '#FFE58A', 0.95, 2.2);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.9, '#FFE58A', 10, 4.8);
          this.spawnStarburst(ev.x, ev.y, '#FFF6C4', 52, 8, 34);
          this.spawnParticles(ev.x, ev.y, 18, '#FFE58A', 180, [2.2, 4.8], 30, 'soul');
          const gains = [ev.momentumGain && `战意+${ev.momentumGain}`, ev.shieldGain && `盾+${ev.shieldGain}`];
          this.spawnPopup(ev.x, ev.y, [ev.well ? '活砚' : '夺天元', ...gains].filter(Boolean).join(' '), '#FFE58A', 1.18, 102);
          await this._wait(250);
        } else if (ev.type === 'star_stolen') {
          this.displayState.board[ev.y][ev.x] = TILE.FLOOR;
          this.spawnParticles(ev.x, ev.y, 10, '#3C3530', 110, [2.2, 4.4], 16, 'ink');
          this.spawnPopup(ev.x, ev.y, '天元被封', '#D0B496', 1.05, 86);
          await this._wait(120);
        } else if (ev.type === 'jar_explode' || ev.type === 'cinder_chain_boom') {
          const pan = this._tilePan(ev.x, ev.y);
          if (ev.type === 'jar_explode') {
            this.displayState.board[ev.y][ev.x] = TILE.FLOOR;
          }
          this.audio.playExplosion(pan);
          this.triggerShake(11, 0.28);
          this.triggerHitstop(0.064);
          this.triggerScreenFlash('#FF833D', 0.34, 0.22, 'vignette');
          this.spawnDecal(ev.x, ev.y, 'scorch', 'rgba(32, 18, 12, 0.64)', 1.2, 3.6);
          this.spawnStarburst(ev.x, ev.y, '#FFE59E', 68, 8, 36);
          this.spawnRipple(ev.x, ev.y, this.tw * 2.55, '#FF6D38', 10, 6);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.75, '#FFE08A', 16, 4);
          this.spawnParticles(ev.x, ev.y, 28, '#FF8438', 250, [2.6, 5.8], 32, 'spark');
          this.spawnParticles(ev.x, ev.y, 16, '#261E1B', 190, [3.0, 6.4], 26, 'ink');
          this.spawnPopup(ev.x, ev.y, ev.type === 'jar_explode' ? '爆墨' : '火傀殉爆', '#FFD575', 1.32, 104);
          await this._wait(280);
        } else if (ev.type === 'enemy_shield_block') {
          const pan = this._tilePan(ev.x, ev.y);
          this.audio.playBlock(pan);
          this.triggerHitstop(0.04);
          this.spawnStarburst(ev.x, ev.y, '#FFE699', 36, 4, 40);
          this.spawnParticles(ev.x, ev.y, 10, '#FFD470', 150, [2.2, 4.6], 36, 'spark');
          this.spawnPopup(ev.x, ev.y, '正面金盾格挡!', '#FFD470', 1.14, 96);
          await this._wait(200);
        } else if (ev.type === 'flank_break') {
          const pan = this._tilePan(ev.x, ev.y);
          const guard = this._findDisplayUnit(ev.targetId);
          if (guard?.type==='brute' && guard.shieldDir) {
            this._inkEffect('break',{...ev, dir:guard.shieldDir},490);
            guard.shieldDir=null;
            this.audio.playBlock(pan);
          }
          this.audio.playFriendlyFire(pan);
          this.triggerHitstop(0.048);
          this.spawnStarburst(ev.x, ev.y, '#FFF2A8', 48, 8, 42);
          this.spawnParticles(ev.x, ev.y, 16, '#FFE07A', 195, [2.4, 5.0], 36, 'spark');
          this.spawnPopup(ev.x, ev.y, `绕背破甲 +${ev.bonus || 1}`, '#FFE07A', 1.26, 104);
          await this._wait(180);
        } else if (ev.type === 'commander_routed') {
          this.audio.playSynergy(0);
          for (const rid of ev.routedIds || []) {
            const ru = this._findDisplayUnit(rid);
            if (ru) {
              this.spawnParticles(ru.x, ru.y, 14, '#FFE599', 150, [2.4, 4.8], 32, 'soul');
              ru.hp = 0;
            }
          }
          this.showPhaseBanner('斩将破阵 · 敌军溃散！', 'COMMANDER SLAIN', '#FFE58A', 0.9);
          await this._wait(420);
        } else if (ev.type === 'brilliant_extra_turn') {
          const pan = this._tilePan(ev.x, ev.y);
          this.audio.playFlourish?.(3,pan);
          this._inkEffect('brilliant',{trace},750);
          this.spawnRipple(ev.x, ev.y, this.tw * 2.4, '#FFE58A', 10, 5.5);
          this.spawnParticles(ev.x, ev.y, 24, '#FFE58A', 210, [2.4, 5.2], 32, 'soul');
          this.showPhaseBanner('神之一手', ev.reason || '再动', '#ffe2a5', .76);
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'brilliant', { pan, force: true });
          }
          await this._wait(680);
          if (typeof this.audio.waitForVoice === 'function') {
            await this.audio.waitForVoice('hero', 1100);
          }
        } else if (ev.type === 'floor_clear') {
          this.audio.playFloorClear();
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'win', { force: true });
          }
          await this._wait(420);
          if (typeof this.audio.waitForVoice === 'function') {
            await this.audio.waitForVoice('hero', 1400);
          }
        } else if (ev.type === 'victory') {
          this.audio.playVictory();
          if (typeof this.audio.playHeroVoice === 'function') {
            this.audio.playHeroVoice(heroId, 'win', { force: true });
          }
          await this._wait(480);
          if (typeof this.audio.waitForVoice === 'function') {
            await this.audio.waitForVoice('hero', 1500);
          }
        } else if (ev.type === 'defeat') {
          if (typeof this.audio.stopAllVoices === 'function') this.audio.stopAllVoices();
          this.audio.playDefeat();
          await this._wait(420);
        }
      }

      this._setActingUnit(null);
      this.isAnimating = false;
      this.syncState(turnResult.state, E.getValidPlayerActions(turnResult.state));
    }

    update(dt) {
      this.hitstopClock += dt;
      if (this.screenFlash) {
        this.screenFlash.life += dt;
        if (this.screenFlash.life >= this.screenFlash.maxLife) this.screenFlash = null;
      }
      if (this.phaseBanner) {
        this.phaseBanner.life += dt;
        if (this.phaseBanner.life >= this.phaseBanner.maxLife) this.phaseBanner = null;
      }
      if (this.stageIntro) {
        this.stageIntro.life = (performance.now() - this.stageIntro.startedAt) / 1000;
      }
      if (this.cutIn) {
        this.cutIn.life = (performance.now() - this.cutIn.startedAt) / 1000;
        const ct = Math.min(1, this.cutIn.life / this.cutIn.maxLife);
        // Smooth camera zoom in (1.0 -> 1.18) and spring back (1.18 -> 1.0)
        const targetZoom = ct < 0.72 ? 1 + 0.18 * easeOutCubic(Math.min(1, ct / 0.25)) : 1 + 0.18 * (1 - easeOutCubic((ct - 0.72) / 0.28));
        this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 16);
        if (this.cutIn.life >= this.cutIn.maxLife) {
          this.cutIn = null;
        }
      } else if (Math.abs(this.camZoom - 1) > 0.001) {
        this.camZoom += (1 - this.camZoom) * Math.min(1, dt * 12);
      } else {
        this.camZoom = 1;
      }

      if (this.hitstopRemaining > 0) {
        this.hitstopRemaining = Math.max(0, this.hitstopRemaining - dt);
        return;
      }

      this.time += dt;

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeMag = 0;
      }

      // Exponential spring decay for directional camera kick
      const kickDecay = Math.pow(0.0008, dt);
      this.camKickX *= kickDecay;
      this.camKickY *= kickDecay;
      if (Math.abs(this.camKickX) < 0.08) this.camKickX = 0;
      if (Math.abs(this.camKickY) < 0.08) this.camKickY = 0;

      for (const vis of this.unitVisuals.values()) {
        if (vis.dropStartZ && vis.dropT < 1) {
          vis.dropT = Math.min(1, vis.dropT + dt / 0.22);
          vis.z = vis.dropStartZ * (1 - easeOutCubic(vis.dropT));
          if (vis.dropT >= 1) {
            vis.z = 0;
            vis.dropStartZ = 0;
          }
        } else if (vis.moveT < 1) {
          vis.moveT = Math.min(1, vis.moveT + dt / vis.moveDur);
          const e = easeOutCubic(vis.moveT);
          vis.x = vis.fromX + (vis.toX - vis.fromX) * e;
          vis.y = vis.fromY + (vis.toY - vis.fromY) * e;
          vis.z = Math.sin(vis.moveT * Math.PI) * vis.hopHeight;
        } else if (!vis.falling) {
          vis.z = 0;
        }

        if (vis.bumpT < 1) {
          vis.bumpT = Math.min(1, vis.bumpT + dt / 0.14);
        }
        if (vis.hitFlash > 0) {
          vis.hitFlash = Math.max(0, vis.hitFlash - dt * 5.2);
        }
        if (vis.jitterMag > 0.05) {
          vis.jitterMag *= Math.pow(0.001, dt);
        } else {
          vis.jitterMag = 0;
        }
        const sqLerp = 1 - Math.pow(0.0005, dt);
        vis.squashX = (vis.squashX || 1) + (1 - (vis.squashX || 1)) * sqLerp;
        vis.squashY = (vis.squashY || 1) + (1 - (vis.squashY || 1)) * sqLerp;

        if (Math.abs(vis.tilt) > 0.002) {
          vis.tilt *= Math.pow(0.01, dt);
        } else {
          vis.tilt = 0;
        }
        if (vis.falling) {
          vis.fallT = Math.min(1, vis.fallT + dt / 0.25);
          vis.z = -72 * vis.fallT * vis.fallT;
          vis.scale = Math.max(0.28, 1 - vis.fallT * 0.55);
          vis.alpha = Math.max(0, 1 - Math.max(0, vis.fallT - 0.3) / 0.7);
          vis.tilt = vis.fallT * 0.65 * (vis.facing || 1);
        }
      }

      // Drifting crimson maple leaves
      for (const leaf of this.ambientLeaves) {
        leaf.x += (leaf.vx + Math.sin(this.time * 1.4 + leaf.phase) * 14) * dt;
        leaf.y += (leaf.vy + Math.cos(this.time * 1.8 + leaf.phase) * 6) * dt;
        leaf.phase += dt * 1.6;
        if (leaf.x > this.logicalW + 24 || leaf.y > this.logicalH + 24) {
          if (Math.random() < 0.5) {
            leaf.x = -16;
            leaf.y = Math.random() * this.logicalH * 0.7;
          } else {
            leaf.x = Math.random() * this.logicalW * 0.85;
            leaf.y = -16;
          }
        }
      }

      this.slashes = this.slashes.filter((s) => {
        s.life += dt;
        return s.life < s.maxLife;
      });

      this.ripples = this.ripples.filter((r) => {
        r.life += dt;
        return r.life < r.maxLife;
      });

      this.bursts = this.bursts.filter((b) => {
        b.life += dt;
        return b.life < b.maxLife;
      });

      this.afterimages = this.afterimages.filter((a) => {
        a.life += dt;
        return a.life < a.maxLife;
      });

      this.decals = this.decals.filter((d) => {
        d.life += dt;
        return d.life < d.maxLife;
      });

      this.projectiles = this.projectiles.filter((pr) => {
        pr.life += dt;
        return pr.life < pr.maxLife;
      });

      this.geysers = this.geysers.filter((g) => {
        g.life += dt;
        return g.life < g.maxLife;
      });

      this.lightningBolts = this.lightningBolts.filter((lb) => {
        lb.life += dt;
        return lb.life < lb.maxLife;
      });

      this.tethers = this.tethers.filter((te) => {
        te.life += dt;
        return te.life < te.maxLife;
      });

      this.particles = this.particles.filter((p) => {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.vx *= Math.pow(p.shape === 'spark' ? 0.36 : 0.22, dt);
        if (p.rot !== undefined) p.rot += (p.spin || 0) * dt;
        // Subtle floor bounce for stone shards & bright sparks
        if ((p.shape === 'shard' || p.shape === 'spark') && p.floorY && p.y > p.floorY && p.vy > 0) {
          p.y = p.floorY;
          p.vy = -p.vy * 0.36;
          p.vx *= 0.68;
        }
        return p.life < p.maxLife;
      });

      this.popups = this.popups.filter((pop) => {
        pop.life += dt;
        pop.y -= 28 * dt;
        return pop.life < pop.maxLife;
      });
    }

    _drawInkEffects(ctx) {
      const now=performance.now();
      this.inkEffects=this.inkEffects.filter((fx)=>now-fx.start<fx.ms);
      for (const {kind,data:ev,start,ms} of this.inkEffects) {
        const t=(now-start)/ms;
        ctx.save();
        ctx.globalAlpha=Math.min(1,t*9,(1-t)*5);
        if (kind==='ultimate') this._drawUltimateField(ctx,ev,t);
        else if (kind==='brilliant' || kind==='finish') this._drawFlourish(ctx,ev.trace,t,kind==='finish');
        else this._drawImpact(ctx,kind,ev,t);
        ctx.restore();
      }
    }

    _drawImpact(ctx,kind,ev,t) {
      const p=this.tileCenter(ev.x,ev.y), s=this.tw;
      if (kind==='sleeve' || kind==='shove') {
        const pull=kind==='sleeve';
        const a=this.tileCenter(ev.sideX,ev.sideY,14);
        const b=this.tileCenter(ev.fromX,ev.fromY,14);
        ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
        if (!pull) ctx.rotate(Math.PI);
        const dist=Math.hypot(b.x-a.x,b.y-a.y);
        for (let i=0;i<8;i++) {
          const v=i/7-.5, q=1-(1-t)**3;
          ctx.strokeStyle=i===2 || i===6 ? '#f9cf7f':'#113335cc';
          ctx.lineWidth=s*(i===3 ? .17 : .046);
          ctx.beginPath();
          if (pull) {
            ctx.moveTo(dist*(q-.65),v*s);
            ctx.bezierCurveTo(dist*q*.54,-s*(1+v),dist*q*1.34,s*v*2,dist*q,s*v*.28);
          } else {
            ctx.moveTo(dist*(q-.7),s*v*1.45);
            ctx.lineTo(dist*(q-.2*Math.abs(v)),s*v*1.76);
          }
          ctx.stroke();
        }
        return;
      }
      ctx.translate(p.x,p.y);
      if (kind==='break') {
        ctx.translate(ev.dir.dx*s*.7, s*(ev.dir.dy*.55-.9));
        for (let i=0;i<12;i++) {
          ctx.save();
          ctx.translate((hash2(i,6)-.5)*s*3*t,s*(2*t*t-t*(.7+hash2(i,8)*1.5)));
          ctx.rotate(i+t*8);ctx.fillStyle=i%2?'#274a48':'#906230';ctx.strokeStyle='#ffe098';
          ctx.beginPath();ctx.moveTo(0,-s*.23);ctx.lineTo(s*.14,s*.19);ctx.lineTo(-s*.2,s*.09);ctx.closePath();ctx.fill();ctx.stroke();
          ctx.restore();
        }
        return;
      }
      ctx.scale(1,.64);
      const q=ev.type==='ink_spawn' ? 1-t:t;
      for (let i=0;i<24;i++) {
        const a=i*2.4+q*4, r=s*(1-q)*(1+hash2(i,13)*.9);
        ctx.strokeStyle=i%4 ? '#613d73':'#fbe298';ctx.lineWidth=s*(i%4 ? .085:.042);
        ctx.beginPath();ctx.arc(0,0,r,a,a+.68);ctx.stroke();
      }
      if (ev.type==='ink_seal' && t>.42) {
        ctx.rotate(Math.PI/4);ctx.strokeStyle='#ffe29c';ctx.lineWidth=2.6;
        ctx.strokeRect(-s*.62,-s*.62,1.24*s,1.24*s);
        ctx.strokeRect(-s*.46,-s*.46,.92*s,.92*s);
      }
    }

    _drawFlourish(ctx,trace,t,finish) {
      const g=this.boardGeom, s=this.tw;
      const line=trace.map(({x,y})=>this.tileCenter(x,y,18));
      const mid=g.topY+g.h*.46;
      if (!finish) {
        ctx.save();
        ctx.globalCompositeOperation='saturation';
        ctx.globalAlpha*=.68*Math.sin(t*Math.PI);
        ctx.fillStyle='#777';ctx.fillRect(0,0,this.logicalW,this.logicalH);
        ctx.restore();
        for (let i=1;i<line.length;i++) {
          const q=Math.min(1,Math.max(0,t*1.7*(line.length-1)-i+1));
          const a=line[i-1],b=line[i];
          ctx.shadowColor='#c37d30';ctx.shadowBlur=6;ctx.strokeStyle='#ffe7a4';ctx.lineWidth=2.45;
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q);ctx.stroke();
          if(q===1) { ctx.beginPath();ctx.arc(b.x,b.y,5,0,Math.PI*2);ctx.stroke(); }
        }
        this._drawVermilionSeal(ctx,g.cx+g.frontW*.29,mid-s*.75,s,'妙手',(t-.27)*4);
        return;
      }
      const q=Math.min(1,t*2.35);
      for(let i=0;i<38;i++) {
        const a=line[i%line.length];
        const x=g.cx+(hash2(i,66)-.5)*g.frontW*.78;
        const y=mid+s*(hash2(i,67)-.5)*1.4-(x-g.cx)*.09;
        ctx.fillStyle='#142624cb';
        ctx.beginPath();ctx.arc(a.x+(x-a.x)*q,a.y+(y-a.y)*q,s*(.04+hash2(i,68)*.12),0,Math.PI*2);ctx.fill();
      }
      if(q===1) {
        this._brushStroke(ctx,g.cx,mid,g.frontW*.82,s*2.4,Math.min(1,(t-.42)*6));
        ctx.globalAlpha*=Math.min(1,(t-.42)*7);
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffe5a4';
        ctx.font='bold '+s*1.6+'px KaiTi,STKaiti,serif';ctx.fillText('破 阵',g.cx,mid);
        this._drawVermilionSeal(ctx,g.cx+s*2.86,mid,s*.68,'绝势',(t-.58)*5);
      }
    }

    _brushStroke(ctx,x,y,w,h,q) {
      ctx.save();ctx.translate(x-w*.5,y+w*.044);ctx.rotate(-.088);
      ctx.beginPath();ctx.rect(-5,-h,w*q+6,h*2);ctx.clip();
      for(let i=0;i<24;i++) {
        const v=(hash2(i,41)-.5)*h, off=hash2(i,2)*w*.06;
        ctx.strokeStyle=i===18?'#ddb668':i%3?'#112020ea':'#192828d9';
        ctx.lineWidth=i===18?1:h*(.03+hash2(i,7)*.16);
        ctx.beginPath();ctx.moveTo(off,v*.8);
        ctx.bezierCurveTo(w*.22,v*1.38,w*.68,v*.93,w-off,v*.36);ctx.stroke();
      }
      ctx.restore();
    }

    _drawUltimateField(ctx,ev,t) {
      const g=this.boardGeom, s=this.tw;
      const origin=this.tileCenter(ev.x,ev.y,20);
      const targets=ev.targets.map(({x,y})=>this.tileCenter(x,y,18));
      const burst=Math.max(0,(t-.48)/.52);
      if (ev.heroId==='frost_guqin') {
        for (const tile of ev.frozenTiles) {
          this._traceDiamond(ctx,tile.x,tile.y,1,1,.05);
          ctx.fillStyle=t<.22 ? '#b3373269':'#a2e3f5ac';ctx.fill();
          ctx.strokeStyle='#e6fbff';ctx.lineWidth=1.8;ctx.stroke();
          const p=this.tileCenter(tile.x,tile.y);
          for (let k=0;k<7;k++) {
            const a=k*2.4;
            ctx.save();ctx.translate(p.x+Math.cos(a)*s*burst,p.y+Math.sin(a)*s*burst);
            ctx.rotate(a+burst*3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*.7,0);ctx.lineTo(s*.2,s*.18);ctx.closePath();
            ctx.fillStyle='#e0faffb5';ctx.fill();ctx.restore();
          }
        }
        for (let k=0;k<6;k++) {
          const wave=Math.max(0,t-k*.06);
          ctx.strokeStyle=k%2?'#d9fcff':'#6ebad9';ctx.lineWidth=2;
          ctx.beginPath();ctx.ellipse(origin.x,origin.y,g.frontW*wave,g.h*.74*wave,0,0,Math.PI*2);ctx.stroke();
        }
        for (const p of targets) {
          const mist=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,s*1.6);
          mist.addColorStop(0,'#d4f2ffd9');mist.addColorStop(1,'#a7def400');ctx.fillStyle=mist;
          ctx.fillRect(p.x-2*s,p.y-2*s,4*s,4*s);
          ctx.save();ctx.translate(p.x,p.y);ctx.rotate(t*.5);
          ctx.strokeStyle='#eefeff';ctx.lineWidth=1.8;
          for(let k=0;k<6;k++) {
            ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s,0);
            ctx.moveTo(s*.76,-s*.23);ctx.lineTo(s*.53,0);ctx.lineTo(s*.76,s*.23);ctx.stroke();
          }
          ctx.restore();
        }
      } else if (ev.heroId==='ember_artificer') {
        ctx.save();ctx.globalAlpha*=.44*(1-burst);ctx.fillStyle='#430c11';
        ctx.fillRect(0,0,this.logicalW,this.logicalH);ctx.restore();
        for (const p of targets) {
          ctx.save();ctx.translate(p.x,p.y);
          const r=s*(t<.48 ? 1.65-2.9*t : .26+1.9*Math.sqrt(burst));
          for(let i=0;i<9;i++) {
            ctx.rotate(Math.PI*2/9);
            ctx.beginPath();ctx.moveTo(0,0);
            ctx.quadraticCurveTo(-r*.37,-r*.46,0,-r);
            ctx.quadraticCurveTo(r*.38,-r*.46,0,0);
            ctx.strokeStyle='#ffca74';ctx.lineWidth=1.4;ctx.fillStyle=i%2?'#c23720cb':'#781924cf';ctx.fill();ctx.stroke();
          }
          ctx.fillStyle='#ffe7a3';ctx.beginPath();ctx.arc(0,0,s*(.12+burst*.43),0,Math.PI*2);ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.save();ctx.globalCompositeOperation='saturation';ctx.fillStyle='#777';
        ctx.globalAlpha*=.85;ctx.fillRect(0,0,this.logicalW,this.logicalH);ctx.restore();
        for (let i=0;i<60;i++) {
          const p=targets[i%targets.length] || origin;
          ctx.fillStyle='#101c1daf';ctx.beginPath();
          ctx.arc(p.x+(hash2(i,1)-.5)*s*3*t,p.y+(hash2(i,2)-.5)*s*3*t,s*hash2(i,3)*.18,0,Math.PI*2);ctx.fill();
        }
        this._brushStroke(ctx,g.cx,g.topY+g.h*.48,g.frontW*1.07,s*.95,Math.min(1,t*1.94));
        for(const p of targets) {
          ctx.strokeStyle='#ffe295';ctx.lineWidth=2.2;
          ctx.beginPath();ctx.moveTo(p.x-s*burst,p.y+s*burst);
          ctx.lineTo(p.x+s*.2*burst,p.y-s*.22*burst);ctx.lineTo(p.x-s*.13*burst,p.y-s*.15*burst);
          ctx.lineTo(p.x+s*burst,p.y-s*1.2*burst);ctx.stroke();
        }
      }
    }

    _inkEffect(kind, data, ms) {
      this.inkEffects.push({kind,data,ms,start:performance.now()});
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.logicalW, this.logicalH);

      const st = this.displayState || this.state;
      if (!st || !st.board || st.board.length === 0) return;

      const skin = this._resolveSkin(st);

      ctx.save();
      let camX = this.camKickX;
      let camY = this.camKickY;
      if (this.shakeTime > 0 && this.shakeMag > 0) {
        const decay = this.shakeTime / this.shakeDuration;
        camX += (Math.random() - 0.5) * 2 * this.shakeMag * decay;
        camY += (Math.random() - 0.5) * 2 * this.shakeMag * decay;
      }
      if (this.camZoom && Math.abs(this.camZoom - 1) > 0.001) {
        ctx.translate(this.camFocusX, this.camFocusY);
        ctx.scale(this.camZoom, this.camZoom);
        ctx.translate(-this.camFocusX, -this.camFocusY);
      }
      if (camX !== 0 || camY !== 0) {
        ctx.translate(camX, camY);
      }

      // 1. Seasonal landscape.
      this._drawSkinBackdrop(ctx, skin);

      // 2. Stone table, water surface and lantern illumination.
      this._drawAutoChessBoard(ctx, st, skin);

      // 3. Persistent battle ground decals (ink splatters, stone cracks, Xianzhou pulse runes, scorched rings)
      this._drawGroundDecals(ctx);

      // 4. Ground-level enemy attack telegraphs, valid move/skill highlights & hover preview
      if (!this.isAnimating) {
        this._drawEnemyTelegraphs(ctx, st);
        this._drawValidActionHighlights(ctx, st);
        this._drawHoverGroundPreview(ctx, st);
      } else if (this.activeTelegraphFlash) {
        this._drawFlashTiles(ctx, this.activeTelegraphFlash.tiles);
      }

      // 5. Dash afterimages + strict row-sorted 2.5D standing entities (stone lanterns, heroes, allies, enemies)
      this._drawAfterimages(ctx);
      this._drawDepthSortedEntities(ctx, st, skin, true);
      for (const unit of [st.player, ...(st.allies || []), ...st.enemies]) {
        this._drawPieceStatus(ctx, unit, this.unitVisuals.get(unit.id), st);
      }

      // 6. Elevated parabolic preview arcs, chess-piece drag tether, tap-confirm halo, AI beacon & floating badges
      if (!this.isAnimating) {
        if (this.inspectedEnemyId) this._drawInspectedRoute(ctx, st);
        else if (!this.preview && !this.dragVisual && !this.armedAction) this._drawTileHints(ctx, st);
        if (this.aiBeacon && !this.preview && !this.inspectedEnemyId) this._drawAiBeacon(ctx);
        if (this.dragVisual) this._drawDragTether(ctx, st);
        if (this.armedAction) this._drawArmedHalo(ctx);
        if (this.preview) this._drawHoverOverlayArcsAndBadges(ctx, st);
      }

      // 7. Combat slashes, starbursts, lightning, tethers, projectiles, particles, popups & seasonal weather
      this._drawEffects(ctx);
      this._drawSeasonalWeather(ctx, skin);
      this._drawInkEffects(ctx);

      ctx.restore();

      // 8. Screen-space overlays stay independent of camera shake.
      const cinematic = Boolean(this.cutIn || this.stageIntro);
      if (cinematic !== this.cinematic) {
        this.cinematic = cinematic;
        this.canvas.classList.toggle('cinematic', cinematic);
      }
      if (this.cutIn) this._drawStarRailCutIn(ctx);
      else if (this.stageIntro) this._drawStageIntroOverlay(ctx);
      else this._drawPhaseBanner(ctx);
      this._drawScreenFlash(ctx);
    }

    _drawSkinBackdrop(ctx, skin) {
      const W = this.logicalW;
      const H = this.logicalH;
      const bgImg = this.sprites[`skin_${skin.id}`] || this.sprites.skin_classic;

      if (bgImg) {
        const iw = bgImg.naturalWidth || bgImg.width;
        const ih = bgImg.naturalHeight || bgImg.height;
        const scale = Math.max(W / Math.max(1, iw), H / Math.max(1, ih)) * (this.reduceMotion?.matches ? 1 : 1.03 + .012 * Math.sin(this.time * .25));
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(bgImg, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh);

        // Soft top/bottom atmospheric gradient so the floating 2.5D board pops cleanly
        const ov = ctx.createLinearGradient(0, 0, 0, H);
        ov.addColorStop(0, 'rgba(10, 18, 24, 0.36)');
        ov.addColorStop(0.24, 'rgba(10, 18, 24, 0.08)');
        ov.addColorStop(0.75, 'rgba(10, 18, 24, 0.14)');
        ov.addColorStop(1, 'rgba(8, 15, 20, 0.54)');
        ctx.fillStyle = ov;
        ctx.fillRect(0, 0, W, H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, skin.skyTop || '#162A30');
        grad.addColorStop(0.55, skin.skyMid || '#1F3B42');
        grad.addColorStop(1, skin.skyBot || '#112126');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // The glaze is generated once in texture space and sampled across the
    // whole slab. It stays fixed to the stone during camera shake and zoom.
    _makeGlaze() {
      const texture = document.createElement('canvas');
      const size = 416;
      texture.width = texture.height = size;
      const c = texture.getContext('2d');
      const pixels = c.createImageData(size, size);
      const smooth = v => v * v * (3 - 2 * v);
      function cloud(x, y, step) {
        x /= step;
        y /= step;
        const a = Math.floor(x), b = Math.floor(y);
        const u = smooth(x - a), v = smooth(y - b);
        const top = hash2(a, b, step) * (1 - u) + hash2(a+1, b, step) * u;
        const bottom = hash2(a, b+1, step) * (1 - u) + hash2(a+1, b+1, step) * u;
        return top + (bottom - top) * v;
      }
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const j = (x + y * size) * 4;
          const wisp = cloud(x, y, 15) * 12 + cloud(x, y, 5) * 4;
          const vein = cloud(x + wisp, y + x * .48, 41);
          const fiber = hash2(x, y, 37);
          const value = (vein - .5) * 60 + (wisp - 8) * 2 + (fiber - .5) * 25;
          const seam = Math.abs(vein - .52);
          const pale = seam < .019 || value > 0;
          pixels.data[j] = pale ? 255 : 29;
          pixels.data[j+1] = pale ? 255 : 54;
          pixels.data[j+2] = pale ? 232 : 49;
          pixels.data[j+3] = Math.abs(value) + Math.max(0, 1 - seam * 55) * 60;
        }
      }
      c.putImageData(pixels, 0, 0);
      for (let i = 0; i < 840; i++) {
        const x = hash2(i, 43) * size, y = hash2(i, 71) * size;
        c.fillStyle = i % 8 ? '#fff8e52d' : '#b0873f93';
        c.fillRect(x, y, .55 + hash2(i, 21) * 3, .45 + hash2(i, 84));
      }
      // Hairline crazing at the boundaries of irregular glaze cells.
      const cell = 36;
      const point = (x,y) => [(x + hash2(x,y,15)*.65)*cell, (y + hash2(x,y,32)*.65)*cell];
      for (let y=-1; y<13; y++) for (let x=-1; x<13; x++) {
        const [u,v] = point(x,y);
        for (const [a,b] of [point(x+1,y), point(x,y+1)]) {
          if (hash2(a,v) < .28) continue;
          const k = hash2(x,b)*.48 + .2;
          c.beginPath(); c.moveTo(u,v);
          c.lineTo(u+(a-u)*k + hash2(x,v)*7-3,v+(b-v)*k-4+hash2(y,a)*8);
          c.lineTo(a,b);
          c.strokeStyle = '#17473722'; c.lineWidth = .65; c.stroke();
          c.save(); c.translate(.55,.65); c.strokeStyle = '#fffbe252'; c.stroke(); c.restore();
        }
      }
      return texture;
    }

    _drawAutoChessBoard(ctx, st, skin) {
      // Cache just the static board. A skin, layout, tile or affix change
      // invalidates it. Reflections and light pools stay on the live layer.
      const key = [skin.id, st.affix, st.isBossFloor, ...st.board].join('|');
      if (!this.boardLayer || this.boardLayer.key !== key) {
        const sheet = document.createElement('canvas');
        const { topY, h } = this.boardGeom;
        const y = Math.floor(topY - this.tw * 2);
        const height = Math.ceil(h + this.tw * 5);
        const scale = this.canvas.width / this.logicalW;
        sheet.width = this.canvas.width;
        sheet.height = Math.ceil(height * scale);
        const c = sheet.getContext('2d');
        c.setTransform(scale, 0, 0, scale, 0, -y * scale);
        this.glaze ||= this._makeGlaze();
        this._paintStoneTable(c, st, skin);
        this.boardLayer = { key, sheet, y, scale };
      }
      const layer = this.boardLayer;
      ctx.drawImage(layer.sheet, 0, layer.y, this.logicalW, layer.sheet.height / layer.scale);
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          const tile = st.board[y][x];
          if (tile === TILE.ABYSS) this._drawPerspectiveAbyssTile(ctx, st, x, y, skin);
          if (tile === TILE.THUNDER) this._drawThunderInlay(ctx, x, y);
          if (tile === TILE.STAR) this._drawStarEyeInlay(ctx, x, y);
          if (tile === TILE.INKWELL) this._drawInkwell(ctx, x, y, false);
        }
      }
      for (const rift of st.inkRifts || []) this._drawInkwell(ctx, rift.x, rift.y, true);
      this._drawGlazeLight(ctx, st);
      ctx.save();
      this._traceDiamond(ctx, 0, 0, BOARD_SIZE);
      ctx.clip();
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          if (st.board[y][x] === TILE.PILLAR) this._drawLanternPool(ctx, x, y);
        }
      }
      ctx.restore();
    }

    _drawInkwell(ctx, x, y, open) {
      const p = this.tileCenter(x,y), t = this.reduceMotion?.matches ? 0 : this.time;
      const s = this.tw * this._depthScale(y+.5) / 25;
      ctx.save();
      ctx.translate(p.x,p.y); ctx.scale(s,s*.79);
      const ink = ctx.createRadialGradient(-3,-5,1,0,0,23);
      ink.addColorStop(0, '#1b142e'); ink.addColorStop(.72,'#583968'); ink.addColorStop(1,'#241b33');
      ctx.fillStyle = ink; ctx.strokeStyle = '#72482c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0,0,open ? 22 : 20,0,Math.PI*2); ctx.fill();
      if (!open) ctx.stroke();
      ctx.lineWidth = 1.35; ctx.strokeStyle = '#ffdf98'; ctx.stroke();
      for (let i=0; i<3; i++) {
        ctx.beginPath();
        for (let j=0;j<=36;j++) {
          const angle = t*(open ? -1.65 : .36) + i*2.094 + j*.13;
          const radius = open ? 23 - j*.52 : 19 - j*.185;
          ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
        }
        ctx.lineWidth = i===0 ? 2 : 1.3;
        ctx.strokeStyle = i===0 ? '#f2ce89' : '#cba0d8'; ctx.stroke();
      }
      if (!open) {
        ctx.fillStyle = '#ffe7ae'; ctx.font = 'bold 17px KaiTi, SimSun, serif';
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('砚',0,.8);
      } else {
        ctx.setLineDash([3,6]); ctx.lineDashOffset=t*7;
        ctx.strokeStyle='#502d63';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(0,0,25,0,Math.PI*2);ctx.stroke();
      }
      ctx.restore();
    }

    _drawGlazeLight(ctx, st) {
      const g = this.boardGeom, t = this.reduceMotion?.matches ? 0 : this.time;
      const stage = st.flourish || 0;
      ctx.save();
      this._traceDiamond(ctx,0,0,BOARD_SIZE);
      ctx.clip();
      const offset = Math.sin(t * Math.PI / 8.5) * g.frontW*.57;
      const shade = ctx.createLinearGradient(g.cx - g.frontW*.64 + offset,g.topY,
        g.cx + g.frontW*.4 + offset,g.botY);
      shade.addColorStop(0,'#11323700'); shade.addColorStop(.42,'#1129330e');
      shade.addColorStop(.84,'#0f2f3200'); shade.addColorStop(1,'#fffcde09');
      ctx.fillStyle = shade; ctx.fillRect(0,g.topY,this.logicalW,g.h);
      ctx.restore();
      if (stage < 1) return;
      ctx.save();
      this._traceDiamond(ctx,0,0,BOARD_SIZE,0,-.046);
      ctx.strokeStyle = stage===1 ? '#ffdb929e' : '#ffe6a8';
      ctx.shadowColor='#f8b551';ctx.shadowBlur=4+stage;ctx.lineWidth=1.45;ctx.stroke();
      if (stage>=2) {
        this._traceDiamond(ctx,0,0,BOARD_SIZE,0,-.185);
        ctx.setLineDash([35,8,5,11,12,45]);ctx.lineDashOffset=-t*15;
        ctx.strokeStyle='#ffefbf';ctx.lineWidth=1.8;ctx.stroke();
        this._traceDiamond(ctx,0,0,BOARD_SIZE,0,-.085);
        ctx.lineDashOffset=t*17;ctx.strokeStyle='#182d30c9';ctx.stroke();
      }
      ctx.restore();
    }

    _lampHeat(x,y) {
      const t = this.reduceMotion?.matches ? 0 : this.time;
      const phase = x*3+y*5;
      return .91 + Math.min(3,this.displayState?.flourish || 0)*.11 +
        .07*Math.sin(t*5.2+phase) + .035*Math.sin(t*11.3+phase*2);
    }

    _paintStoneTable(ctx, st, skin) {
      const n = BOARD_SIZE, lip = .253, d = this.cliffDepth;
      const { top: tl, right: tr, bottom: br, left: bl } = this._traceDiamond(ctx, 0, 0, n, 0, -lip);
      const front = br.x - bl.x;
      const metal = ctx.createLinearGradient(bl.x, 0, br.x, 0);
      ['#956735', '#FFE6A9', '#AC7740', '#FFF2BF', skin.boardFrameRim, '#956735', '#F6D890'].forEach((c,i) => metal.addColorStop(i/6, c));
      ctx.save();
      ctx.shadowColor = '#031618bd';
      ctx.shadowOffsetY = d * .78;
      ctx.shadowBlur = d * .94;
      ctx.fillStyle = '#122129';
      ctx.translate(0, d * .75);
      this._traceDiamond(ctx, 0, 0, n, 0, -.18);
      ctx.fill();
      ctx.restore();

      // A recessed apron, moulded toe and two brass bands.
      ctx.save();
      ctx.translate(bl.x, bl.y);
      ctx.beginPath();
      ctx.moveTo(0, -.5);
      ctx.lineTo(front, -.5);
      ctx.lineTo(front - 2, d * .68);
      ctx.lineTo(front - 9, d);
      ctx.lineTo(9, d);
      ctx.lineTo(2, d * .68);
      ctx.closePath();
      ctx.clip();
      const apron = ctx.createLinearGradient(0, 0, 0, d);
      [[0, skin.boardFrameTop], [.14, skin.boardSkirtDark], [.25, skin.boardSkirtLit],
       [.67, skin.boardSkirtDark], [.73, skin.boardFrameTop], [1, '#0c181b']].forEach(([t,c]) => apron.addColorStop(t,c));
      ctx.fillStyle = apron;
      ctx.fillRect(0, -1, front, d+1);
      ctx.fillStyle = metal;
      ctx.fillRect(0, d * .16, front, .8);
      ctx.fillRect(0, d * .72, front, 1.3);
      ctx.translate(front / 2, d * .45);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.fillStyle = skin.boardFrameTop;
        ctx.fillRect(front * .42, -d*.45, front * .08, d);
        ctx.strokeStyle = skin.boardFrameRim;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -d*.34);
        ctx.lineTo(d*.52, 0);
        ctx.lineTo(0, d*.34);
        ctx.moveTo(d*.76, 0);
        ctx.lineTo(front*.41, 0);
        ctx.lineTo(front*.44, -d*.25);
        ctx.lineTo(front*.475, -d*.25);
        ctx.lineTo(front*.475, d*.23);
        ctx.lineTo(front*.45, d*.23);
        ctx.lineTo(front*.45, 0);
        ctx.lineTo(front*.464, 0);
        ctx.stroke();
        for (let i=1; i<6; i++) {
          ctx.fillRect(i*front*.066, -1.5, 3, 3);
        }
        ctx.restore();
      }
      ctx.fillStyle = skin.inlay;
      ctx.beginPath();
      ctx.ellipse(0, 0, d*.26, d*.19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const rim = ctx.createLinearGradient(tl.x,tl.y,br.x,br.y);
      rim.addColorStop(0, skin.boardFrameTop);
      rim.addColorStop(.45, skin.boardSkirtLit);
      rim.addColorStop(.82, skin.boardFrameTop);
      rim.addColorStop(1, skin.boardSkirtDark);
      this._traceDiamond(ctx, 0, 0, n, 0, -lip);
      ctx.fillStyle = rim;
      ctx.fill();
      for (const [inset, color, width] of [[lip, metal, 2.3], [.195, '#f6dc9b96', .8], [.056, metal, 1.4], [.024, '#051d1fc9', 2.4]]) {
        this._traceDiamond(ctx, 0, 0, n, 0, -inset);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
      // Brushing follows each rail, with most of the wear near the corners.
      const cornersOuter = [tl,tr,br,bl];
      for (const [i,p] of cornersOuter.entries()) {
        const q = cornersOuter[(i+1)%4];
        ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x));
        const len = Math.hypot(q.x-p.x,q.y-p.y);
        for (let j=0; j<84; j++) {
          const u=hash2(i,j,7);
          ctx.fillStyle=j%3 ? '#ffeec94e' : '#351f124c';
          ctx.fillRect((len-16)*(j%2 ? u*u : 1-u*u),hash2(j,i,32)*3.6,2+hash2(i,j,41)*14,.46);
        }
        ctx.restore();
      }
      for (const [i,p] of [tl,tr,br,bl].entries()) {
        ctx.save();
        ctx.translate(p.x,p.y);
        ctx.scale(i === 1 || i === 2 ? -1:1,i > 1 ? -1:1);
        ctx.transform(1,0,i > 1 ? .1 : -.1,1,0,0);
        const s = this.tw / 25 * (i < 2 ? .8 : 1);
        ctx.scale(s,s);
        ctx.fillStyle = skin.boardFrameRim;
        ctx.beginPath();
        ctx.moveTo(-1,-1);ctx.lineTo(31,-1);ctx.lineTo(26,3);ctx.lineTo(14,3);
        ctx.lineTo(3,14);ctx.lineTo(3,26);ctx.lineTo(-1,31);ctx.closePath();ctx.fill();
        ctx.translate(5.6,5.6);ctx.rotate(Math.PI/4);
        ctx.fillStyle = '#2c4840';ctx.fillRect(-4.5,-4.5,9,9);
        ctx.fillStyle = skin.inlay;ctx.fillRect(-3,-3,6,6);
        ctx.fillStyle = '#fff4bd';ctx.fillRect(-2,-2,2,2);
        ctx.restore();
      }
      ctx.save();
      ctx.fillStyle = '#ffe6ac';
      ctx.font = '600 ' + Math.max(8, this.tw*.36) + 'px "Songti SC",SimSun,serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i=0; i<n; i++) {
        const col = this.project(i+.5,-.128);
        const row = this.project(-.128,i+.5);
        ctx.fillText('一二三四五六'[i],col.x,col.y);
        ctx.fillText('甲乙丙丁戊己'[i],row.x,row.y);
        for (const p of [this.project(i+.5,n+.13),this.project(n+.13,i+.5)]) {
          ctx.save();
          ctx.translate(p.x,p.y);ctx.rotate(Math.PI/4);
          ctx.fillStyle = skin.inlay;
          ctx.fillRect(-1.7,-1.7,3.4,3.4);
          ctx.restore();
        }
      }
      ctx.restore();
      const g=this.boardGeom;
      ctx.save();
      this._traceDiamond(ctx, 0, 0, n);
      ctx.fillStyle=skin.tileGrid;
      ctx.fill();
      ctx.clip();
      for (let y=0; y<n; y++) {
        for (let x=0; x<n; x++) {
          if (st.board[y][x] === TILE.ABYSS) continue;
          const p = this._traceDiamond(ctx, x, y, 1, 0, .011);
          const pair = (x+y)%2 ? skin.tileB : skin.tileA;
          const grad = ctx.createLinearGradient(p.top.x,p.top.y,p.bottom.x,p.bottom.y);
          grad.addColorStop(0, pair[0]);
          grad.addColorStop(1, pair[1]);
          ctx.fillStyle = grad;
          ctx.fill();
          if (st.affix === 'ice_slide') {
            ctx.fillStyle = 'rgba(136,225,255,.27)';
            ctx.fill();
          }
          const bevel=ctx.createLinearGradient(p.top.x,p.top.y,p.left.x,p.left.y);
          bevel.addColorStop(0,'#132f3638'); bevel.addColorStop(.09,'#19423803');
          bevel.addColorStop(.84,'#fcfdf000'); bevel.addColorStop(1,'#ffffe747');
          ctx.fillStyle=bevel;ctx.fill();
          ctx.beginPath();
          ctx.moveTo(p.left.x,p.left.y);ctx.lineTo(p.top.x,p.top.y);ctx.lineTo(p.right.x,p.right.y);
          ctx.strokeStyle = '#fffef3db';ctx.lineWidth = 1.4;ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(p.left.x,p.left.y);ctx.lineTo(p.bottom.x,p.bottom.y);ctx.lineTo(p.right.x,p.right.y);
          ctx.strokeStyle = '#26352e69';ctx.lineWidth = 2.4;ctx.stroke();
          this._traceDiamond(ctx, x, y, 1, 0, .068);
          ctx.strokeStyle = st.affix === 'ice_slide' ? '#f9ffffc2' : '#674e2026';
          ctx.lineWidth = .65;
          ctx.stroke();
        }
      }
      ctx.drawImage(this.glaze, g.cx-g.frontW/2,g.topY,g.frontW,g.h);
      // Contact darkening against each inner rail.
      const corners = this._traceDiamond(ctx,0,0,n);
      const pts = [corners.top,corners.right,corners.bottom,corners.left];
      pts.forEach((a,i) => {
        const b = pts[(i+1)%4], dx=b.x-a.x,dy=b.y-a.y;
        const k = this.tw*.66/Math.hypot(dx,dy);
        const shade = ctx.createLinearGradient(a.x,a.y,a.x-dy*k,a.y+dx*k);
        shade.addColorStop(0,'rgba(26,37,33,.34)');
        shade.addColorStop(.28,'rgba(26,37,33,.13)');
        shade.addColorStop(1,'rgba(26,37,33,0)');
        ctx.fillStyle=shade;
        ctx.fillRect(0,g.topY,this.logicalW,g.h);
      });
      this._drawCompass(ctx, st.isBossFloor);
      ctx.restore();
    }

    _drawCompass(ctx, boss) {
      const c = this.project(BOARD_SIZE/2, BOARD_SIZE/2);
      ctx.save();
      ctx.translate(c.x,c.y);
      ctx.scale(this.tw / 25,this.th / 25);
      ctx.strokeStyle = boss ? '#ac702a99' : '#6b653e52';
      ctx.lineWidth = .9;
      for (const r of [28,41,46]) {
        ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke();
      }
      for (let j=0; j<24; j++) {
        ctx.rotate(Math.PI/12);
        ctx.beginPath();ctx.moveTo(0,-45);ctx.lineTo(0,-42);ctx.stroke();
        if (j%3===0) {
          ctx.beginPath();ctx.moveTo(0,-35);ctx.lineTo(-5,-12);ctx.lineTo(0,0);ctx.lineTo(5,-12);ctx.closePath();ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawThunderInlay(ctx, x, y) {
      const c = this.tileCenter(x,y);
      ctx.save();
      this._traceDiamond(ctx,x,y,1,.4,.09);
      ctx.fillStyle = '#eab53866';
      ctx.fill();
      ctx.strokeStyle = '#9d5d10';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.translate(c.x,c.y);
      ctx.scale(this.tw/25,this.th/25);
      ctx.beginPath();
      ctx.moveTo(6,-16);ctx.lineTo(-10,2);ctx.lineTo(-2,2);
      ctx.lineTo(-6,16);ctx.lineTo(11,-3);ctx.lineTo(2,-3);
      ctx.closePath();
      ctx.fillStyle = '#fff6bc';
      ctx.shadowColor = '#ffbc39';ctx.shadowBlur = 9 + 6*Math.sin(this.time*5);
      ctx.fill();ctx.stroke();
      ctx.restore();
    }

    _drawStarEyeInlay(ctx, x, y) {
      const c = this.tileCenter(x, y);
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2 + x + y);
      ctx.save();
      this._traceDiamond(ctx, x, y, 1, 0.4, 0.08);
      ctx.fillStyle = `rgba(246, 214, 126, ${0.22 + pulse * 0.14})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 224, 134, ${0.68 + pulse * 0.28})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.translate(c.x, c.y);
      ctx.strokeStyle = `rgba(110, 240, 206, ${0.65 + pulse * 0.3})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.lineDashOffset = -this.time * 14;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.tw * 0.54, this.th * 0.54, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#FFF5C4';
      ctx.shadowColor = '#FFCE5C';
      ctx.shadowBlur = 10 + pulse * 6;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4.5, this.tw * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38240E';
      ctx.shadowBlur = 0;
      ctx.font = `700 ${Math.max(9, Math.round(this.tw * 0.27))}px "Noto Serif SC", "Microsoft YaHei", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('星', 0, 0.5);
      ctx.restore();
    }

    _drawInkJarProp(ctx, x, y) {
      const foot = this.tileCenter(x, y, 0.5);
      const scale = this._depthScale(y + 0.5);
      const r = this.tw * 0.44 * scale;
      const h = this.tw * 0.72 * scale;
      const glow = 0.5 + 0.5 * Math.sin(this.time * 5.2 + x * 2 + y);

      ctx.save();
      ctx.fillStyle = 'rgba(14, 18, 20, 0.52)';
      ctx.beginPath();
      ctx.ellipse(foot.x + 2, foot.y + 3, r * 1.15, r * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(foot.x, foot.y);

      const bodyGrad = ctx.createLinearGradient(-r, -h, r, 0);
      bodyGrad.addColorStop(0, '#5A3A34');
      bodyGrad.addColorStop(0.35, '#2E2326');
      bodyGrad.addColorStop(0.75, '#191418');
      bodyGrad.addColorStop(1, '#3B2524');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.44, r * 0.92, h * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E8B86A';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#B83424';
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.9, r * 0.56, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFE099';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const sealW = r * 0.85;
      const sealH = h * 0.46;
      ctx.fillStyle = '#D93B28';
      ctx.shadowColor = `rgba(255, 118, 56, ${0.45 + glow * 0.45})`;
      ctx.shadowBlur = 8 + glow * 6;
      this._roundRect(ctx, -sealW * 0.5, -h * 0.66, sealW, sealH, 3);
      ctx.fill();
      ctx.strokeStyle = '#FFE7A8';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FFF7DF';
      ctx.font = `700 ${Math.max(10, Math.round(r * 0.62))}px "Noto Serif SC", "Microsoft YaHei", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('爆', 0, -h * 0.43);
      ctx.restore();
    }

    _drawLanternPool(ctx,x,y) {
      const p = this.tileCenter(x,y);
      const glow = this._lampHeat(x,y);
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.scale(this.tw * 3.3 * glow, this.th * 2.7 * glow);
      const light = ctx.createRadialGradient(0,0,0,0,0,1);
      light.addColorStop(0,'rgba(255,208,99,.78)');
      light.addColorStop(.36,'rgba(255,185,60,.53)');
      light.addColorStop(.68,'rgba(255,168,48,.2)');
      light.addColorStop(1,'rgba(253,154,33,0)');
      ctx.fillStyle = light;
      ctx.fillRect(-1,-1,2,2);
      const core = ctx.createRadialGradient(0,.08,.02,0,.08,.64);
      core.addColorStop(0,'rgba(255,245,167,.82)');
      core.addColorStop(1,'rgba(255,191,74,0)');
      ctx.globalCompositeOperation='screen';
      ctx.fillStyle=core;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }

    _drawPerspectiveAbyssTile(ctx, st, x, y, skin) {
      const {top:a, bottom:b, left:l, right:r} = this._traceDiamond(ctx,x,y,1,0,.015);
      const width = b.x - l.x, height = b.y - a.y;
      const cx = (a.x+b.x)/2, cy = a.y+height*.62;
      ctx.save();
      ctx.fillStyle = skin.abyssDeep;
      ctx.fill();
      ctx.clip();
      // Descending cut stones. The near lip hides the last riser.
      for (let i=0; i<3; i++) {
        const depth = height*(.025+i*.083);
        ctx.save();
        ctx.translate(0,depth);
        this._traceDiamond(ctx,x,y,1,0,.027+i*.024);
        ctx.fillStyle = i===0 ? skin.boardFrameTop : i===1 ? skin.boardSkirtLit : skin.abyssDeep;
        ctx.fill();
        ctx.strokeStyle = i===0 ? '#d7d7beaf' : '#b6c5c462';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      const water = ctx.createRadialGradient(cx,cy,0,cx,cy,width*.56);
      water.addColorStop(0,skin.abyssDeep);
      water.addColorStop(.6,skin.abyssMid);
      water.addColorStop(1,skin.abyssDeep);
      ctx.save();
      ctx.translate(0,height*.23);
      this._traceDiamond(ctx,x,y,1,0,.088);
      ctx.clip();
      ctx.translate(0,-height*.23);
      ctx.fillStyle=water;
      ctx.fillRect(cx-width,a.y,width*2,height);
      const time = (this.reduceMotion?.matches ? 0 : this.time*.42) + x*.65 + y*.83;
      for (let lane=0;lane<5;lane++) {
        ctx.beginPath();
        for (let k=-16;k<=16;k++) {
          const flow = Math.sin(k*.21+time+lane*.5)*.045 + Math.sin(time*.6-k*.12)*.05;
          ctx.lineTo(cx+width*k/32,cy+height*((lane-2)*.12+flow));
        }
        ctx.lineWidth=1.4+lane*.65; ctx.strokeStyle=lane%2 ? '#04192154' : '#98d4d21b'; ctx.stroke();
      }
      ctx.beginPath();
      for(let j=0;j<52;j++) {
        const a=time*1.5+j*.196, r=width*(.16-j*.00285);
        ctx.lineTo(cx+width*.21+Math.cos(a)*r,cy+height*.16+Math.sin(a)*r*.54);
      }
      ctx.strokeStyle='#a1deda85';ctx.lineWidth=1;ctx.stroke();
      for (let i=0; i<3; i++) {
        const wave = (time*.71 + i/3)%1;
        const angle = time+i*2.1;
        ctx.beginPath();
        ctx.ellipse(cx,cy,width*(.1+wave*.38),height*(.06+wave*.25),0,angle,angle+4.3);
        ctx.strokeStyle=skin.abyssGlow;
        ctx.lineWidth=1.15;
        ctx.globalAlpha=Math.sin(wave*Math.PI);
        ctx.stroke();
      }
      ctx.strokeStyle='#d4fafa';
      for (let i=0; i<8; i++) {
        const fx = cx + width*(hash2(i, x+y*7)-.5)*.84 + Math.sin(time*2+i)*2;
        const fy = cy + height*(hash2(i, y+19)-.5)*.47;
        ctx.globalAlpha = .25 + .2*Math.cos(i+time*3);
        ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx+width*.09,fy-.9);ctx.stroke();
      }
      ctx.restore();
      for (const e of st.enemies) {
        const vis=this.unitVisuals.get(e.id);
        if (vis?.falling && Math.round(vis.toX)===x && Math.round(vis.toY)===y) {
          this._drawCharacterSprite(ctx,e,vis,false);
        }
      }
      const mist = ctx.createLinearGradient(0,a.y,0,b.y);
      mist.addColorStop(0,'#0007129c');
      mist.addColorStop(.34,'#000e1600');
      mist.addColorStop(.76,'#e1f9ef00');
      mist.addColorStop(1,skin.abyssGlow);
      ctx.fillStyle=mist;
      ctx.fillRect(Math.min(l.x,a.x),a.y,width+Math.abs(a.x-l.x),height);
      ctx.restore();
      this._traceDiamond(ctx,x,y,1,0,.015);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#152c30';
      ctx.stroke();
      ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(b.x,b.y);ctx.lineTo(r.x,r.y);
      ctx.strokeStyle = skin.boardFrameRim;
      ctx.stroke();
    }

    _traceDiamond(ctx, gx, gy, size = 1, z = 0, inset = 0) {
      const x0 = gx + inset;
      const y0 = gy + inset;
      const x1 = gx + size - inset;
      const y1 = gy + size - inset;
      const top = this.project(x0, y0, z);
      const right = this.project(x1, y0, z);
      const bottom = this.project(x1, y1, z);
      const left = this.project(x0, y1, z);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(bottom.x, bottom.y);
      ctx.lineTo(left.x, left.y);
      ctx.closePath();
      return { top, right, bottom, left };
    }

    _drawValleyBackdrop(ctx, biome) {
      const W = this.logicalW;
      const H = this.logicalH;

      if (this.blenderBackdrop) {
        ctx.drawImage(this.blenderBackdrop, 0, 0, W, H);
        return;
      }

      // Warm misty mountain sky gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, biome.skyTop);
      bgGrad.addColorStop(0.55, biome.skyMid);
      bgGrad.addColorStop(1, biome.skyBot);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Distant layered Shan-Shui ink mountain ridges
      ctx.fillStyle = biome.mountainFar;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.42);
      ctx.bezierCurveTo(W * 0.14, H * 0.18, W * 0.28, H * 0.34, W * 0.44, H * 0.22);
      ctx.bezierCurveTo(W * 0.62, H * 0.08, W * 0.78, H * 0.28, W, H * 0.16);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = biome.mountainNear;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.56);
      ctx.bezierCurveTo(W * 0.18, H * 0.36, W * 0.36, H * 0.46, W * 0.56, H * 0.38);
      ctx.bezierCurveTo(W * 0.75, H * 0.3, W * 0.88, H * 0.44, W, H * 0.36);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Soft drifting valley mist bands
      const mistShift = Math.sin(this.time * 0.25) * 18;
      const mistGrad = ctx.createLinearGradient(0, H * 0.58, 0, H);
      mistGrad.addColorStop(0, 'rgba(250, 246, 238, 0)');
      mistGrad.addColorStop(0.55, 'rgba(250, 246, 238, 0.38)');
      mistGrad.addColorStop(1, 'rgba(243, 236, 225, 0.72)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, H * 0.58, W, H * 0.42);

      ctx.fillStyle = 'rgba(255, 252, 245, 0.24)';
      ctx.beginPath();
      ctx.ellipse(W * 0.24 + mistShift, H * 0.78, W * 0.26, 28, 0, 0, Math.PI * 2);
      ctx.ellipse(W * 0.76 - mistShift, H * 0.82, W * 0.28, 32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawBlenderIsland(ctx, islandImg, st, biome) {
      const { x: mx, y: my, w: mw, h: mh } = this.mapRect;

      // Soft ambient floating shadow cast onto the valley clouds beneath the Blender 3D island
      ctx.save();
      ctx.filter = 'blur(18px)';
      ctx.fillStyle = 'rgba(26, 22, 18, 0.22)';
      ctx.beginPath();
      ctx.ellipse(mx + mw * 0.5, my + mh * 0.88, mw * 0.34, mh * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw crisp Blender 3D EEVEE rendered ecological sanctuary island inside centered 4:3 mapRect
      ctx.drawImage(islandImg, mx, my, mw, mh);

      // Living warm lantern glow pulse layered over the 2 outer Blender 3D stone lanterns
      const outerLanterns = [
        this.project(3.65, -0.52, 0),
        this.project(6.46, 2.35, 0),
      ];
      const flicker = 0.86 + 0.14 * Math.sin(this.time * 6.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const lp of outerLanterns) {
        const gy = lp.y - this.tw * 1.15;
        const g = ctx.createRadialGradient(lp.x, gy, 2, lp.x, gy, this.tw * 0.85 * flicker);
        g.addColorStop(0, 'rgba(255, 212, 122, 0.40)');
        g.addColorStop(0.55, 'rgba(255, 162, 62, 0.14)');
        g.addColorStop(1, 'rgba(255, 140, 48, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lp.x, gy, this.tw * 0.85 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Subtle animated water shimmer cascading over the Blender front-left waterfall!
      const wfTop = this.project(2.0, 6.96, 0);
      const flow = (this.time * 28) % 16;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 1.4;
      for (let k = 6; k < this.tw * 1.9; k += 16) {
        ctx.beginPath();
        ctx.moveTo(wfTop.x - 4, wfTop.y + k + flow * 0.6);
        ctx.lineTo(wfTop.x - 4, wfTop.y + k + flow * 0.6 + 7);
        ctx.moveTo(wfTop.x + 5, wfTop.y + k + ((flow + 8) % 16) * 0.6);
        ctx.lineTo(wfTop.x + 5, wfTop.y + k + ((flow + 8) % 16) * 0.6 + 6);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawAbyssCutoutsOnly(ctx, st, biome) {
      for (let sum = 0; sum <= (BOARD_SIZE - 1) * 2; sum++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          const y = sum - x;
          if (y < 0 || y >= BOARD_SIZE) continue;
          if (st.board[y][x] === TILE.ABYSS) {
            this._drawWaterGorgeTile(ctx, st, x, y, biome);
          }
        }
      }
    }

    // Organic rocky sanctuary cliff island (replacing the stark black chessboard border!)
    _drawSanctuaryIslandCliff(ctx, st, biome) {
      const N = BOARD_SIZE;
      const pad = 0.54;
      const d = this.cliffDepth;

      const t = this.project(-pad, -pad, 0);
      const r = this.project(N + pad, -pad, 0);
      const b = this.project(N + pad, N + pad, 0);
      const l = this.project(-pad, N + pad, 0);

      // Valley cloud shadow beneath floating sanctuary cliff
      ctx.save();
      ctx.filter = 'blur(16px)';
      ctx.fillStyle = 'rgba(28, 25, 22, 0.24)';
      ctx.beginPath();
      ctx.moveTo(l.x + 12, l.y + d + 22);
      ctx.lineTo(b.x, b.y + d + 30);
      ctx.lineTo(r.x - 12, r.y + d + 22);
      ctx.lineTo(t.x, t.y + d + 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Jagged rocky lower cliff skirt (Left-front sunlit rock strata)
      const rockSteps = 9;
      ctx.fillStyle = biome.cliffLit;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(b.x, b.y);
      for (let i = rockSteps; i >= 0; i--) {
        const u = i / rockSteps;
        const bx = l.x + (b.x - l.x) * u;
        const by = l.y + (b.y - l.y) * u;
        const jag = (hash2(i, 1, st.floor) - 0.35) * 14 + Math.sin(u * Math.PI) * 14;
        ctx.lineTo(bx, by + d * 0.78 + jag);
      }
      ctx.closePath();
      ctx.fill();

      // Jagged rocky lower cliff skirt (Right-front shaded rock strata)
      ctx.fillStyle = biome.cliffDark;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(r.x, r.y);
      for (let i = rockSteps; i >= 0; i--) {
        const u = i / rockSteps;
        const bx = b.x + (r.x - b.x) * u;
        const by = b.y + (r.y - b.y) * u;
        const jag = (hash2(i, 2, st.floor) - 0.35) * 14 + Math.sin(u * Math.PI) * 14;
        ctx.lineTo(bx, by + d * 0.78 + jag);
      }
      ctx.closePath();
      ctx.fill();

      // Upper carved retaining stone masonry rim band
      const masonryH = Math.round(d * 0.34);
      ctx.fillStyle = biome.cliffMid;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x, b.y + masonryH);
      ctx.lineTo(l.x, l.y + masonryH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#25211E';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(r.x, r.y);
      ctx.lineTo(r.x, r.y + masonryH);
      ctx.lineTo(b.x, b.y + masonryH);
      ctx.closePath();
      ctx.fill();

      // Subtle animated mountain stream waterfall trickling off the left cliff edge into the valley mist
      const wfX = l.x + (b.x - l.x) * 0.34;
      const wfY = l.y + (b.y - l.y) * 0.34;
      const wfGrad = ctx.createLinearGradient(wfX, wfY, wfX, wfY + d * 1.15);
      wfGrad.addColorStop(0, 'rgba(195, 232, 228, 0.65)');
      wfGrad.addColorStop(0.65, 'rgba(180, 224, 220, 0.34)');
      wfGrad.addColorStop(1, 'rgba(245, 248, 245, 0)');
      ctx.fillStyle = wfGrad;
      ctx.fillRect(wfX - 6, wfY + 2, 12, d * 1.12);

      // Animated water shimmer lines inside waterfall
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1.2;
      const flow = (this.time * 32) % 14;
      for (let fy = 4; fy < d * 0.9; fy += 14) {
        ctx.beginPath();
        ctx.moveTo(wfX - 2, wfY + fy + flow * 0.5);
        ctx.lineTo(wfX - 2, wfY + fy + flow * 0.5 + 6);
        ctx.moveTo(wfX + 3, wfY + fy + ((flow + 7) % 14) * 0.5);
        ctx.lineTo(wfX + 3, wfY + fy + ((flow + 7) % 14) * 0.5 + 5);
        ctx.stroke();
      }

      // Mossy garden earth terrace top deck surrounding the courtyard stones
      const deckGrad = ctx.createLinearGradient(t.x, t.y, b.x, b.y);
      deckGrad.addColorStop(0, biome.mossBright);
      deckGrad.addColorStop(0.5, biome.moss);
      deckGrad.addColorStop(1, '#334638');
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(r.x, r.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(l.x, l.y);
      ctx.closePath();
      ctx.fill();

      // Scattered mossy terrace stone curbs & tiny natural pebbles along outer edge
      this._traceDiamond(ctx, -0.09, -0.09, N + 0.18, 0);
      ctx.fillStyle = '#4B443B';
      ctx.fill();

      // Small corner sanctuary stone bollards at the 4 corners of the courtyard
      const corners = [
        { gx: -0.26, gy: -0.26 },
        { gx: N + 0.26, gy: -0.26 },
        { gx: -0.26, gy: N + 0.26 },
        { gx: N + 0.26, gy: N + 0.26 },
      ];
      for (const c of corners) {
        const pt = this.project(c.gx, c.gy, 0);
        ctx.fillStyle = '#5F574D';
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 7, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8B8174';
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y - 4, 5.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawEcologicalTiles(ctx, st, biome) {
      for (let sum = 0; sum <= (BOARD_SIZE - 1) * 2; sum++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          const y = sum - x;
          if (y < 0 || y >= BOARD_SIZE) continue;

          const tile = st.board[y][x];
          if (tile === TILE.ABYSS) {
            this._drawWaterGorgeTile(ctx, st, x, y, biome);
          } else {
            this._drawFlagstoneTile(ctx, st, x, y, biome);
          }
        }
      }

      // Boss floor ceremonial inlaid golden sanctuary ring etched across courtyard flagstones
      if (st.isBossFloor) {
        const center = this.project(BOARD_SIZE * 0.5, BOARD_SIZE * 0.5, 0.5);
        ctx.save();
        ctx.strokeStyle = 'rgba(212, 161, 62, 0.32)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, this.tw * 2.1, this.th * 2.1, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, this.tw * 1.45, this.th * 1.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawFlagstoneTile(ctx, st, x, y, biome) {
      const h1 = hash2(x, y, st.floor * 13 + 7);
      const h2 = hash2(x + 19, y + 31, st.floor * 29 + 3);
      const palettePair = (x + y) % 2 === 0 ? biome.stoneLight : biome.stoneAlt;

      const pts = this._traceDiamond(ctx, x, y, 1, 0, 0.025);
      const grad = ctx.createLinearGradient(pts.top.x, pts.top.y, pts.bottom.x, pts.bottom.y);
      grad.addColorStop(0, palettePair[0]);
      grad.addColorStop(1, palettePair[1]);
      ctx.fillStyle = grad;
      ctx.fill();

      // Soft weathered flagstone mortar seam (subtle — feels like real stone courtyard, not a rigid grid!)
      ctx.strokeStyle = 'rgba(65, 58, 49, 0.16)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Sunlit chisel edge highlight
      ctx.strokeStyle = 'rgba(255, 253, 246, 0.42)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(pts.left.x, pts.left.y);
      ctx.lineTo(pts.top.x, pts.top.y);
      ctx.lineTo(pts.right.x, pts.right.y);
      ctx.stroke();

      // Deterministic ecological micro-details: mossy corners, stone cracks, fallen autumn leaves!
      if (h1 < 0.34) {
        const mc = this.project(x + 0.16 + h2 * 0.25, y + 0.16 + h1 * 0.3, 0.2);
        ctx.fillStyle = 'rgba(78, 108, 78, 0.24)';
        ctx.beginPath();
        ctx.ellipse(mc.x, mc.y, 7 + h2 * 5, 3.5 + h1 * 2.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (h2 > 0.68) {
        const c0 = this.project(x + 0.25, y + 0.3 + (h1 - 0.5) * 0.2, 0.2);
        const c1 = this.project(x + 0.52, y + 0.48, 0.2);
        const c2 = this.project(x + 0.68, y + 0.36, 0.2);
        ctx.strokeStyle = 'rgba(60, 52, 44, 0.15)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(c0.x, c0.y);
        ctx.lineTo(c1.x, c1.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.stroke();
      }

      // Scattered fallen maple petals resting naturally on courtyard stones
      if (h1 > 0.56) {
        const lc = this.project(x + 0.24 + h2 * 0.52, y + 0.24 + (1 - h1) * 0.5, 0.4);
        ctx.fillStyle = biome.leafColors[Math.floor(h2 * 3) % 3];
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(lc.x, lc.y, 3.2, 1.6, h2 * Math.PI, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Recessed ecological mountain-spring / cliff gorge chasm ("墨渊")
    _drawWaterGorgeTile(ctx, st, x, y, biome) {
      const pitDepth = Math.max(24, this.cliffDepth * 0.68);
      const top = this.project(x + 0.03, y + 0.03, 0);
      const right = this.project(x + 0.97, y + 0.03, 0);
      const bottom = this.project(x + 0.97, y + 0.97, 0);
      const left = this.project(x + 0.03, y + 0.97, 0);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(bottom.x, bottom.y);
      ctx.lineTo(left.x, left.y);
      ctx.closePath();
      ctx.clip();

      // Deep emerald-ink chasm water bed
      const waterGrad = ctx.createRadialGradient(
        (left.x + right.x) * 0.5,
        (top.y + bottom.y) * 0.5 + 8,
        4,
        (left.x + right.x) * 0.5,
        (top.y + bottom.y) * 0.5 + 8,
        this.tw * 1.15
      );
      waterGrad.addColorStop(0, biome.waterMid);
      waterGrad.addColorStop(1, biome.waterDeep);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(left.x - 4, top.y - 4, right.x - left.x + 8, bottom.y - top.y + 8);

      // Wet mossy interior cut stone walls
      const wlGrad = ctx.createLinearGradient(top.x, top.y, left.x, left.y + pitDepth);
      wlGrad.addColorStop(0, '#49493E');
      wlGrad.addColorStop(0.5, '#252B28');
      wlGrad.addColorStop(1, biome.waterDeep);
      ctx.fillStyle = wlGrad;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(left.x, left.y);
      ctx.lineTo(left.x, left.y + pitDepth);
      ctx.lineTo(top.x, top.y + pitDepth);
      ctx.closePath();
      ctx.fill();

      const wrGrad = ctx.createLinearGradient(top.x, top.y, right.x, right.y + pitDepth);
      wrGrad.addColorStop(0, '#6B6656');
      wrGrad.addColorStop(0.5, '#343A35');
      wrGrad.addColorStop(1, biome.waterDeep);
      ctx.fillStyle = wrGrad;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(right.x, right.y + pitDepth);
      ctx.lineTo(top.x, top.y + pitDepth);
      ctx.closePath();
      ctx.fill();

      // Shimmering water ripples in the gorge below
      const c = this.tileCenter(x, y, -12);
      const phase = (this.time * 0.55 + (x * 0.37 + y * 0.23)) % 1;
      ctx.strokeStyle = biome.waterFoam;
      ctx.globalAlpha = 1 - phase;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, this.tw * (0.14 + phase * 0.52), this.th * (0.14 + phase * 0.52), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Render any character tumbling into THIS gorge cleanly clipped inside the stone walls!
      for (const e of st.enemies) {
        const vis = this.unitVisuals.get(e.id);
        if (vis && vis.falling && Math.round(vis.toX) === x && Math.round(vis.toY) === y) {
          this._drawCharacterSprite(ctx, e, vis, false);
        }
      }

      ctx.restore();

      // Mossy cliff rim edge around the chasm
      ctx.strokeStyle = 'rgba(46, 78, 66, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(right.x, right.y);
      ctx.lineTo(bottom.x, bottom.y);
      ctx.lineTo(left.x, left.y);
      ctx.closePath();
      ctx.stroke();
    }

    _drawEnemyTelegraphs(ctx, st) {
      // Hover shows the simulated replies, which may differ from the initial threats.
      if (this.preview) return;

      for (const enemy of st.enemies) {
        if (enemy.hp <= 0 || !enemy.intent) continue;
        const isInspected = this.inspectedEnemyId === enemy.id;
        if (this.inspectedEnemyId && !isInspected) continue;

        if (enemy.intent.type === 'attack') {
          const impact = E.getAttackImpact(st, enemy);
          const alphaScale = isInspected ? 1.35 : 1;

          for (const t of impact.tiles) {
            this._drawIsoDangerTile(ctx, t.x, t.y, alphaScale, isInspected);
          }

          if (!isInspected && impact.tiles.length > 0 && enemy.intent.pattern !== 'detonate' && enemy.intent.pattern !== 'boss_diag') {
            const start = this.tileCenter(enemy.x, enemy.y, 4);
            const last = impact.tiles[impact.tiles.length - 1];
            const end = this.tileCenter(last.x, last.y, 4);
            this._drawIsoArrow(
              ctx,
              start.x,
              start.y,
              end.x,
              end.y,
              `rgba(199, 56, 40, ${0.8 * alphaScale})`,
              enemy.intent.pattern === 'ray' ? 1.9 : 2.4,
              enemy.intent.pattern === 'ray'
            );
          }
        } else if (!isInspected && enemy.intent.type === 'move' && enemy.intent.toX !== undefined) {
          const alpha = 0.68;
          const path = Array.isArray(enemy.intent.path) && enemy.intent.path.length > 0
            ? enemy.intent.path
            : [{ x: enemy.intent.toX, y: enemy.intent.toY }];
          let curX = enemy.x;
          let curY = enemy.y;
          for (let s = 0; s < path.length; s++) {
            const step = path[s];
            const start = this.tileCenter(curX, curY, 3);
            const end = this.tileCenter(step.x, step.y, 3);
            this._drawIsoArrow(
              ctx,
              start.x,
              start.y,
              end.x,
              end.y,
              enemy.intent.steps >= 2
                ? `rgba(246, 178, 86, ${alpha})`
                : `rgba(232, 206, 146, ${alpha})`,
              2.1,
              true
            );
            curX = step.x;
            curY = step.y;
          }
          const dest = this.tileCenter(curX, curY, 2);
          ctx.save();
          ctx.strokeStyle = enemy.intent.steps >= 2
            ? `rgba(246, 178, 86, ${alpha})`
            : `rgba(232, 206, 146, ${alpha * 0.9})`;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.ellipse(dest.x, dest.y, this.tw * 0.34, this.th * 0.34, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Draw the selected route above the pieces, so a short melee telegraph
    // cannot disappear behind a tall sprite in the next row.
    _drawInspectedRoute(ctx, st) {
      const enemy = st.enemies.find((e) => e.id === this.inspectedEnemyId && e.hp > 0);
      if (!enemy) return;
      const { x, y, intent } = enemy;
      const start = this.tileCenter(x, y, 5);
      const top = this.tileCenter(x, y, getSpriteHeightRatio(enemy) * this.tw * 1.2);
      const lift = this.reduceMotion?.matches ? 0 : Math.sin(this.time * 4) * 2;
      ctx.save();
      ctx.shadowColor = '#2d221d';
      ctx.shadowBlur = 3;
      ctx.fillStyle = '#ffe5a2';
      ctx.strokeStyle = '#78431b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(top.x - 7, top.y - 10 + lift);
      ctx.lineTo(top.x + 7, top.y - 10 + lift);
      ctx.lineTo(top.x, top.y - 2 + lift);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const attack = intent?.type === 'attack';
      const radial = attack && ['detonate', 'boss_diag'].includes(intent.pattern);
      let route = [];
      if (attack) {
        const tiles = E.getAttackImpact(st, enemy).tiles;
        route = radial ? tiles : tiles.slice(-1);
      } else if (intent?.type === 'move' && intent.toX !== undefined) {
        route = intent.path?.length ? intent.path : [{ x: intent.toX, y: intent.toY }];
      }
      let from = start;
      for (const tile of route) {
        const to = this.tileCenter(tile.x, tile.y, 5);
        const color = attack ? '#c23222' : '#ffe399';
        ctx.shadowColor = attack ? '#fff2cb' : '#39240e';
        this._drawIsoArrow(ctx, from.x, from.y, to.x, to.y, color, 3.2, !attack);
        if (!radial) from = to;
      }
      ctx.restore();
    }

    _drawIsoDangerTile(ctx, gx, gy, alphaScale, emphasized) {
      const p = this._traceDiamond(ctx, gx, gy, 1, .3, .047);
      ctx.save();
      ctx.globalAlpha = Math.min(1, alphaScale);
      const wash = ctx.createLinearGradient(0, p.top.y, 0, p.bottom.y);
      wash.addColorStop(0,'#b72c1c47');
      wash.addColorStop(.56,'#ec482026');
      wash.addColorStop(1,'#bc271851');
      ctx.fillStyle=wash;
      ctx.fill();
      ctx.strokeStyle=emphasized ? '#ac1008' : '#be3426ce';
      ctx.lineWidth=emphasized ? 2.5 : 1.35;
      ctx.stroke();
      ctx.clip();
      const h = p.bottom.y - p.top.y;
      const gap = Math.max(6, this.tw*.325);
      ctx.lineWidth = gap*.22;
      ctx.strokeStyle = emphasized ? '#9f1808ad' : '#cb362563';
      ctx.beginPath();
      for (let x = p.left.x-gap+this.time*6%gap; x<p.right.x+h+gap; x+=gap) {
        ctx.moveTo(x,p.top.y);
        ctx.lineTo(x-h*.67,p.bottom.y);
      }
      ctx.stroke();
      const glint = p.top.y + (this.time*.55 + gy*.15)%1 * h;
      const light = ctx.createLinearGradient(0,glint-7,0,glint+7);
      light.addColorStop(0,'#ffbb8900');
      light.addColorStop(.5,'#ffdbac52');
      light.addColorStop(1,'#ffbb8900');
      ctx.fillStyle=light;
      ctx.fillRect(p.left.x-5,glint-7,p.bottom.x-p.left.x+10,14);
      ctx.restore();
    }

    _isOpeningSpot(st, act) {
      return this.activeMode === 'default' && !this.dragVisual && st.turn === 1 && !st.usedOpeningShift &&
        st.openingSpots?.some((s) => s.x === act.x && s.y === act.y);
    }

    _drawTileHints(ctx, st) {
      if (st.phase !== 'player') return;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 11px "Songti SC", "SimSun", serif';
      for (const { act, mark } of this.tileHints) {
        if ((act.type === 'dash') !== (this.activeMode === 'dash') || this._isOpeningSpot(st, act)) continue;
        const p = this.project(act.x + .78, act.y + .26);
        ctx.fillStyle = mark === '危' ? '#a03324' : mark === '再' ? '#21554a' : '#8d531c';
        this._roundRect(ctx, p.x - 8, p.y - 8, 16, 16, 3);
        ctx.fill();
        ctx.strokeStyle = '#f6d996';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#fff2c7';
        ctx.fillText(mark, p.x, p.y + .5);
      }
      ctx.restore();
    }

    _drawValidActionHighlights(ctx, st) {
      if (st.phase !== 'player' || this.inspectedEnemyId || this.preview?.action.type === 'ultimate') return;
      const pulse = .5 + .5 * Math.sin(this.time * 4);
      if (this.activeMode === 'default' && !this.dragVisual && st.turn === 1 && !st.usedOpeningShift && st.openingSpots?.length > 1) {
        for (const spot of st.openingSpots) {
          if (spot.x === st.player.x && spot.y === st.player.y) continue;
          const sc = this.tileCenter(spot.x, spot.y, 2);
          ctx.save();
          ctx.strokeStyle = `rgba(248, 226, 165, ${0.65 + pulse * 0.35})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.ellipse(sc.x, sc.y, this.tw * 0.7, this.th * 0.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#18574ae6';
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#E8FFF7';
          ctx.font = '700 10px "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('定子', sc.x, sc.y, this.tw * 1.08);
          ctx.restore();
        }
      }
      for (const act of this.validActions) {
        if (act.stance) continue;
        const dash = act.type === 'dash', strike = act.type === 'strike' || act.type === 'strike_jar';
        if (this.activeMode === 'dash' ? !dash : !strike && act.type !== 'move' && !(this.dragVisual && dash)) continue;
        if (this._isOpeningSpot(st, act)) continue;
        const hover = this.hoverTile?.x === act.x && this.hoverTile.y === act.y;
        const c = this.tileCenter(act.x, act.y);
        const p = this._traceDiamond(ctx, act.x, act.y, 1, .45, .085);
        ctx.save();
        ctx.fillStyle = strike ? '#c942221c' : hover ? '#13866d68' : dash ? '#008e814b' : '#30987530';
        ctx.fill();
        ctx.strokeStyle = strike ? '#bd3c26' : dash ? '#007b70' : '#236856';
        ctx.lineWidth = hover ? 2.5 : 1;
        ctx.stroke();
        const corners=[p.top,p.right,p.bottom,p.left];
        ctx.lineWidth = hover ? 3.6 : 2;
        ctx.beginPath();
        corners.forEach((v,i) => {
          for (const next of [corners[(i+1)%4],corners[(i+3)%4]]) {
            ctx.moveTo(v.x,v.y);
            ctx.lineTo(v.x+(next.x-v.x)*.22,v.y+(next.y-v.y)*.22);
          }
        });
        ctx.stroke();
        if (!strike && act.subkind !== 'swap') {
          ctx.translate(c.x,c.y);
          const canStep = !dash && this.validActions.some((a) => a.stance && a.x===act.x && a.y===act.y);
          const size = canStep ? 6 : dash ? 5+pulse : 4;
          ctx.rotate(Math.PI*.25);
          ctx.fillStyle = canStep ? '#98621f' : dash ? '#007064' : '#247960';
          ctx.fillRect(-size,-size,size*2,size*2);
          ctx.strokeStyle = '#fff6d1';ctx.lineWidth=1;
          ctx.strokeRect(-size,-size,size*2,size*2);
          if (dash || canStep) ctx.strokeRect(-size*.45,-size*.45,size*.9,size*.9);
        }
        ctx.restore();
      }
    }

    _drawHoverGroundPreview(ctx, st) {
      if (!this.preview) return;
      const pv = this.preview;

      // Earlier movers may intercept arrows or displace a later attacker.
      // Match the actual fired line to damage from that enemy, after shields.
      for (const attack of pv.events) {
        if (attack.type !== 'enemy_attack') continue;
        const hits = pv.events.filter((ev) => ev.type === 'damage' && ev.source === attack.enemyId);
        const hitsOtherEnemy = hits.some((ev) => ev.friendlyFire);
        const hitsPlayer = hits.some((ev) => ev.targetId === 'player');
        for (const t of attack.tiles) {
          if (hitsOtherEnemy && !hitsPlayer) {
            this._traceDiamond(ctx, t.x, t.y, 1, 1, 0.05);
            ctx.fillStyle = 'rgba(212, 161, 62, 0.36)';
            ctx.fill();
            ctx.strokeStyle = PALETTE.goldBright;
            ctx.lineWidth = 2.2;
            ctx.stroke();
          } else if (hitsPlayer) {
            this._traceDiamond(ctx, t.x, t.y, 1, 1, 0.05);
            ctx.fillStyle = 'rgba(224, 70, 53, 0.28)';
            ctx.fill();
            ctx.strokeStyle = PALETTE.vermilionBright;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      }

      // Highlight Ink Jar / Cinder chain explosion cross zones on hover
      for (const ev of [...(pv.jarExplosions || []), ...(pv.cinderChainBooms || [])]) {
        for (const d of [{ dx: 0, dy: 0 }, ...C.DIRS]) {
          const tx = ev.x + d.dx;
          const ty = ev.y + d.dy;
          if (tx < 0 || tx >= BOARD_SIZE || ty < 0 || ty >= BOARD_SIZE) continue;
          this._traceDiamond(ctx, tx, ty, 1, 1, 0.05);
          ctx.fillStyle = 'rgba(255, 146, 56, 0.34)';
          ctx.fill();
          ctx.strokeStyle = '#FFD166';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // Draw dynamic enemy counter-movement responses predicted for this move!
      if (!pv.extraTurn && Array.isArray(pv.predictedEnemyMoves)) {
        for (const mv of pv.predictedEnemyMoves) {
          const a = this.tileCenter(mv.fromX, mv.fromY, 4);
          const b = this.tileCenter(mv.toX, mv.toY, 4);
          this._drawIsoArrow(
            ctx,
            a.x,
            a.y,
            b.x,
            b.y,
            mv.retreating ? 'rgba(130, 232, 255, 0.85)' : 'rgba(255, 206, 118, 0.88)',
            2.4,
            true
          );
          ctx.save();
          ctx.strokeStyle = mv.retreating ? '#82E8FF' : '#FFCE76';
          ctx.fillStyle = mv.retreating ? 'rgba(130, 232, 255, 0.18)' : 'rgba(255, 206, 118, 0.2)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(b.x, b.y, this.tw * 0.38, this.th * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      if (pv.damageTakenByPlayer > 0) {
        const landing = ['move', 'dash'].includes(pv.action.type) ? pv.action : st.player;
        this._drawIsoDangerTile(ctx, landing.x, landing.y, 1, true);
      } else if (pv.action.type === 'guard') {
        const pc = this.tileCenter(st.player.x, st.player.y, 2);
        ctx.save();
        ctx.strokeStyle = PALETTE.jadeBright;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.ellipse(pc.x, pc.y, this.tw * 0.64, this.th * 0.64, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawFlashTiles(ctx, tiles) {
      for (const t of tiles) {
        this._traceDiamond(ctx, t.x, t.y, 1, 1, 0.05);
        ctx.fillStyle = 'rgba(224, 70, 53, 0.38)';
        ctx.fill();
      }
    }

    // Strict Painter's Algorithm sorting for trees, stone lanterns, living characters, and translucent preview ghosts
    _drawDepthSortedEntities(ctx, st, biome, hasBlenderIsland = false) {
      const queue = [];

      // 1. Only draw procedural framing trees when Blender 3D island backdrop is not yet loaded
      if (!hasBlenderIsland) {
        const scenicTrees = [
          { gx: -0.68, gy: 0.45, scale: 1.05, flip: 1 },
          { gx: 0.55, gy: -0.72, scale: 0.92, flip: -1 },
          { gx: BOARD_SIZE - 0.35, gy: -0.68, scale: 1.08, flip: -1 },
        ];
        for (const tr of scenicTrees) {
          queue.push({
            depth: tr.gx + tr.gy - 0.1,
            draw: () => this._drawScenicMapleTree(ctx, tr.gx, tr.gy, tr.scale, tr.flip, biome),
          });
        }
      }

      // 2. Ecological stone lantern pillars ("石柱") & Explosive Ink Jars ("爆墨坛") — row-sorted back-to-front (y)
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          if (st.board[y][x] === TILE.PILLAR) {
            queue.push({
              depth: y + 0.02,
              draw: () => this._drawStoneLanternPillar(ctx, x, y),
            });
          } else if (st.board[y][x] === TILE.JAR) {
            queue.push({
              depth: y + 0.025,
              draw: () => this._drawInkJarProp(ctx, x, y),
            });
          }
        }
      }

      // 3. Living enemies & auto-chess allies
      for (const ally of st.allies || []) {
        const avis = this.unitVisuals.get(ally.id);
        if (!avis || avis.falling || ally.hp <= 0) continue;
        queue.push({
          depth: avis.y + 0.055,
          draw: () => this._drawCharacterSprite(ctx, ally, avis, false),
        });
      }

      for (const enemy of st.enemies) {
        const vis = this.unitVisuals.get(enemy.id);
        if (!vis || vis.falling || enemy.hp <= 0) continue;
        queue.push({
          depth: vis.y + 0.05,
          draw: () => this._drawCharacterSprite(ctx, enemy, vis, false),
        });
      }

      // 4. Hero protagonist
      if (st.player.hp > 0) {
        const pvis = this.unitVisuals.get('player');
        if (pvis) {
          queue.push({
            depth: pvis.y + 0.06,
            draw: () => this._drawCharacterSprite(ctx, st.player, pvis, false),
          });
        }
      }

      // 5. Translucent HD-2D ghost previews when hovering
      if (!this.isAnimating && this.preview) {
        const act = this.preview.action;
        if (act.type === 'move' || act.type === 'dash') {
          const pvis = this.unitVisuals.get('player');
          queue.push({
            depth: act.y + 0.04,
            draw: () =>
              this._drawCharacterSprite(
                ctx,
                { ...st.player, x: act.x, y: act.y },
                {
                  x: act.x,
                  y: act.y,
                  z: 4,
                  facing: pvis ? pvis.facing : 1,
                  scale: 0.96,
                  alpha: 0.48,
                  tilt: 0,
                  bumpT: 1,
                  hitFlash: 0,
                  phase: 0,
                },
                true
              ),
          });
        }

        const oldEnemyMap = new Map(st.enemies.map((e) => [e.id, e]));
        for (const snap of this.preview.postPlayerEnemySnapshot) {
          const old = oldEnemyMap.get(snap.id);
          if (!old || old.hp <= 0 || snap.hp <= 0) continue;
          if (snap.x !== old.x || snap.y !== old.y) {
            const evis = this.unitVisuals.get(old.id);
            queue.push({
              depth: snap.y + 0.03,
              draw: () =>
                this._drawCharacterSprite(
                  ctx,
                  { ...old, x: snap.x, y: snap.y, hp: snap.hp },
                  {
                    x: snap.x,
                    y: snap.y,
                    z: 2,
                    facing: evis ? evis.facing : -1,
                    scale: 0.94,
                    alpha: 0.48,
                    tilt: 0,
                    bumpT: 1,
                    hitFlash: 0,
                    phase: 0,
                  },
                  true
                ),
            });
          }
        }
      }

      queue.sort((a, b) => a.depth - b.depth);
      for (const item of queue) {
        item.draw();
      }
    }

    _drawScenicMapleTree(ctx, gx, gy, scale, flip, biome) {
      const foot = this.project(gx, gy, 0);
      const sway = Math.sin(this.time * 1.4 + gx * 2) * 0.024;
      const sprite = this.sprites.prop_maple;

      ctx.save();
      // Soft tree canopy shadow onto courtyard cliff edge
      ctx.fillStyle = 'rgba(26, 22, 18, 0.2)';
      ctx.beginPath();
      ctx.ellipse(foot.x + 8, foot.y + 4, this.tw * 0.72 * scale, this.th * 0.62 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(foot.x, foot.y + 4);
      ctx.rotate(sway);

      if (sprite) {
        const targetH = this.tw * 2.55 * scale;
        const targetW = targetH * (sprite.width / sprite.height);
        ctx.scale(flip, 1);
        ctx.drawImage(sprite, -targetW * 0.5, -targetH * 0.94, targetW, targetH);
      } else {
        // Clean stylized fallback autumn maple while sprite finishes loading
        ctx.fillStyle = '#4A3428';
        ctx.fillRect(-5, -48 * scale, 10, 48 * scale);
        ctx.fillStyle = biome.leafColors[0];
        ctx.beginPath();
        ctx.arc(0, -56 * scale, 26 * scale, 0, Math.PI * 2);
        ctx.arc(-18 * scale, -44 * scale, 18 * scale, 0, Math.PI * 2);
        ctx.arc(18 * scale, -46 * scale, 19 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Carved multi-tiered ancient mossy temple stone lantern ("石柱") — uses real Blender 3D render (`tile_pillar.png`)!
    _drawStoneLanternPillar(ctx, x, y) {
      const foot = this.tileCenter(x, y, 0);
      const sprite = this.sprites.blender_pillar || this.sprites.prop_lantern;
      const flicker = this._lampHeat(x,y);

      const scale = this._depthScale(y+.5);
      const targetH = this.tw * 2.85 * scale;
      ctx.save();
      ctx.translate(foot.x+1,foot.y);
      ctx.scale(this.tw*.82, this.th*.46);
      const shadow = ctx.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'rgba(30,24,12,.88)');
      shadow.addColorStop(1,'rgba(35,26,12,0)');
      ctx.fillStyle=shadow;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();

      if (sprite) {
        const targetW = targetH * ((sprite.naturalWidth || sprite.width) / Math.max(1, sprite.naturalHeight || sprite.height));
        ctx.drawImage(sprite, foot.x - targetW * 0.5, foot.y - targetH * .70, targetW, targetH);
      } else {
        // Fallback stepped plinth + procedural lantern while Blender PNG loads
        this._traceDiamond(ctx, x, y, 1, 0.5, 0.16);
        ctx.fillStyle = '#524B42';
        ctx.fill();
        ctx.strokeStyle = 'rgba(243, 236, 225, 0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();
        const s = this.tw / 49;
        const bx = foot.x;
        const by = foot.y + 1;

        // 1. Stepped stone pedestal & mossy base
        ctx.fillStyle = '#4B453D';
        ctx.beginPath();
        ctx.moveTo(bx - 16 * s, by - 2 * s);
        ctx.lineTo(bx + 16 * s, by - 2 * s);
        ctx.lineTo(bx + 13 * s, by - 10 * s);
        ctx.lineTo(bx - 13 * s, by - 10 * s);
        ctx.closePath();
        ctx.fill();

        // 2. Central carved cylindrical stone shaft with subtle moss patch
        const shaftGrad = ctx.createLinearGradient(bx - 8 * s, by, bx + 8 * s, by);
        shaftGrad.addColorStop(0, '#857C6F');
        shaftGrad.addColorStop(0.55, '#665E54');
        shaftGrad.addColorStop(1, '#3D3731');
        ctx.fillStyle = shaftGrad;
        ctx.fillRect(bx - 6.5 * s, by - 38 * s, 13 * s, 29 * s);

        // Subtle muted moss hugging the base of shaft
        ctx.fillStyle = 'rgba(72, 102, 76, 0.68)';
        ctx.beginPath();
        ctx.ellipse(bx - 4 * s, by - 11 * s, 6 * s, 3 * s, -0.15, 0, Math.PI * 2);
        ctx.ellipse(bx + 5 * s, by - 9 * s, 5 * s, 2.5 * s, 0.2, 0, Math.PI * 2);
        ctx.fill();

        // 3. Fluttering vermilion temple prayer ribbons tied below the lantern tray
        const sway1 = Math.sin(this.time * 4.2 + x) * 3.2 * s;
        const sway2 = Math.cos(this.time * 3.7 + y) * 2.8 * s;
        ctx.strokeStyle = PALETTE.vermilion;
        ctx.lineWidth = 2.6 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - 6 * s, by - 36 * s);
        ctx.quadraticCurveTo(bx - 11 * s + sway1 * 0.5, by - 27 * s, bx - 9 * s + sway1, by - 18 * s);
        ctx.moveTo(bx + 6 * s, by - 36 * s);
        ctx.quadraticCurveTo(bx + 12 * s + sway2 * 0.5, by - 28 * s, bx + 11 * s + sway2, by - 20 * s);
        ctx.stroke();

        // 4. Mid stone tray (Chudai)
        ctx.fillStyle = '#5F574D';
        ctx.beginPath();
        ctx.moveTo(bx - 15 * s, by - 38 * s);
        ctx.lineTo(bx + 15 * s, by - 38 * s);
        ctx.lineTo(bx + 11 * s, by - 33 * s);
        ctx.lineTo(bx - 11 * s, by - 33 * s);
        ctx.closePath();
        ctx.fill();

        // 5. Glowing warm amber flame chamber (Hibukuro)
        ctx.fillStyle = '#2B2520';
        ctx.fillRect(bx - 10.5 * s, by - 54 * s, 21 * s, 16 * s);
        const flameGrad = ctx.createRadialGradient(bx, by - 46 * s, 1, bx, by - 46 * s, 10 * s);
        flameGrad.addColorStop(0, '#FFF8D6');
        flameGrad.addColorStop(0.55, '#FFB84D');
        flameGrad.addColorStop(1, '#D95D24');
        ctx.fillStyle = flameGrad;
        ctx.fillRect(bx - 6.5 * s, by - 52 * s, 13 * s, 12 * s);
        // Stone window mullions framing the glow
        ctx.fillStyle = '#4B443C';
        ctx.fillRect(bx - 10.5 * s, by - 54 * s, 3.2 * s, 16 * s);
        ctx.fillRect(bx + 7.3 * s, by - 54 * s, 3.2 * s, 16 * s);
        ctx.fillRect(bx - 1.2 * s, by - 54 * s, 2.4 * s, 16 * s);

        // 6. Curved overhanging pagoda stone roof (Kasa) + lotus finial (Hoju)
        const roofGrad = ctx.createLinearGradient(bx - 21 * s, by - 66 * s, bx + 21 * s, by - 52 * s);
        roofGrad.addColorStop(0, '#8C8375');
        roofGrad.addColorStop(0.55, '#645C52');
        roofGrad.addColorStop(1, '#3A342E');
        ctx.fillStyle = roofGrad;
        ctx.beginPath();
        ctx.moveTo(bx - 22 * s, by - 53 * s);
        ctx.quadraticCurveTo(bx - 12 * s, by - 61 * s, bx, by - 68 * s);
        ctx.quadraticCurveTo(bx + 12 * s, by - 61 * s, bx + 22 * s, by - 53 * s);
        ctx.lineTo(bx + 16 * s, by - 51 * s);
        ctx.lineTo(bx - 16 * s, by - 51 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(248, 242, 232, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Top stone lotus finial
        ctx.fillStyle = '#7A7165';
        ctx.beginPath();
        ctx.arc(bx, by - 71 * s, 4.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm flickering amber sanctuary lantern glow halo
      ctx.save();
      const glowY = foot.y - targetH * .30;
      const h = this.tw*.29*flicker;
      ctx.fillStyle='#ffdc8b';ctx.beginPath();ctx.moveTo(foot.x,glowY-h);
      ctx.bezierCurveTo(foot.x+h*.57,glowY,foot.x+h*.28,glowY+h*.36,foot.x,glowY+h*.38);
      ctx.bezierCurveTo(foot.x-h*.5,glowY+h*.28,foot.x-h*.3,glowY-h*.34,foot.x,glowY-h);
      ctx.fill();
      const glowGrad = ctx.createRadialGradient(foot.x, glowY, 2, foot.x, glowY, this.tw * 0.96 * flicker);
      glowGrad.addColorStop(0, 'rgba(255, 214, 128, 0.45)');
      glowGrad.addColorStop(0.5, 'rgba(255, 166, 68, 0.16)');
      glowGrad.addColorStop(1, 'rgba(255, 140, 50, 0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(foot.x, glowY, this.tw * 0.96 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Alive full-body illustrated HD-2D character / monster sprite with breathing, facing, lunge & crisp foot-bar HUD
    _drawPieceBase(ctx, unit, vis, ground, foot, ghost) {
      const hero = unit.id === 'player', boss = unit.type === 'boss', ally = unit.isAlly;
      const primed = !hero && !ally && unit.intent?.type === 'attack' && !this.isAnimating;
      const ready = hero && unit.momentum >= 3;
      const acting = this.actingUnitId === unit.id || this.inspectedEnemyId === unit.id;
      const radius = this.tw * this._depthScale(vis.y+.5) * (boss ? .99 : hero ? .89 : .78) * (vis.scale || 1);
      const [light, mid, dark, trim] = hero
        ? ['#fffde7','#72c5aa','#144b48','#ffe699']
        : ally ? ['#d8fff2','#41b7ad','#104148','#c7ffee']
        : boss ? ['#ffce83','#a53726','#3b1019','#ffe091']
        : ['#d5b58b','#87694f','#322b2e','#f1d29a'];

      ctx.save();
      ctx.translate(ground.x+radius*.12,ground.y+radius*.14);
      ctx.scale(radius*1.42,radius*.67);
      const shadow = ctx.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'#102224f7');
      shadow.addColorStop(.42,'#0d1e20b3');
      shadow.addColorStop(.72,'#10272844');
      shadow.addColorStop(1,'#11242200');
      ctx.globalAlpha *= Math.max(.2,1-(vis.z||0)/72);
      ctx.fillStyle=shadow;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();

      ctx.save();
      ctx.translate(foot.x,foot.y);
      ctx.scale(radius/20,radius/20);
      const ellipse = (y,rx,ry,paint) => {
        ctx.beginPath();
        ctx.ellipse(0,y,rx,ry,0,0,Math.PI*2);
        ctx.fillStyle=paint;
        ctx.fill();
      };
      const band=ctx.createLinearGradient(-20,0,20,0);
      [dark,mid,trim,mid,dark,mid,dark].forEach((col,i)=>band.addColorStop(i/6,col));
      ellipse(4,20.5,8.5,dark);
      ellipse(3,20,8,band);
      ellipse(1,20,8,dark);
      ellipse(0,20,8.8,trim);
      const face=ctx.createLinearGradient(-12,-4,12,6);
      face.addColorStop(0,light);face.addColorStop(.48,mid);face.addColorStop(1,dark);
      ellipse(-1,18.6,8,face);
      ellipse(-1,15,6,dark);
      ellipse(-1.4,14.2,5.4,face);
      ellipse(-1.6,12.3,4,'#0e211f55');
      ctx.fillStyle=trim;
      for (const i of [-1,0,1]) {
        ctx.save();
        ctx.translate(i*9,i ? 7 : 8);
        ctx.rotate(Math.PI/4);
        ctx.fillRect(-1.4,-1.4,2.8,2.8);
        ctx.restore();
      }
      if (!ghost && (primed || ready || unit.shield || acting || hero)) {
        const p = .5 + Math.sin(this.time*5)*.5;
        const radius = 22 + (ready || acting ? p*2.6 : 0);
        ctx.strokeStyle = acting ? '#ffe3a2' : primed ? '#bc2b20' : ready ? '#ffcf54' : unit.shield ? '#1ce2ce' : '#146258';
        ctx.lineWidth = acting ? 2.8 : primed || ready ? 2.1 : 1.3;
        if (unit.shield || ready) {
          ctx.setLineDash([9,3]);
          ctx.lineDashOffset = -this.time*15;
        }
        ctx.beginPath();
        ctx.ellipse(0,2,radius,radius*.52,0,0,Math.PI*2);
        ctx.stroke();
        if (primed || acting || ready) {
          ctx.globalAlpha *= .25 + p*.6;
          ctx.strokeStyle = '#fff0b6';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      if (!ghost && unit.type === 'brute' && unit.shieldDir) {
        const a = Math.atan2(unit.shieldDir.dy,unit.shieldDir.dx);
        ctx.beginPath();ctx.ellipse(0,2,24,13,0,a-.67,a+.67);
        ctx.lineWidth=3;ctx.strokeStyle='#ffda7c';ctx.stroke();
      }
      ctx.restore();
    }

    _drawPieceStatus(ctx, unit, vis, st) {
      if (!vis || vis.falling || vis.alpha < .6 || unit.hp <= 0) return;
      const hero = unit.id === 'player', ally = unit.isAlly;
      if (hero && !unit.shield) return;
      const boss = unit.type === 'boss';
      const primed = !ally && unit.intent?.type === 'attack';
      const pos = this.tileCenter(vis.x,vis.y,vis.z || 0);
      const w = this.tw * 2.08 * this._depthScale(vis.y+.5);
      const close = E.getUnitAt(st,unit.x,unit.y+1) || st.board[unit.y+1]?.[unit.x]===TILE.PILLAR;
      const color = hero || ally ? '#7cead3' : boss ? '#ffd270' : '#ff8772';
      const step = Math.min(7,(w*.93-16)/unit.maxHp);
      const length = Math.max(11,unit.maxHp*step);
      const y = close ? -w*.32 : w*.26;
      ctx.save();
      ctx.translate(pos.x,pos.y+y);
      // In a tight column, attach the count to the side of the figure
      // so it does not conceal the face directly below.
      const badge = (label,x,y,fill) => {
        ctx.fillStyle=fill;
        this._roundRect(ctx,x-7,y-7,14,14,4);
        ctx.fill();
        ctx.lineWidth=1;ctx.strokeStyle='#ffebc0';ctx.stroke();
        ctx.fillStyle='#fff8e3';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='700 10px "Microsoft YaHei",sans-serif';
        ctx.fillText(label,x,y,13);
      };
      if (hero) {
        badge('盾'+unit.shield,close ? -w*.37:0,0,'#146c64');
        ctx.restore();
        return;
      }
      const label = ally
        ? unit.glyph || '侍'
        : unit.isCommander
        ? '将'
        : unit.exposed
        ? '破'
        : boss && unit.stance
        ? unit.stance === 'rook'
          ? '车'
          : '象'
        : unit.order ? String(this.enemyOrderOffset + unit.order) : '';
      const fill = ally
        ? '#14695e'
        : unit.isCommander
        ? '#B82B1E'
        : unit.exposed
        ? '#C27E1A'
        : primed
        ? '#ac3224'
        : '#40352d';
      if (close) {
        ctx.translate(unit.shieldDir?.dx === -1 ? w*.37 : -w*.34,-4);
        badge(label,0,-6,fill);
        ctx.translate(0,2);
        ctx.rotate(Math.PI/2);
      } else {
        ctx.translate(6-length*.5,0);
        badge(label,-7,0,fill);
      }
      ctx.fillStyle='#1d2122';
      this._roundRect(ctx,0,-4.3,length+2,8.6,2.5);
      ctx.fill();ctx.strokeStyle='#eed7a5';ctx.lineWidth=.8;ctx.stroke();
      const stride = length/unit.maxHp;
      for (let i=0; i<unit.maxHp; i++) {
        ctx.fillStyle=i<unit.hp ? color : '#5b5249';
        ctx.fillRect(1.5+i*stride,-2.25,Math.max(1,stride-1.1),4.5);
      }
      ctx.restore();
    }

    _drawIronShield(ctx, dir, foot, h) {
      // Screen-space orientation is independent of the mirrored body sprite.
      const {dx,dy} = dir;
      const sway = this.reduceMotion?.matches ? 0 : Math.sin(this.time*2.7)*.45;
      ctx.save();
      ctx.translate(foot.x + dx*h*.31, foot.y - h*(dy<0 ? .79 : dy>0 ? .22 : .34));
      ctx.scale(h/62,h/62); ctx.translate(0,sway);
      if (dx) ctx.transform(dx*.70,-.18,.09*dx,1,0,0);
      if (dy<0) ctx.scale(1,.82);
      const plate = new Path2D('M-14 -13 L0 -18 L14 -13 L12 6 Q11 13 0 19 Q-11 13 -12 6 Z');
      ctx.fillStyle='#272827';ctx.strokeStyle='#392916';ctx.lineWidth=4;ctx.fill(plate);ctx.stroke(plate);
      const metal = ctx.createLinearGradient(-14,-7,13,9);
      ['#a0834c','#fae6a6','#925a24','#edc674','#74502f'].forEach((v,i)=>metal.addColorStop(i/4,v));
      ctx.strokeStyle=metal;ctx.lineWidth=2.7;ctx.stroke(plate);
      ctx.scale(.84,.84);ctx.fillStyle='#1a3e42';ctx.fill(plate);ctx.lineWidth=1;ctx.stroke(plate);
      ctx.fillStyle='#537068';ctx.fill(new Path2D('M0 -17 L-13 -12 L-10 5 L0 16 Z'));
      ctx.fillStyle=metal;ctx.fill(new Path2D('M0 -17 L3 -4 L10 0 L3 3 L0 17 L-3 3 L-10 0 L-3 -4 Z'));
      ctx.fillStyle='#8f3827';ctx.beginPath();ctx.arc(0,0,3.3,0,Math.PI*2);ctx.fill();ctx.stroke();
      for (const x of [-9,9]) for (const y of [-10,6]) {
        ctx.fillStyle='#ffe1a2';ctx.beginPath();ctx.arc(x,y,1.5,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }

    _drawKingWheel(ctx,foot,h,stance) {
      ctx.save();ctx.translate(foot.x,foot.y-h*.55);ctx.scale(h/72,h/72);
      const bishop=stance==='bishop';
      if (bishop) ctx.rotate(Math.PI/4);
      ctx.lineWidth=2;ctx.strokeStyle='#755022';ctx.beginPath();ctx.arc(0,0,30,0,Math.PI*2);ctx.stroke();
      ctx.lineWidth=1.4;ctx.strokeStyle='#ffdb82';ctx.stroke();
      ctx.setLineDash(bishop ? [4,3] : [10,2]);
      ctx.lineDashOffset=this.reduceMotion?.matches ? 0 : this.time*(bishop ? -6 : 5);
      ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      for(let i=0;i<4;i++) {
        ctx.rotate(Math.PI/2);ctx.fillStyle='#8c3426';ctx.lineWidth=1.7;
        ctx.beginPath();ctx.moveTo(0,-38);ctx.lineTo(5,-29);ctx.lineTo(0,-21);ctx.lineTo(-5,-29);ctx.closePath();ctx.fill();ctx.stroke();
      }
      ctx.restore();
    }

    _drawLocalIntent(ctx, unit, key, h, w) {
      const t = this.reduceMotion?.matches ? 0 : this.time;
      const attack = unit.intent?.type === 'attack';
      ctx.save();ctx.scale(w,h);
      if (key === 'hero') {
        const q = (t*.33)%1;
        if (q<.42) {
          const k=q/.42;
          ctx.globalAlpha*=Math.sin(k*Math.PI);
          ctx.translate(-.02+.48*k,-.58-.22*k);
          ctx.strokeStyle='#e1ffff';ctx.lineWidth=.018;ctx.beginPath();ctx.moveTo(-.085,.038);ctx.lineTo(.085,-.038);
          ctx.moveTo(0,-.061);ctx.lineTo(0,.061);ctx.stroke();
        }
      } else if (key==='hero_frost') {
        ctx.strokeStyle='#edffff';ctx.lineWidth=.015;
        for (let i=0;i<6;i++) {
          const q=(t*.43+i*.29)%1;
          ctx.globalAlpha=Math.sin(q*Math.PI)*.84;ctx.beginPath();
          ctx.arc((i%2?1:-1)*(.16+q*.33),-.36-.39*q+i*.03,.012+.011*q,0,Math.PI*2);ctx.stroke();
        }
      } else if (key==='hero_ember' || key==='cinder' || (key==='archer' && attack)) {
        const archer=key==='archer', fire=key==='hero_ember';
        ctx.translate(archer ? .39 : fire ? .24 : 0, archer ? -.59 : fire ? -.52 : -.48);
        const heat=.72+.24*Math.sin(t*(attack?8:4));
        const rad = (archer ? .116 : fire ? .14 : attack ? .23 : .145) * heat;
        const glow=ctx.createRadialGradient(0,0,0,0,0,rad);
        glow.addColorStop(0,'#ffe2a1');glow.addColorStop(.4,archer?'#d32c18':'#e95216');
        glow.addColorStop(1,'#b6261000');ctx.fillStyle=glow;ctx.fillRect(-rad,-rad,rad*2,rad*2);
        if (archer) {
          ctx.fillStyle='#bc291a';ctx.beginPath();ctx.moveTo(.08,0);ctx.lineTo(-.04,-.04);ctx.lineTo(-.04,.04);ctx.closePath();ctx.fill();
        } else {
          ctx.lineWidth=.018;ctx.strokeStyle=attack?'#ffe6a2':'#ff9d51';
          ctx.beginPath();ctx.moveTo(-.11,-.08);ctx.lineTo(-.052,0);ctx.lineTo(0,-.032);ctx.lineTo(.05,.09);ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawCharacterSprite(ctx, unit, vis, isGhost) {
      const isPlayer = unit.id === 'player';
      const isAlly = Boolean(unit.isAlly);
      const isBoss = !isPlayer && !isAlly && unit.type === 'boss';
      const isCinder = !isPlayer && !isAlly && unit.type === 'cinder';

      const bumpEase = vis.bumpT < 1 ? Math.sin(vis.bumpT * Math.PI) : 0;
      const gx = vis.x + (vis.bumpX || 0) * bumpEase;
      const gy = vis.y + (vis.bumpY || 0) * bumpEase;

      const zPos = vis.z || 0;
      const ground = this.tileCenter(gx, gy, 0.6);
      const foot = this.tileCenter(gx, gy, zPos);

      const heroSpec = E.getHeroSpec(this.displayState || this.state);
      const spriteKey = isPlayer ? (heroSpec.sprite || 'hero') : isAlly ? (unit.sprite || 'striker') : unit.type;
      const img = vis.hitFlash > 0.35 && this.whiteSprites[spriteKey] ? this.whiteSprites[spriteKey] : this.sprites[spriteKey] || this.sprites.hero;
      const baseScale = (vis.scale || 1) * this._depthScale(gy + 0.5) * 1.18;
      const targetH = this.tw * getSpriteHeightRatio(unit) * baseScale;

      // Subtle living idle breathing wave + squash-and-stretch impact deformation + hitstop micro-jitter
      const breath = !this.reduceMotion?.matches && !isGhost && !vis.falling ? Math.sin(this.time * 3.1 + (vis.phase || 0)) * 0.02 : 0;
      const scaleY = (1 + breath) * (vis.squashY || 1);
      const scaleX = (1 - breath * 0.5) * (vis.squashX || 1);
      const hitJitterX =
        !isGhost && (vis.jitterMag > 0.1 || (this.hitstopRemaining > 0 && vis.hitFlash > 0.25))
          ? Math.sin(this.hitstopClock * 95) * Math.max(vis.jitterMag || 0, 3.6)
          : 0;

      ctx.save();
      ctx.globalAlpha = vis.alpha !== undefined ? vis.alpha : 1;
      if (this.inspectedEnemyId && !this.isAnimating && !isPlayer && unit.id !== this.inspectedEnemyId) {
        ctx.globalAlpha *= .58;
      }

      if (!vis.falling) this._drawPieceBase(ctx, unit, vis, ground, foot, isGhost);
      const solid = !isGhost && !vis.falling;
      const shield = solid && unit.type === 'brute' && unit.shieldDir;
      if (solid && isBoss) this._drawKingWheel(ctx,foot,targetH,unit.stance);
      if (shield && shield.dy<0) this._drawIronShield(ctx,shield,foot,targetH);

      // 2. Full-body illustrated sprite anchored smoothly at feet
      ctx.save();
      ctx.translate(foot.x + hitJitterX, foot.y - targetH * .038);
      if (vis.tilt) ctx.rotate(vis.tilt);
      if (solid && unit.type === 'striker' && unit.intent?.steps >= 2 && !this.isAnimating) {
        const lean = Math.sign(unit.intent.toX-unit.x) || vis.facing || 1;
        ctx.rotate(lean*(.108+(this.reduceMotion?.matches ? 0 : .022*Math.sin(this.time*4))));
      }
      ctx.scale((vis.facing || 1) * scaleX, scaleY);

      if (img) {
        const aspect = (img.naturalWidth || img.width) / Math.max(1, img.naturalHeight || img.height);
        const drawW = targetH * aspect;
        // Subtle warm glow behind Cinder core or Boss aura
        if ((isCinder || isBoss) && !isGhost) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const gyOff = -targetH * 0.52;
          const auraR = targetH * (isBoss ? 0.52 : 0.4);
          const aura = ctx.createRadialGradient(0, gyOff, 4, 0, gyOff, auraR);
          aura.addColorStop(0, isBoss ? 'rgba(224, 168, 62, 0.24)' : 'rgba(240, 92, 42, 0.28)');
          aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, gyOff, auraR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (isPlayer && heroSpec.id === 'frost_guqin') {
          ctx.shadowColor = '#164e62c9';
          ctx.shadowBlur = 3;
        }
        if (isAlly && !isGhost) {
          ctx.filter = 'hue-rotate(148deg) saturate(1.18) brightness(1.1)';
        }
        if (solid) {
          const board = this.displayState.board;
          for (const d of C.DIRS) {
            const tile = board[unit.y+d.dy]?.[unit.x+d.dx];
            if (tile!==TILE.PILLAR && tile!==TILE.ABYSS) continue;
            const warm = tile===TILE.PILLAR;
            ctx.save();
            ctx.shadowColor = warm ? '#ffbd68' : '#8ed8de';
            ctx.shadowBlur=2.7;
            ctx.shadowOffsetX=d.dx*(vis.facing||1)*2.5;
            ctx.shadowOffsetY=warm ? d.dy*2 : 2.6;
            ctx.drawImage(img,-drawW*.5,-targetH*.95,drawW,targetH);
            ctx.restore();
          }
        }
        ctx.drawImage(img, -drawW * 0.5, -targetH * 0.95, drawW, targetH);
        if (solid && !isAlly && vis.hitFlash<.3) this._drawLocalIntent(ctx,unit,spriteKey,targetH,drawW);
        if (isAlly && !isGhost) {
          ctx.filter = 'none';
        }
      } else {
        // Clean fallback marker if sprite hasn't loaded yet
        ctx.fillStyle = isPlayer ? '#FAF6EE' : '#26221F';
        ctx.beginPath();
        ctx.arc(0, -24, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isPlayer ? PALETTE.vermilion : PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
      if (shield && shield.dy>=0) this._drawIronShield(ctx,shield,foot,targetH);

      ctx.restore();
    }

    _drawAiBeacon(ctx) {
      const b = this.aiBeacon;
      if (!b || b.x === undefined || b.y === undefined) return;
      const p = 0.5 + 0.5 * Math.sin(this.time * 6.5);
      const pts = this._traceDiamond(ctx, b.x, b.y, 1, 1.4, 0.04);
      ctx.save();
      ctx.fillStyle = `rgba(71, 201, 166, ${0.18 + p * 0.14})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(235, 201, 126, ${0.75 + p * 0.25})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      const c = this.tileCenter(b.x, b.y, 4);
      ctx.strokeStyle = `rgba(71, 201, 166, ${0.65 + p * 0.35})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -this.time * 24;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, this.tw * (0.58 + p * 0.14), this.th * (0.58 + p * 0.14), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      this._drawTileBadge(ctx, b.x, b.y, b.tag || '✦ 军师荐', '#1D5E59', 106);
    }

    _drawDragTether(ctx, st) {
      const dv = this.dragVisual;
      if (!dv) return;
      const start = this.tileCenter(st.player.x, st.player.y, 26);
      const end = dv.targetTile && dv.valid
        ? this.tileCenter(dv.targetTile.x, dv.targetTile.y, 18)
        : { x: dv.pointerX, y: dv.pointerY };

      const color = !dv.valid
        ? 'rgba(245, 239, 227, 0.45)'
        : dv.actionType === 'strike'
        ? PALETTE.vermilionBright
        : dv.actionType === 'dash'
        ? '#47C9A6'
        : PALETTE.goldBright;

      if (dv.valid) {
        this._drawParabolicArrow(ctx, start.x, start.y, end.x, end.y, color, 2.7);
        return;
      }
      const mx = (start.x + end.x) * .5;
      const my = (start.y + end.y) * .5 - 26;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo(mx, my, end.x, end.y);
      ctx.stroke();

      // Glowing target reticle at finger/drop point
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawArmedHalo(ctx) {
      const a = this.armedAction;
      if (!a || a.x === undefined || a.y === undefined) return;
      const p = 0.5 + 0.5 * Math.sin(this.time * 7);
      const c = this.tileCenter(a.x, a.y, 2);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 148, ${0.65 + p * 0.35})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, this.tw * (0.52 + p * 0.12), this.th * (0.52 + p * 0.12), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawHoverOverlayArcsAndBadges(ctx, st) {
      const pv = this.preview;
      const act = pv.action;

      if (!this.dragVisual && (act.type === 'dash' || act.type === 'move')) {
        const a = this.tileCenter(st.player.x, st.player.y, 15);
        const b = this.tileCenter(act.x, act.y, 14);
        this._drawParabolicArrow(ctx,a.x,a.y,b.x,b.y,'#8bfce3',act.type === 'dash' ? 3 : 2);
      }

      const oldEnemyMap = new Map(st.enemies.map((e) => [e.id, e]));
      for (const snap of pv.postPlayerEnemySnapshot) {
        const old = oldEnemyMap.get(snap.id);
        if (!old || old.hp <= 0) continue;
        if (snap.x !== old.x || snap.y !== old.y) {
          const fromC = this.tileCenter(old.x, old.y, 34);
          const toC = this.tileCenter(snap.x, snap.y, snap.hp > 0 ? 34 : 4);
          this._drawParabolicArrow(ctx, fromC.x, fromC.y, toC.x, toC.y, PALETTE.goldBright, 3);
        }
      }

      const landing = act.type === 'move' || act.type === 'dash' ? act : st.player;
      const hurt = pv.damageTakenByPlayer > 0;
      const jade='#185c51', red='#a32c20', gold='#805112', ink='#5e3d70';
      const cells = new Map();
      const add = (pos, label, tone, rank) => {
        const key = pos.x + ',' + pos.y;
        if (!cells.has(key)) cells.set(key, { x: pos.x, y: pos.y, items: [] });
        const items = cells.get(key).items;
        if (!items.some((v) => v.label === label)) items.push({label,tone,rank});
      };
      if (act.stance) {
        const outcome = pv.inkSeal?.hostile ? '封口 +12玉' :
          pv.friendlyFireHits.some((ev)=>ev.killed) ? '诱杀' :
          act.stance==='poise' ? '保势得盾' : '';
        add(landing,C.STANCES[st.stanceId].name,gold,105);
        if (outcome) add(landing,outcome,pv.inkSeal?.hostile ? ink : gold,101);
        const enemy = oldEnemyMap.get(act.stanceTargetId);
        if (enemy) {
          ctx.save();
          this._traceDiamond(ctx,enemy.x,enemy.y,1,0,.045);
          ctx.strokeStyle='#f8d584';ctx.lineWidth=3;ctx.stroke();ctx.restore();
        }
      }

      // Resolve damage badges against the original pieces. A lethal knockback
      // or chain explosion may move several enemies off their starting tiles.
      if (act.type === 'ultimate') {
        for (const hit of pv.playerHits) {
          const unit = oldEnemyMap.get(hit.id);
          if (!unit) continue;
          const label = hit.killed ? `斩 −${hit.damage}` : `−${hit.damage}`;
          add(unit,label,hit.killed ? gold : red,72);
        }
      }
      for (const ev of pv.events) {
        switch(ev.type) {
          case 'ink_open': add(ev,'活砚',ink,80); break;
          case 'ink_seal':
            add(ev, ev.hostile ? (act.stance ? '压伤 −1' : '封口 +12玉') : '以身封口', ink, 90);
            break;
          case 'ink_spawn': add(ev,'援卒 2血',ink,90); break;
          case 'abyss_drop': add(ev,ev.targetId==='player' ? '坠渊' : '坠渊必杀',ev.targetId==='player'?red:gold,85); break;
          case 'jar_explode': case 'cinder_chain_boom':
            add(ev,ev.chained ? '连爆' : ev.type==='jar_explode' ? '爆墨' : '殉爆',gold,74); break;
          case 'flank_break': add(ev,'破甲 +'+ev.bonus,gold,79); break;
          case 'enemy_shield_block': add(ev,'金盾格挡',red,63); break;
          case 'star_claim': if (!ev.well) add(ev,ev.healed ? '天元回春' : '夺天元',jade,57); break;
          case 'abyss_resist': add(ev,'抗渊 −2',gold,65); break;
          case 'thunder_strike': add(ev,'雷眼 −2',gold,72); break;
          case 'damage': if (ev.friendlyFire) add(ev,ev.killed?'诱杀':'误伤 −'+ev.amount,gold,89); break;
          case 'collision': case 'slam': add(ev,(ev.type==='slam'?'撞击':'相撞')+' −'+ev.dmg,gold,68); break;
          case 'kill': if (!ev.friendlyFire && act.type!=='ultimate') add(ev,'斩杀',gold,54); break;
        }
      }
      if (hurt) add(landing,(pv.nextState.player.hp<=0?'致命':'失血')+' −'+pv.damageTakenByPlayer,red,120);
      if (pv.extraTurn) add(landing,'再动',gold,100);
      if (!hurt && pv.blocks.some((b)=>b.targetId==='player')) add(landing,'格挡',jade,45);

      // Pack the most important cells first. Keep danger at the landing square.
      const groups = [...cells.values()];
      for (const group of groups) group.items.sort((a,b)=>b.rank-a.rank);
      groups.sort((a,b)=>b.items[0].rank-a.items[0].rank);
      // Reserve the face of each solid piece before stacking outcome labels.
      const occupied = [st.player, ...(st.allies || []), ...st.enemies].filter((u) => u.hp > 0).map((u) => {
        const face = this.tileCenter(u.x,u.y,this.tw * getSpriteHeightRatio(u) * .93);
        return {x:face.x - this.tw * .35, y:face.y-8, w:this.tw * .7, h:16};
      });
      for (const {x,y,items} of groups) {
        const labels=items.slice(0,3).map((item)=>item.label);
        if (labels.join(' · ').length>15 && labels.length>2) labels.pop();
        const primary = landing.x===x && landing.y===y;
        const lift = primary ? (act.stance ? this.tw * .78 : 2) : this.tw * 1.54;
        this._drawTileBadge(ctx, x, y, labels.join(' · '), items[0].tone, lift, this.tw*5.6, occupied);
      }
    }

    _drawTileBadge(ctx, gx, gy, text, bg, z = 96, maxWidth = Infinity, occupied = null) {
      const c = this.tileCenter(gx, gy, z);
      ctx.save();
      ctx.font = '700 11.5px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      const w = Math.min(maxWidth, ctx.measureText(text).width + 14);
      const h = 21;
      const bx = Math.max(8, Math.min(this.logicalW - w - 8, c.x - w * 0.5));
      const top=this.hudTop+4, bottom=this.boardGeom.botY+6;
      let by = Math.max(top, Math.min(bottom, c.y-h*.5));
      if (occupied) {
        const base = by;
        for (let i=0; i<=BOARD_SIZE*3; i++) {
          const delta = Math.ceil(i/2) * (i%2 ? -24 : 24);
          const candidate = base + delta;
          if (candidate<top || candidate>bottom) continue;
          const overlap = occupied.some((b) => bx < b.x+b.w+2 && bx+w+2 > b.x &&
            candidate < b.y+b.h+2 && candidate+h+2 > b.y);
          if (!overlap) {
            by = candidate;
            break;
          }
        }
        occupied.push({x:bx, y:by, w, h});
      }

      ctx.fillStyle = bg;
      this._roundRect(ctx, bx, by, w, h, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 246, 238, 0.92)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = '#FAF6EE';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + w * 0.5, by + h * 0.5 + 0.5, Math.max(1, w - 5));
      ctx.restore();
    }

    _drawGroundDecals(ctx) {
      if (!this.decals.length) return;
      for (const d of this.decals) {
        const t = d.life / d.maxLife;
        const fade = t < 0.12 ? t / 0.12 : Math.max(0, 1 - Math.max(0, t - 0.55) / 0.45);
        const c = this.tileCenter(d.gx, d.gy, 1.2);
        const rx = this.tw * d.radius;
        const ry = this.th * d.radius;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.globalAlpha = fade;

        if (d.kind === 'ink') {
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.72, ry * 0.68, (d.seed % 3) * 0.4, 0, Math.PI * 2);
          ctx.fill();
          for (let k = 0; k < 5; k++) {
            const ang = d.seed * 1.7 + k * 1.28;
            const dist = 0.58 + (k % 3) * 0.22;
            ctx.beginPath();
            ctx.ellipse(
              Math.cos(ang) * rx * dist,
              Math.sin(ang) * ry * dist,
              3.2 + (k % 2) * 2.2,
              1.9 + (k % 2) * 1.1,
              ang,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        } else if (d.kind === 'crack') {
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 2.0;
          ctx.lineCap = 'round';
          for (let k = 0; k < 6; k++) {
            const ang = d.seed + (k / 6) * Math.PI * 2 + (k % 2) * 0.18;
            const len = 0.72 + ((k * 17) % 5) * 0.08;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang + 0.12) * rx * len * 0.52, Math.sin(ang + 0.12) * ry * len * 0.52);
            ctx.lineTo(Math.cos(ang) * rx * len, Math.sin(ang) * ry * len);
            ctx.stroke();
          }
        } else if (d.kind === 'rune') {
          const pulse = 0.85 + 0.15 * Math.sin(this.time * 7 + d.seed);
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 2.1;
          // Xianzhou octagonal sanctuary array on 2.5D isometric ground plane
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
            const px = Math.cos(ang) * rx * pulse;
            const py = Math.sin(ang) * ry * pulse;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.62 * pulse, ry * 0.62 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (d.kind === 'scorch') {
          const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
          grad.addColorStop(0, 'rgba(22, 14, 12, 0.72)');
          grad.addColorStop(0.55, 'rgba(72, 32, 18, 0.42)');
          grad.addColorStop(1, 'rgba(22, 14, 12, 0)');
          ctx.save();
          ctx.scale(1, this.th / Math.max(1, this.tw));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }
    }

    _drawAfterimages(ctx) {
      if (!this.afterimages.length) return;
      for (const a of this.afterimages) {
        if (a.life < 0) continue;
        const t = a.life / a.maxLife;
        const img = this.whiteSprites[a.spriteKey] || this.sprites[a.spriteKey];
        if (!img) continue;
        const foot = this.tileCenter(a.gx, a.gy, a.z);
        const targetH = this.tw * a.heightRatio;
        const aspect = (img.naturalWidth || img.width) / Math.max(1, img.naturalHeight || img.height);
        const drawW = targetH * aspect;

        ctx.save();
        ctx.translate(foot.x, foot.y - targetH * .038);
        ctx.scale(a.facing || 1, 1);
        ctx.globalAlpha = (1 - t) * 0.42;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(img, -drawW * 0.5, -targetH * 0.95, drawW, targetH);
        ctx.restore();
      }
    }

    _drawVermilionSeal(ctx, x, y, size, inscription, progress) {
      if (progress <= 0) return;
      const t = Math.min(1, progress);
      const scale = (size / 24) * (1 + 1.45 * (1 - easeOutBack(t)));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.065 - 0.24 * (1 - t));
      ctx.scale(scale, scale);
      ctx.globalAlpha *= Math.min(1, t * 3);
      // A slightly worn, vertical two-character seal cut in relief.
      ctx.fillStyle = '#af3124';
      ctx.fillRect(-12, -21, 24, 42);
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#f6d6a7';
      ctx.strokeRect(-10, -19, 20, 38);
      ctx.fillStyle = '#fff2d6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 16px "STKaiti","KaiTi","Kaiti SC","SimSun",serif';
      ctx.fillText(inscription[0], 0, -8);
      ctx.fillText(inscription[1], 0, 9);
      ctx.globalAlpha *= 0.45;
      for (let i = 0; i < 28; i++) {
        ctx.fillRect(hash2(i, 3) * 24 - 12, hash2(i, 4) * 41 - 21, 1.4, 0.7);
      }
      ctx.restore();
    }

    _drawStageIntroOverlay(ctx) {
      const si = this.stageIntro;
      if (!si || this.cutIn) return;
      const t = Math.min(1, si.life / si.maxLife);
      const open = easeOutCubic(Math.min(1, t / 0.26));
      const close = Math.pow(Math.max(0, (t - 0.72) / 0.28), 2);
      const w = Math.min(this.logicalW * 0.92, 442);
      const h = Math.max(90, w * 0.29);
      const half = w * 0.5 * open * (1 - close);
      const sealInk = si.isBoss ? '#922e23' : '#285346';
      const border = si.isBoss ? '#682c26' : '#173d3c';

      ctx.save();
      ctx.translate(this.logicalW / 2, this.logicalH * 0.445 - close * 16);
      ctx.globalAlpha *= Math.min(1, open * 2) * (1 - close);
      ctx.fillStyle = '#172e2cda';
      this._roundRect(ctx, -42, h / 2 + 14, 84, 22, 11);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffefc2';
      ctx.font = '600 11px "Microsoft YaHei", sans-serif';
      ctx.fillText('轻点跳过', 0, h / 2 + 25);
      ctx.save();
      ctx.shadowColor = '#081b1ccc';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = border;
      ctx.fillRect(-half, -h / 2 - 5, 2 * half, h + 10);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(-half, -h / 2, 2 * half, h);
      ctx.clip();
      const silk = ctx.createLinearGradient(-half, 0, half, 0);
      silk.addColorStop(0, '#ab854e');
      silk.addColorStop(0.05, '#f8eacb');
      silk.addColorStop(0.15, '#e5d6b7');
      silk.addColorStop(0.48, '#fff9e6');
      silk.addColorStop(0.86, '#f1e4c9');
      silk.addColorStop(0.96, '#fff5d9');
      silk.addColorStop(1, '#a78557');
      ctx.fillStyle = silk;
      ctx.fillRect(-half, -h / 2, 2 * half, h);

      // Two washes of distant hills, woven fibres and scattered gilt flecks.
      ctx.save();
      ctx.fillStyle = border;
      for (let layer = 0; layer < 2; layer++) {
        ctx.save();
        ctx.globalAlpha *= 0.15;
        ctx.beginPath();
        ctx.moveTo(-w / 2, h / 2);
        for (let i = 0; i <= 100; i++) {
          const x = i / 100 - 0.5;
          const rise = Math.pow(x * 2, 4) * (0.6 + 0.12 * Math.sin(x * 41 + layer * 3) + hash2(i, layer) * 0.1);
          ctx.lineTo(w * x, h * (0.48 - rise * (layer ? 0.66 : 1)));
        }
        ctx.lineTo(w / 2, h / 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha *= 0.08;
      for (let i = 0; i < h; i += 2) ctx.fillRect(-half, -h / 2 + i, 2 * half, 0.5);
      ctx.restore();
      ctx.fillStyle = '#be964e99';
      for (let i = 0; i < 44; i++) {
        ctx.fillRect((i % 2 ? 1 : -1) * w * (0.27 + 0.22 * hash2(i, 8)), h * (hash2(i, 7) - 0.5), 1 + hash2(i, 2) * 3, 1);
      }
      ctx.strokeStyle = '#b49052';
      ctx.lineWidth = 1;
      ctx.strokeRect(-half + 4, -h / 2 + 3, 2 * half - 8, h - 6);

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.globalAlpha *= Math.min(1, Math.max(0, (t - 0.07) / 0.13));
      ctx.fillStyle = sealInk;
      ctx.font = 'bold 12px "Songti SC","SimSun",serif';
      ctx.fillText(si.isBoss ? '墨 王 降 临' : si.tag, 0, -h * 0.31, w * 0.39);
      const size = Math.round(h * 0.295);
      ctx.font = 'bold ' + size + 'px "STKaiti","KaiTi","Kaiti SC","SimSun",serif';
      const titleW = Math.min(w * 0.67, ctx.measureText(si.title).width);
      ctx.fillStyle = si.isBoss ? '#612c24' : '#172e2c';
      ctx.fillText(si.title, -h * 0.13, 1, titleW);
      this._drawVermilionSeal(ctx, titleW * 0.5 + 5, -1, h * 0.18, si.isBoss ? '决战' : '入阵', (t - 0.22) / 0.17);
      ctx.fillStyle = '#574734';
      ctx.font = '600 ' + Math.round(h * 0.13) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(si.subtitle, 0, h * 0.305, w * 0.86);
      ctx.restore();

      // Moving jade rods and their two brass ferrules close the scroll.
      const rod = ctx.createLinearGradient(-5, 0, 5, 0);
      rod.addColorStop(0, '#0a2223');
      rod.addColorStop(0.33, si.isBoss ? '#e49768' : '#a8cdad');
      rod.addColorStop(0.62, border);
      rod.addColorStop(1, '#07191a');
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * half, 0);
        ctx.fillStyle = rod;
        ctx.fillRect(-5, -h / 2 - 12, 10, h + 24);
        for (const end of [-1, 1]) {
          const y = end * (h / 2 + 6);
          ctx.fillStyle = '#ae7d40';
          ctx.fillRect(-6, y - 3, 12, 6);
          ctx.fillStyle = '#fff0ae';
          ctx.fillRect(-6, y - 2, 12, 1.3);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    _drawSeasonalWeather(ctx, skin) {
      const mode = skin.particleMode;
      if (this.reduceMotion?.matches) return;
      const g = this.boardGeom;
      ctx.save();
      for (let i = 0; i < this.ambientLeaves.length; i++) {
        const leaf = this.ambientLeaves[i];
        const color = skin.particleColors[i % skin.particleColors.length];
        const rain = mode === 'rain';
        const x = rain ? (leaf.x + this.logicalW - this.time*70 % this.logicalW) % this.logicalW : leaf.x;
        const y = rain ? (leaf.y + this.time*238) % this.logicalH : leaf.y;
        const onBoard = y > g.topY - this.tw && y < g.botY + this.tw;
        const size = leaf.size;
        ctx.globalAlpha = onBoard ? .32 : .81;
        ctx.fillStyle = color;
        ctx.beginPath();
        if (rain) {
          ctx.strokeStyle = '#d3f9faad';
          ctx.lineWidth = .85;
          ctx.moveTo(x,y);
          ctx.lineTo(x-size,y+4*size);
          ctx.stroke();
        } else if (mode === 'snow' || mode === 'motes') {
          const snow = mode === 'snow';
          ctx.globalAlpha *= .72 + .28*Math.sin(this.time*2+leaf.phase);
          ctx.fillStyle = snow ? '#f4faff' : color;
          ctx.arc(x,y,size*(snow ? .48 : .34),0,Math.PI*2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(x,y);
          ctx.rotate(leaf.phase*.7 + leaf.spin);
          ctx.scale(size, size*(.65 + .35*Math.cos(leaf.phase)));
          if (mode === 'maple') {
            // Five serrated lobes with a narrow petiole.
            ctx.moveTo(0,1.5);
            ctx.lineTo(-.12,.62);
            for (const side of [-1,1]) {
              const edge = [[.92,.74],[.7,.25],[1.32,-.18],[.6,-.13],[.86,-.98],[.27,-.53],[0,-1.42]];
              if (side > 0) edge.reverse();
              for (const [u,v] of edge) ctx.lineTo(side*u,v);
            }
            ctx.lineTo(.1,.63);
          } else {
            ctx.moveTo(0,1.16);
            ctx.bezierCurveTo(-.67,.44,-.83,-.81,-.16,-1.08);
            ctx.lineTo(0,-.72);
            ctx.lineTo(.17,-1.08);
            ctx.bezierCurveTo(.87,-.92,.73,.58,0,1.16);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    _drawPhaseBanner(ctx) {
      const b = this.phaseBanner;
      if (!b) return;
      const t = b.life / b.maxLife;
      const alpha = t < 0.18 ? easeOutCubic(t / 0.18) : t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
      const slideX = t < 0.18 ? (1 - easeOutCubic(t / 0.18)) * 36 : t > 0.72 ? -easeOutCubic((t - 0.72) / 0.28) * 28 : 0;

      const W = this.logicalW;
      const cy = Math.max(this.hudTop + 24, Math.round(this.logicalH * .24));
      const barH = 44;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Full-width tapered ink band with gold/crimson edge lines
      const bg = ctx.createLinearGradient(0, cy, W, cy);
      bg.addColorStop(0, 'rgba(12, 22, 26, 0)');
      bg.addColorStop(0.2, 'rgba(14, 26, 30, 0.88)');
      bg.addColorStop(0.8, 'rgba(14, 26, 30, 0.88)');
      bg.addColorStop(1, 'rgba(12, 22, 26, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, cy - barH * 0.5, W, barH);

      const lineGrad = ctx.createLinearGradient(0, cy, W, cy);
      lineGrad.addColorStop(0, 'rgba(248, 220, 136, 0)');
      lineGrad.addColorStop(0.25, b.accent);
      lineGrad.addColorStop(0.75, b.accent);
      lineGrad.addColorStop(1, 'rgba(248, 220, 136, 0)');
      ctx.fillStyle = lineGrad;
      ctx.fillRect(0, cy - barH * 0.5, W, 1.5);
      ctx.fillRect(0, cy + barH * 0.5 - 1.5, W, 1.5);

      ctx.translate(slideX, 0);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 17px "Songti SC", "Noto Serif SC", Georgia, serif';
      ctx.fillStyle = '#FFFBF0';
      ctx.fillText(`✦  ${b.text}  ✦`, W * 0.5, cy - (b.sub ? 5 : 0));

      if (b.sub) {
        ctx.font = '700 9px Consolas, monospace';
        ctx.fillStyle = b.accent;
        ctx.fillText(b.sub, W * 0.5, cy + 12);
      }
      ctx.restore();
    }

    _drawStarRailCutIn(ctx) {
      const c = this.cutIn;
      if (!c) return;
      const W = this.logicalW;
      const H = this.logicalH;
      const t = Math.min(1, c.life / c.maxLife);
      const full = c.isUltimate;
      const frost = c.ultKey === 'ult_frost';
      const ember = c.ultKey === 'ult_ember';
      const ink = frost ? '#102d4d' : ember ? '#481912' : '#0e252a';
      const light = c.accent;
      const progress = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
      const open = easeOutCubic(progress(0, 0.22));
      const close = progress(0.72, 1) ** 2;
      const strength = open * (1 - close);
      const impact = progress(0.46, 0.94);

      // Open on the eyes. Regular finishers keep a narrower frame than ultimates.
      const eye = full ? H * (ember ? 0.355 : 0.30) : H * 0.365;
      const top = eye + ((full ? 0.045 : 0.20) * H - eye) * strength;
      const bottom = eye + ((full ? 0.955 : 0.68) * H - eye) * strength;
      const slope = W * (full ? 0.22 - 0.21 * strength : 0.095);
      ctx.save();
      ctx.globalAlpha = strength * (full ? 0.95 : 0.62);
      ctx.fillStyle = '#081215';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, strength * 2.5);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, top + slope);
      ctx.lineTo(W, top - slope);
      ctx.lineTo(W, bottom - slope);
      ctx.lineTo(0, bottom + slope);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = ink;
      ctx.fillRect(0, 0, W, H);

      const art = this.sprites[c.ultKey];
      if (art) {
        const w = art.naturalWidth || art.width;
        const h = art.naturalHeight || art.height;
        const zoom = (full ? 1 : 1.16) + 0.085 * (1 - open) + 0.042 * t + 0.04 * Math.sin(Math.PI * impact);
        const k = Math.max(W / w, (full ? H : H * 0.77) / h) * zoom;
        const x = (W - w * k) * (frost ? 0.545 : 0.65);
        const y = eye - h * k * (ember ? 0.355 : 0.30);
        ctx.drawImage(art, x, y, w * k, h * k);
      } else {
        const hero = this.sprites[c.heroSpriteKey] || this.sprites.hero;
        if (hero) {
          const h = H * 0.72;
          const w = h * hero.width / hero.height;
          ctx.drawImage(hero, (W - w) / 2, eye - h * 0.19, w, h);
        }
      }

      // Shade the bottom of the painting, leaving faces and weapon details clear.
      const lower = full ? H * 0.795 : H * 0.555;
      const shade = ctx.createLinearGradient(0, lower - W * 0.32, 0, lower + W * 0.2);
      shade.addColorStop(0, 'transparent');
      shade.addColorStop(0.61, ink);
      shade.addColorStop(1, '#060e14');
      ctx.save();
      ctx.globalAlpha *= 0.84;
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Icy strings, a fire lotus or a gold wash radiate from the weapon.
      const cx = W * (frost ? 0.64 : 0.52);
      const cy = full ? H * (frost ? 0.676 : 0.615) : H * 0.47;
      const bloom = progress(0.3, 0.51) * (1 - impact);
      if (bloom > 0) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalAlpha *= bloom;
        ctx.globalCompositeOperation = 'lighter';
        const radius = W * (0.16 + 0.46 * impact);
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        glow.addColorStop(0, '#fffbea');
        glow.addColorStop(0.32, light);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
        ctx.strokeStyle = light;
        ctx.lineWidth = 1.1;
        if (full && frost) {
          ctx.rotate(-0.86 + 0.07 * Math.sin(impact * 12));
          for (let i = -3; i <= 3; i++) {
            ctx.beginPath();
            ctx.moveTo(-W, i * 20);
            ctx.quadraticCurveTo(0, i * radius * 0.13, W, i * 15);
            ctx.stroke();
          }
        } else if (full && ember) {
          ctx.rotate(t * 0.45);
          for (let i = 0; i < 10; i++) {
            ctx.rotate(Math.PI / 5);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(-radius * 0.54, -radius, 0, -radius * 1.52);
            ctx.quadraticCurveTo(radius * 0.54, -radius, 0, 0);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // The title settles first. The seal hits just before the strike at 48%.
      const titleIn = easeOutCubic(progress(0.06, 0.26));
      const fontSize = Math.round(Math.min(full ? 46 : 35, W * (full ? 0.106 : 0.083)));
      ctx.save();
      ctx.translate(W * (0.088 - 0.17 * (1 - titleIn)), lower);
      ctx.globalAlpha *= titleIn;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold ' + fontSize + 'px "STKaiti","KaiTi","Kaiti SC","Songti SC","SimSun",serif';
      const titleW = Math.min(W * 0.7, ctx.measureText(c.title).width);
      ctx.fillStyle = '#fff8e4';
      ctx.shadowColor = '#060f12';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 2;
      ctx.fillText(c.title, 0, 0, titleW);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = light;
      ctx.fillRect(1, fontSize * 0.76, titleW, 1);
      ctx.font = 'bold ' + Math.max(10, Math.round(W * 0.028)) + 'px Georgia,serif';
      ctx.fillText(c.subtitle || '', 1, fontSize * 0.81 + 12, W * 0.79);
      const name = !full ? '破阵' : frost ? '听雪' : ember ? '离火' : '临渊';
      this._drawVermilionSeal(ctx, titleW + fontSize * 0.55, 0, fontSize * 0.65, name, progress(0.23, 0.405));
      ctx.restore();

      const sweep = progress(0.415, 0.95);
      if (sweep > 0 && sweep < 1) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(frost ? -0.64 : ember ? -0.32 : 0.48);
        this._drawCalligraphyCrescent(ctx, {
          cx: 0, cy: -W * 0.6, radius: W * 0.84, width: W * (full ? 0.078 : 0.051),
          startAngle: 2.85, endAngle: 0.29, color: light, inkColor: ink,
          life: sweep, maxLife: 1,
        });
        ctx.restore();
      }
      ctx.restore();

      // Thin broken-gold edges travel with the blades of the shutter.
      ctx.strokeStyle = light;
      for (const edge of [top, bottom]) {
        ctx.save();
        for (const offset of [0, edge === top ? -4 : 4]) {
          ctx.lineWidth = offset ? 0.7 : 1.2;
          if (offset) ctx.setLineDash([W * 0.18, W * 0.016]);
          ctx.beginPath();
          ctx.moveTo(0, edge + slope + offset);
          ctx.lineTo(W, edge - slope + offset);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    _drawScreenFlash(ctx) {
      const f = this.screenFlash;
      if (!f) return;
      const t = f.life / f.maxLife;
      const alpha = f.alpha * (1 - easeOutCubic(t));
      if (alpha <= 0.005) return;

      const W = this.logicalW;
      const H = this.logicalH;
      ctx.save();
      if (f.mode === 'vignette') {
        const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.24, W * 0.5, H * 0.5, W * 0.68);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(1, f.color);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    _drawCalligraphyCrescent(ctx, s) {
      const t = s.life / s.maxLife;
      if (!(t > 0 && t < 1)) return;
      const head = easeOutCubic(Math.min(1, t / 0.35));
      const tail = Math.max(0, (t - 0.19) / 0.81);
      const angle = s.endAngle - s.startAngle;
      const a = s.startAngle + angle * tail;
      const b = s.startAngle + angle * head;
      const width = s.width * (1.16 - 0.56 * t);
      const fade = 1 - Math.max(0, (t - 0.36) / 0.64);
      const ink = s.inkColor || '#151c1b';
      const core = s.coreColor || '#fffbe9';
      ctx.save();
      ctx.translate(s.cx, s.cy);
      ctx.scale(1, 0.72);
      ctx.globalAlpha *= fade;

      // Concentric brush passes share a razor point. The ragged inner edge
      // is seeded in angle space so brush fibres do not flicker between frames.
      const brush = (offset, weight, color, grain) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i <= 32; i++) {
          const u = i / 32;
          const r = s.radius + width * offset * Math.sin(Math.PI * u);
          const theta = a + (b - a) * u;
          ctx.lineTo(r * Math.cos(theta), r * Math.sin(theta));
        }
        for (let i = 32; i >= 0; i--) {
          const u = i / 32;
          const theta = a + (b - a) * u;
          const pressure = Math.sin(Math.PI * u) * (1.36 - u * 0.58);
          const rough = grain * hash2(Math.round(theta * 73), 29);
          const r = s.radius + width * (offset - weight - rough) * pressure;
          ctx.lineTo(r * Math.cos(theta), r * Math.sin(theta));
        }
        ctx.closePath();
        ctx.fill();
      };
      brush(0.57, 1.31, ink, 0.45);
      const blade = ctx.createRadialGradient(0, 0, Math.max(0,s.radius-width), 0, 0, s.radius+width);
      blade.addColorStop(0, ink);
      blade.addColorStop(.31, s.color);
      blade.addColorStop(.68, core);
      blade.addColorStop(.85, s.color);
      blade.addColorStop(1, ink);
      brush(0.52, 0.90, blade, 0.14);
      ctx.shadowColor = s.color;
      ctx.shadowBlur = Math.min(12,width*.65);
      brush(0.38, 0.24, core, 0);
      ctx.shadowBlur = 0;
      brush(-0.53, 0.04, s.color, 0.09);
      brush(0.78, 0.04, s.color, 0);

      // Emit from successive points along the blade, with residual momentum.
      const count = s.radius > 100 ? 46 : 13;
      for (let i = 0; i < count; i++) {
        const u = hash2(i, 45);
        if (u > head) continue;
        const age = t - 0.35 * (1 - Math.cbrt(1 - u));
        const theta = s.startAngle + angle * (u + age * 0.19);
        const radius = s.radius + width * (0.44 + age * (hash2(i, 56) * 6 - 2));
        const size = s.width * (0.035 + hash2(i, 32) * 0.11) * (1 - age);
        ctx.fillStyle = i % 3 === 0 ? ink : i % 3 === 1 ? core : s.color;
        ctx.beginPath();
        ctx.ellipse(Math.cos(theta) * radius, Math.sin(theta) * radius + width * age * age,
          size, size * (1 + hash2(i, 21) * 2.5), theta + 0.42, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawEffects(ctx) {
      // 1. Ground shockwave ripples
      for (const r of this.ripples) {
        const t = r.life / r.maxLife;
        const radX = r.maxRadius * easeOutCubic(t);
        const radY = radX * 0.555;
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1, (1 - t) * (r.lineWidth || 4.5));
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, radX, radY, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 1.5 Energy tethers (Frost Guqin pull strings & Star Swap portal beams) + Sky Lightning bolts
      for (const te of this.tethers) {
        const t = te.life / te.maxLife;
        const alpha = 1 - t;
        const mx = (te.x1 + te.x2) * 0.5;
        const my = (te.y1 + te.y2) * 0.5 - 24 * Math.sin(t * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = te.color;
        ctx.lineWidth = 5 * (1 - t * 0.5);
        ctx.beginPath();
        ctx.moveTo(te.x1, te.y1);
        ctx.quadraticCurveTo(mx, my, te.x2, te.y2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8 * (1 - t * 0.5);
        ctx.stroke();
        ctx.restore();
      }

      for (const lb of this.lightningBolts) {
        const t = lb.life / lb.maxLife;
        const alpha = 1 - easeOutCubic(t);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = lb.color;
        ctx.lineWidth = 7 * (1 - t * 0.5);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        lb.segs.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5 * (1 - t * 0.5);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Vertical ink-pool geysers on abyss drop
      for (const g of this.geysers) {
        const t = g.life / g.maxLife;
        const rise = t < 0.35 ? easeOutCubic(t / 0.35) : 1 - Math.pow((t - 0.35) / 0.65, 1.5);
        const h = Math.max(2, g.maxH * rise);
        const w = (16 + t * 18) * (1 - t * 0.35);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t * 0.9);
        const grad = ctx.createLinearGradient(g.x, g.y, g.x, g.y - h);
        grad.addColorStop(0, g.color);
        grad.addColorStop(0.7, g.foamColor);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(g.x - w * 0.5, g.y);
        ctx.quadraticCurveTo(g.x - w * 0.25, g.y - h * 0.7, g.x, g.y - h);
        ctx.quadraticCurveTo(g.x + w * 0.25, g.y - h * 0.7, g.x + w * 0.5, g.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 3. Fast glowing ranged bolt / arrow projectiles
      for (const pr of this.projectiles) {
        const t = Math.min(1, pr.life / pr.maxLife);
        const headT = easeOutCubic(t);
        const tailT = Math.max(0, headT - 0.48);
        const hx = pr.x1 + (pr.x2 - pr.x1) * headT;
        const hy = pr.y1 + (pr.y2 - pr.y1) * headT;
        const tx = pr.x1 + (pr.x2 - pr.x1) * tailT;
        const ty = pr.y1 + (pr.y2 - pr.y1) * tailT;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 6.5 * (1 - t * 0.35);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.strokeStyle = pr.coreColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(tx + (hx - tx) * 0.35, ty + (hy - ty) * 0.35);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.fillStyle = pr.coreColor;
        ctx.beginPath();
        ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Calligraphy crescent blades & piercing dash streaks
      for (const s of this.slashes) {
        if (s.kind === 'crescent') {
          this._drawCalligraphyCrescent(ctx, s);
          continue;
        }
        const t = s.life / s.maxLife;
        const alpha = 1 - t;
        const mx = (s.x1 + s.x2) * 0.5;
        const my = (s.y1 + s.y2) * 0.5 - 20;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#1E1A17';
        ctx.lineCap = 'round';
        ctx.lineWidth = s.width * 1.18 * (1 - t * 0.55);
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.quadraticCurveTo(mx, my, s.x2, s.y2);
        ctx.stroke();

        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * (1 - t * 0.6);
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.quadraticCurveTo(mx, my, s.x2, s.y2);
        ctx.stroke();

        ctx.strokeStyle = '#FFFDF8';
        ctx.lineWidth = Math.max(1.5, s.width * 0.3 * (1 - t));
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.quadraticCurveTo(mx, my, s.x2, s.y2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Star Rail-style sharp contact starbursts
      for (const b of this.bursts) {
        const t = b.life / b.maxLife;
        const snap = t < 0.25 ? easeOutCubic(t / 0.25) : 1 - (t - 0.25) / 0.75;
        const rOuter = b.radius * (0.45 + 0.72 * easeOutCubic(t));
        const rInner = Math.max(2, rOuter * 0.14 * (1 - t * 0.6));

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle + t * 0.18);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, snap);
        ctx.fillStyle = b.color;

        ctx.beginPath();
        const totalPts = b.spikes * 2;
        for (let k = 0; k < totalPts; k++) {
          const ang = (k / totalPts) * Math.PI * 2;
          const isMajor = k % 4 === 0;
          const rad = k % 2 === 0 ? rOuter * (isMajor ? 1.15 : 0.72) : rInner;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        // Hot white flash center dot
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, rOuter * 0.18 * (1 - t)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Multi-shape combat particles (velocity sparks, calligraphy ink drops, stone shards, soul wisps)
      for (const p of this.particles) {
        const t = p.life / p.maxLife;
        const alpha = 1 - t;
        ctx.save();
        ctx.globalAlpha = alpha;

        if (p.shape === 'spark') {
          ctx.globalCompositeOperation = 'lighter';
          const spd = Math.hypot(p.vx, p.vy);
          const tailScale = Math.min(0.06, 0.025 + spd * 0.00012);
          ctx.strokeStyle = p.color;
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(1.2, p.r * (1 - t * 0.45));
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * tailScale, p.y - p.vy * tailScale);
          ctx.stroke();

          ctx.fillStyle = '#FFFDF5';
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.9, p.r * 0.36 * (1 - t)), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'shard') {
          const sz = p.r * (1 - t * 0.35);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot || 0);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.85, sz * 0.45);
          ctx.lineTo(-sz * 0.72, sz * 0.65);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 250, 240, 0.5)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        } else if (p.shape === 'ink') {
          const ang = Math.atan2(p.vy, p.vx);
          const sz = p.r * (1 - t * 0.3);
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, sz * 1.45, sz * 0.78, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'soul') {
          ctx.globalCompositeOperation = 'lighter';
          const sz = p.r * (1 - t * 0.45);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, sz, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, sz * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1 - t * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. Crisp tactical floating damage / status popups
      for (const pop of this.popups) {
        const t = pop.life / pop.maxLife;
        const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
        const sc = t < 0.18 ? easeOutBack(t / 0.18) : 1;
        ctx.save();
        ctx.translate(pop.x, pop.y);
        ctx.scale(sc * pop.scale, sc * pop.scale);
        ctx.globalAlpha = alpha;
        ctx.font = '800 15px "Noto Sans SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.8;
        ctx.strokeStyle = 'rgba(22, 18, 16, 0.88)';
        ctx.strokeText(pop.text, 0, 0);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = 'rgba(250, 246, 238, 0.92)';
        ctx.strokeText(pop.text, 0, 0);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, 0, 0);
        ctx.restore();
      }
    }

    // Sunbeams, glowing sanctuary fireflies & gently drifting autumn maple leaves
    _drawAtmosphereOverlay(ctx, biome) {
      const W = this.logicalW;
      const H = this.logicalH;

      // Soft warm diagonal volumetric sunlight rays from top-left
      ctx.save();
      ctx.fillStyle = biome.sunbeam;
      ctx.beginPath();
      ctx.moveTo(W * 0.04, 0);
      ctx.lineTo(W * 0.24, 0);
      ctx.lineTo(W * 0.56, H);
      ctx.lineTo(W * 0.3, H);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(W * 0.36, 0);
      ctx.lineTo(W * 0.48, 0);
      ctx.lineTo(W * 0.78, H);
      ctx.lineTo(W * 0.62, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Warm glowing ambient fireflies drifting gently across the courtyard
      for (const f of this.fireflies) {
        const bobX = Math.sin(this.time * f.speed + f.phase) * 0.22;
        const bobY = Math.cos(this.time * f.speed * 0.8 + f.phase) * 0.22;
        const bobZ = Math.sin(this.time * 1.6 + f.phase) * 9;
        const pt = this.project(f.gx + bobX, f.gy + bobY, f.z + bobZ);
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 3 + f.phase));
        ctx.save();
        ctx.globalAlpha = pulse * 0.8;
        ctx.fillStyle = biome.fireflyColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Drifting crimson autumn maple leaves
      for (const leaf of this.ambientLeaves) {
        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        ctx.rotate(leaf.phase * 0.7 + leaf.spin);
        ctx.fillStyle = biome.leafColors[leaf.colorIdx % biome.leafColors.length];
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.size, leaf.size * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle atmospheric inner frame vignette
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.32, W * 0.5, H * 0.5, W * 0.72);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(28, 22, 16, 0.16)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    _drawIsoArrow(ctx, x1, y1, x2, y2, color, width, dashed) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 6) return;
      const ux = dx / len;
      const uy = dy / len;
      const sx = x1 + ux * 12;
      const sy = y1 + uy * 12;
      const ex = x2 - ux * 10;
      const ey = y2 - uy * 10;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      if (dashed) {
        ctx.setLineDash([4, 3]);
        ctx.lineDashOffset = -this.time * 9;
      }
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.setLineDash([]);
      const head = Math.min(len*.25,6 + width);
      const ang = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - head * Math.cos(ang - 0.45), ey - head * Math.sin(ang - 0.45));
      ctx.lineTo(ex - head * .63 * ux, ey - head * .63 * uy);
      ctx.lineTo(ex - head * Math.cos(ang + 0.45), ey - head * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawParabolicArrow(ctx, x1, y1, x2, y2, color, width) {
      const dx=x2-x1, dy=y2-y1;
      const len=Math.hypot(dx,dy);
      if (len<3) return;
      const lift = Math.min(55, 14+len*.28);
      // Bend a vertical push sideways as well, so it never folds back
      // into a straight line or points against the direction of travel.
      const mx=(x1+x2)*.5+(x1>this.logicalW*.5 ? -1 : 1)*lift*Math.abs(dy)/len;
      const my=(y1+y2)*.5-lift*Math.abs(dx)/len;
      ctx.save();
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(x1,y1);ctx.quadraticCurveTo(mx,my,x2,y2);
      ctx.strokeStyle='#17312eae';ctx.lineWidth=width+2.5;ctx.stroke();
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
      const t=(this.time*1.18)%1, u=1-t;
      const x=u*u*x1+2*u*t*mx+t*t*x2, y=u*u*y1+2*u*t*my+t*t*y2;
      ctx.fillStyle='#fffbea';ctx.beginPath();ctx.arc(x,y,width*1.23,0,2*Math.PI);ctx.fill();
      ctx.translate(x2,y2);
      ctx.rotate(Math.atan2(y2-my,x2-mx));
      ctx.beginPath();
      ctx.moveTo(2,0);ctx.lineTo(-11,-5.6);ctx.lineTo(-8,0);ctx.lineTo(-11,5.6);ctx.closePath();
      ctx.strokeStyle='#25362d';ctx.lineWidth=1.5;ctx.stroke();
      ctx.fillStyle=color;ctx.fill();
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  return { BoardRenderer };
});
