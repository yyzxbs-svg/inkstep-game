// 《寸步 · 墨阵》(INKSTEP) — Core constants, Star Rail Path Synergies, Auto-Chess Allies, Puzzles & Modes
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') {
    root.InkstepConstants = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const BOARD_SIZE = 6;
  const CAMPAIGN_FLOORS = 7;

  const TILE = Object.freeze({
    FLOOR: 0,
    PILLAR: 1,
    ABYSS: 2,
  });

  const DIRS = Object.freeze([
    { dx: 0, dy: -1, key: 'N', label: '北' },
    { dx: 1, dy: 0, key: 'E', label: '东' },
    { dx: 0, dy: 1, key: 'S', label: '南' },
    { dx: -1, dy: 0, key: 'W', label: '西' },
  ]);

  const DIAG_DIRS = Object.freeze([
    { dx: 1, dy: -1 },
    { dx: 1, dy: 1 },
    { dx: -1, dy: 1 },
    { dx: -1, dy: -1 },
  ]);

  const MODES = Object.freeze({
    campaign: {
      id: 'campaign',
      name: '模拟演武',
      en: 'SIMULATED SANCTUARY',
      tag: '主线 7 阵 + 羁绊',
      desc: '闯过七重生态墨阵迎战墨王，集齐命途赐福激活 2 件套羁绊，并用墨玉刷新与淬炼。',
    },
    autochess: {
      id: 'autochess',
      name: '弈子协战',
      en: 'SYNERGY CHESS',
      tag: '自走棋助战',
      desc: '开局携「青瓷剑侍」并肩作战，阵间可用墨玉招募更多自动弈子，配合主角打地形连击。',
    },
    puzzle: {
      id: 'puzzle',
      name: '残局破阵',
      en: 'TACTICAL PUZZLES',
      tag: '5 关限步解谜',
      desc: '精选 1–2 回合极限清场残局，考验撞击连锁、诱敌误伤、火傀爆破与越渊疾闪。',
    },
    daily: {
      id: 'daily',
      name: '每日秘境',
      en: 'DAILY ENDLESS',
      tag: '固定种子无尽',
      desc: '每日固定棋局种子直入高强度无尽演武，冲击当日极限阵次与最高得分。',
    },
  });

  // Simulated Universe / Auto-Chess Path Synergies (2-piece resonance!)
  const PATHS = Object.freeze({
    destruction: {
      id: 'destruction',
      name: '破军命途',
      short: '破军',
      glyph: '破',
      color: '#EE523F',
      art: 'assets/ui/card_destruction.jpg',
      threshold: 2,
      bonusDesc: '【2 件共鸣】每次撞墙或相撞引发 1 格震波，对周围敌兵追加 1 点伤害',
    },
    hunt: {
      id: 'hunt',
      name: '迅影命途',
      short: '迅影',
      glyph: '迅',
      color: '#47C9A6',
      art: 'assets/ui/card_hunt.jpg',
      threshold: 2,
      bonusDesc: '【2 件共鸣】每次「疾闪」穿刺或斩杀额外 +1 层剑意，并立刻获得 1 点护盾',
    },
    preservation: {
      id: 'preservation',
      name: '玄壁命途',
      short: '玄壁',
      glyph: '壁',
      color: '#E5B856',
      art: 'assets/ui/card_preservation.jpg',
      threshold: 2,
      bonusDesc: '【2 件共鸣】每回合若上回合无伤则自动获得 1 点护盾；格挡攻击额外 +1 剑意',
    },
  });

  const ENEMY_TYPES = Object.freeze({
    striker: {
      id: 'striker',
      name: '步卒',
      glyph: '卒',
      maxHp: 2,
      damage: 1,
      push: 0,
      heavy: false,
      score: 40,
      gold: 8,
      accent: '#3B3632',
      summary: '远距可疾步 2 格追进，贴身后锁定挥砍（1 伤），挥空后立即追步',
    },
    archer: {
      id: 'archer',
      name: '弩手',
      glyph: '弩',
      maxHp: 1,
      damage: 1,
      push: 0,
      heavy: false,
      score: 50,
      gold: 10,
      accent: '#2B4C59',
      summary: '同列/同行无遮挡时锁定直线穿射（1 伤，可误伤友军）',
    },
    brute: {
      id: 'brute',
      name: '铁卫',
      glyph: '卫',
      maxHp: 3,
      damage: 2,
      push: 1,
      heavy: false,
      score: 70,
      gold: 14,
      accent: '#6E3B2B',
      summary: '贴身后锁定重劈（2 伤并击退 1 格），重劈后需喘息 1 回合',
    },
    cinder: {
      id: 'cinder',
      name: '火傀',
      glyph: '爆',
      maxHp: 2,
      damage: 1,
      push: 1,
      heavy: false,
      score: 65,
      gold: 12,
      accent: '#B83A28',
      summary: '贴身后蓄势十字引爆（四周 1 伤并击退 1 格，自身毁灭）',
    },
    boss: {
      id: 'boss',
      name: '墨王',
      glyph: '王',
      maxHp: 5,
      damage: 2,
      push: 1,
      heavy: true,
      score: 250,
      gold: 40,
      accent: '#8F641D',
      summary: '直线 3 格墨浪斩或斜向十字斩（2 伤击退）；免疫坠渊（改为撞击 2 伤）',
    },
  });

  // Autonomous Auto-Chess Ally Pieces ("弈子")
  const ALLY_TYPES = Object.freeze({
    ally_blade: {
      id: 'ally_blade',
      name: '青瓷剑侍',
      glyph: '侍',
      sprite: 'striker',
      maxHp: 3,
      damage: 1,
      push: 1,
      cost: 35,
      desc: '自动逼近最近敌兵并挥斩击退 1 格（可触发撞柱、坠渊与移位误伤）',
    },
    ally_archer: {
      id: 'ally_archer',
      name: '机关灵弩',
      glyph: '机',
      sprite: 'archer',
      maxHp: 2,
      damage: 1,
      push: 0,
      cost: 40,
      desc: '自动寻找清晰射界，每回合直线点射最近敌兵造成 1 点伤害',
    },
  });

  // Simulated Universe Style Blessings / Seals with Path & Rarity!
  const RELICS = Object.freeze([
    {
      id: 'heavy_palm',
      name: '重掌印',
      glyph: '重',
      path: 'destruction',
      rarity: 3,
      tag: '破军 · 击退',
      desc: '挥斩与「震掌」的击退距离 +1 格（变为 2 格）',
    },
    {
      id: 'shatter',
      name: '破甲印',
      glyph: '破',
      path: 'destruction',
      rarity: 3,
      tag: '破军 · 撞击',
      desc: '撞墙、撞石灯与敌敌相撞的额外伤害由 +1 提升至 +2',
    },
    {
      id: 'domino',
      name: '连环印',
      glyph: '连',
      path: 'destruction',
      rarity: 2,
      tag: '破军 · 连锁',
      desc: '将敌人撞向另一名敌人时，后者也会被顺势击退 1 格',
    },
    {
      id: 'tailwind',
      name: '顺风印',
      glyph: '风',
      path: 'hunt',
      rarity: 3,
      tag: '迅影 · 冷却',
      desc: '每击杀 1 名敌人（含坠渊与误伤），所有技能冷却 -1',
    },
    {
      id: 'shadow_step',
      name: '影步印',
      glyph: '影',
      path: 'hunt',
      rarity: 2,
      tag: '迅影 · 疾闪',
      desc: '「疾闪」冷却上限 -1，且对路径上首个敌人伤害 +1',
    },
    {
      id: 'first_strike',
      name: '先手印',
      glyph: '先',
      path: 'hunt',
      rarity: 2,
      tag: '迅影 · 开局',
      desc: '每阵开局自带 1 点护盾、1 层剑意，且所有技能冷却清零',
    },
    {
      id: 'jade_guard',
      name: '铁壁印',
      glyph: '壁',
      path: 'preservation',
      rarity: 2,
      tag: '玄壁 · 反震',
      desc: '「静守」获得 2 点护盾，且反震相邻近战攻击者 1 点伤害',
    },
    {
      id: 'crimson_edge',
      name: '饮血印',
      glyph: '血',
      path: 'preservation',
      rarity: 3,
      tag: '玄壁 · 续航',
      desc: '立刻恢复 1 血（上限 +1），此后每清一阵恢复 1 点生命',
    },
  ]);

  const FLOOR_PRESETS = Object.freeze([
    {
      floor: 1,
      title: '初入墨阵',
      subtitle: '借势推撞，坠渊必杀',
      pillars: 1,
      abyss: 2,
      enemies: ['striker', 'striker'],
    },
    {
      floor: 2,
      title: '穿杨之矢',
      subtitle: '移形换位，诱敌自伤',
      pillars: 2,
      abyss: 2,
      enemies: ['striker', 'striker', 'archer'],
    },
    {
      floor: 3,
      title: '重锤破军',
      subtitle: '巧借铁卫重劈之力',
      pillars: 2,
      abyss: 2,
      enemies: ['brute', 'striker', 'striker'],
    },
    {
      floor: 4,
      title: '流火连营',
      subtitle: '推火傀入敌阵，一触即发',
      pillars: 1,
      abyss: 2,
      enemies: ['cinder', 'archer', 'striker', 'striker'],
    },
    {
      floor: 5,
      title: '四面合围',
      subtitle: '步步为营，借力清场',
      pillars: 2,
      abyss: 3,
      enemies: ['brute', 'cinder', 'archer', 'archer'],
    },
    {
      floor: 6,
      title: '墨渊绝境',
      subtitle: '窄路相逢，寸步不让',
      pillars: 2,
      abyss: 3,
      enemies: ['brute', 'brute', 'cinder', 'archer', 'striker'],
    },
    {
      floor: 7,
      title: '墨王终局',
      subtitle: '阵心对弈，定鼎乾坤',
      pillars: 2,
      abyss: 2,
      enemies: ['boss', 'archer', 'striker', 'striker'],
      isBossFloor: true,
    },
  ]);

  // 5 Curated 1-2 Turn Lethal Tactical Puzzles ("残局破阵")
  const PUZZLES = Object.freeze([
    {
      id: 'pz_1',
      title: '一掌双渊',
      subtitle: '1 回合内清空全部敌兵',
      hint: '四周皆有敌兵且背后紧邻墨渊，试着直接发动「震掌」！',
      parTurns: 1,
      floorVisual: 1,
      player: { x: 2, y: 2, hp: 3, maxHp: 3, momentum: 0, cooldowns: { dash: 0, pulse: 0 } },
      relics: [],
      pillars: [[4, 2]],
      abyss: [[2, 0], [0, 2]],
      enemies: [
        { type: 'brute', x: 2, y: 1, hp: 3, intent: { type: 'wait' } },
        { type: 'brute', x: 1, y: 2, hp: 3, intent: { type: 'wait' } },
        { type: 'striker', x: 3, y: 2, hp: 1, intent: { type: 'wait' } },
      ],
    },
    {
      id: 'pz_2',
      title: '借矢诛敌',
      subtitle: '1 回合内借矢射杀铁卫并送弩手入爆阵',
      hint: '弩手已朝东锁定射界！朝南挥斩将弩手推至火傀北侧：它先射杀残血铁卫，再被火傀自爆带走！',
      parTurns: 1,
      floorVisual: 2,
      player: { x: 1, y: 1, hp: 3, maxHp: 3, momentum: 0, cooldowns: { dash: 2, pulse: 2 } },
      relics: [],
      pillars: [[0, 3]],
      abyss: [],
      enemies: [
        { type: 'archer', x: 1, y: 2, hp: 2, maxHp: 2, intent: { type: 'attack', pattern: 'ray', dx: 1, dy: 0, damage: 1 } },
        { type: 'brute', x: 4, y: 3, hp: 1, maxHp: 3, intent: { type: 'wait' } },
        { type: 'cinder', x: 1, y: 4, hp: 2, maxHp: 2, intent: { type: 'attack', pattern: 'detonate', dx: 0, dy: 0, damage: 1, push: 1 } },
      ],
    },
    {
      id: 'pz_3',
      title: '连环落渊',
      subtitle: '1 回合内借助连环印连锁全歼',
      hint: '你持有「连环印」与「破势斩」剑意，朝东一记重斩即可触发连锁推落墨渊！',
      parTurns: 1,
      floorVisual: 4,
      player: { x: 1, y: 2, hp: 3, maxHp: 3, momentum: 3, cooldowns: { dash: 2, pulse: 2 } },
      relics: ['domino'],
      pillars: [],
      abyss: [[5, 2]],
      enemies: [
        { type: 'brute', x: 2, y: 2, hp: 3, intent: { type: 'wait' } },
        { type: 'brute', x: 4, y: 2, hp: 3, intent: { type: 'wait' } },
      ],
    },
    {
      id: 'pz_4',
      title: '流火殉阵',
      subtitle: '1 回合内引爆火傀清场',
      hint: '火傀已蓄势十字自爆！将它击退推入两只敌兵中间，顺势远离爆炸范围。',
      parTurns: 1,
      floorVisual: 5,
      player: { x: 1, y: 3, hp: 2, maxHp: 3, momentum: 0, cooldowns: { dash: 2, pulse: 2 } },
      relics: [],
      pillars: [],
      abyss: [[4, 3]],
      enemies: [
        { type: 'cinder', x: 2, y: 3, hp: 2, intent: { type: 'attack', pattern: 'detonate', dx: 0, dy: 0, damage: 1, push: 1 } },
        { type: 'archer', x: 3, y: 2, hp: 1, intent: { type: 'wait' } },
        { type: 'striker', x: 3, y: 4, hp: 1, intent: { type: 'wait' } },
      ],
    },
    {
      id: 'pz_5',
      title: '一闪绝尘',
      subtitle: '1 回合内飞越断渊斩杀隔岸双敌',
      hint: '「疾闪」可以飞越墨渊断崖！持有「影步印」时首个目标受 2 伤，长拖直穿至东岸即可全歼。',
      parTurns: 1,
      floorVisual: 6,
      player: { x: 0, y: 2, hp: 3, maxHp: 3, momentum: 0, cooldowns: { dash: 0, pulse: 2 } },
      relics: ['shadow_step'],
      pillars: [],
      abyss: [[2, 1], [2, 2], [2, 3]],
      enemies: [
        { type: 'striker', x: 1, y: 2, hp: 2, intent: { type: 'attack', pattern: 'melee', dx: -1, dy: 0, damage: 1 } },
        { type: 'archer', x: 3, y: 2, hp: 1, intent: { type: 'attack', pattern: 'ray', dx: -1, dy: 0, damage: 1 } },
      ],
    },
  ]);

  const SKILLS = Object.freeze({
    dash: {
      id: 'dash',
      name: '疾闪',
      hotkey: 'Q',
      baseCooldown: 3,
      minRange: 2,
      maxRange: 4,
      desc: '沿直线穿过最多 4 格至空地，对路径上全部敌人造成 1 点伤害',
    },
    pulse: {
      id: 'pulse',
      name: '震掌',
      hotkey: 'E',
      baseCooldown: 3,
      desc: '震退四周全部相邻敌人，触发连锁撞击或坠渊',
    },
    guard: {
      id: 'guard',
      name: '静守',
      hotkey: 'Space',
      baseCooldown: 0,
      desc: '原地守势，本回合获得护盾抵挡敌方攻击',
    },
  });

  const PALETTE = Object.freeze({
    paperBg: '#F3ECE1',
    paperCard: '#FAF6EE',
    boardFrame: '#231F1C',
    tileLight: '#EFE7D8',
    tileAlt: '#E6DCC9',
    tileBorder: '#D2C5AE',
    inkDeep: '#1C1917',
    inkMuted: '#5C554C',
    vermilion: '#C73828',
    vermilionBright: '#E04635',
    jade: '#2D6A5B',
    jadeBright: '#398A76',
    gold: '#B58428',
    goldBright: '#D4A13E',
    abyss: '#161417',
    pillarTop: '#564E45',
    pillarSide: '#332D28',
  });

  return {
    BOARD_SIZE,
    CAMPAIGN_FLOORS,
    TILE,
    DIRS,
    DIAG_DIRS,
    MODES,
    PATHS,
    ENEMY_TYPES,
    ALLY_TYPES,
    RELICS,
    FLOOR_PRESETS,
    PUZZLES,
    SKILLS,
    PALETTE,
  };
});
