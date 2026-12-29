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
    striker: 'assets/sprites/striker.png',
    archer: 'assets/sprites/archer.png',
    brute: 'assets/sprites/brute.png',
    cinder: 'assets/sprites/cinder.png',
    boss: 'assets/sprites/boss.png',
    prop_maple: 'assets/sprites/prop_maple.png',
    blender_biome_0: 'assets/maps/biome_0.png',
    blender_biome_1: 'assets/maps/biome_1.png',
    blender_biome_2: 'assets/maps/biome_2.png',
    blender_biome_3: 'assets/maps/biome_3.png',
    blender_pillar: 'assets/maps/tile_pillar.png',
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

      this.logicalW = 1280;
      this.logicalH = 760;
      this.mapRect = { x: 160, y: 20, w: 960, h: 720 };
      this.tw = 52;
      this.th = 38;
      this.originX = 640;
      this.originY = 200;
      this.cliffDepth = 56;

      this.state = null;
      this.displayState = null;
      this.validActions = [];
      this.activeMode = 'default';
      this.hoverTile = null;
      this.preview = null;
      this.inspectedEnemyId = null;
      this.armedAction = null;
      this.dragVisual = null;
      this.aiBeacon = null;

      this.time = 0;
      this.hitstopClock = 0;
      this.lastFrameTs = 0;
      this.hitstopRemaining = 0;
      this.shakeMag = 0;
      this.shakeTime = 0;
      this.shakeDuration = 0.16;
      this.camKickX = 0;
      this.camKickY = 0;
      this.screenFlash = null;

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
      this.ambientLeaves = this._createAmbientLeaves(18);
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
          this.whiteSprites[key] = this._buildWhiteFlashSprite(img);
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
          x: Math.random() * 760,
          y: Math.random() * 560,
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

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const cssW = Math.max(360, Math.floor(rect.width || window.innerWidth || 1280));
      const cssH = Math.max(320, Math.floor(rect.height || window.innerHeight || 760));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      this.logicalW = cssW;
      this.logicalH = cssH;

      // Bottom-center is now 100% open (mobile corner radial wheel), so the Blender 3D Sanctuary Island
      // scales larger and sits cleanly centered with breathing room around all 4 edges!
      const availH = Math.max(320, cssH - 58);
      const availW = Math.max(360, cssW - 40);
      const mapH = Math.min(availH, availW * 0.75);
      const mapW = mapH * (4 / 3);
      const mapX = Math.round((cssW - mapW) * 0.5);
      const mapY = Math.round((cssH - mapH) * 0.5) + 14;
      this.mapRect = { x: mapX, y: mapY, w: mapW, h: mapH };

      const calib = typeof window !== 'undefined' ? window.InkstepBlenderCalibration : null;
      if (calib && calib.twNorm && calib.thNorm) {
        // Sub-pixel exact projection locked to Blender's orthographic camera inside mapRect!
        this.originX = mapX + calib.originXNorm * mapW;
        this.originY = mapY + calib.originYNorm * mapH;
        this.tw = calib.twNorm * mapW;
        this.th = calib.thNorm * mapH;
        this.cliffDepth = Math.max(36, Math.round(this.tw * 1.15));
      } else {
        const maxTwByW = (mapW * 0.8) / (BOARD_SIZE * 2);
        const maxTwByH = (mapH * 0.58) / (BOARD_SIZE * 2 * 0.555);
        this.tw = Math.min(maxTwByW, maxTwByH);
        this.th = this.tw * 0.555;
        this.cliffDepth = Math.max(34, Math.round(this.tw * 1.05));
        this.originX = mapX + mapW * 0.5;
        const diamondH = BOARD_SIZE * 2 * this.th;
        this.originY = mapY + Math.round((mapH - diamondH - this.cliffDepth * 0.45) * 0.5) + Math.round(this.tw * 0.42);
      }

      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    project(gx, gy, z = 0) {
      return {
        x: this.originX + (gx - gy) * this.tw,
        y: this.originY + (gx + gy) * this.th - z,
      };
    }

    tileCenter(gx, gy, z = 0) {
      return this.project(gx + 0.5, gy + 0.5, z);
    }

    // Accurate 2.5D hit-test: checks standing full-body character silhouettes front-to-back first, then ground flagstones
    screenToTile(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;

      const st = this.displayState || this.state;
      if (st && !this.isAnimating) {
        const units = [];
        if (st.player && st.player.hp > 0) units.push(st.player);
        for (const e of st.enemies) {
          if (e.hp > 0) units.push(e);
        }
        units.sort((a, b) => (b.x + b.y) - (a.x + a.y));
        for (const u of units) {
          const foot = this.tileCenter(u.x, u.y, 0);
          const h = this.tw * getSpriteHeightRatio(u);
          const halfW = h * 0.28;
          if (px >= foot.x - halfW && px <= foot.x + halfW && py >= foot.y - h * 0.92 && py <= foot.y + 8) {
            return { x: u.x, y: u.y };
          }
        }
      }

      const dx = (px - this.originX) / this.tw;
      const dy = (py - this.originY) / this.th;
      const gx = Math.floor((dx + dy) / 2);
      const gy = Math.floor((dy - dx) / 2);
      if (gx < 0 || gx >= BOARD_SIZE || gy < 0 || gy >= BOARD_SIZE) return null;
      return { x: gx, y: gy };
    }

    startLoop() {
      const tick = (ts) => {
        if (!this.lastFrameTs) this.lastFrameTs = ts;
        const rawDt = Math.min(0.05, (ts - this.lastFrameTs) / 1000);
        this.lastFrameTs = ts;
        this.update(rawDt);
        this.render();
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }

    destroy() {
      if (this.rafId) window.cancelAnimationFrame(this.rafId);
    }

    syncState(state, validActions = []) {
      this.state = state;
      this.displayState = E.cloneState(state);
      this.validActions = validActions;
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
      const spriteKey = unit.id === 'player' ? 'hero' : unit.isAlly ? (unit.sprite || 'striker') : unit.type;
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

    _delay(ms) {
      return new Promise((resolve) => window.setTimeout(resolve, ms));
    }

    async playTurnResult(prevState, turnResult) {
      this.isAnimating = true;
      this.preview = null;
      this.displayState = E.cloneState(prevState);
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
      let killCombo = 0;

      for (let i = 0; i < events.length; i++) {
        const ev = events[i];

        if (ev.type === 'player_move') {
          this.displayState.player.x = ev.toX;
          this.displayState.player.y = ev.toY;
          this._animateUnitSlide('player', ev.toX, ev.toY, 0.14, 15);
          this.audio.playMove(this._tilePan(ev.toX, ev.toY));
          this.spawnParticles(ev.toX, ev.toY, 6, 'rgba(130, 120, 105, 0.55)', 60, [1.6, 3.4], 4, 'ink');
          await this._delay(128);
        } else if (ev.type === 'player_guard') {
          this.displayState.player.shield = ev.shield;
          this.audio.playGuard(this._tilePan(ev.x, ev.y));
          this.spawnDecal(ev.x, ev.y, 'rune', 'rgba(71, 201, 166, 0.52)', 0.62, 1.8);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.25, PALETTE.jadeBright, 8, 4);
          this.spawnRipple(ev.x, ev.y, this.tw * 0.86, '#D9FFF4', 14, 2.5);
          this.spawnParticles(ev.x, ev.y, 12, '#7AF0CE', 85, [2.0, 4.2], 24, 'soul');
          this.spawnPopup(ev.x, ev.y, `护盾 +${ev.shield}`, PALETTE.jade, 1.08, 86);
          await this._delay(160);
        } else if (ev.type === 'player_strike') {
          const pan = this._tilePan(ev.toX, ev.toY);
          this._animateUnitBump('player', ev.dx, ev.dy);
          if (ev.empowered) {
            this.spawnAfterimages(this.displayState.player, ev.fromX, ev.fromY, ev.toX, ev.toY, 2, '#F6CF75');
            this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, PALETTE.goldBright, 17, 42, {
              style: 'cross',
              secondaryColor: PALETTE.vermilionBright,
            });
            this.spawnStarburst(ev.toX, ev.toY, '#FFF6CC', 54, 8, 44);
            this.spawnDecal(ev.toX, ev.toY, 'crack', 'rgba(34, 26, 22, 0.5)', 0.62, 3.0);
            this.spawnRipple(ev.toX, ev.toY, this.tw * 1.65, PALETTE.goldBright, 12, 5.5);
            this.spawnRipple(ev.toX, ev.toY, this.tw * 1.15, '#FFF8DF', 16, 3.0);
            this.triggerCameraKick(ev.fromX, ev.fromY, ev.toX, ev.toY, 11);
            this.triggerShake(8.5, 0.2);
            this.triggerScreenFlash('#FFE9A8', 0.24, 0.14, 'full');
            this.triggerHitstop(0.072);
            if (typeof this.audio.playEmpoweredStrike === 'function') {
              this.audio.playEmpoweredStrike(pan);
            } else {
              this.audio.playStrike(pan);
              this.audio.playFriendlyFire(pan);
            }
            this.spawnParticles(ev.toX, ev.toY, 20, PALETTE.goldBright, 220, [2.6, 5.6], 38, 'spark');
            this.spawnParticles(ev.toX, ev.toY, 10, '#1E1916', 145, [2.8, 5.8], 32, 'ink');
            this.spawnPopup(ev.toX, ev.toY, '破势斩!', PALETTE.goldBright, 1.3, 104);
          } else {
            this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, PALETTE.vermilionBright, 13, 38, {
              style: 'arc',
              flip: (ev.toX + ev.toY) % 2 === 0,
            });
            this.spawnStarburst(ev.toX, ev.toY, '#FFE7D4', 34, 4, 38);
            this.spawnDecal(ev.toX, ev.toY, 'ink', 'rgba(26, 22, 20, 0.34)', 0.44, 2.2);
            this.triggerCameraKick(ev.fromX, ev.fromY, ev.toX, ev.toY, 5.5);
            this.triggerHitstop(0.032);
            this.audio.playStrike(pan);
            this.spawnParticles(ev.toX, ev.toY, 12, PALETTE.vermilionBright, 175, [2.2, 4.8], 34, 'spark');
            this.spawnParticles(ev.toX, ev.toY, 7, '#1F1B18', 115, [2.4, 4.8], 28, 'ink');
          }
          await this._delay(ev.empowered ? 125 : 95);
        } else if (ev.type === 'player_dash') {
          const pan = this._tilePan(ev.toX, ev.toY);
          this.spawnAfterimages(this.displayState.player, ev.fromX, ev.fromY, ev.toX, ev.toY, 4, '#47C9A6');
          this.displayState.player.x = ev.toX;
          this.displayState.player.y = ev.toY;
          this._animateUnitSlide('player', ev.toX, ev.toY, 0.16, 26);
          this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, PALETTE.vermilionBright, 14, 40, { style: 'streak' });
          this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, '#7AF0CE', 6, 44, { style: 'streak', maxLife: 0.24 });
          this.spawnRipple(ev.toX, ev.toY, this.tw * 0.95, '#7AF0CE', 4, 3.2);
          this.triggerCameraKick(ev.fromX, ev.fromY, ev.toX, ev.toY, 7);
          this.audio.playDash(pan);
          this.spawnParticles(ev.toX, ev.toY, 12, '#7AF0CE', 160, [2.0, 4.4], 20, 'spark');
          this.spawnParticles(ev.toX, ev.toY, 9, PALETTE.inkDeep, 120, [2.2, 5.0], 18, 'ink');
          await this._delay(155);
        } else if (ev.type === 'player_pulse') {
          const pan = this._tilePan(ev.x, ev.y);
          this.audio.playPulse(pan);
          this.triggerShake(8.2, 0.2);
          this.triggerHitstop(0.046);
          this.triggerScreenFlash('#F5E6C8', 0.16, 0.12, 'full');
          this.spawnDecal(ev.x, ev.y, 'rune', 'rgba(216, 56, 40, 0.45)', 0.95, 2.4);
          this.spawnDecal(ev.x, ev.y, 'crack', 'rgba(28, 24, 21, 0.46)', 0.85, 3.0);
          this.spawnRipple(ev.x, ev.y, this.tw * 2.35, PALETTE.inkDeep, 6, 6);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.7, PALETTE.vermilionBright, 12, 4.2);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.15, PALETTE.goldBright, 18, 2.8);
          this.spawnStarburst(ev.x, ev.y, '#FFE5B4', 44, 8, 28);
          this.spawnParticles(ev.x, ev.y, 16, PALETTE.goldBright, 200, [2.2, 4.8], 26, 'spark');
          this.spawnParticles(ev.x, ev.y, 12, '#6A6156', 165, [3.2, 6.0], 18, 'shard');
          await this._delay(110);
        } else if (ev.type === 'push_move') {
          const u = this._findDisplayUnit(ev.targetId);
          if (u) {
            u.x = ev.toX;
            u.y = ev.toY;
          }
          const vis = this.unitVisuals.get(ev.targetId);
          const keepFacing = vis ? vis.facing : 1;
          this._animateUnitSlide(ev.targetId, ev.toX, ev.toY, 0.11, 10);
          if (vis) vis.facing = keepFacing;
          this.spawnParticles(ev.toX, ev.toY, 5, 'rgba(138, 126, 108, 0.5)', 75, [1.8, 3.5], 6, 'ink');
          await this._delay(75);
        } else if (ev.type === 'slam') {
          const pan = this._tilePan(ev.x, ev.y);
          this._animateUnitBump(ev.targetId, ev.dx, ev.dy);
          this.audio.playSlam(pan);
          this.triggerCameraKick(ev.x - (ev.dx || 0), ev.y - (ev.dy || 0), ev.x, ev.y, 8.5);
          this.triggerShake(7.5, 0.18);
          this.triggerHitstop(0.044);
          this.spawnStarburst(ev.x, ev.y, '#FFE6A8', 38, 6, 36);
          this.spawnDecal(ev.x, ev.y, 'crack', 'rgba(32, 26, 22, 0.48)', 0.56, 2.8);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.15, PALETTE.goldBright, 8, 4.2);
          this.spawnParticles(ev.x, ev.y, 12, PALETTE.goldBright, 185, [2.2, 4.8], 32, 'spark');
          this.spawnParticles(ev.x, ev.y, 10, '#786D5F', 155, [3.2, 6.2], 26, 'shard');
          this.spawnPopup(ev.x, ev.y, `撞击 -${ev.dmg}`, PALETTE.gold, 1.12, 86);
          await this._delay(95);
        } else if (ev.type === 'abyss_resist') {
          const pan = this._tilePan(ev.x, ev.y);
          this._animateUnitBump(ev.targetId, ev.abyssX - ev.x, ev.abyssY - ev.y);
          this.audio.playSlam(pan);
          this.triggerShake(8, 0.19);
          this.triggerHitstop(0.046);
          this.spawnStarburst(ev.x, ev.y, '#FFE39E', 40, 6, 40);
          this.spawnParticles(ev.x, ev.y, 14, PALETTE.goldBright, 175, [2.4, 5.2], 40, 'spark');
          this.spawnParticles(ev.x, ev.y, 9, '#6C6256', 145, [3.2, 5.8], 30, 'shard');
          this.spawnPopup(ev.x, ev.y, `霸体抗渊 -${ev.dmg}`, PALETTE.gold, 1.1, 104);
          await this._delay(110);
        } else if (ev.type === 'collision') {
          const pan = this._tilePan(ev.x, ev.y);
          this._animateUnitBump(ev.unitId, ev.dx, ev.dy);
          this.audio.playSlam(pan);
          this.triggerCameraKick(ev.x - (ev.dx || 0), ev.y - (ev.dy || 0), ev.x, ev.y, 8);
          this.triggerShake(7.8, 0.18);
          this.triggerHitstop(0.044);
          this.spawnStarburst(ev.x, ev.y, '#FFE7AC', 40, 6, 36);
          this.spawnDecal(ev.x, ev.y, 'crack', 'rgba(32, 26, 22, 0.44)', 0.54, 2.6);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.25, PALETTE.goldBright, 10, 4.2);
          this.spawnParticles(ev.x, ev.y, 14, PALETTE.goldBright, 185, [2.4, 5.0], 32, 'spark');
          this.spawnParticles(ev.x, ev.y, 9, '#766A5D', 150, [3.0, 5.8], 26, 'shard');
          this.spawnPopup(ev.x, ev.y, `相撞 -${ev.dmg}`, PALETTE.gold, 1.12, 88);
          await this._delay(95);
        } else if (ev.type === 'abyss_drop') {
          const pan = this._tilePan(ev.x, ev.y);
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
          this.triggerHitstop(0.05);
          this.spawnGeyser(ev.x, ev.y, '#19474C', '#E4FAF6');
          this.spawnRipple(ev.x, ev.y, this.tw * 1.35, '#DDF4F0', -2, 4.5);
          this.spawnRipple(ev.x, ev.y, this.tw * 0.88, '#66B9B4', -1, 3.0);
          this.spawnParticles(ev.x, ev.y, 14, '#DDF4F0', 135, [2.4, 5.2], 8, 'ink');
          this.spawnParticles(ev.x, ev.y, 10, '#1C484D', 120, [2.8, 5.8], 10, 'ink');
          this.spawnPopup(ev.x, ev.y, '坠渊!', PALETTE.vermilion, 1.26, 48);
          await this._delay(220);
          const u = this._findDisplayUnit(ev.targetId);
          if (u) u.hp = 0;
        } else if (ev.type === 'block') {
          const pan = this._tilePan(ev.x, ev.y);
          const u = this._findDisplayUnit(ev.targetId);
          if (u) u.shield = Math.max(0, u.shield - ev.amount);
          this.audio.playBlock(pan);
          this.triggerHitstop(0.036);
          this.spawnStarburst(ev.x, ev.y, '#B4FFE8', 36, 4, 38);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.18, PALETTE.jadeBright, 16, 4.2);
          this.spawnParticles(ev.x, ev.y, 10, '#8CF5D5', 160, [2.5, 5.2], 34, 'shard');
          this.spawnPopup(ev.x, ev.y, `格挡 ${ev.amount}`, PALETTE.jade, 1.12, 86);
          await this._delay(88);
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
            this.triggerShake(9, 0.2);
            this.triggerHitstop(0.048);
            this.triggerScreenFlash('#D83828', 0.34, 0.2, 'vignette');
            this.spawnStarburst(ev.x, ev.y, '#FFABA0', 38, 6, 36);
            this.spawnParticles(ev.x, ev.y, 14, PALETTE.vermilionBright, 165, [2.2, 4.8], 34, 'spark');
            this.spawnPopup(ev.x, ev.y, `-${ev.amount}`, PALETTE.vermilion, 1.26, 88);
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
          }
          await this._delay(78);
        } else if (ev.type === 'kill') {
          const pan = this._tilePan(ev.x, ev.y);
          killCombo++;
          this.audio.playKill(killCombo - 1, pan);
          this.triggerHitstop(0.056);
          this.triggerScreenFlash(ev.friendlyFire ? '#FFEAA8' : '#F8F2E4', 0.16, 0.12, 'full');
          this.spawnStarburst(ev.x, ev.y, ev.friendlyFire ? '#FFF1B2' : '#FFF8EA', 46, 8, 38);
          this.spawnDecal(ev.x, ev.y, 'ink', 'rgba(22, 18, 16, 0.48)', 0.64, 3.2);
          this.spawnRipple(ev.x, ev.y, this.tw * 1.35, ev.friendlyFire ? PALETTE.goldBright : PALETTE.inkDeep, 8, 4);
          this.spawnParticles(ev.x, ev.y, 16, PALETTE.inkDeep, 175, [2.6, 6.2], 32, 'ink');
          this.spawnParticles(ev.x, ev.y, 12, ev.friendlyFire ? PALETTE.goldBright : '#B2F5E0', 110, [2.2, 4.4], 36, 'soul');
          if (ev.friendlyFire) {
            this.spawnPopup(ev.x, ev.y, '诱杀!', PALETTE.goldBright, 1.32, 104);
          }
          const u = this._findDisplayUnit(ev.targetId);
          if (u) u.hp = 0;
          await this._delay(92);
        } else if (ev.type === 'enemy_attack') {
          const pan = this._tilePan(ev.fromX, ev.fromY);
          this.activeTelegraphFlash = { tiles: ev.tiles, alpha: 1 };
          if (ev.pattern === 'detonate') {
            this.audio.playExplosion(pan);
            this.triggerShake(10.5, 0.26);
            this.triggerHitstop(0.064);
            this.triggerScreenFlash('#FF6B3D', 0.34, 0.22, 'vignette');
            this.spawnDecal(ev.fromX, ev.fromY, 'scorch', 'rgba(28, 18, 14, 0.62)', 1.1, 3.6);
            this.spawnStarburst(ev.fromX, ev.fromY, '#FFE3A0', 64, 8, 36);
            this.spawnRipple(ev.fromX, ev.fromY, this.tw * 2.45, PALETTE.vermilionBright, 10, 6);
            this.spawnRipple(ev.fromX, ev.fromY, this.tw * 1.65, '#FFD37A', 16, 4);
            this.spawnParticles(ev.fromX, ev.fromY, 26, '#FF7D3B', 240, [2.6, 5.8], 30, 'spark');
            this.spawnParticles(ev.fromX, ev.fromY, 14, '#594D46', 180, [3.4, 6.8], 24, 'shard');
          } else {
            this.audio.playEnemyAttack(pan);
            this._animateUnitBump(ev.enemyId, ev.dx || 0, ev.dy || 0);
            if (ev.tiles.length > 0) {
              const last = ev.tiles[ev.tiles.length - 1];
              if (ev.pattern === 'ray') {
                this.spawnProjectile(ev.fromX, ev.fromY, last.x, last.y, PALETTE.vermilionBright, '#FFF4E6', 0.13, 38);
                this.spawnStarburst(last.x, last.y, '#FFB09B', 28, 4, 38);
              } else {
                this.spawnSlash(ev.fromX, ev.fromY, last.x, last.y, PALETTE.vermilionBright, 11, 36, { style: 'arc' });
              }
            }
          }
          await this._delay(128);
          this.activeTelegraphFlash = null;
        } else if (ev.type === 'cinder_self_destruct') {
          const u = this._findDisplayUnit(ev.enemyId);
          if (u) u.hp = 0;
          await this._delay(60);
        } else if (ev.type === 'ally_move') {
          const u = this._findDisplayUnit(ev.allyId);
          if (u) {
            u.x = ev.toX;
            u.y = ev.toY;
          }
          this._animateUnitSlide(ev.allyId, ev.toX, ev.toY, 0.13, 12);
          this.audio.playMove(this._tilePan(ev.toX, ev.toY));
          await this._delay(90);
        } else if (ev.type === 'ally_attack') {
          const pan = this._tilePan(ev.toX, ev.toY);
          this._animateUnitBump(ev.allyId, ev.dx || 0, ev.dy || 0);
          if (ev.pattern === 'ray') {
            if (typeof this.audio.playAllyBow === 'function') this.audio.playAllyBow(pan);
            else this.audio.playStrike(pan);
            this.spawnProjectile(ev.fromX, ev.fromY, ev.toX, ev.toY, '#47C9A6', '#ECFFF9', 0.13, 38);
            this.spawnStarburst(ev.toX, ev.toY, '#B8FFF0', 34, 4, 38);
          } else {
            if (typeof this.audio.playAllySlash === 'function') this.audio.playAllySlash(pan);
            else this.audio.playStrike(pan);
            this.spawnSlash(ev.fromX, ev.fromY, ev.toX, ev.toY, '#47C9A6', 12, 36, { style: 'arc' });
            this.spawnStarburst(ev.toX, ev.toY, '#B8FFF0', 34, 4, 38);
          }
          this.spawnParticles(ev.toX, ev.toY, 12, '#6CE8C6', 165, [2.0, 4.4], 34, 'spark');
          await this._delay(105);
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
          await this._delay(75);
        } else if (ev.type === 'enemy_move') {
          const u = this._findDisplayUnit(ev.enemyId);
          if (u) {
            u.x = ev.toX;
            u.y = ev.toY;
          }
          this._animateUnitSlide(ev.enemyId, ev.toX, ev.toY, 0.12, 11);
          this.audio.playMove(this._tilePan(ev.toX, ev.toY));
          await this._delay(80);
        } else if (ev.type === 'heal') {
          this.audio.playGuard(this._tilePan(ev.x, ev.y));
          this.spawnParticles(ev.x, ev.y, 10, '#7AF0CE', 80, [2.0, 4.2], 26, 'soul');
          this.spawnPopup(ev.x, ev.y, `回春 +${ev.amount}`, PALETTE.jade, 1.15, 90);
          await this._delay(90);
        } else if (ev.type === 'floor_clear') {
          this.audio.playFloorClear();
          await this._delay(240);
        } else if (ev.type === 'victory') {
          this.audio.playVictory();
          await this._delay(280);
        } else if (ev.type === 'defeat') {
          this.audio.playDefeat();
          await this._delay(260);
        }
      }

      this.isAnimating = false;
      this.syncState(turnResult.state, E.getValidPlayerActions(turnResult.state));
    }

    update(dt) {
      this.hitstopClock += dt;
      if (this.screenFlash) {
        this.screenFlash.life += dt;
        if (this.screenFlash.life >= this.screenFlash.maxLife) this.screenFlash = null;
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
        if (vis.moveT < 1) {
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

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.logicalW, this.logicalH);

      const st = this.displayState || this.state;
      if (!st || !st.board || st.board.length === 0) return;

      const biomeIdx = getBiomeIndex(st);
      const biome = BIOMES[biomeIdx];
      const blenderIsland = this.sprites[`blender_biome_${biomeIdx}`] || this.sprites.blender_biome_0 || null;

      ctx.save();
      let camX = this.camKickX;
      let camY = this.camKickY;
      if (this.shakeTime > 0 && this.shakeMag > 0) {
        const decay = this.shakeTime / this.shakeDuration;
        camX += (Math.random() - 0.5) * 2 * this.shakeMag * decay;
        camY += (Math.random() - 0.5) * 2 * this.shakeMag * decay;
      }
      if (camX !== 0 || camY !== 0) {
        ctx.translate(camX, camY);
      }

      // 1. Atmospheric ink-wash mountain valley sky & clouds
      this._drawValleyBackdrop(ctx, biome);

      // 2. Real Blender 3D rendered floating ecological sanctuary island (falls back seamlessly to procedural island while loading)
      if (blenderIsland) {
        this._drawBlenderIsland(ctx, blenderIsland, st, biome);
        this._drawAbyssCutoutsOnly(ctx, st, biome);
      } else {
        this._drawSanctuaryIslandCliff(ctx, st, biome);
        this._drawEcologicalTiles(ctx, st, biome);
      }

      // 3. Persistent battle ground decals (ink splatters, stone cracks, Xianzhou pulse runes, scorched rings)
      this._drawGroundDecals(ctx);

      // 4. Ground-level subtle runes, enemy attack telegraphs & hover preview
      if (!this.isAnimating) {
        this._drawEnemyTelegraphs(ctx, st);
        this._drawValidActionHighlights(ctx, st);
        this._drawHoverGroundPreview(ctx, st);
      } else if (this.activeTelegraphFlash) {
        this._drawFlashTiles(ctx, this.activeTelegraphFlash.tiles);
      }

      // 5. Dash afterimages + depth-sorted standing objects: stone lanterns, full-body characters & preview ghosts
      this._drawAfterimages(ctx);
      this._drawDepthSortedEntities(ctx, st, biome, Boolean(blenderIsland));

      // 6. Elevated 3D parabolic preview arcs, chess-piece drag tether, tap-confirm halo, AI beacon & floating badges
      if (!this.isAnimating) {
        if (this.aiBeacon) this._drawAiBeacon(ctx);
        if (this.dragVisual) this._drawDragTether(ctx, st);
        if (this.armedAction) this._drawArmedHalo(ctx);
        if (this.preview) this._drawHoverOverlayArcsAndBadges(ctx, st);
      }

      // 7. Combat slashes, starbursts, projectiles, geysers, particles, popups & living ambient atmosphere
      this._drawEffects(ctx);
      this._drawAtmosphereOverlay(ctx, biome);

      ctx.restore();

      // 8. Full-viewport impact flash / crimson hit vignette (outside camera shake)
      this._drawScreenFlash(ctx);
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
      const dimFactor = this.preview ? 0.3 : 1;

      for (const enemy of st.enemies) {
        if (enemy.hp <= 0 || !enemy.intent) continue;
        const isInspected = this.inspectedEnemyId === enemy.id;

        if (enemy.intent.type === 'attack') {
          const impact = E.getAttackImpact(st, enemy);
          const alphaScale = isInspected ? 1.35 : dimFactor;

          for (const t of impact.tiles) {
            this._drawIsoDangerTile(ctx, t.x, t.y, alphaScale, isInspected);
          }

          if (impact.tiles.length > 0 && enemy.intent.pattern !== 'detonate' && enemy.intent.pattern !== 'boss_diag') {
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
              enemy.intent.pattern === 'ray' ? 2.4 : 3.2,
              enemy.intent.pattern === 'ray'
            );
          }
        } else if (enemy.intent.type === 'move' && enemy.intent.toX !== undefined) {
          const start = this.tileCenter(enemy.x, enemy.y, 3);
          const end = this.tileCenter(enemy.intent.toX, enemy.intent.toY, 3);
          const alpha = isInspected ? 0.7 : 0.34 * dimFactor;
          this._drawIsoArrow(ctx, start.x, start.y, end.x, end.y, `rgba(52, 48, 44, ${alpha})`, 1.9, true);
        }
      }
    }

    _drawIsoDangerTile(ctx, gx, gy, alphaScale, emphasized) {
      const pts = this._traceDiamond(ctx, gx, gy, 1, 0.5, 0.06);
      ctx.fillStyle = `rgba(199, 56, 40, ${0.18 * alphaScale})`;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.strokeStyle = `rgba(199, 56, 40, ${0.36 * alphaScale})`;
      ctx.lineWidth = 1.25;
      const shift = (this.time * 16) % 10;
      for (let sx = pts.left.x - 45; sx < pts.right.x + 45; sx += 10) {
        ctx.beginPath();
        ctx.moveTo(sx + shift, pts.top.y - 4);
        ctx.lineTo(sx + shift - 28, pts.bottom.y + 4);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      this._traceDiamond(ctx, gx, gy, 1, 0.5, 0.06);
      ctx.strokeStyle = `rgba(199, 56, 40, ${0.76 * alphaScale})`;
      ctx.lineWidth = emphasized ? 2.2 : 1.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.restore();
    }

    _drawValidActionHighlights(ctx, st) {
      if (st.phase !== 'player') return;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);

      for (const act of this.validActions) {
        const showDashDuringDrag = Boolean(this.dragVisual) && act.type === 'dash';
        if (this.activeMode === 'dash' && act.type !== 'dash') continue;
        if (this.activeMode === 'pulse' && act.type !== 'pulse') continue;
        if (this.activeMode === 'default' && act.type !== 'move' && act.type !== 'strike' && !showDashDuringDrag) continue;

        const isHovered = this.hoverTile && this.hoverTile.x === act.x && this.hoverTile.y === act.y;

        if (act.type === 'move') {
          this._traceDiamond(ctx, act.x, act.y, 1, 0.6, 0.08);
          ctx.fillStyle = isHovered ? 'rgba(45, 126, 106, 0.28)' : 'rgba(45, 126, 106, 0.12)';
          ctx.fill();
          ctx.strokeStyle = isHovered ? '#39A38A' : 'rgba(45, 126, 106, 0.68)';
          ctx.lineWidth = isHovered ? 2.4 : 1.5;
          ctx.stroke();
        } else if (act.type === 'strike') {
          this._traceDiamond(ctx, act.x, act.y, 1, 0.6, 0.07);
          ctx.fillStyle = isHovered ? 'rgba(212, 56, 40, 0.28)' : 'rgba(212, 56, 40, 0.13)';
          ctx.fill();
          ctx.strokeStyle = isHovered ? PALETTE.vermilionBright : PALETTE.vermilion;
          ctx.lineWidth = isHovered ? 2.6 : 1.9;
          ctx.stroke();
        } else if (act.type === 'dash') {
          this._traceDiamond(ctx, act.x, act.y, 1, 0.6, 0.07);
          ctx.fillStyle = isHovered ? 'rgba(45, 138, 114, 0.36)' : `rgba(45, 138, 114, ${0.15 + pulse * 0.08})`;
          ctx.fill();
          ctx.strokeStyle = isHovered ? '#47B89C' : PALETTE.jade;
          ctx.lineWidth = isHovered ? 2.6 : 1.9;
          ctx.stroke();
        }
      }
    }

    _drawHoverGroundPreview(ctx, st) {
      if (!this.preview) return;
      const pv = this.preview;

      for (const snap of pv.postPlayerEnemySnapshot) {
        if (snap.hp <= 0 || !snap.impact || snap.impact.tiles.length === 0) continue;
        const hitsOtherEnemy = snap.impact.hitUnitIds.some((id) => id !== 'player');
        const hitsPlayer = snap.impact.hitUnitIds.includes('player');
        for (const t of snap.impact.tiles) {
          if (hitsOtherEnemy) {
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

      if (pv.action.type === 'guard') {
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

      // 2. Ecological stone lantern pillars ("石柱")
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          if (st.board[y][x] === TILE.PILLAR) {
            queue.push({
              depth: x + y + 0.02,
              draw: () => this._drawStoneLanternPillar(ctx, x, y),
            });
          }
        }
      }

      // 3. Living enemies & auto-chess allies
      for (const ally of st.allies || []) {
        const avis = this.unitVisuals.get(ally.id);
        if (!avis || avis.falling || ally.hp <= 0) continue;
        queue.push({
          depth: avis.x + avis.y + 0.055,
          draw: () => this._drawCharacterSprite(ctx, ally, avis, false),
        });
      }

      for (const enemy of st.enemies) {
        const vis = this.unitVisuals.get(enemy.id);
        if (!vis || vis.falling || enemy.hp <= 0) continue;
        queue.push({
          depth: vis.x + vis.y + 0.05,
          draw: () => this._drawCharacterSprite(ctx, enemy, vis, false),
        });
      }

      // 4. Hero protagonist
      if (st.player.hp > 0) {
        const pvis = this.unitVisuals.get('player');
        if (pvis) {
          queue.push({
            depth: pvis.x + pvis.y + 0.06,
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
            depth: act.x + act.y + 0.04,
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
              depth: snap.x + snap.y + 0.03,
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
      const flicker = 0.88 + 0.12 * Math.sin(this.time * 7.5 + x * 3 + y * 5);

      // Soft cast shadow onto Blender stone flagstones
      ctx.fillStyle = 'rgba(26, 22, 18, 0.28)';
      ctx.beginPath();
      ctx.ellipse(foot.x + 9, foot.y + 3, this.tw * 0.64, this.th * 0.58, 0.14, 0, Math.PI * 2);
      ctx.fill();

      if (sprite) {
        const targetH = this.tw * 2.42;
        const targetW = targetH * ((sprite.naturalWidth || sprite.width) / Math.max(1, sprite.naturalHeight || sprite.height));
        ctx.drawImage(sprite, foot.x - targetW * 0.5, foot.y - targetH * 0.78, targetW, targetH);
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
      const glowY = foot.y - this.tw * 0.96;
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
    _drawCharacterSprite(ctx, unit, vis, isGhost) {
      const isPlayer = unit.id === 'player';
      const isAlly = Boolean(unit.isAlly);
      const isBoss = !isPlayer && !isAlly && unit.type === 'boss';
      const isCinder = !isPlayer && !isAlly && unit.type === 'cinder';
      const isPrimed = !isPlayer && !isAlly && !isGhost && unit.intent && unit.intent.type === 'attack';

      const bumpEase = vis.bumpT < 1 ? Math.sin(vis.bumpT * Math.PI) : 0;
      const gx = vis.x + (vis.bumpX || 0) * bumpEase;
      const gy = vis.y + (vis.bumpY || 0) * bumpEase;

      const zPos = vis.z || 0;
      const ground = this.tileCenter(gx, gy, 0.6);
      const foot = this.tileCenter(gx, gy, zPos);

      const spriteKey = isPlayer ? 'hero' : isAlly ? (unit.sprite || 'striker') : unit.type;
      const img = vis.hitFlash > 0.35 && this.whiteSprites[spriteKey] ? this.whiteSprites[spriteKey] : this.sprites[spriteKey];
      const baseScale = vis.scale || 1;
      const targetH = this.tw * getSpriteHeightRatio(unit) * baseScale;

      // Subtle living idle breathing wave + squash-and-stretch impact deformation + hitstop micro-jitter
      const breath = !isGhost && !vis.falling ? Math.sin(this.time * 3.1 + (vis.phase || 0)) * 0.02 : 0;
      const scaleY = (1 + breath) * (vis.squashY || 1);
      const scaleX = (1 - breath * 0.5) * (vis.squashX || 1);
      const hitJitterX =
        !isGhost && (vis.jitterMag > 0.1 || (this.hitstopRemaining > 0 && vis.hitFlash > 0.25))
          ? Math.sin(this.hitstopClock * 95) * Math.max(vis.jitterMag || 0, 3.6)
          : 0;

      ctx.save();
      ctx.globalAlpha = vis.alpha !== undefined ? vis.alpha : 1;

      // 1. Grounded contact shadow & tactical base halo under boots
      if (!vis.falling) {
        const shScale = Math.max(0.55, 1 - Math.max(0, zPos) * 0.012);
        const rx = this.tw * (isBoss ? 0.56 : 0.44) * shScale;
        const ry = this.th * (isBoss ? 0.56 : 0.44) * shScale;

        ctx.fillStyle = isGhost ? 'rgba(28, 25, 23, 0.16)' : 'rgba(20, 16, 12, 0.34)';
        ctx.beginPath();
        ctx.ellipse(ground.x + 2, ground.y + 3, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Hero subtle ivory-jade stance ring / spinning jade shield halo / golden Sword Intent aura
        if (isPlayer && !isGhost) {
          if ((unit.momentum || 0) >= 3) {
            const gPulse = 0.55 + 0.45 * Math.sin(this.time * 7);
            ctx.strokeStyle = `rgba(246, 207, 117, ${0.55 + gPulse * 0.4})`;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(ground.x, ground.y + 1, rx * (1.2 + gPulse * 0.12), ry * (1.2 + gPulse * 0.12), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.strokeStyle = unit.shield > 0 ? PALETTE.jadeBright : 'rgba(250, 246, 238, 0.72)';
          ctx.lineWidth = unit.shield > 0 ? 2.8 : 1.7;
          if (unit.shield > 0) {
            ctx.save();
            ctx.setLineDash([7, 4]);
            ctx.lineDashOffset = -this.time * 26;
            ctx.beginPath();
            ctx.ellipse(ground.x, ground.y + 1, rx * 1.24, ry * 1.24, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.beginPath();
            ctx.ellipse(ground.x, ground.y + 1, rx * 1.08, ry * 1.08, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Celadon-jade auto-chess ally sanctuary ring
        if (isAlly && !isGhost) {
          const ap = 0.55 + 0.45 * Math.sin(this.time * 4.5 + (vis.phase || 0));
          ctx.strokeStyle = `rgba(71, 201, 166, ${0.65 + ap * 0.3})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(ground.x, ground.y + 1, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Primed enemy crimson pulsing warning ring under boots
        if (isPrimed && !this.isAnimating) {
          const p = 0.5 + 0.5 * Math.sin(this.time * 6.5);
          ctx.strokeStyle = `rgba(216, 56, 40, ${0.46 + p * 0.46})`;
          ctx.lineWidth = isBoss ? 2.8 : 2.1;
          ctx.beginPath();
          ctx.ellipse(ground.x, ground.y + 1, rx * (1.12 + p * 0.14), ry * (1.12 + p * 0.14), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 2. Full-body illustrated sprite anchored smoothly at feet
      ctx.save();
      ctx.translate(foot.x + hitJitterX, foot.y + 4);
      if (vis.tilt) ctx.rotate(vis.tilt);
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
        if (isAlly && !isGhost) {
          ctx.filter = 'hue-rotate(148deg) saturate(1.18) brightness(1.1)';
        }
        ctx.drawImage(img, -drawW * 0.5, -targetH * 0.95, drawW, targetH);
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

      // 3. Clean carved foot-level HP pip pill & enemy execution order seal (never blocks character faces!)
      if (!isGhost && !vis.falling) {
        if (!isPlayer) {
          const pipCount = unit.maxHp;
          const pipStep = pipCount >= 5 ? 7.2 : 8.4;
          const barW = Math.max(26, pipCount * pipStep + 10);
          const barH = 12;
          const bx = foot.x - barW * 0.5;
          const by = foot.y + 6;

          ctx.fillStyle = 'rgba(24, 21, 19, 0.86)';
          this._roundRect(ctx, bx, by, barW, barH, 6);
          ctx.fill();
          ctx.strokeStyle = isAlly ? '#47C9A6' : isBoss ? PALETTE.goldBright : isPrimed ? PALETTE.vermilionBright : 'rgba(243, 236, 225, 0.42)';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          const startX = foot.x - ((pipCount - 1) * pipStep) * 0.5;
          for (let i = 0; i < pipCount; i++) {
            ctx.beginPath();
            ctx.arc(startX + i * pipStep, by + barH * 0.5, 2.7, 0, Math.PI * 2);
            ctx.fillStyle = i < unit.hp ? (isAlly ? '#47C9A6' : isBoss ? PALETTE.goldBright : PALETTE.vermilionBright) : 'rgba(243, 236, 225, 0.22)';
            ctx.fill();
          }

          if (isAlly) {
            const ox = bx - 5;
            const oy = by + barH * 0.5;
            ctx.fillStyle = '#247A65';
            ctx.beginPath();
            ctx.arc(ox, oy, 7.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#D9FFF4';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#F2FFF9';
            ctx.font = '700 9.5px "Noto Sans SC", "Microsoft YaHei", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(unit.glyph || '侍', ox, oy + 0.5);
          } else if (!this.isAnimating && unit.order) {
            const ox = bx - 5;
            const oy = by + barH * 0.5;
            ctx.fillStyle = isPrimed ? PALETTE.vermilion : '#46403A';
            ctx.beginPath();
            ctx.arc(ox, oy, 7.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = PALETTE.paperCard;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#FAF6EE';
            ctx.font = '700 9.5px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(unit.order), ox, oy + 0.5);
          }
        } else if (unit.shield > 0) {
          // Compact jade shield pill under hero boots when shielded
          const bx = foot.x - 19;
          const by = foot.y + 6;
          ctx.fillStyle = PALETTE.jade;
          this._roundRect(ctx, bx, by, 38, 14, 7);
          ctx.fill();
          ctx.strokeStyle = PALETTE.paperCard;
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#FAF6EE';
          ctx.font = '700 10px "Noto Sans SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`盾 ${unit.shield}`, foot.x, by + 7.5);
        }
      }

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

      const mx = (start.x + end.x) * 0.5;
      const my = (start.y + end.y) * 0.5 - 26;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = dv.valid ? 3.5 : 2;
      ctx.lineCap = 'round';
      ctx.setLineDash(dv.valid ? [] : [6, 5]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo(mx, my, end.x, end.y);
      ctx.stroke();

      // Glowing target reticle at finger/drop point
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(end.x, end.y, dv.valid ? 6 : 4, 0, Math.PI * 2);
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

      if (act.type === 'dash') {
        const a = this.tileCenter(st.player.x, st.player.y, 28);
        const b = this.tileCenter(act.x, act.y, 28);
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5 - 24;
        ctx.save();
        ctx.strokeStyle = PALETTE.vermilion;
        ctx.lineWidth = 3.6;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
        ctx.restore();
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

      const badges = [];
      const seen = new Set();
      const addBadge = (gx, gy, text, bg, z = 96) => {
        const key = `${gx},${gy}`;
        if (seen.has(key)) return;
        seen.add(key);
        badges.push({ gx, gy, text, bg, z });
      };

      for (const ev of pv.events) {
        if (ev.type === 'abyss_drop' && ev.targetId !== 'player') {
          addBadge(ev.x, ev.y, '坠渊必杀', PALETTE.vermilion, 34);
        } else if (ev.type === 'abyss_resist') {
          addBadge(ev.x, ev.y, '抗渊 -2', PALETTE.gold, 112);
        } else if (ev.type === 'damage' && ev.friendlyFire) {
          addBadge(ev.x, ev.y, ev.killed ? '诱杀!' : `误伤 -${ev.amount}`, PALETTE.gold, 98);
        } else if (ev.type === 'collision') {
          addBadge(ev.x, ev.y, `相撞 -${ev.dmg}`, PALETTE.gold, 98);
        } else if (ev.type === 'slam') {
          addBadge(ev.x, ev.y, `撞击 -${ev.dmg}`, PALETTE.gold, 98);
        } else if (ev.type === 'kill' && ev.targetId !== 'player') {
          addBadge(ev.x, ev.y, '斩杀', PALETTE.vermilion, 98);
        }
      }

      const fp = pv.nextState.player;
      if (pv.damageTakenByPlayer > 0) {
        addBadge(fp.x, fp.y, `受击 -${pv.damageTakenByPlayer}`, PALETTE.vermilion, 100);
      } else if (pv.blocks.length > 0) {
        addBadge(fp.x, fp.y, '格挡安全', PALETTE.jade, 100);
      }

      for (const b of badges) {
        this._drawTileBadge(ctx, b.gx, b.gy, b.text, b.bg, b.z);
      }
    }

    _drawTileBadge(ctx, gx, gy, text, bg, z = 96) {
      const c = this.tileCenter(gx, gy, z);
      ctx.save();
      ctx.font = '700 11.5px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      const w = ctx.measureText(text).width + 14;
      const h = 21;
      const bx = Math.max(8, Math.min(this.logicalW - w - 8, c.x - w * 0.5));
      const by = Math.max(8, Math.min(this.logicalH - h - 8, c.y - h * 0.5));

      ctx.fillStyle = bg;
      this._roundRect(ctx, bx, by, w, h, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 246, 238, 0.92)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = '#FAF6EE';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + w * 0.5, by + h * 0.5 + 0.5);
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
        ctx.translate(foot.x, foot.y + 4);
        ctx.scale(a.facing || 1, 1);
        ctx.globalAlpha = (1 - t) * 0.42;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(img, -drawW * 0.5, -targetH * 0.95, drawW, targetH);
        ctx.restore();
      }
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
      if (s.life < 0) return;
      const t = s.life / s.maxLife;
      const headProg = Math.min(1, easeOutCubic(Math.min(1, t / 0.34)));
      const tailProg = Math.max(0, (t - 0.16) / 0.84);
      if (tailProg >= headProg) return;

      const a0 = s.startAngle + (s.endAngle - s.startAngle) * tailProg;
      const a1 = s.startAngle + (s.endAngle - s.startAngle) * headProg;
      const steps = 16;
      const outer = [];
      const inner = [];
      const maxW = s.width * (1.15 - t * 0.45);

      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const ang = a0 + (a1 - a0) * u;
        const taper = Math.sin(u * Math.PI);
        const w = maxW * Math.pow(taper, 0.72);
        const rOut = s.radius + w * 0.62;
        const rIn = Math.max(4, s.radius - w * 0.48);
        outer.push({ x: s.cx + Math.cos(ang) * rOut, y: s.cy + Math.sin(ang) * rOut * 0.72 });
        inner.push({ x: s.cx + Math.cos(ang) * rIn, y: s.cy + Math.sin(ang) * rIn * 0.72 });
      }

      const traceCrescent = (ptsOut, ptsIn) => {
        ctx.beginPath();
        ctx.moveTo(ptsOut[0].x, ptsOut[0].y);
        for (let i = 1; i < ptsOut.length; i++) ctx.lineTo(ptsOut[i].x, ptsOut[i].y);
        for (let i = ptsIn.length - 1; i >= 0; i--) ctx.lineTo(ptsIn[i].x, ptsIn[i].y);
        ctx.closePath();
      };

      const alpha = Math.max(0, 1 - Math.max(0, t - 0.35) / 0.65);

      ctx.save();
      // 1. Dark calligraphy ink backing edge
      ctx.globalAlpha = alpha * 0.72;
      ctx.fillStyle = s.inkColor || '#1E1A17';
      traceCrescent(outer, inner);
      ctx.fill();

      // 2. Luminous Xianzhou colored energy blade
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 12;
      traceCrescent(outer, inner);
      ctx.fill();

      // 3. Razor-sharp pure-white spine along the blade centerline
      ctx.shadowBlur = 0;
      ctx.strokeStyle = s.coreColor || '#FFFDF8';
      ctx.lineWidth = Math.max(1.5, maxW * 0.24);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const mx = (outer[i].x + inner[i].x) * 0.5;
        const my = (outer[i].y + inner[i].y) * 0.5;
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.stroke();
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
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.setLineDash([]);
      const head = 7 + width;
      const ang = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - head * Math.cos(ang - 0.45), ey - head * Math.sin(ang - 0.45));
      ctx.lineTo(ex - head * Math.cos(ang + 0.45), ey - head * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawParabolicArrow(ctx, x1, y1, x2, y2, color, width) {
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5 - 28;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();

      const ang = Math.atan2(y2 - my, x2 - mx);
      const head = 10;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
      ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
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
