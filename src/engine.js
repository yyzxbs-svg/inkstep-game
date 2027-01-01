// 《寸步 · 墨阵》(INKSTEP) — Pure deterministic tactical game engine
(function (root, factory) {
  const constants =
    typeof module !== 'undefined' && module.exports
      ? require('./constants.js')
      : root.InkstepConstants;
  const api = factory(constants);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined') {
    root.InkstepEngine = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C) {
  const {
    BOARD_SIZE,
    CAMPAIGN_FLOORS,
    JOURNEY_STEPS,
    TILE,
    DIRS,
    DIAG_DIRS,
    HEROES,
    BOARD_AFFIXES,
    ROGUELIKE_EVENTS,
    PATHS,
    STANCES,
    ENEMY_TYPES,
    ALLY_TYPES,
    RELICS,
    FLOOR_PRESETS,
    PUZZLES,
    SKILLS,
  } = C;

  function createStats() {
    return {
      turns: 0,
      kills: 0,
      abyssKills: 0,
      slamKills: 0,
      friendlyFireKills: 0,
      damageBlocked: 0,
      floorsCleared: 0,
      extraTurns: 0,
      jarKills: 0,
      flankBreaks: 0,
      starsClaimed: 0,
      multiKills: 0,
      chainBlasts: 0,
    };
  }

  const RANK_TIERS = Object.freeze([
    [0, '初窥门径'], [25, '棋坛新锐'], [65, '妙手国手'], [115, '墨阵宗师'], [200, '天元棋圣'],
  ].map(Object.freeze));

  // 局内棋力由破阵进度与实战高光共同决定，不因拖回合、重复悔棋或持有墨玉加分。
  function getRank(state) {
    const s = { ...createStats(), ...state.stats };
    const points =
      s.floorsCleared * 10 + s.kills * 2 +
      (s.abyssKills + s.slamKills + s.starsClaimed) * 2 +
      (s.jarKills + s.flankBreaks + s.multiKills) * 3 +
      (s.extraTurns + s.friendlyFireKills + s.chainBlasts) * 5;
    const tiers = RANK_TIERS;
    let index = 0;
    while (index + 1 < tiers.length && points >= tiers[index + 1][0]) index++;
    const [nextAt, nextName] = tiers[index + 1] || [null, null];
    return { name: tiers[index][1], points, nextName, nextAt };
  }

  function getHeroSpec(state) {
    const id = (state && (state.heroId || (state.player && state.player.heroId))) || 'ink_blade';
    return (HEROES && HEROES[id]) || HEROES.ink_blade;
  }

  // Deterministic PRNG (Mulberry32)
  function createRng(seed) {
    let a = (seed >>> 0) || 1;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function inBounds(x, y) {
    return x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;
  }

  function manhattan(ax, ay, bx, by) {
    return Math.abs(ax - bx) + Math.abs(ay - by);
  }

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function hasRelic(state, relicId) {
    return state.relics.includes(relicId);
  }

  function getActiveSynergies(state) {
    const counts = { destruction: 0, hunt: 0, preservation: 0 };
    for (const id of state.relics || []) {
      const r = RELICS.find((x) => x.id === id);
      if (r && counts[r.path] !== undefined) counts[r.path] += 1;
    }
    return {
      counts,
      destruction: counts.destruction >= (PATHS.destruction ? PATHS.destruction.threshold : 2),
      hunt: counts.hunt >= (PATHS.hunt ? PATHS.hunt.threshold : 2),
      preservation: counts.preservation >= (PATHS.preservation ? PATHS.preservation.threshold : 2),
    };
  }

  function getSlamDamage(state) {
    return hasRelic(state, 'shatter') ? 2 : 1;
  }

  function getPushDistance(state) {
    const base = hasRelic(state, 'heavy_palm') ? 2 : 1;
    const iceBonus = state && state.affix === 'ice_slide' ? 1 : 0;
    return base + iceBonus;
  }

  function getDashMaxCooldown(state) {
    const hero = getHeroSpec(state);
    const base = hero && hero.skill1 ? hero.skill1.baseCooldown : SKILLS.dash.baseCooldown;
    return Math.max(1, base - (hasRelic(state, 'shadow_step') ? 1 : 0));
  }

  function getPulseMaxCooldown(state) {
    const hero = getHeroSpec(state);
    return hero && hero.skill2 ? hero.skill2.baseCooldown : SKILLS.pulse.baseCooldown;
  }

  function getLivingEnemies(state) {
    return state.enemies.filter((e) => e.hp > 0);
  }

  function getLivingAllies(state) {
    return (state.allies || []).filter((a) => a.hp > 0);
  }

  function getUnitAt(state, x, y) {
    if (state.player.hp > 0 && state.player.x === x && state.player.y === y) {
      return state.player;
    }
    const ally = (state.allies || []).find((a) => a.hp > 0 && a.x === x && a.y === y);
    if (ally) return ally;
    return state.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y) || null;
  }

  function getEnemyById(state, id) {
    return state.enemies.find((e) => e.id === id) || null;
  }

  function isWalkableFloor(board, x, y) {
    if (!inBounds(x, y)) return false;
    const t = board[y][x];
    return t === TILE.FLOOR || t === TILE.THUNDER || t === TILE.STAR || t === TILE.INKWELL;
  }

  function getCardinalDir(ax, ay, bx, by) {
    const rx = bx - ax;
    const ry = by - ay;
    if (rx === 0 && ry === 0) return { dx: 0, dy: 1 };
    if (Math.abs(rx) >= Math.abs(ry)) return { dx: Math.sign(rx), dy: 0 };
    return { dx: 0, dy: Math.sign(ry) };
  }

  // Verify all walkable FLOOR/THUNDER/STAR tiles are connected via orthogonal steps
  function areAllFloorsConnected(board) {
    let start = null;
    let totalFloor = 0;
    for (let y = 0; y < BOARD_SIZE; y++) {
      for (let x = 0; x < BOARD_SIZE; x++) {
        if (isWalkableFloor(board, x, y)) {
          totalFloor++;
          if (!start) start = { x, y };
        }
      }
    }
    if (!start) return false;
    const visited = new Set([`${start.x},${start.y}`]);
    const queue = [start];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const d of DIRS) {
        const nx = cur.x + d.dx;
        const ny = cur.y + d.dy;
        const key = `${nx},${ny}`;
        if (isWalkableFloor(board, nx, ny) && !visited.has(key)) {
          visited.add(key);
          queue.push({ x: nx, y: ny });
        }
      }
    }
    return visited.size === totalFloor;
  }

  // Check clear line of sight (no PILLAR strictly between a and b)
  function hasClearLine(board, ax, ay, bx, by) {
    if (ax !== bx && ay !== by) return false;
    const dx = Math.sign(bx - ax);
    const dy = Math.sign(by - ay);
    let cx = ax + dx;
    let cy = ay + dy;
    while (cx !== bx || cy !== by) {
      if (!inBounds(cx, cy) || board[cy][cx] === TILE.PILLAR) return false;
      cx += dx;
      cy += dy;
    }
    return true;
  }

  // Check if another unit blocks line of sight strictly between a and b
  function isLineClearOfUnits(state, ax, ay, bx, by) {
    if (ax !== bx && ay !== by) return false;
    const dx = Math.sign(bx - ax);
    const dy = Math.sign(by - ay);
    let cx = ax + dx;
    let cy = ay + dy;
    while (cx !== bx || cy !== by) {
      if (getUnitAt(state, cx, cy)) return false;
      cx += dx;
      cy += dy;
    }
    return true;
  }

  // Compute the current tiles an enemy's locked attack will strike (dynamically follows enemy position!)
  function getAttackImpact(state, enemy) {
    if (!enemy || enemy.hp <= 0 || !enemy.intent || enemy.intent.type !== 'attack') {
      return { tiles: [], hitUnitIds: [] };
    }
    const { pattern, dx, dy } = enemy.intent;
    const tiles = [];
    const hitUnitIds = [];

    if (pattern === 'melee' || pattern === 'cleave') {
      const tx = enemy.x + dx;
      const ty = enemy.y + dy;
      if (inBounds(tx, ty) && state.board[ty][tx] !== TILE.PILLAR) {
        tiles.push({ x: tx, y: ty, pushDx: pattern === 'cleave' ? dx : 0, pushDy: pattern === 'cleave' ? dy : 0 });
        const u = getUnitAt(state, tx, ty);
        if (u && u.id !== enemy.id) hitUnitIds.push(u.id);
      }
    } else if (pattern === 'ray') {
      let cx = enemy.x + dx;
      let cy = enemy.y + dy;
      while (inBounds(cx, cy) && state.board[cy][cx] !== TILE.PILLAR) {
        tiles.push({ x: cx, y: cy, pushDx: 0, pushDy: 0 });
        const u = getUnitAt(state, cx, cy);
        if (u && u.id !== enemy.id) {
          hitUnitIds.push(u.id);
          break; // Arrow stops at the first unit it hits
        }
        cx += dx;
        cy += dy;
      }
    } else if (pattern === 'detonate') {
      for (const d of DIRS) {
        const tx = enemy.x + d.dx;
        const ty = enemy.y + d.dy;
        if (inBounds(tx, ty) && state.board[ty][tx] !== TILE.PILLAR) {
          tiles.push({ x: tx, y: ty, pushDx: d.dx, pushDy: d.dy });
          const u = getUnitAt(state, tx, ty);
          if (u && u.id !== enemy.id) hitUnitIds.push(u.id);
        }
      }
    } else if (pattern === 'boss_surge') {
      let cx = enemy.x + dx;
      let cy = enemy.y + dy;
      for (let step = 0; step < 3; step++) {
        if (!inBounds(cx, cy) || state.board[cy][cx] === TILE.PILLAR) break;
        tiles.push({ x: cx, y: cy, pushDx: dx, pushDy: dy });
        const u = getUnitAt(state, cx, cy);
        if (u && u.id !== enemy.id) hitUnitIds.push(u.id);
        cx += dx;
        cy += dy;
      }
    } else if (pattern === 'boss_diag') {
      for (const d of DIAG_DIRS) {
        const tx = enemy.x + d.dx;
        const ty = enemy.y + d.dy;
        if (inBounds(tx, ty) && state.board[ty][tx] !== TILE.PILLAR) {
          // Push orthogonally outward along dominant axis toward edge
          tiles.push({ x: tx, y: ty, pushDx: d.dx, pushDy: 0 });
          const u = getUnitAt(state, tx, ty);
          if (u && u.id !== enemy.id) hitUnitIds.push(u.id);
        }
      }
    }

    return { tiles, hitUnitIds };
  }

  // Shortest-path first step from (sx, sy) toward target (tx, ty)
  function findBfsNextStep(state, enemy, targetCheckFn, preferDistFn) {
    const startKey = `${enemy.x},${enemy.y}`;
    const queue = [{ x: enemy.x, y: enemy.y, firstStep: null, dist: 0 }];
    const visited = new Set([startKey]);
    let bestCandidate = null;

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.dist > 0 && targetCheckFn(cur.x, cur.y)) {
        return cur.firstStep;
      }
      // Track best fallback tile (closest to player)
      if (cur.dist === 1) {
        const score = preferDistFn(cur.x, cur.y);
        if (!bestCandidate || score < bestCandidate.score) {
          bestCandidate = { x: cur.x, y: cur.y, score };
        }
      }

      for (const d of DIRS) {
        const nx = cur.x + d.dx;
        const ny = cur.y + d.dy;
        const key = `${nx},${ny}`;
        if (!isWalkableFloor(state.board, nx, ny) || visited.has(key)) continue;
        const occ = getUnitAt(state, nx, ny);
        // Allow considering player tile as goal adjacency, but never walk onto any occupied tile
        if (occ && occ.id !== enemy.id) continue;
        visited.add(key);
        queue.push({
          x: nx,
          y: ny,
          firstStep: cur.firstStep || { x: nx, y: ny },
          dist: cur.dist + 1,
        });
      }
    }

    return bestCandidate ? { x: bestCandidate.x, y: bestCandidate.y } : null;
  }

  // Always compute an actual movement step for an enemy (transparent chess rules + dynamic counterplay!)
  function computeEnemyMoveStep(state, enemy) {
    const p = state.player;
    if (enemy.type === 'archer') {
      const curDist = manhattan(enemy.x, enemy.y, p.x, p.y);
      // Chess rule: Archer retreats 1 tile if player closes into melee range!
      if (curDist === 1) {
        let bestRetreat = null;
        for (const d of DIRS) {
          const nx = enemy.x + d.dx;
          const ny = enemy.y + d.dy;
          if (!isWalkableFloor(state.board, nx, ny) || getUnitAt(state, nx, ny)) continue;
          const nd = manhattan(nx, ny, p.x, p.y);
          const aligned = (nx === p.x || ny === p.y) && hasClearLine(state.board, nx, ny, p.x, p.y) ? 2 : 0;
          const score = nd * 3 + aligned;
          if (!bestRetreat || score > bestRetreat.score) {
            bestRetreat = { x: nx, y: ny, score, retreating: true };
          }
        }
        if (bestRetreat) return bestRetreat;
      }

      const step = findBfsNextStep(
        state,
        enemy,
        (x, y) =>
          (x === p.x || y === p.y) &&
          manhattan(x, y, p.x, p.y) >= 2 &&
          hasClearLine(state.board, x, y, p.x, p.y),
        (x, y) => {
          const d = manhattan(x, y, p.x, p.y);
          const aligned = x === p.x || y === p.y ? 0 : 2;
          return aligned + Math.abs(d - 3);
        }
      );
      return step;
    }

    // Chess rule: Striker on same straight line prefers charging straight down that line
    if (enemy.type === 'striker' && (enemy.x === p.x || enemy.y === p.y)) {
      const dx = Math.sign(p.x - enemy.x);
      const dy = Math.sign(p.y - enemy.y);
      const nx = enemy.x + dx;
      const ny = enemy.y + dy;
      if (isWalkableFloor(state.board, nx, ny) && !getUnitAt(state, nx, ny)) {
        return { x: nx, y: ny, straightCharge: true };
      }
    }

    return findBfsNextStep(
      state,
      enemy,
      (x, y) => manhattan(x, y, p.x, p.y) === 1,
      (x, y) => manhattan(x, y, p.x, p.y)
    );
  }

  function previewEnemyMovePath(state, enemy, firstStep, maxSteps) {
    if (!firstStep) return [];
    const path = [{ x: firstStep.x, y: firstStep.y }];
    if (maxSteps <= 1) return path;
    const p = state.player;
    if (manhattan(firstStep.x, firstStep.y, p.x, p.y) <= 1) return path;
    // Reuse the actual second step, including turns around a jar, a pillar or another unit.
    const moved = { ...enemy, x: firstStep.x, y: firstStep.y };
    const enemies = state.enemies.map((e) => e.id === enemy.id ? moved : e);
    const secondStep = computeEnemyMoveStep({ ...state, enemies }, moved);
    if (secondStep) path.push({ x: secondStep.x, y: secondStep.y });
    return path;
  }

  function computeSingleEnemyIntent(state, enemy) {
    const p = state.player;
    const dist = manhattan(enemy.x, enemy.y, p.x, p.y);
    const dx = Math.sign(p.x - enemy.x);
    const dy = Math.sign(p.y - enemy.y);
    const colNames = ['一', '二', '三', '四', '五', '六'];
    const rowNames = ['甲', '乙', '丙', '丁', '戊', '己'];

    if (enemy.type === 'striker') {
      if (dist === 1) {
        return {
          type: 'attack',
          pattern: 'melee',
          dx,
          dy,
          damage: ENEMY_TYPES.striker.damage,
          reason: '贴身挥砍（推退可打断）',
        };
      }
    } else if (enemy.type === 'brute') {
      if (dist === 1) {
        return {
          type: 'attack',
          pattern: 'cleave',
          dx,
          dy,
          damage: ENEMY_TYPES.brute.damage,
          push: 1,
          reason: '重劈击退（绕侧背可破盾）',
        };
      }
    } else if (enemy.type === 'cinder') {
      if (dist === 1) {
        return {
          type: 'attack',
          pattern: 'detonate',
          dx: 0,
          dy: 0,
          damage: ENEMY_TYPES.cinder.damage,
          push: 1,
          reason: '十字自爆（推入敌群或击杀连爆！）',
        };
      }
    } else if (enemy.type === 'archer') {
      if (
        (enemy.x === p.x || enemy.y === p.y) &&
        dist >= 2 &&
        hasClearLine(state.board, enemy.x, enemy.y, p.x, p.y) &&
        isLineClearOfUnits(state, enemy.x, enemy.y, p.x, p.y)
      ) {
        return {
          type: 'attack',
          pattern: 'ray',
          dx,
          dy,
          damage: ENEMY_TYPES.archer.damage,
          reason: '直线穿射（会误伤前排友军！）',
        };
      }
      const step = computeEnemyMoveStep(state, enemy);
      if (step) {
        const reason = step.retreating
          ? '贴脸受迫 · 后撤 1 格拉距'
          : step.y === p.y
          ? `寻线瞄准第${rowNames[p.y]}行`
          : step.x === p.x
          ? `寻线瞄准第${colNames[p.x]}列`
          : '移位寻找直线射界';
        return { type: 'move', toX: step.x, toY: step.y, steps: 1, path: [{ x: step.x, y: step.y }], reason };
      }
      if (
        (enemy.x === p.x || enemy.y === p.y) &&
        hasClearLine(state.board, enemy.x, enemy.y, p.x, p.y) &&
        isLineClearOfUnits(state, enemy.x, enemy.y, p.x, p.y)
      ) {
        return {
          type: 'attack',
          pattern: 'ray',
          dx,
          dy,
          damage: ENEMY_TYPES.archer.damage,
          reason: '无路可退 · 近距放箭',
        };
      }
      return { type: 'wait', reason: '射界受阻 · 原地待机' };
    } else if (enemy.type === 'boss') {
      const stance = (state.turn || 1) % 2 === 1 ? 'rook' : 'bishop';
      const nextStance = stance === 'rook' ? 'bishop' : 'rook';
      const canSurge =
        (enemy.x === p.x || enemy.y === p.y) &&
        dist <= 3 &&
        hasClearLine(state.board, enemy.x, enemy.y, p.x, p.y);
      const canDiag = Math.abs(enemy.x - p.x) === 1 && Math.abs(enemy.y - p.y) === 1;

      if (stance === 'rook' && canSurge) {
        return {
          type: 'attack',
          pattern: 'boss_surge',
          dx,
          dy,
          damage: ENEMY_TYPES.boss.damage,
          push: 1,
          stance,
          nextStance,
          reason: '车势 · 直线3格墨浪（下回转象势）',
        };
      }
      if (stance === 'bishop' && canDiag) {
        return {
          type: 'attack',
          pattern: 'boss_diag',
          dx: 0,
          dy: 0,
          damage: ENEMY_TYPES.boss.damage,
          push: 1,
          stance,
          nextStance,
          reason: '象势 · 四隅斜斩（下回转车势）',
        };
      }
      if (canSurge) {
        return {
          type: 'attack',
          pattern: 'boss_surge',
          dx,
          dy,
          damage: ENEMY_TYPES.boss.damage,
          push: 1,
          stance,
          nextStance,
          reason: '车势 · 直线3格墨浪',
        };
      }
      if (canDiag) {
        return {
          type: 'attack',
          pattern: 'boss_diag',
          dx: 0,
          dy: 0,
          damage: ENEMY_TYPES.boss.damage,
          push: 1,
          stance,
          nextStance,
          reason: '象势 · 四隅斜斩',
        };
      }
      const step = computeEnemyMoveStep(state, enemy);
      return step
        ? {
            type: 'move',
            toX: step.x,
            toY: step.y,
            steps: 1,
            path: [{ x: step.x, y: step.y }],
            stance,
            nextStance,
            reason: stance === 'rook' ? '车势寻直道 · 逼近 1 格' : '象势寻斜角 · 逼近 1 格',
          }
        : { type: 'wait', stance, nextStance, reason: '蓄势观阵' };
    }

    const step = computeEnemyMoveStep(state, enemy);
    const alignedStraight = enemy.x === p.x || enemy.y === p.y;
    const rushSteps = enemy.type === 'striker' && (dist >= 3 || (alignedStraight && dist >= 2)) ? 2 : 1;
    const path = previewEnemyMovePath(state, enemy, step, rushSteps);
    const finalStep = path.length > 0 ? path[path.length - 1] : step;

    let reason = '逼近 1 格';
    if (enemy.type === 'striker') {
      reason = path.length >= 2 ? '疾冲 2 格（停后露背破绽）' : '步步紧逼 1 格';
    } else if (enemy.type === 'brute') {
      reason = '举盾推进（绕侧背可破甲）';
    } else if (enemy.type === 'cinder') {
      reason = '贴身寻爆（击杀可提前连爆！）';
    }

    return finalStep
      ? { type: 'move', toX: finalStep.x, toY: finalStep.y, steps: path.length || rushSteps, path, reason }
      : { type: 'wait', reason: '受阻待机' };
  }

  function refreshEnemyIntents(state) {
    const alive = getLivingEnemies(state);
    const p = state.player;
    alive.forEach((enemy, idx) => {
      enemy.order = idx + 1;
      // Hold the shield between actions. A free turn or side step must not make it swivel.
      if (enemy.type === 'brute' && !enemy.shieldDir) {
        enemy.shieldDir = getCardinalDir(enemy.x, enemy.y, p.x, p.y);
      }
      if (enemy.type === 'boss') {
        enemy.stance = (state.turn || 1) % 2 === 1 ? 'rook' : 'bishop';
      }
      enemy.intent = computeSingleEnemyIntent(state, enemy);
    });
  }

  function getFloorConfig(floor) {
    if (floor <= FLOOR_PRESETS.length) {
      return FLOOR_PRESETS[floor - 1];
    }
    // Endless mode scaling (Floor 8+)
    const extra = floor - FLOOR_PRESETS.length;
    const isBossFloor = floor % 4 === 0;
    const enemies = isBossFloor ? ['boss'] : [];
    const pool = ['striker', 'archer', 'brute', 'cinder'];
    const count = Math.min(6, (isBossFloor ? 3 : 4) + Math.floor(extra / 2));
    for (let i = enemies.length; i < count; i++) {
      enemies.push(pool[(floor * 3 + i * 5) % pool.length]);
    }
    return {
      floor,
      title: isBossFloor ? `无尽墨王 · 第${floor}阵` : `无尽墨阵 · 第${floor}阵`,
      subtitle: '棋局无涯，寸步争先',
      pillars: 2,
      abyss: Math.min(4, 2 + (floor % 2)),
      enemies,
      isBossFloor,
    };
  }

  // Prefer interior tactical tiles, then use the perimeter on crowded maps.
  // Keep exits open and never seal off a walkable pocket with an extra jar.
  function placeTacticalTiles(state, candidates, jars = 0, stars = 0) {
    const { board, player: p } = state;
    const free = candidates.filter(({ x, y }) =>
      board[y][x] === TILE.FLOOR && manhattan(x, y, p.x, p.y) >= 2 &&
      !state.enemies.some((e) => e.x === x && e.y === y)
    );
    const interior = ({ x, y }) => x > 0 && y > 0 && x < BOARD_SIZE - 1 && y < BOARD_SIZE - 1;
    free.sort((a, b) => Number(interior(b)) - Number(interior(a)));
    for (const { x, y } of free) {
      if (!jars) break;
      board[y][x] = TILE.JAR;
      if (areAllFloorsConnected(board)) jars--;
      else board[y][x] = TILE.FLOOR;
    }
    // Keep an alternate route around the well, even on a narrow board.
    if (stars && state.journeyStep >= 4 && !state.isBossFloor && !state.isEliteFloor &&
        state.mode !== 'puzzle' && state.mode !== 'ai_custom') {
      for (const { x, y } of free) {
        if (board[y][x] !== TILE.FLOOR) continue;
        board[y][x] = TILE.PILLAR;
        const optional = areAllFloorsConnected(board);
        board[y][x] = optional ? TILE.INKWELL : TILE.FLOOR;
        if (optional) { stars--; break; }
      }
    }
    for (const { x, y } of free) {
      if (!stars) break;
      if (board[y][x] === TILE.FLOOR) {
        board[y][x] = TILE.STAR;
        stars--;
      }
    }
    return !jars && !stars;
  }

  function setUpFloor(state, candidates, basicTiles = true) {
    const jars = (basicTiles ? (state.floor >= 2 ? 2 : 1) : 0) + Number(hasRelic(state, 'burning_jar'));
    const stars = (basicTiles ? (state.floor >= 3 ? 2 : 1) : 0) + Number(hasRelic(state, 'star_blessing'));
    state.undoLeft += Number(hasRelic(state, 'victory_rush'));
    const tiles = candidates || state.board.flatMap((row, y) => row.map((_, x) => ({ x, y })));
    return placeTacticalTiles(state, tiles, jars, stars);
  }

  function prepareFloor(state, floor, isBoss, isElite, affix) {
    state.floor = floor;
    state.isBossFloor = isBoss;
    state.isEliteFloor = isElite;
    state.objective = isElite ? 'assassinate' : 'clear_all';
    state.affix = affix;
    state.usedExtraTurnThisRound = false;
    state.usedOpeningShift = false;
    state.stanceUsedThisFloor = false;
    state.inkRifts = [];
    state.flourish = 0;
    state.turn = 1;
    state.phase = 'player';
    state.undoLeft = 1;
    state.undoSnapshot = null;
    state.pendingRelics = [];
    state.pendingRoutes = [];
    state.activeEvent = null;
    state.tookDamageLastTurn = false;
    state.rerollCost = 18;
    const p = state.player;
    const first = hasRelic(state, 'first_strike');
    p.shield = Number(first) + (state.nextFloorBonusShield || 0);
    if (getActiveSynergies(state).preservation) p.shield = Math.max(p.shield, 1);
    p.momentum = state.nextFloorStartFullUlt ? 3 : Math.max(Number(first), Math.min(2, p.momentum || 0));
    state.nextFloorStartFullUlt = false;
    state.nextFloorBonusShield = 0;
    for (const skill of ['dash', 'pulse']) p.cooldowns[skill] = first ? 0 : Math.min(p.cooldowns[skill], 1);
  }

  // Generate a balanced, connected, guaranteed-fair floor layout (with optional Board Affix & Elite modifiers!)
  function generateFloorState(baseState, floor, seed, nodeMeta = null) {
    const config = getFloorConfig(floor);
    const rng = createRng(seed + floor * 7919 + (nodeMeta && nodeMeta.salt ? nodeMeta.salt : 0));
    const affixId = (nodeMeta && nodeMeta.affix) || (baseState.mode === 'daily' ? ['ice_slide', 'thunder_eye', 'wind_boost'][seed % 3] : 'none');
    const isElite = Boolean(nodeMeta && nodeMeta.kind === 'elite');
    // A branching encounter follows the map, not the boss schedule of the linear campaign.
    const isActBoss = nodeMeta?.kind ? nodeMeta.kind === 'boss' : Boolean(config.isBossFloor);
    const enemyList = config.enemies.map((type) => !isActBoss && type === 'boss' ? 'brute' : type);
    if (isActBoss && !enemyList.includes('boss')) {
      enemyList[0] = 'boss';
    }
    if (isElite && enemyList.length < 5) {
      enemyList.push(floor >= 4 ? 'cinder' : 'archer');
    }

    for (let attempt = 0; attempt < 80; attempt++) {
      const board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(TILE.FLOOR));

      // Place player near lower-center so the tactical vista opens cleanly upward
      const px = isActBoss ? 2 : 2 + Math.floor(rng() * 2);
      const py = isActBoss ? 4 : 3 + Math.floor(rng() * 2);

      // Candidate tiles for terrain features
      const terrainCandidates = [];
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          if (x === px && y === py) continue;
          if (isActBoss && x === 2 && y === 1) continue; // reserve boss throne
          terrainCandidates.push({ x, y });
        }
      }

      // Shuffle candidates deterministically
      for (let i = terrainCandidates.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [terrainCandidates[i], terrainCandidates[j]] = [terrainCandidates[j], terrainCandidates[i]];
      }

      // Place pillars (prefer interior tiles for interesting wall-slams & cover)
      let pillarsPlaced = 0;
      for (const c of terrainCandidates) {
        if (pillarsPlaced >= config.pillars) break;
        if (c.x >= 1 && c.x <= 4 && c.y >= 1 && c.y <= 4 && manhattan(c.x, c.y, px, py) >= 2) {
          board[c.y][c.x] = TILE.PILLAR;
          if (areAllFloorsConnected(board)) {
            pillarsPlaced++;
          } else {
            board[c.y][c.x] = TILE.FLOOR;
          }
        }
      }

      // Place abyss chasms (great near flanks or tactical pockets, never boxing player in)
      let abyssPlaced = 0;
      for (const c of terrainCandidates) {
        if (abyssPlaced >= config.abyss) break;
        if (board[c.y][c.x] !== TILE.FLOOR) continue;
        if (manhattan(c.x, c.y, px, py) < 2) continue;
        board[c.y][c.x] = TILE.ABYSS;
        if (areAllFloorsConnected(board)) {
          abyssPlaced++;
        } else {
          board[c.y][c.x] = TILE.FLOOR;
        }
      }

      // Ensure player has at least 3 walkable adjacent floor tiles on spawn
      const playerExits = DIRS.filter((d) => isWalkableFloor(board, px + d.dx, py + d.dy)).length;
      if (playerExits < 3) continue;

      // Spawn enemies at fair distance (>= 2 Manhattan; Archers not lined up in instant checkmate)
      const occupied = new Set([`${px},${py}`]);
      const enemies = [];
      let spawnOk = true;

      const floorTiles = [];
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          if (board[y][x] === TILE.FLOOR && !occupied.has(`${x},${y}`)) {
            floorTiles.push({ x, y });
          }
        }
      }
      for (let i = floorTiles.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [floorTiles[i], floorTiles[j]] = [floorTiles[j], floorTiles[i]];
      }

      for (let idx = 0; idx < enemyList.length; idx++) {
        const type = enemyList[idx];
        const spec = ENEMY_TYPES[type];
        let spot = null;

        if (type === 'boss' && board[1][2] === TILE.FLOOR && !occupied.has('2,1')) {
          spot = { x: 2, y: 1 };
        } else {
          spot = floorTiles.find((t) => {
            if (occupied.has(`${t.x},${t.y}`)) return false;
            const d = manhattan(t.x, t.y, px, py);
            if (d < 2) return false;
            if (type === 'archer' && d < 3) return false;
            return true;
          });
        }

        if (!spot) {
          spawnOk = false;
          break;
        }
        occupied.add(`${spot.x},${spot.y}`);
        const extraHp = (isElite && idx === 0 ? 1 : 0) + ((baseState.ascension || 0) >= 2 && idx === 0 ? 1 : 0);
        enemies.push({
          id: `e_${floor}_${idx + 1}`,
          type,
          name: spec.name,
          glyph: spec.glyph,
          x: spot.x,
          y: spot.y,
          hp: spec.maxHp + extraHp,
          maxHp: spec.maxHp + extraHp,
          heavy: Boolean(spec.heavy),
          isCommander: Boolean(isElite && idx === 0),
          exposed: false,
          shieldDir: null,
          order: idx + 1,
          intent: null,
        });
      }

      if (!spawnOk) continue;

      if (affixId === 'thunder_eye') {
        let placed = 0;
        for (const c of terrainCandidates) {
          if (placed >= 2) break;
          if (
            board[c.y][c.x] === TILE.FLOOR &&
            !occupied.has(`${c.x},${c.y}`) &&
            c.x >= 1 && c.x <= 4 && c.y >= 1 && c.y <= 4
          ) {
            board[c.y][c.x] = TILE.THUNDER;
            placed++;
          }
        }
      }

      const nextState = cloneState(baseState);
      prepareFloor(nextState, floor, isActBoss, isElite, affixId);
      nextState.board = board;
      nextState.enemies = enemies;
      nextState.player.x = px;
      nextState.player.y = py;
      if (!setUpFloor(nextState, terrainCandidates)) continue;
      nextState.openingSpots = [{ x: px, y: py }];
      for (const d of [
        { dx: -1, dy: 0 },
        { dx: 1, dy: 0 },
        { dx: 0, dy: 1 },
        { dx: -1, dy: 1 },
        { dx: 1, dy: 1 },
      ]) {
        if (nextState.openingSpots.length >= 3) break;
        const ox = px + d.dx;
        const oy = py + d.dy;
        if (
          inBounds(ox, oy) &&
          board[oy][ox] === TILE.FLOOR &&
          !occupied.has(`${ox},${oy}`) &&
          enemies.every((e) => manhattan(ox, oy, e.x, e.y) >= 2)
        ) {
          nextState.openingSpots.push({ x: ox, y: oy });
        }
      }
      nextState.floorTitle = (nodeMeta && nodeMeta.title) || (isElite ? `斩首 · ${config.title}` : config.title);
      nextState.floorSubtitle =
        (nodeMeta && nodeMeta.subtitle) ||
        (isElite
          ? '斩首令：击杀带冠主将即破阵！'
          : BOARD_AFFIXES[affixId] && affixId !== 'none'
          ? `${BOARD_AFFIXES[affixId].name} · ${BOARD_AFFIXES[affixId].tag}`
          : config.subtitle);
      // Redeploy the surviving allies after terrain is final.
      repositionAlliesNearPlayer(nextState);

      refreshEnemyIntents(nextState);

      // Fairness check: ensure player is NOT starting under unavoidable damage on Turn 1
      const validActions = getValidPlayerActions(nextState);
      const safeMoves = validActions.filter((act) => {
        if (act.stance || (act.type !== 'move' && act.type !== 'guard')) return false;
        const sim = simulatePlayerAction(nextState, act);
        return sim.damageTakenByPlayer === 0;
      });

      if (safeMoves.length < 2) continue;
      // Opening choices must also leave at least one safe reply after intents are refreshed.
      nextState.openingSpots = nextState.openingSpots.filter(({ x, y }) => {
        if (x === px && y === py) return true;
        const shifted = shiftOpeningPosition(nextState, x, y);
        return getValidPlayerActions(shifted).some((act) => simulatePlayerAction(shifted, act).damageTakenByPlayer === 0);
      });
      if (floor === 1 && nextState.openingSpots.length < 2) continue;
      return nextState;
    }

    // Deterministic guaranteed fallback arena if RNG somehow misses
    const fallbackBoard = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(TILE.FLOOR));
    fallbackBoard[2][1] = TILE.PILLAR;
    fallbackBoard[1][4] = TILE.ABYSS;
    const nextState = cloneState(baseState);
    prepareFloor(nextState, floor, isActBoss, isElite, affixId);
    nextState.floorTitle = nodeMeta?.title || config.title;
    nextState.floorSubtitle = nodeMeta?.subtitle || config.subtitle;
    nextState.board = fallbackBoard;
    nextState.player.x = 2;
    nextState.player.y = 4;
    nextState.enemies = enemyList.map((type, idx) => {
      const spec = ENEMY_TYPES[type];
      const coords = [
        { x: 2, y: 1 },
        { x: 4, y: 2 },
        { x: 0, y: 1 },
        { x: 5, y: 3 },
        { x: 1, y: 0 },
        { x: 4, y: 0 }, { x: 5, y: 1 }, { x: 0, y: 3 },
      ];
      const pos = coords[idx % coords.length];
      return {
        id: `e_${floor}_${idx + 1}`,
        type,
        name: spec.name,
        glyph: spec.glyph,
        x: pos.x,
        y: pos.y,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        isCommander: isElite && idx === 0,
        heavy: Boolean(spec.heavy),
        order: idx + 1,
        intent: null,
      };
    });
    nextState.openingSpots = [{ x: 2, y: 4 }, { x: 1, y: 4 }, { x: 3, y: 4 }];
    setUpFloor(nextState);
    repositionAlliesNearPlayer(nextState);
    refreshEnemyIntents(nextState);
    return nextState;
  }

  function repositionAlliesNearPlayer(state) {
    const roster = state.allyRoster || [];
    if (roster.length === 0) {
      state.allies = [];
      return;
    }
    state.allies = [];
    const p = state.player;
    const spots = [];
    for (let y = 0; y < BOARD_SIZE; y++) {
      for (let x = 0; x < BOARD_SIZE; x++) {
        const reserved = !state.usedOpeningShift && state.openingSpots?.some((s) => s.x === x && s.y === y);
        if (!reserved && state.board[y][x] === TILE.FLOOR && !getUnitAt(state, x, y)) {
          spots.push({ x, y, d: manhattan(x, y, p.x, p.y) });
        }
      }
    }
    spots.sort((a, b) => a.d - b.d);
    roster.forEach((allyType, idx) => {
      const spec = ALLY_TYPES[allyType];
      const spot = spots[idx];
      if (!spec || !spot) return;
      state.allies.push({
        id: `ally_${state.floor}_${idx + 1}`,
        isAlly: true,
        type: allyType,
        name: spec.name,
        glyph: spec.glyph,
        sprite: spec.sprite,
        x: spot.x,
        y: spot.y,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        damage: spec.damage,
        push: spec.push,
      });
    });
  }

  function getDailySeed() {
    const now = new Date();
    return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  }

  function createGame(options = {}) {
    const mode = options.mode || 'campaign';
    const seed =
      options.seed !== undefined
        ? options.seed
        : mode === 'daily'
        ? getDailySeed()
        : Date.now() & 0x7fffffff;

    const heroId = options.heroId && HEROES[options.heroId] ? options.heroId : 'ink_blade';
    const heroSpec = HEROES[heroId];
    const useBranchingMap = Boolean(options.useBranchingMap);
    const ascension = Math.max(0, Math.min(3, Number(options.ascension) || 0));

    const baseState = {
      stanceId: null, stanceUsedThisFloor: false, inkRifts: [], flourish: 0,
      mode,
      heroId,
      useBranchingMap,
      ascension,
      journeyStep: 1,
      journeyTotal: useBranchingMap ? JOURNEY_STEPS : CAMPAIGN_FLOORS,
      affix: 'none',
      isEliteFloor: false,
      seed,
      floor: 1,
      floorTitle: '',
      floorSubtitle: '',
      flavorQuote: '',
      isBossFloor: false,
      endless: mode === 'daily',
      puzzleIndex: -1,
      puzzleParTurns: 0,
      puzzleHint: '',
      turn: 1,
      phase: 'player',
      board: [],
      gold: mode === 'autochess' ? 30 : 18,
      rerollCost: 18,
      tookDamageLastTurn: false,
      nextFloorBonusShield: 0,
      nextFloorStartFullUlt: false,
      player: {
        id: 'player',
        heroId,
        name: heroSpec.shortName,
        glyph: heroSpec.glyph,
        x: 2,
        y: 4,
        hp: heroSpec.maxHp,
        maxHp: heroSpec.maxHp,
        shield: 0,
        momentum: 0,
        cooldowns: { dash: 0, pulse: 0 },
      },
      allyRoster: mode === 'autochess' ? ['ally_blade'] : [],
      allies: [],
      enemies: [],
      relics: [],
      pendingRelics: [],
      pendingRoutes: [],
      activeEvent: null,
      undoLeft: 1,
      undoSnapshot: null,
      score: 0,
      stats: createStats(),
    };
    return generateFloorState(baseState, 1, seed);
  }

  function createPuzzleGame(puzzleIndex = 0) {
    const idx = Math.max(0, Math.min(PUZZLES.length - 1, puzzleIndex));
    const pz = PUZZLES[idx];
    const board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(TILE.FLOOR));
    for (const [x, y] of pz.pillars || []) {
      if (inBounds(x, y)) board[y][x] = TILE.PILLAR;
    }
    for (const [x, y] of pz.abyss || []) {
      if (inBounds(x, y)) board[y][x] = TILE.ABYSS;
    }

    const st = {
      stanceId: null, stanceUsedThisFloor: false, inkRifts: [], flourish: 0,
      mode: 'puzzle',
      seed: 9000 + idx,
      floor: pz.floorVisual || idx + 1,
      floorTitle: `残局 · ${pz.title}`,
      floorSubtitle: pz.subtitle,
      flavorQuote: pz.hint,
      isBossFloor: false,
      endless: false,
      puzzleIndex: idx,
      puzzleParTurns: pz.parTurns || 1,
      puzzleHint: pz.hint,
      turn: 1,
      phase: 'player',
      board,
      gold: 0,
      rerollCost: 18,
      tookDamageLastTurn: false,
      player: {
        id: 'player',
        name: '墨剑客',
        glyph: '剑',
        x: pz.player.x,
        y: pz.player.y,
        hp: pz.player.hp,
        maxHp: pz.player.maxHp,
        shield: 0,
        momentum: pz.player.momentum || 0,
        cooldowns: { ...pz.player.cooldowns },
      },
      allyRoster: [],
      allies: [],
      enemies: pz.enemies.map((e, i) => {
        const spec = ENEMY_TYPES[e.type];
        return {
          id: `pz_e_${i + 1}`,
          type: e.type,
          name: spec.name,
          glyph: spec.glyph,
          x: e.x,
          y: e.y,
          hp: e.hp ?? spec.maxHp,
          maxHp: e.maxHp ?? spec.maxHp,
          heavy: Boolean(spec.heavy),
          order: i + 1,
          intent: e.intent ? { ...e.intent } : null,
        };
      }),
      relics: [...(pz.relics || [])],
      pendingRelics: [],
      undoLeft: 3,
      undoSnapshot: null,
      score: 0,
      stats: createStats(),
    };
    st.enemies.forEach((e, i) => {
      e.order = i + 1;
      if (!e.intent) e.intent = computeSingleEnemyIntent(st, e);
    });
    return st;
  }

  // Create a verified custom AI-designed stage (validates bounds, connectivity & non-overlap!)
  function createCustomArenaGame(spec = {}) {
    const board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(TILE.FLOOR));
    const px = Math.max(0, Math.min(5, Number(spec.playerX ?? 2)));
    const py = Math.max(0, Math.min(5, Number(spec.playerY ?? 4)));

    for (const [x, y] of spec.pillars || []) {
      if (inBounds(x, y) && !(x === px && y === py)) {
        board[y][x] = TILE.PILLAR;
        if (!areAllFloorsConnected(board)) board[y][x] = TILE.FLOOR;
      }
    }
    for (const [x, y] of spec.abyss || []) {
      if (inBounds(x, y) && !(x === px && y === py) && board[y][x] === TILE.FLOOR) {
        board[y][x] = TILE.ABYSS;
        if (!areAllFloorsConnected(board)) board[y][x] = TILE.FLOOR;
      }
    }

    const occupied = new Set([`${px},${py}`]);
    const enemies = [];
    const rawEnemies = Array.isArray(spec.enemies) && spec.enemies.length > 0 ? spec.enemies : [
      { type: 'striker', x: 2, y: 1 },
      { type: 'archer', x: 4, y: 1 },
      { type: 'cinder', x: 3, y: 2 },
    ];

    rawEnemies.slice(0, 6).forEach((item, idx) => {
      const type = ENEMY_TYPES[item.type] ? item.type : 'striker';
      const es = ENEMY_TYPES[type];
      let ex = Math.max(0, Math.min(5, Number(item.x ?? idx)));
      let ey = Math.max(0, Math.min(5, Number(item.y ?? 1)));
      if (board[ey][ex] !== TILE.FLOOR || occupied.has(`${ex},${ey}`)) {
        // Find nearest open floor tile
        let found = null;
        for (let y = 0; y < BOARD_SIZE && !found; y++) {
          for (let x = 0; x < BOARD_SIZE && !found; x++) {
            if (board[y][x] === TILE.FLOOR && !occupied.has(`${x},${y}`)) {
              found = { x, y };
            }
          }
        }
        if (!found) return;
        ex = found.x;
        ey = found.y;
      }
      occupied.add(`${ex},${ey}`);
      enemies.push({
        id: `ai_e_${idx + 1}`,
        type,
        name: es.name,
        glyph: es.glyph,
        x: ex,
        y: ey,
        hp: Math.max(1, Math.min(es.maxHp + 2, Number(item.hp ?? es.maxHp))),
        maxHp: Math.max(1, Math.min(es.maxHp + 2, Number(item.hp ?? es.maxHp))),
        heavy: Boolean(es.heavy),
        order: idx + 1,
        intent: null,
      });
    });

    const isBoss = enemies.some((e) => e.type === 'boss');
    const st = {
      stanceId: null, stanceUsedThisFloor: false, inkRifts: [], flourish: 0,
      mode: 'ai_custom',
      seed: Date.now() & 0x7fffffff,
      floor: isBoss ? 7 : Math.max(1, Math.min(6, Number(spec.biomeFloor ?? 3))),
      floorTitle: String(spec.title || 'AI 定制墨阵').slice(0, 14),
      floorSubtitle: String(spec.subtitle || '天机推演 · 专属险局').slice(0, 26),
      flavorQuote: String(spec.flavorQuote || '').slice(0, 80),
      isBossFloor: isBoss,
      endless: false,
      puzzleIndex: -1,
      puzzleParTurns: 0,
      puzzleHint: '',
      turn: 1,
      phase: 'player',
      board,
      gold: 30,
      rerollCost: 18,
      tookDamageLastTurn: false,
      player: {
        id: 'player',
        name: '墨剑客',
        glyph: '剑',
        x: px,
        y: py,
        hp: 5,
        maxHp: 5,
        shield: 0,
        momentum: Number(spec.startMomentum ?? 0),
        cooldowns: { dash: 0, pulse: 0 },
      },
      allyRoster: [],
      allies: [],
      enemies,
      relics: (spec.relics || []).filter((r) => RELICS.some((x) => x.id === r)).slice(0, 2),
      pendingRelics: [],
      undoLeft: 2,
      undoSnapshot: null,
      score: 0,
      stats: createStats(),
    };
    setUpFloor(st, null, false);
    refreshEnemyIntents(st);
    return st;
  }

  function isSameAction(a, b) {
    return Boolean(a && b && a.type === b.type && a.x === b.x && a.y === b.y &&
      a.stance === b.stance && a.stanceTargetId === b.stanceTargetId &&
      a.stanceDir?.dx === b.stanceDir?.dx && a.stanceDir?.dy === b.stanceDir?.dy);
  }

  function addStepVariants(state, move, actions) {
    actions.push(move);
    const stance = STANCES[state.stanceId]?.kind;
    if (!stance || state.mode === 'puzzle' || state.stanceUsedThisFloor) return;
    if (stance === 'poise') {
      actions.push({ ...move, stance });
      return;
    }
    const p = state.player;
    if (!(p.momentum >= 1)) return;
    for (const { dx, dy } of DIRS) {
      if (dx * move.dx + dy * move.dy !== 0) continue;
      const target = getUnitAt(state, p.x + dx, p.y + dy);
      if (!target || target.isAlly || target.heavy || ENEMY_TYPES[target.type]?.heavy) continue;
      actions.push({ ...move, stance, stanceTargetId: target.id, stanceDir: { dx, dy } });
    }
  }

  function getValidPlayerActions(state) {
    if (state.phase !== 'player' || state.player.hp <= 0) return [];
    const actions = [];
    const p = state.player;
    const hero = getHeroSpec(state);
    const s1Kind = (hero.skill1 && hero.skill1.kind) || 'dash';
    const s2Kind = (hero.skill2 && hero.skill2.kind) || 'pulse';

    actions.push({ type: 'guard', x: p.x, y: p.y });

    for (const d of DIRS) {
      const nx = p.x + d.dx;
      const ny = p.y + d.dy;
      if (!inBounds(nx, ny)) continue;
      const occ = getUnitAt(state, nx, ny);
      if (occ && occ.id !== 'player' && !occ.isAlly) {
        actions.push({ type: 'strike', x: nx, y: ny, dx: d.dx, dy: d.dy, targetId: occ.id });
      } else if (!occ && state.board[ny][nx] === TILE.JAR) {
        actions.push({ type: 'strike_jar', x: nx, y: ny, dx: d.dx, dy: d.dy });
      } else if (!occ && isWalkableFloor(state.board, nx, ny)) {
        addStepVariants(state, { type: 'move', x: nx, y: ny, dx: d.dx, dy: d.dy }, actions);
      }
    }

    if (p.cooldowns.dash === 0) {
      if (s1Kind === 'swap') {
        for (const e of getLivingEnemies(state)) {
          const dist = manhattan(p.x, p.y, e.x, e.y);
          if (dist >= 2 && dist <= 5) {
            actions.push({ type: 'dash', subkind: 'swap', x: e.x, y: e.y, targetId: e.id, piercedIds: [e.id] });
          }
        }
      } else if (s1Kind === 'leap') {
        for (let y = 0; y < BOARD_SIZE; y++) {
          for (let x = 0; x < BOARD_SIZE; x++) {
            const dist = manhattan(p.x, p.y, x, y);
            if (dist >= 2 && dist <= 3 && isWalkableFloor(state.board, x, y) && !getUnitAt(state, x, y)) {
              const adj = DIRS.map((d) => getUnitAt(state, x + d.dx, y + d.dy))
                .filter((u) => u && u.id !== 'player' && !u.isAlly)
                .map((u) => u.id);
              actions.push({ type: 'dash', subkind: 'leap', x, y, dx: Math.sign(x - p.x), dy: Math.sign(y - p.y), piercedIds: adj });
            }
          }
        }
      } else {
        for (const d of DIRS) {
          const piercedIds = [];
          for (let step = 1; step <= SKILLS.dash.maxRange; step++) {
            const nx = p.x + d.dx * step;
            const ny = p.y + d.dy * step;
            if (!inBounds(nx, ny) || state.board[ny][nx] === TILE.PILLAR) break;
            const occ = getUnitAt(state, nx, ny);
            if (occ && occ.id !== 'player') {
              if (!occ.isAlly) piercedIds.push(occ.id);
            } else if (step >= SKILLS.dash.minRange && isWalkableFloor(state.board, nx, ny)) {
              actions.push({
                type: 'dash',
                subkind: 'dash',
                x: nx,
                y: ny,
                dx: d.dx,
                dy: d.dy,
                steps: step,
                piercedIds: [...piercedIds],
              });
            }
          }
        }
      }
    }

    if (p.cooldowns.pulse === 0) {
      if (s2Kind === 'pull') {
        const lineTargets = getLivingEnemies(state)
          .filter((e) => (e.x === p.x || e.y === p.y) && manhattan(p.x, p.y, e.x, e.y) >= 2 && hasClearLine(state.board, p.x, p.y, e.x, e.y))
          .map((e) => e.id);
        if (lineTargets.length > 0) {
          actions.push({ type: 'pulse', subkind: 'pull', x: p.x, y: p.y, targetIds: lineTargets });
        }
      } else if (s2Kind === 'nova') {
        const novaTargets = getLivingEnemies(state)
          .filter((e) => manhattan(p.x, p.y, e.x, e.y) <= 2)
          .map((e) => e.id);
        if (novaTargets.length > 0) {
          actions.push({ type: 'pulse', subkind: 'nova', x: p.x, y: p.y, targetIds: novaTargets });
        }
      } else {
        const adjEnemyIds = [];
        for (const d of DIRS) {
          const occ = getUnitAt(state, p.x + d.dx, p.y + d.dy);
          if (occ && occ.id !== 'player' && !occ.isAlly) adjEnemyIds.push(occ.id);
        }
        if (adjEnemyIds.length > 0) {
          actions.push({ type: 'pulse', subkind: 'pulse', x: p.x, y: p.y, targetIds: adjEnemyIds });
        }
      }
    }

    if ((p.momentum || 0) >= 3 && getLivingEnemies(state).length > 0) {
      actions.push({ type: 'ultimate', x: p.x, y: p.y, heroId: hero.id });
    }

    return actions;
  }

  function applyDamage(state, target, amount, meta, events) {
    if (!target || target.hp <= 0 || amount <= 0) return { dealt: 0, killed: false, blocked: 0 };
    let dmg = amount;
    let blocked = 0;

    if ((target.id === 'player' || target.isAlly) && target.shield > 0) {
      blocked = Math.min(target.shield, dmg);
      target.shield -= blocked;
      dmg -= blocked;
      state.stats.damageBlocked += blocked;
      if (blocked > 0) {
        events.push({
          type: 'block',
          targetId: target.id,
          x: target.x,
          y: target.y,
          amount: blocked,
        });
        if (target.id === 'player' && getActiveSynergies(state).preservation) {
          state.player.momentum = Math.min(3, (state.player.momentum || 0) + 1);
          events.push({ type: 'synergy_trigger', path: 'preservation', x: target.x, y: target.y });
        }
      }
    }

    if (dmg <= 0) {
      return { dealt: 0, killed: false, blocked };
    }

    target.hp = Math.max(0, target.hp - dmg);
    const killed = target.hp === 0;
    events.push({
      type: 'damage',
      targetId: target.id,
      x: target.x,
      y: target.y,
      amount: dmg,
      source: meta.source || 'attack',
      friendlyFire: Boolean(meta.friendlyFire),
      killed,
    });

    if (killed && target.id !== 'player' && !target.isAlly) {
      registerEnemyKill(state, target, meta, events);
      // Chess rule: Killing a Cinder puppet (non-abyss, non-self-destruct) triggers immediate chain detonation!
      if (target.type === 'cinder' && meta.cause !== 'abyss' && meta.cause !== 'detonate') {
        triggerBlast(state, target.x, target.y, events, target.id, meta.blastId);
      }
    }

    return { dealt: dmg, killed, blocked };
  }

  // Each source is consumed before recursion: even a closed ring of jars can only fire once per tile.
  function blastBonus(state, events, x, y) {
    if (!hasRelic(state, 'burning_jar')) return 0;
    state.player.momentum = Math.min(3, (state.player.momentum || 0) + 1);
    events.push({ type: 'relic_trigger', relicId: 'burning_jar', x, y });
    return 1;
  }

  // The initiating event's index identifies a cascade within this turn.
  function triggerBlast(state, x, y, events, cinderId = null, blastId = events.length) {
    if (cinderId === null) {
      if (!inBounds(x, y) || state.board[y][x] !== TILE.JAR) return;
      state.board[y][x] = TILE.FLOOR;
      events.push({ type: 'jar_explode', x, y, blastId });
    } else {
      events.push({ type: 'cinder_chain_boom', enemyId: cinderId, x, y, blastId });
    }

    const damage = 2 + blastBonus(state, events, x, y);
    const meta = cinderId === null
      ? { cause: 'jar_explode', source: 'ink_jar', blast: 'jar', blastId }
      : { cause: 'cinder_chain', source: cinderId, blast: 'cinder', blastId, friendlyFire: true };
    for (const { dx, dy } of DIRS) {
      const tx = x + dx;
      const ty = y + dy;
      if (!inBounds(tx, ty)) continue;
      if (state.board[ty][tx] === TILE.JAR) {
        triggerBlast(state, tx, ty, events, null, blastId);
        continue;
      }
      const occ = getUnitAt(state, tx, ty);
      if (!occ || occ.id === 'player' || occ.isAlly) continue;
      applyDamage(state, occ, damage, meta, events);
      if (occ.hp > 0) pushUnit(state, occ, dx, dy, 1, meta, events);
    }
  }

  function claimStarIfPlayer(state, events) {
    const p = state.player;
    if (p.hp <= 0 || !inBounds(p.x, p.y)) return false;
    const well = state.board[p.y][p.x] === TILE.INKWELL;
    if (well || state.board[p.y][p.x] === TILE.STAR) {
      state.board[p.y][p.x] = TILE.FLOOR;
      const blessed = hasRelic(state, 'star_blessing');
      const healed = blessed && p.hp < p.maxHp ? 1 : 0;
      const momentumBefore = p.momentum || 0;
      const shieldBefore = p.shield || 0;
      p.hp += healed;
      p.momentum = Math.min(3, momentumBefore + 2);
      p.shield = Math.min(3, shieldBefore + 1 + (blessed && !healed ? 2 : 0));
      state.stats.starsClaimed++;
      state.score += 35;
      events.push({
        type: 'star_claim', well, x: p.x, y: p.y, momentum: p.momentum, shield: p.shield,
        momentumGain: p.momentum - momentumBefore, shieldGain: p.shield - shieldBefore, healed,
      });
      if (well) {
        (state.inkRifts ||= []).push({ x: p.x, y: p.y, turnsLeft: 1 });
        events.push({ type: 'ink_open', x: p.x, y: p.y });
      }
      if (healed) events.push({ type: 'heal', x: p.x, y: p.y, amount: healed });
      return true;
    }
    return false;
  }

  function registerEnemyKill(state, enemy, meta, events) {
    if (!enemy || enemy.isAlly || enemy.id === 'player') return;
    const spec = ENEMY_TYPES[enemy.type];
    state.stats.kills += 1;
    if (meta.blast === 'jar') state.stats.jarKills++;
    const flankKill = meta.flankedId === enemy.id;
    const extraGold = !enemy.isReinforcement && flankKill && hasRelic(state, 'exploit') ? 15 : 0;
    let bonus = 0;
    if (meta.cause === 'abyss') {
      state.stats.abyssKills += 1;
      bonus = 30;
    } else if (meta.cause === 'slam' || meta.cause === 'collision') {
      state.stats.slamKills += 1;
      bonus = 20;
    }
    if (meta.friendlyFire) {
      state.stats.friendlyFireKills += 1;
      bonus += 50;
    }
    const goldGain = enemy.isReinforcement ? 0 :
      (spec ? spec.gold || 8 : 8) +
      (meta.cause === 'abyss' ? 4 : 0) +
      (meta.friendlyFire ? 6 : 0) + extraGold;
    state.gold = (state.gold || 0) + goldGain;
    state.score += (spec ? spec.score : 40) + bonus;
    state.player.momentum = Math.min(3, (state.player.momentum || 0) + 1);

    if (getActiveSynergies(state).hunt) {
      state.player.momentum = Math.min(3, (state.player.momentum || 0) + 1);
      state.player.shield = Math.min(3, (state.player.shield || 0) + 1);
      events.push({ type: 'synergy_trigger', path: 'hunt', x: state.player.x, y: state.player.y });
    }

    if (hasRelic(state, 'tailwind') || state.affix === 'wind_boost') {
      const cdCut = (hasRelic(state, 'tailwind') ? 1 : 0) + (state.affix === 'wind_boost' ? 1 : 0);
      state.player.cooldowns.dash = Math.max(0, state.player.cooldowns.dash - cdCut);
      state.player.cooldowns.pulse = Math.max(0, state.player.cooldowns.pulse - cdCut);
      if (hasRelic(state, 'tailwind')) {
        events.push({ type: 'relic_trigger', relicId: 'tailwind', x: state.player.x, y: state.player.y });
      }
    }

    events.push({
      type: 'kill',
      targetId: enemy.id,
      enemyType: enemy.type,
      x: enemy.x,
      y: enemy.y,
      cause: meta.cause || 'attack',
      friendlyFire: Boolean(meta.friendlyFire),
      points: (spec ? spec.score : 40) + bonus,
      gold: goldGain,
      extraGold,
      flankKill,
      blast: meta.blast,
    });
  }

  function triggerDestructionShockwave(state, cx, cy, excludeIds, events, blastId) {
    if (!getActiveSynergies(state).destruction) return;
    let triggered = false;
    for (const d of DIRS) {
      const tx = cx + d.dx;
      const ty = cy + d.dy;
      if (!inBounds(tx, ty)) continue;
      const occ = getUnitAt(state, tx, ty);
      if (occ && occ.id !== 'player' && !occ.isAlly && occ.hp > 0 && !excludeIds.has(occ.id)) {
        if (!triggered) {
          triggered = true;
          events.push({ type: 'synergy_trigger', path: 'destruction', x: cx, y: cy });
        }
        applyDamage(
          state,
          occ,
          1,
          { cause: 'shockwave', source: 'synergy_destruction', isShockwave: true, blastId },
          events
        );
      }
    }
  }

  function pushUnit(state, unit, dx, dy, distance, meta, events, depth = 0) {
    if (!unit || unit.hp <= 0 || distance <= 0 || (dx === 0 && dy === 0) || depth > 4) return;
    const slamDmg = getSlamDamage(state);

    for (let step = 0; step < distance; step++) {
      if (unit.hp <= 0) break;
      const nx = unit.x + dx;
      const ny = unit.y + dy;

      // Explosive Ink Jar shatter on slam!
      if (inBounds(nx, ny) && state.board[ny][nx] === TILE.JAR) {
        triggerBlast(state, nx, ny, events, null, meta.blastId);
        break;
      }

      // Wall or Pillar slam
      if (!inBounds(nx, ny) || state.board[ny][nx] === TILE.PILLAR) {
        events.push({
          type: 'slam',
          targetId: unit.id,
          x: unit.x,
          y: unit.y,
          dx,
          dy,
          dmg: slamDmg,
        });
        applyDamage(state, unit, slamDmg, { ...meta, cause: 'slam', source: 'slam' }, events);
        if (!meta.isShockwave) {
          triggerDestructionShockwave(state, unit.x, unit.y, new Set([unit.id]), events, meta.blastId);
        }
        break;
      }

      // Abyss drop
      if (state.board[ny][nx] === TILE.ABYSS) {
        if (unit.heavy) {
          events.push({
            type: 'abyss_resist',
            targetId: unit.id,
            x: unit.x,
            y: unit.y,
            abyssX: nx,
            abyssY: ny,
            dmg: 2,
          });
          applyDamage(state, unit, 2, { ...meta, cause: 'slam', source: 'abyss_resist' }, events);
          if (!meta.isShockwave) {
            triggerDestructionShockwave(state, unit.x, unit.y, new Set([unit.id]), events, meta.blastId);
          }
          break;
        }
        const fromX = unit.x;
        const fromY = unit.y;
        unit.x = nx;
        unit.y = ny;
        unit.hp = 0;
        events.push({
          type: 'push_move',
          targetId: unit.id,
          fromX,
          fromY,
          toX: nx,
          toY: ny,
        });
        events.push({
          type: 'abyss_drop',
          targetId: unit.id,
          x: nx,
          y: ny,
          friendlyFire: Boolean(meta.friendlyFire),
        });
        if (unit.id !== 'player' && !unit.isAlly) {
          registerEnemyKill(state, unit, { ...meta, cause: 'abyss' }, events);
        }
        break;
      }

      // Collision with another living unit
      const other = getUnitAt(state, nx, ny);
      if (other && other.id !== unit.id) {
        events.push({
          type: 'collision',
          unitId: unit.id,
          otherId: other.id,
          x: other.x,
          y: other.y,
          dx,
          dy,
          dmg: slamDmg,
        });
        applyDamage(state, unit, slamDmg, { ...meta, cause: 'collision', source: 'collision' }, events);
        applyDamage(state, other, slamDmg, { ...meta, cause: 'collision', source: 'collision' }, events);
        if (!meta.isShockwave) {
          triggerDestructionShockwave(state, other.x, other.y, new Set([unit.id, other.id]), events, meta.blastId);
        }

        // Domino relic: chain shove the impacted enemy 1 tile further
        if (hasRelic(state, 'domino') && other.id !== 'player' && !other.isAlly && other.hp > 0) {
          events.push({ type: 'relic_trigger', relicId: 'domino', x: other.x, y: other.y });
          pushUnit(state, other, dx, dy, 1, meta, events, depth + 1);
        }
        break;
      }

      // Empty floor tile: slide smoothly (and trigger Thunder Eye lightning if enemy slides onto TILE.THUNDER!)
      const fromX = unit.x;
      const fromY = unit.y;
      unit.x = nx;
      unit.y = ny;
      events.push({
        type: 'push_move',
        targetId: unit.id,
        fromX,
        fromY,
        toX: nx,
        toY: ny,
      });
      if (unit.id === 'player' && state.board[ny][nx] === TILE.INKWELL) claimStarIfPlayer(state, events);
      if (state.board[ny][nx] === TILE.THUNDER && unit.id !== 'player' && !unit.isAlly && unit.hp > 0) {
        events.push({ type: 'thunder_strike', targetId: unit.id, x: nx, y: ny, dmg: 2 });
        applyDamage(state, unit, 2, { ...meta, cause: 'thunder', source: 'thunder_eye' }, events);
        if (unit.hp <= 0) break;
      }
    }
  }

  // Auto-Chess Ally pathfinding & autonomous combat phase
  function findAllyNextStep(state, ally, goalCheckFn, scoreFn) {
    const startKey = `${ally.x},${ally.y}`;
    const queue = [{ x: ally.x, y: ally.y, firstStep: null, dist: 0 }];
    const visited = new Set([startKey]);
    let bestFallback = null;

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.dist > 0 && goalCheckFn(cur.x, cur.y)) {
        return cur.firstStep;
      }
      if (cur.dist === 1) {
        const s = scoreFn(cur.x, cur.y);
        if (!bestFallback || s < bestFallback.score) {
          bestFallback = { x: cur.x, y: cur.y, score: s };
        }
      }
      for (const d of DIRS) {
        const nx = cur.x + d.dx;
        const ny = cur.y + d.dy;
        const key = `${nx},${ny}`;
        if (!isWalkableFloor(state.board, nx, ny) || visited.has(key)) continue;
        const occ = getUnitAt(state, nx, ny);
        if (occ && occ.id !== ally.id) continue;
        visited.add(key);
        queue.push({
          x: nx,
          y: ny,
          firstStep: cur.firstStep || { x: nx, y: ny },
          dist: cur.dist + 1,
        });
      }
    }
    return bestFallback ? { x: bestFallback.x, y: bestFallback.y } : null;
  }

  function resolveAlliesPhase(state, events) {
    const allies = getLivingAllies(state);
    if (allies.length === 0) return;

    for (const ally of allies) {
      if (ally.hp <= 0 || state.player.hp <= 0) continue;
      const enemies = getLivingEnemies(state);
      if (enemies.length === 0) break;

      if (ally.type === 'ally_archer') {
        const targets = enemies
          .filter(
            (e) =>
              (e.x === ally.x || e.y === ally.y) &&
              hasClearLine(state.board, ally.x, ally.y, e.x, e.y) &&
              isLineClearOfUnits(state, ally.x, ally.y, e.x, e.y)
          )
          .sort((a, b) => manhattan(ally.x, ally.y, a.x, a.y) - manhattan(ally.x, ally.y, b.x, b.y));

        if (targets.length > 0) {
          const target = targets[0];
          const dx = Math.sign(target.x - ally.x);
          const dy = Math.sign(target.y - ally.y);
          events.push({
            type: 'ally_attack',
            allyId: ally.id,
            allyType: ally.type,
            pattern: 'ray',
            fromX: ally.x,
            fromY: ally.y,
            toX: target.x,
            toY: target.y,
            dx,
            dy,
            targetId: target.id,
          });
          applyDamage(state, target, ally.damage || 1, { cause: 'ally_attack', source: ally.id }, events);
        } else {
          const step = findAllyNextStep(
            state,
            ally,
            (x, y) =>
              enemies.some(
                (e) =>
                  (e.x === x || e.y === y) &&
                  manhattan(x, y, e.x, e.y) >= 2 &&
                  hasClearLine(state.board, x, y, e.x, e.y)
              ),
            (x, y) => {
              let minD = 99;
              for (const e of enemies) {
                const aligned = e.x === x || e.y === y ? 0 : 2;
                minD = Math.min(minD, aligned + Math.abs(manhattan(x, y, e.x, e.y) - 3));
              }
              return minD;
            }
          );
          if (step) {
            const fromX = ally.x;
            const fromY = ally.y;
            ally.x = step.x;
            ally.y = step.y;
            events.push({ type: 'ally_move', allyId: ally.id, fromX, fromY, toX: step.x, toY: step.y });
          }
        }
      } else {
        const adj = [];
        for (const d of DIRS) {
          const occ = getUnitAt(state, ally.x + d.dx, ally.y + d.dy);
          if (occ && occ.id !== 'player' && !occ.isAlly && occ.hp > 0) {
            const px = occ.x + d.dx;
            const py = occ.y + d.dy;
            let prio = 10 - occ.hp;
            if (inBounds(px, py) && state.board[py][px] === TILE.ABYSS && !occ.heavy) prio += 100;
            else if (!inBounds(px, py) || state.board[py][px] === TILE.PILLAR || getUnitAt(state, px, py)) prio += 30;
            adj.push({ target: occ, dx: d.dx, dy: d.dy, prio });
          }
        }
        if (adj.length > 0) {
          adj.sort((a, b) => b.prio - a.prio);
          const { target, dx, dy } = adj[0];
          events.push({
            type: 'ally_attack',
            allyId: ally.id,
            allyType: ally.type,
            pattern: 'melee',
            fromX: ally.x,
            fromY: ally.y,
            toX: target.x,
            toY: target.y,
            dx,
            dy,
            targetId: target.id,
          });
          applyDamage(state, target, ally.damage || 1, { cause: 'ally_attack', source: ally.id }, events);
          if (target.hp > 0 && (ally.push || 0) > 0) {
            pushUnit(state, target, dx, dy, ally.push, { source: ally.id }, events);
          }
        } else {
          const step = findAllyNextStep(
            state,
            ally,
            (x, y) => enemies.some((e) => manhattan(x, y, e.x, e.y) === 1),
            (x, y) => Math.min(...enemies.map((e) => manhattan(x, y, e.x, e.y)))
          );
          if (step) {
            const fromX = ally.x;
            const fromY = ally.y;
            ally.x = step.x;
            ally.y = step.y;
            events.push({ type: 'ally_move', allyId: ally.id, fromX, fromY, toX: step.x, toY: step.y });
          }
        }
      }
    }
  }

  function pickRelicChoices(state, salt = 0) {
    const owned = new Set(state.relics);
    const available = RELICS.filter((r) => !owned.has(r.id));
    if (available.length <= 3) return available.map((r) => r.id);
    const rng = createRng(state.seed + state.floor * 104729 + state.stats.kills * 31 + salt * 9973);
    const copy = [...available];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (state.floor === 1 && !state.stanceId && state.phase !== 'market_choice') {
      const trio = Object.keys(PATHS).map((path) => copy.find((r) => r.path === path));
      if (trio.every(Boolean)) return trio.map((r) => r.id);
    }
    return copy.slice(0, 3).map((r) => r.id);
  }

  function routIfBeheaded(state, events) {
    if (state.objective !== 'assassinate' || state.player.hp <= 0) return;
    const commander = state.enemies.find((e) => e.isCommander);
    if (!commander || commander.hp > 0) return;
    const routedIds = getLivingEnemies(state).map((enemy) => {
      enemy.hp = 0;
      return enemy.id;
    });
    if (routedIds.length) events.push({ type: 'commander_routed', routedIds, x: commander.x, y: commander.y });
  }

  function resolveInkRifts(state, events) {
    const pending = state.inkRifts || [];
    state.inkRifts = [];
    for (const { x, y, turnsLeft } of pending) {
      if (!getLivingEnemies(state).length || state.player.hp <= 0) break;
      // First enemy phase arms the rift. The next real enemy phase resolves it.
      if (turnsLeft > 0) {
        state.inkRifts.push({ x, y, turnsLeft: turnsLeft - 1 });
        continue;
      }
      const unit = getUnitAt(state, x, y);
      if (unit) {
        const hostile = unit.id !== 'player' && !unit.isAlly;
        const reward = hostile ? 12 : 0;
        state.gold = (state.gold || 0) + reward;
        events.push({ type: 'ink_seal', x, y, targetId: unit.id, hostile, reward });
        applyDamage(state, unit, 1, { cause: 'ink_seal', source: 'ink_seal' }, events);
        routIfBeheaded(state, events);
      } else {
        const { name, glyph } = ENEMY_TYPES.striker;
        const order = state.enemies.length + 1;
        const unit = { id: 'ink_' + state.floor + '_' + order, type: 'striker', name, glyph, x, y,
          hp: 2, maxHp: 2, heavy: false, exposed: false, order, isReinforcement: true, intent: null };
        state.enemies.push(unit);
        events.push({ type: 'ink_spawn', x, y, enemyId: unit.id });
      }
    }
  }

  // Presentation only. Never feed flourish back into damage, resources or AI.
  function measureFlourish(events, clear, extra, wasExtra) {
    if (wasExtra && clear) return 4;
    if (extra) return 3;
    const kinds = new Set();
    for (const ev of events) {
      if (['collision', 'slam', 'abyss_resist'].includes(ev.type)) kinds.add('impact');
      if (['flank_break', 'ink_seal', 'abyss_drop', 'thunder_strike'].includes(ev.type)) kinds.add(ev.type);
      if (['jar_explode', 'cinder_chain_boom'].includes(ev.type)) kinds.add('blast');
      if (ev.type === 'damage' && ev.friendlyFire) kinds.add('borrow');
    }
    return Math.min(2, kinds.size);
  }

  // Execute one complete turn (Player Action -> Auto-Chess Allies -> Enemy Phase -> Cleanup / Transition)
  function executeTurn(prevState, action) {
    if (prevState.phase !== 'player' || prevState.player.hp <= 0) {
      return { state: prevState, events: [], valid: false };
    }

    const validActions = getValidPlayerActions(prevState);
    const matched = validActions.find((a) => isSameAction(a, action));
    if (!matched) {
      return { state: prevState, events: [], valid: false };
    }

    const state = cloneState(prevState);
    state.stats = { ...createStats(), ...state.stats };
    // Keep only the reversible moves allowed by this floor, including consecutive undos.
    if (state.undoLeft > 0) {
      const snapshot = cloneState(prevState);
      let oldest = snapshot;
      for (let i = 1; i < state.undoLeft && oldest.undoSnapshot; i++) oldest = oldest.undoSnapshot;
      oldest.undoSnapshot = null;
      state.undoSnapshot = snapshot;
    }
    state.usedOpeningShift = true;

    const events = [];
    const playerStartHp = state.player.hp;
    const playerStartKills = state.stats.kills;
    const playerStartFriendly = state.stats.friendlyFireKills;
    const playerStartAbyss = state.stats.abyssKills;

    // --- PHASE 1: PLAYER ACTION ---
    const p = state.player;
    state.stats.turns += 1;

    if (matched.type === 'move') {
      const fromX = p.x;
      const fromY = p.y;
      p.x = matched.x;
      p.y = matched.y;
      if (matched.stance === 'poise') p.shield = Math.min(3, (p.shield || 0) + 1);
      else p.momentum = Math.max(0, (p.momentum || 0) - 1);
      events.push({ type: 'player_move', fromX, fromY, toX: p.x, toY: p.y });
      if (matched.stance) {
        state.stanceUsedThisFloor = true;
        const target = getEnemyById(state, matched.stanceTargetId);
        events.push({ type: 'stance_step', stance: matched.stance, targetId: target?.id,
          fromX, fromY, x: p.x, y: p.y, sideX: target?.x, sideY: target?.y });
      }
      claimStarIfPlayer(state, events);
      if (matched.stanceTargetId) {
        const target = getEnemyById(state, matched.stanceTargetId);
        const { dx, dy } = matched.stanceDir;
        const sign = matched.stance === 'pull' ? -1 : 1;
        // Forced displacement never recomputes the locked attack.
        pushUnit(state, target, dx * sign, dy * sign, 1, { source: 'player' }, events);
      }
    } else if (matched.type === 'strike_jar') {
      p.momentum = Math.min(3, (p.momentum || 0) + 1);
      events.push({
        type: 'player_strike',
        fromX: p.x,
        fromY: p.y,
        toX: matched.x,
        toY: matched.y,
        dx: matched.dx,
        dy: matched.dy,
        targetId: null,
        empowered: false,
      });
      triggerBlast(state, matched.x, matched.y, events);
    } else if (matched.type === 'guard') {
      const shieldGain = hasRelic(state, 'jade_guard') ? 2 : 1;
      p.shield = Math.max(p.shield, shieldGain);
      events.push({ type: 'player_guard', x: p.x, y: p.y, shield: p.shield });
    } else if (matched.type === 'strike') {
      const target = getEnemyById(state, matched.targetId);
      const empowered = (p.momentum || 0) >= 3;
      let strikeDmg = empowered ? 2 : 1;
      const pushDist = getPushDistance(state) + (empowered ? 1 : 0);
      const flankDamage = hasRelic(state, 'exploit') ? 2 : 1;
      const shield = target.type === 'brute' && target.shieldDir;
      const isFront = shield && matched.dx === -shield.dx && matched.dy === -shield.dy;
      const shieldBlocked = Boolean(isFront && !empowered);
      const flankBonus = Boolean((shield && !isFront) || (target.type === 'striker' && target.exposed));
      if (shieldBlocked) strikeDmg = 0;
      if (flankBonus) {
        strikeDmg += flankDamage;
        state.stats.flankBreaks++;
        target.exposed = false;
      }
      const hit = { source: 'player', flankedId: flankBonus ? target.id : null };

      if (empowered) {
        p.momentum = 0;
      } else {
        p.momentum = Math.min(3, (p.momentum || 0) + 1);
      }
      events.push({
        type: 'player_strike',
        fromX: p.x,
        fromY: p.y,
        toX: matched.x,
        toY: matched.y,
        dx: matched.dx,
        dy: matched.dy,
        targetId: matched.targetId,
        empowered,
        flankBonus,
        shieldBlocked,
      });
      if (target && target.hp > 0) {
        if (shieldBlocked) {
          events.push({ type: 'enemy_shield_block', targetId: target.id, x: target.x, y: target.y });
        } else {
          if (flankBonus) {
            events.push({ type: 'flank_break', targetId: target.id, x: target.x, y: target.y, bonus: flankDamage });
          }
          applyDamage(state, target, strikeDmg, { ...hit, cause: flankBonus ? 'flank_strike' : 'strike' }, events);
        }
        if (target.hp > 0) {
          pushUnit(state, target, matched.dx, matched.dy, pushDist, hit, events);
        }
      }
    } else if (matched.type === 'dash') {
      const fromX = p.x;
      const fromY = p.y;
      p.cooldowns.dash = getDashMaxCooldown(state) + 1;
      const shadowBonus = hasRelic(state, 'shadow_step');

      if (matched.subkind === 'swap') {
        const target = getEnemyById(state, matched.targetId);
        if (target && target.hp > 0) {
          const tx = target.x;
          const ty = target.y;
          p.x = tx;
          p.y = ty;
          target.x = fromX;
          target.y = fromY;
          p.momentum = Math.min(3, (p.momentum || 0) + 1);
          if (getActiveSynergies(state).hunt) {
            p.momentum = Math.min(3, (p.momentum || 0) + 1);
            p.shield = Math.min(3, (p.shield || 0) + 1);
            events.push({ type: 'synergy_trigger', path: 'hunt', x: p.x, y: p.y });
          }
          events.push({ type: 'hero_swap', fromX, fromY, toX: tx, toY: ty, targetId: target.id });
          claimStarIfPlayer(state, events);
          applyDamage(state, target, shadowBonus ? 2 : 1, { cause: 'swap', source: 'player' }, events);
          if (target.hp > 0 && state.board[target.y][target.x] === TILE.THUNDER) {
            events.push({ type: 'thunder_strike', targetId: target.id, x: target.x, y: target.y, dmg: 2 });
            applyDamage(state, target, 2, { cause: 'thunder', source: 'thunder_eye' }, events);
          }
        }
      } else if (matched.subkind === 'leap') {
        p.x = matched.x;
        p.y = matched.y;
        events.push({ type: 'hero_leap', fromX, fromY, toX: p.x, toY: p.y });
        claimStarIfPlayer(state, events);
        let hitAny = false;
        const pushDist = getPushDistance(state);
        for (const d of DIRS) {
          const occ = getUnitAt(state, p.x + d.dx, p.y + d.dy);
          if (occ && occ.id !== 'player' && !occ.isAlly && occ.hp > 0) {
            const dmg = !hitAny && shadowBonus ? 2 : 1;
            hitAny = true;
            applyDamage(state, occ, dmg, { cause: 'leap', source: 'player' }, events);
            if (occ.hp > 0) pushUnit(state, occ, d.dx, d.dy, pushDist, { source: 'player' }, events);
          }
        }
        if (hitAny) {
          p.momentum = Math.min(3, (p.momentum || 0) + 1);
          if (getActiveSynergies(state).hunt) {
            p.momentum = Math.min(3, (p.momentum || 0) + 1);
            p.shield = Math.min(3, (p.shield || 0) + 1);
            events.push({ type: 'synergy_trigger', path: 'hunt', x: p.x, y: p.y });
          }
        }
      } else {
        p.x = matched.x;
        p.y = matched.y;
        if (matched.piercedIds.length > 0) {
          p.momentum = Math.min(3, (p.momentum || 0) + 1);
          if (getActiveSynergies(state).hunt) {
            p.momentum = Math.min(3, (p.momentum || 0) + 1);
            p.shield = Math.min(3, (p.shield || 0) + 1);
            events.push({ type: 'synergy_trigger', path: 'hunt', x: p.x, y: p.y });
          }
        }
        events.push({
          type: 'player_dash',
          fromX,
          fromY,
          toX: p.x,
          toY: p.y,
          dx: matched.dx,
          dy: matched.dy,
          piercedIds: matched.piercedIds,
        });
        claimStarIfPlayer(state, events);
        matched.piercedIds.forEach((eid, idx) => {
          const target = getEnemyById(state, eid);
          if (target && target.hp > 0) {
            const dmg = idx === 0 && shadowBonus ? 2 : 1;
            applyDamage(state, target, dmg, { cause: 'dash', source: 'player' }, events);
          }
        });
      }
    } else if (matched.type === 'pulse') {
      p.cooldowns.pulse = getPulseMaxCooldown(state) + 1;
      p.momentum = Math.min(3, (p.momentum || 0) + 1);
      const pushDist = getPushDistance(state);

      if (matched.subkind === 'pull') {
        const targets = getLivingEnemies(state)
          .filter((e) => (e.x === p.x || e.y === p.y) && manhattan(p.x, p.y, e.x, e.y) >= 2 && hasClearLine(state.board, p.x, p.y, e.x, e.y))
          .sort((a, b) => manhattan(p.x, p.y, a.x, a.y) - manhattan(p.x, p.y, b.x, b.y));
        events.push({ type: 'hero_pull', x: p.x, y: p.y, targetIds: targets.map((t) => t.id) });
        for (const t of targets) {
          if (t.hp <= 0) continue;
          const pullDx = Math.sign(p.x - t.x);
          const pullDy = Math.sign(p.y - t.y);
          pushUnit(state, t, pullDx, pullDy, pushDist + 1, { source: 'player' }, events);
        }
      } else if (matched.subkind === 'nova') {
        const targets = getLivingEnemies(state).filter((e) => manhattan(p.x, p.y, e.x, e.y) <= 2);
        events.push({ type: 'hero_nova', x: p.x, y: p.y, targetIds: targets.map((t) => t.id) });
        for (const t of targets) {
          if (t.hp <= 0) continue;
          applyDamage(state, t, 1, { cause: 'nova', source: 'player' }, events);
          if (t.hp > 0) {
            const dx = Math.abs(t.x - p.x) >= Math.abs(t.y - p.y) ? Math.sign(t.x - p.x) : 0;
            const dy = dx === 0 ? Math.sign(t.y - p.y) : 0;
            pushUnit(state, t, dx, dy, pushDist, { source: 'player' }, events);
          }
        }
      } else {
        events.push({ type: 'player_pulse', x: p.x, y: p.y });
        for (const d of DIRS) {
          const occ = getUnitAt(state, p.x + d.dx, p.y + d.dy);
          if (occ && occ.id !== 'player' && !occ.isAlly && occ.hp > 0) {
            pushUnit(state, occ, d.dx, d.dy, pushDist, { source: 'player' }, events);
          }
        }
      }
    } else if (matched.type === 'ultimate') {
      const hero = getHeroSpec(state);
      p.momentum = 0;
      const targets = getLivingEnemies(state);
      const focus = hero.id === 'ember_artificer' ? [...targets].sort((a,b) => b.hp - a.hp).slice(0, 3) : targets;
      events.push({
        type: 'hero_ultimate',
        heroId: hero.id,
        x: p.x,
        y: p.y,
        targetIds: focus.map((t) => t.id),
        targets: focus.map(({x,y}) => ({x,y})),
        frozenTiles: hero.id === 'frost_guqin' ? targets.flatMap((e) => getAttackImpact(state, e).tiles) : [],
      });

      if (hero.id === 'frost_guqin') {
        for (const e of targets) {
          if (e.hp <= 0) continue;
          applyDamage(state, e, 1, { cause: 'ultimate', source: 'player' }, events);
          if (e.hp > 0 && e.intent && e.intent.type === 'attack') {
            e.intent = { type: 'wait' };
            events.push({ type: 'enemy_frozen', enemyId: e.id, x: e.x, y: e.y });
          }
        }
      } else if (hero.id === 'ember_artificer') {
        for (const e of focus) {
          if (e.hp <= 0) continue;
          applyDamage(state, e, 2, { cause: 'ultimate', source: 'player' }, events);
          if (e.hp > 0) {
            const { dx, dy } = getCardinalDir(p.x, p.y, e.x, e.y);
            pushUnit(state, e, dx, dy, 1, { source: 'player' }, events);
          }
        }
      } else {
        for (const e of targets) {
          if (e.hp <= 0) continue;
          applyDamage(state, e, 1, { cause: 'ultimate', source: 'player' }, events);
          if (e.hp > 0) {
            const { dx, dy } = getCardinalDir(p.x, p.y, e.x, e.y);
            pushUnit(state, e, dx, dy, 1, { source: 'player' }, events);
          }
        }
      }
    }

    // Capture actual HP removed before allies, routs and enemy attacks. Overkill cannot inflate previews.
    const playerHits = [];
    state.enemies.forEach((enemy, index) => {
      const damage = prevState.enemies[index].hp - enemy.hp;
      if (damage > 0) playerHits.push({ id: enemy.id, damage, killed: enemy.hp === 0 });
    });

    // --- PHASE 1.5: AUTO-CHESS ALLIES PHASE ---
    if (getLivingEnemies(state).length > 0 && state.player.hp > 0) {
      resolveAlliesPhase(state, events);
    }

    routIfBeheaded(state, events);

    // "神之一手 · 再动" Brilliant Move Extra Turn Check (2+ kills, jar/cinder chain kill, or flank/backstab kill!)
    const phase1Kills = events.filter((ev) => ev.type === 'kill');
    if (phase1Kills.length >= 2) {
      state.stats.multiKills++;
      events.push({ type: 'multi_kill', count: phase1Kills.length, x: p.x, y: p.y });
    }
    const playerPhaseCount = events.length;
    const hasChainKill = phase1Kills.some((ev) => ev.blast);
    const hasFlankKill = phase1Kills.some((ev) => ev.flankKill);
    const triggeredBrilliant =
      state.mode !== 'puzzle' &&
      !state.usedExtraTurnThisRound &&
      state.player.hp > 0 &&
      getLivingEnemies(state).length > 0 &&
      (phase1Kills.length >= 2 || hasChainKill || hasFlankKill);

    // A seal can remove a locked attacker, or a new soldier can intercept a shot.
    // Snapshot only once these changes have settled and before any enemy moves.
    if (!triggeredBrilliant && state.player.hp > 0 && getLivingEnemies(state).length) {
      resolveInkRifts(state, events);
    }
    const postPlayerEnemySnapshot = state.enemies.map((e) => ({
      id: e.id,
      type: e.type,
      x: e.x,
      y: e.y,
      hp: e.hp,
      maxHp: e.maxHp,
      intent: e.intent ? { ...e.intent } : null,
      impact: !triggeredBrilliant && e.hp > 0 && state.player.hp > 0 ? getAttackImpact(state, e) : { tiles: [], hitUnitIds: [] },
    }));

    // Two separate self-destructs or kills by a single ultimate are not a chain.
    function recordBlastChains() {
      const chains = new Map();
      for (const ev of events) {
        if (ev.blastId === undefined) continue;
        if (!chains.has(ev.blastId)) chains.set(ev.blastId, []);
        chains.get(ev.blastId).push(ev);
      }
      for (const blasts of chains.values()) {
        if (blasts.length < 2) continue;
        for (const blast of blasts) blast.chained = true;
        state.stats.chainBlasts++;
        events.push({ type: 'chain_blast', count: blasts.length, x: blasts[0].x, y: blasts[0].y });
      }
    }

    // Include health lost after star healing, even if end-of-floor healing cancels it out.
    function damageTaken() {
      const healed = events.reduce((total, ev) => total + (ev.type === 'heal' ? ev.amount : 0), 0);
      return Math.max(0, playerStartHp + healed - p.hp);
    }

    function finishTurn(floorCleared, extraTurn = false, nextState = state) {
      if (floorCleared) state.inkRifts = [];
      const flourish = measureFlourish(events, floorCleared, extraTurn, prevState.usedExtraTurnThisRound);
      state.flourish = Math.max(state.flourish || 0, flourish);
      if (flourish) events.push({ type: 'flourish', level: flourish, x: p.x, y: p.y });
      return {
        state: nextState, events, playerPhaseCount, postPlayerEnemySnapshot, playerHits, valid: true,
        summary: {
          damageTakenByPlayer: damageTaken(),
          killsThisTurn: state.stats.kills - playerStartKills,
          friendlyFireKillsThisTurn: state.stats.friendlyFireKills - playerStartFriendly,
          abyssKillsThisTurn: state.stats.abyssKills - playerStartAbyss,
          floorCleared,
          extraTurn,
        },
      };
    }

    if (triggeredBrilliant) {
      recordBlastChains();
      state.stats.extraTurns++;
      state.usedExtraTurnThisRound = true;
      if (hasRelic(state, 'victory_rush')) {
        p.momentum = Math.min(3, (p.momentum || 0) + 1);
        p.shield = Math.min(3, (p.shield || 0) + 1);
        events.push({ type: 'relic_trigger', relicId: 'victory_rush', x: p.x, y: p.y });
      }
      state.player.cooldowns.dash = Math.max(0, state.player.cooldowns.dash - 1);
      state.player.cooldowns.pulse = Math.max(0, state.player.cooldowns.pulse - 1);
      const reason =
        phase1Kills.length >= 2
          ? `一招 ${phase1Kills.length} 连杀`
          : hasChainKill
          ? '机关连爆绝杀'
          : '破绽必杀';
      events.push({ type: 'brilliant_extra_turn', reason, x: p.x, y: p.y });
      const pulled = matched.stance === 'pull' && getEnemyById(state, matched.stanceTargetId);
      const locked = pulled?.intent;
      refreshEnemyIntents(state);
      if (locked?.type === 'attack') pulled.intent = locked;
      return finishTurn(false, true);
    }

    state.usedExtraTurnThisRound = false;

    // --- PHASE 2: ENEMY PHASE ---
    if (getLivingEnemies(state).length > 0 && state.player.hp > 0) {
      // A new reinforcement has no intent until the normal end-of-turn refresh.
      const orderedEnemies = [...state.enemies]
        .filter((e) => e.hp > 0)
        .sort((a, b) => a.order - b.order);

      for (const enemy of orderedEnemies) {
        if (enemy.hp <= 0 || state.player.hp <= 0) continue;
        if (enemy.type === 'striker') enemy.exposed = false;
        const intent = enemy.intent;
        if (!intent || intent.type === 'wait') continue;

        if (intent.type === 'attack') {
          if (enemy.type === 'brute') enemy.shieldDir = { dx: intent.dx, dy: intent.dy };
          const impact = getAttackImpact(state, enemy);
          events.push({
            type: 'enemy_attack',
            enemyId: enemy.id,
            enemyType: enemy.type,
            pattern: intent.pattern,
            fromX: enemy.x,
            fromY: enemy.y,
            dx: intent.dx,
            dy: intent.dy,
            tiles: impact.tiles,
          });

          const hitEntries = impact.tiles
            .map((t) => ({ tile: t, unit: getUnitAt(state, t.x, t.y) }))
            .filter((item) => item.unit && item.unit.id !== enemy.id && item.unit.hp > 0);

          const detonating = intent.pattern === 'detonate';
          const blastId = detonating ? events.length : undefined;
          const bonus = detonating ? blastBonus(state, events, enemy.x, enemy.y) : 0;
          // Remove the source before adjacent blasts can kill it a second time.
          if (detonating) enemy.hp = 0;
          const seenUnits = new Set();
          for (const { tile, unit } of hitEntries) {
            if (seenUnits.has(unit.id) || unit.hp <= 0) continue;
            seenUnits.add(unit.id);
            const isFriendlyFire = unit.id !== 'player' && !unit.isAlly;
            const dmgRes = applyDamage(
              state,
              unit,
              intent.damage + (isFriendlyFire ? bonus : 0),
              {
                cause: 'enemy_attack',
                source: enemy.id,
                blastId,
                friendlyFire: isFriendlyFire,
              },
              events
            );

            // Jade Guard reflect against adjacent melee attacks
            if (
              unit.id === 'player' &&
              dmgRes.blocked > 0 &&
              hasRelic(state, 'jade_guard') &&
              (intent.pattern === 'melee' || intent.pattern === 'cleave') &&
              manhattan(enemy.x, enemy.y, p.x, p.y) === 1 &&
              enemy.hp > 0
            ) {
              events.push({ type: 'relic_trigger', relicId: 'jade_guard', x: p.x, y: p.y });
              applyDamage(state, enemy, 1, { cause: 'reflect', source: 'player' }, events);
            }

            // Knockback from Brute cleave, Cinder detonation, or Boss strikes
            if (unit.hp > 0 && (tile.pushDx !== 0 || tile.pushDy !== 0)) {
              pushUnit(
                state,
                unit,
                tile.pushDx,
                tile.pushDy,
                1,
                { source: enemy.id, friendlyFire: isFriendlyFire, blastId },
                events
              );
            }
          }

          if (detonating) {
            for (const tile of impact.tiles) {
              if (state.board[tile.y][tile.x] === TILE.JAR) triggerBlast(state, tile.x, tile.y, events, null, blastId);
            }
            events.push({
              type: 'cinder_self_destruct',
              blastId,
              enemyId: enemy.id,
              x: enemy.x,
              y: enemy.y,
            });
            registerEnemyKill(state, enemy, { cause: 'detonate', friendlyFire: false }, events);
          }

          // Post-attack pursuit for nimble enemies
          if (enemy.hp > 0 && state.player.hp > 0 && enemy.type !== 'brute') {
            const afterIntent = computeSingleEnemyIntent(state, enemy);
            if (afterIntent.type === 'move') {
              const step = computeEnemyMoveStep(state, enemy);
              if (step) {
                const fromX = enemy.x;
                const fromY = enemy.y;
                enemy.x = step.x;
                enemy.y = step.y;
                events.push({
                  type: 'enemy_move',
                  enemyId: enemy.id,
                  fromX,
                  fromY,
                  toX: step.x,
                  toY: step.y,
                  pursuit: true,
                });
              }
            }
          }
        } else if (intent.type === 'move') {
          const aligned = enemy.x === p.x || enemy.y === p.y;
          const distNow = manhattan(enemy.x, enemy.y, p.x, p.y);
          const maxSteps = enemy.type === 'striker' && (distNow >= 3 || (aligned && distNow >= 2)) ? 2 : 1;
          let stepsMoved = 0;
          for (let s = 0; s < maxSteps; s++) {
            if (enemy.hp <= 0 || state.player.hp <= 0) break;
            const curCheck = computeSingleEnemyIntent(state, enemy);
            if (curCheck.type === 'attack') break;

            const step = computeEnemyMoveStep(state, enemy);
            if (!step) break;
            const fromX = enemy.x;
            const fromY = enemy.y;
            enemy.x = step.x;
            enemy.y = step.y;
            if (enemy.type === 'brute') enemy.shieldDir = { dx: step.x - fromX, dy: step.y - fromY };
            stepsMoved++;
            if (state.board[enemy.y][enemy.x] === TILE.STAR) {
              state.board[enemy.y][enemy.x] = TILE.FLOOR;
              events.push({ type: 'star_stolen', enemyId: enemy.id, x: enemy.x, y: enemy.y });
            }
            events.push({
              type: 'enemy_move',
              enemyId: enemy.id,
              fromX,
              fromY,
              toX: step.x,
              toY: step.y,
              retreating: Boolean(step.retreating),
            });
          }
          if (enemy.type === 'striker') {
            enemy.exposed = stepsMoved >= 2;
          }
        }
        routIfBeheaded(state, events);
      }
    }

    // --- PHASE 3: END OF TURN CLEANUP & STATE TRANSITIONS ---
    recordBlastChains();
    const tookDamageThisTurn = damageTaken() > 0;
    state.tookDamageLastTurn = tookDamageThisTurn;
    state.player.shield = 0;
    state.player.cooldowns.dash = Math.max(0, state.player.cooldowns.dash - 1);
    state.player.cooldowns.pulse = Math.max(0, state.player.cooldowns.pulse - 1);

    if (state.player.hp <= 0) {
      state.phase = 'defeat';
      state.defeatReason = 'hp_zero';
      events.push({ type: 'defeat', floor: state.floor, score: state.score, reason: 'hp_zero' });
    } else if (getLivingEnemies(state).length === 0) {
      state.stats.floorsCleared += 1;
      state.score += 100 * state.floor;
      const floorGold = 18 + (state.player.hp === state.player.maxHp ? 10 : 0) + (state.isEliteFloor ? 30 : 0);
      state.gold = (state.gold || 0) + floorGold;

      if (hasRelic(state, 'crimson_edge') && state.player.hp < state.player.maxHp) {
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
        events.push({ type: 'heal', x: state.player.x, y: state.player.y, amount: 1 });
      }

      const targetGoal = state.useBranchingMap ? (state.journeyTotal || JOURNEY_STEPS) : CAMPAIGN_FLOORS;
      const curStep = state.useBranchingMap ? (state.journeyStep || state.floor) : state.floor;

      if (state.mode === 'puzzle' || state.mode === 'ai_custom') {
        state.phase = 'victory';
        events.push({ type: 'victory', floor: state.floor, score: state.score, mode: state.mode });
      } else if (!state.endless && curStep >= targetGoal) {
        state.phase = 'victory';
        events.push({ type: 'victory', floor: state.floor, score: state.score, mode: state.mode });
      } else {
        const choices = pickRelicChoices(state);
        if (choices.length > 0) {
          state.phase = 'relic_choice';
          state.pendingRelics = choices;
          events.push({ type: 'floor_clear', floor: state.floor, choices, gold: floorGold });
        } else {
          state.journeyStep = state.floor + 1;
          const nextFloorState = generateFloorState(state, state.floor + 1, state.seed);
          events.push({ type: 'floor_clear', floor: state.floor, choices: [], gold: floorGold });
          return finishTurn(true, false, nextFloorState);
        }
      }
    } else if (state.mode === 'puzzle' && state.puzzleParTurns > 0 && state.turn >= state.puzzleParTurns) {
      state.phase = 'defeat';
      state.defeatReason = 'turn_limit';
      events.push({ type: 'defeat', floor: state.floor, score: state.score, reason: 'turn_limit' });
    } else {
      state.turn += 1;
      if (getActiveSynergies(state).preservation && !tookDamageThisTurn) {
        state.player.shield = 1;
        events.push({ type: 'synergy_trigger', path: 'preservation', x: state.player.x, y: state.player.y });
      }
      refreshEnemyIntents(state);
    }

    return finishTurn(state.phase === 'relic_choice' || state.phase === 'victory');
  }

  // Pure dry-run preview used by Canvas hover overlay & tactical advisor
  function simulatePlayerAction(state, action) {
    const res = executeTurn(state, action);
    if (!res.valid) return null;

    const friendlyFireHits = res.events.filter(
      (ev) => ev.type === 'damage' && ev.friendlyFire
    );
    const abyssDrops = res.events.filter((ev) => ev.type === 'abyss_drop');
    const slams = res.events.filter((ev) => ev.type === 'slam' || ev.type === 'abyss_resist');
    const collisions = res.events.filter((ev) => ev.type === 'collision');
    const blocks = res.events.filter((ev) => ev.type === 'block');
    const jarExplosions = res.events.filter((ev) => ev.type === 'jar_explode');
    const cinderChainBooms = res.events.filter((ev) => ev.type === 'cinder_chain_boom');
    const flankBreaks = res.events.filter((ev) => ev.type === 'flank_break');
    const shieldBlocked = res.events.filter((ev) => ev.type === 'enemy_shield_block');
    const starClaimed = res.events.some((ev) => ev.type === 'star_claim');
    const extraTurn = Boolean(res.summary && res.summary.extraTurn);

    // Aggregate dynamic enemy responses (final tile each enemy moves to if player plays this move!)
    const enemyMoveMap = new Map();
    for (const ev of res.events) {
      if (ev.type === 'enemy_move') {
        const cur = enemyMoveMap.get(ev.enemyId);
        if (!cur) {
          enemyMoveMap.set(ev.enemyId, {
            enemyId: ev.enemyId,
            fromX: ev.fromX,
            fromY: ev.fromY,
            toX: ev.toX,
            toY: ev.toY,
            steps: 1,
            retreating: Boolean(ev.retreating),
          });
        } else {
          cur.toX = ev.toX;
          cur.toY = ev.toY;
          cur.steps += 1;
          cur.retreating = cur.retreating || Boolean(ev.retreating);
        }
      }
    }

    return {
      action,
      nextState: res.state,
      events: res.events,
      playerPhaseCount: res.playerPhaseCount,
      postPlayerEnemySnapshot: res.postPlayerEnemySnapshot,
      playerHits: res.playerHits,
      chainBlast: res.events.some((ev) => ev.type === 'chain_blast'),
      damageTakenByPlayer: res.summary.damageTakenByPlayer,
      killsThisTurn: res.summary.killsThisTurn,
      friendlyFireHits,
      abyssDrops,
      slams,
      collisions,
      blocks,
      jarExplosions,
      cinderChainBooms,
      flankBreaks,
      shieldBlocked,
      inkOpened: res.events.some((ev) => ev.type === 'ink_open'),
      inkSeal: res.events.find((ev) => ev.type === 'ink_seal'),
      reinforcement: res.events.find((ev) => ev.type === 'ink_spawn'),
      starClaimed,
      extraTurn,
      predictedEnemyMoves: [...enemyMoveMap.values()],
      floorCleared: res.summary.floorCleared,
    };
  }

  // Free Turn-1 Opening Reposition ("定子开局")
  function shiftOpeningPosition(state, x, y) {
    if (!state || state.phase !== 'player' || state.turn !== 1 || state.usedOpeningShift) return null;
    const spots = state.openingSpots || [];
    if (!spots.some((s) => s.x === x && s.y === y)) return null;
    if (state.player.x === x && state.player.y === y) return null;
    const next = cloneState(state);
    next.player.x = x;
    next.player.y = y;
    next.usedOpeningShift = true;
    repositionAlliesNearPlayer(next);
    refreshEnemyIntents(next);
    return next;
  }

  function buildBranchingChoices(state) {
    const nextStep = (state.journeyStep || state.floor) + 1;
    const rng = createRng(state.seed + nextStep * 4099 + (state.stats.kills || 0) * 19);
    const act = Math.min(3, Math.ceil(nextStep / 3));
    const isActBossStep = nextStep % 3 === 0;
    const affixPool = ['ice_slide', 'thunder_eye', 'wind_boost'];
    const pickAffix = (offset = 0) => affixPool[Math.floor((rng() * 3 + offset) % 3)];

    if (isActBossStep) {
      const bossNames = {
        1: { title: '一幕首领 · 玄甲墨将', subtitle: '春樱终阵 · 首领镇守', affix: 'thunder_eye' },
        2: { title: '二幕首领 · 烟雨炎魁', subtitle: '夏荷终阵 · 冰霜滑道', affix: 'ice_slide' },
        3: { title: '三幕终局 · 墨王真身', subtitle: '秋枫王座 · 定鼎乾坤', affix: 'none' },
      };
      const b = bossNames[act] || bossNames[3];
      return [
        {
          id: `route_${nextStep}_boss`,
          kind: 'boss',
          badge: `第 ${act} 幕首领`,
          title: b.title,
          subtitle: b.subtitle,
          affix: b.affix,
          reward: '丰厚墨玉 + 赐福金印',
          salt: nextStep * 13,
        },
      ];
    }

    const routes = [
      {
        id: `route_${nextStep}_battle`,
        kind: 'battle',
        badge: '演武墨阵',
        title: `第 ${nextStep} 阵 · 奇局对弈`,
        subtitle: BOARD_AFFIXES[pickAffix(0)].desc,
        affix: pickAffix(0),
        reward: '赐福三选一 + 墨玉',
        salt: nextStep * 31,
      },
      {
        id: `route_${nextStep}_elite`,
        kind: 'elite',
        badge: '凶险精英',
        title: '玄甲精英阵',
        subtitle: '敌阵强化但战利丰厚，自带奇特棋盘法则',
        affix: pickAffix(1),
        reward: '+30 额外墨玉 + 赐福',
        salt: nextStep * 53,
      },
    ];

    if (nextStep % 2 === 0) {
      routes.push({
        id: `route_${nextStep}_event`,
        kind: 'event',
        badge: '仙舟奇遇',
        title: '未知奇遇亭',
        subtitle: '触发古棋残摊、灵泉听琴或青瓷弈祠随机事件',
        affix: 'none',
        reward: '奇遇机缘',
        salt: nextStep * 71,
      });
    } else {
      routes.push({
        id: `route_${nextStep}_market`,
        kind: 'market',
        badge: '墨玉市集',
        title: '流云墨玉坊',
        subtitle: '避战整备：以墨玉回血、刷新赐福或招募自动弈子',
        affix: 'none',
        reward: '自由整备',
        salt: nextStep * 89,
      });
    }
    return routes;
  }

  function enterNextJourneyMap(state) {
    const next = cloneState(state);
    next.phase = 'map_choice';
    next.pendingRelics = [];
    next.activeEvent = null;
    next.pendingRoutes = buildBranchingChoices(next);
    return next;
  }

  function selectRouteNode(state, routeId) {
    if (state.phase !== 'map_choice') return state;
    const node = (state.pendingRoutes || []).find((r) => r.id === routeId) || (state.pendingRoutes || [])[0];
    if (!node) return state;

    const next = cloneState(state);
    next.journeyStep = (next.journeyStep || next.floor) + 1;
    next.pendingRoutes = [];

    if (node.kind === 'event') {
      const rng = createRng(next.seed + next.journeyStep * 131);
      const ev = ROGUELIKE_EVENTS[Math.floor(rng() * ROGUELIKE_EVENTS.length)];
      next.phase = 'event_choice';
      next.activeEvent = ev;
      return next;
    }

    if (node.kind === 'market') {
      next.phase = 'market_choice';
      next.pendingRelics = pickRelicChoices(next, next.journeyStep * 29);
      next.rerollCost = 16;
      return next;
    }

    return generateFloorState(next, next.floor + 1, next.seed, node);
  }

  function resolveEventChoice(state, choiceId) {
    if (state.phase !== 'event_choice' || !state.activeEvent) return state;
    const next = cloneState(state);
    const giveRandomRelic = () => {
      const owned = new Set(next.relics);
      const avail = RELICS.filter((r) => !owned.has(r.id));
      if (avail.length > 0) {
        const rng = createRng(next.seed + next.journeyStep * 337);
        const pick = avail[Math.floor(rng() * avail.length)];
        next.relics.push(pick.id);
        if (pick.id === 'crimson_edge') {
          next.player.maxHp += 1;
          next.player.hp = Math.min(next.player.maxHp, next.player.hp + 1);
        }
      }
    };

    if (choiceId === 'blood_relic') {
      next.player.hp = Math.max(1, next.player.hp - 1);
      giveRandomRelic();
    } else if (choiceId === 'take_gold') {
      next.gold = (next.gold || 0) + 28;
    } else if (choiceId === 'take_gold_small') {
      next.gold = (next.gold || 0) + 22;
    } else if (choiceId === 'heal_two') {
      next.player.hp = Math.min(next.player.maxHp, next.player.hp + 2);
      next.undoLeft = 2;
    } else if (choiceId === 'charge_ult') {
      next.nextFloorStartFullUlt = true;
      next.nextFloorBonusShield = 1;
    } else if (choiceId === 'recruit_blade') {
      if ((next.allyRoster || []).length < 2) next.allyRoster = [...(next.allyRoster || []), 'ally_blade'];
      else next.gold = (next.gold || 0) + 22;
    } else if (choiceId === 'recruit_archer') {
      if ((next.allyRoster || []).length < 2) next.allyRoster = [...(next.allyRoster || []), 'ally_archer'];
      else next.gold = (next.gold || 0) + 22;
    } else if (choiceId === 'max_hp_up') {
      next.player.maxHp += 1;
      next.player.hp = Math.min(next.player.maxHp, next.player.hp + 1);
    } else if (choiceId === 'gold_relic') {
      if ((next.gold || 0) >= 25) {
        next.gold -= 25;
        giveRandomRelic();
      }
    }

    next.activeEvent = null;
    return enterNextJourneyMap(next);
  }

  function buyMarketRelic(state, relicId) {
    if (state.phase !== 'market_choice' || !state.pendingRelics.includes(relicId)) return null;
    const cost = 26;
    if ((state.gold || 0) < cost) return null;
    const next = cloneState(state);
    next.gold -= cost;
    next.relics.push(relicId);
    if (relicId === 'crimson_edge') {
      next.player.maxHp += 1;
      next.player.hp = Math.min(next.player.maxHp, next.player.hp + 1);
    }
    next.pendingRelics = next.pendingRelics.filter((id) => id !== relicId);
    return next;
  }

  function finishMarket(state) {
    if (state.phase !== 'market_choice') return state;
    return enterNextJourneyMap(state);
  }

  function chooseRelic(state, relicId) {
    if (state.phase !== 'relic_choice' || !state.pendingRelics.includes(relicId)) {
      return state;
    }
    const next = cloneState(state);
    next.relics.push(relicId);
    if (!next.stanceId && next.mode !== 'puzzle') {
      const path = RELICS.find((r) => r.id === relicId)?.path;
      next.stanceId = Object.keys(STANCES).find((id) => STANCES[id].path === path) || null;
    }
    if (relicId === 'crimson_edge') {
      next.player.maxHp += 1;
      next.player.hp = Math.min(next.player.maxHp, next.player.hp + 1);
    }
    if (next.useBranchingMap && !next.endless) {
      return enterNextJourneyMap(next);
    }
    next.journeyStep = next.floor + 1;
    return generateFloorState(next, next.floor + 1, next.seed);
  }

  function rerollRelics(state) {
    if (state.phase !== 'relic_choice' && state.phase !== 'market_choice') return null;
    const cost = state.rerollCost || 18;
    if ((state.gold || 0) < cost) return null;
    const owned = new Set(state.relics);
    const available = RELICS.filter((r) => !owned.has(r.id));
    if (available.length <= 3) return null;

    const next = cloneState(state);
    next.gold -= cost;
    next.rerollCost = cost + 8;
    const prevKey = (state.pendingRelics || []).join(',');
    let fresh = pickRelicChoices(next, next.rerollCost);
    for (let s = 1; s <= 6 && fresh.join(',') === prevKey; s++) {
      fresh = pickRelicChoices(next, next.rerollCost + s * 17);
    }
    next.pendingRelics = fresh;
    return next;
  }

  function healInShop(state) {
    if (state.phase !== 'relic_choice' && state.phase !== 'market_choice') return null;
    const cost = 20;
    if ((state.gold || 0) < cost || state.player.hp >= state.player.maxHp) return null;
    const next = cloneState(state);
    next.gold -= cost;
    next.player.hp = Math.min(next.player.maxHp, next.player.hp + 1);
    return next;
  }

  function buyAlly(state, allyType) {
    if (state.phase !== 'relic_choice' && state.phase !== 'market_choice') return null;
    const spec = ALLY_TYPES[allyType];
    if (!spec) return null;
    const roster = state.allyRoster || [];
    if (roster.length >= 2) return null;
    if ((state.gold || 0) < spec.cost) return null;
    const next = cloneState(state);
    next.gold -= spec.cost;
    next.allyRoster = [...roster, allyType];
    return next;
  }

  function continueEndless(state) {
    if (state.phase !== 'victory') return state;
    const next = cloneState(state);
    next.endless = true;
    const choices = pickRelicChoices(next);
    if (choices.length > 0) {
      next.phase = 'relic_choice';
      next.pendingRelics = choices;
      return next;
    }
    next.journeyStep = next.floor + 1;
    return generateFloorState(next, next.floor + 1, next.seed);
  }

  function undoTurn(state) {
    if (state.phase !== 'player' || state.undoLeft <= 0 || !state.undoSnapshot) {
      return null;
    }
    const restored = cloneState(state.undoSnapshot);
    restored.undoLeft = Math.max(0, state.undoLeft - 1);
    if (!restored.undoLeft) restored.undoSnapshot = null;
    return restored;
  }

  // Deterministic Tactical Advisor — evaluates every legal move via exact engine simulation.
  // Serves both as instant offline strategist AND verified action grounding for DeepSeek AI!
  function recommendBestAction(state) {
    const actions = getValidPlayerActions(state);
    if (actions.length === 0) return { best: null, ranked: [] };

    const cols = ['一', '二', '三', '四', '五', '六'];
    const rows = ['甲', '乙', '丙', '丁', '戊', '己'];

    const scored = actions
      .map((act, idx) => {
        const sim = simulatePlayerAction(state, act);
        if (!sim) return null;
        const remaining = new Map(sim.nextState.enemies.map((e) => [e.id, e.hp]));
        const dmgDealt = state.enemies.reduce((sum, e) =>
          sum + Math.max(0, e.hp - (remaining.get(e.id) || 0)), 0);
        const abyssKills = sim.abyssDrops.filter((e) => e.targetId !== 'player').length;

        let score = 0;
        if (sim.floorCleared) score += 600;
        if (sim.nextState.player.hp <= 0) score -= 1200;
        score -= sim.damageTakenByPlayer * 240;
        score += sim.killsThisTurn * 120;
        score += sim.friendlyFireHits.length * 75;
        score += abyssKills * 65;
        score += (sim.slams.length + sim.collisions.length) * 40;
        score += dmgDealt * 22;
        score += sim.blocks.length * 14;
        if (sim.inkSeal?.hostile) score += 46;
        if (sim.reinforcement) score -= 38;
        if (sim.extraTurn) score += 60;
        if (act.stance) score -= 4; // Save the once-per-floor step when the outcomes tie.
        if (act.type === 'strike' || act.type === 'pulse' || act.type === 'dash') score += 8;
        if (act.type === 'guard' && sim.blocks.length === 0) score -= 12;

        const coord = `(${cols[act.x]}·${rows[act.y]})`;
        let label = '';
        if (act.type === 'move') {
          const side = act.stanceDir && DIRS.find((d) => d.dx === act.stanceDir.dx && d.dy === act.stanceDir.dy);
          label = act.stance ? STANCES[state.stanceId].name + (side ? ' · ' + side.label + '侧敌' : '') + ' → ' + coord : '步移至 ' + coord;
        }
        else if (act.type === 'strike_jar') label = `击碎 ${coord}「爆墨坛」`;
        else if (act.type === 'strike') {
          const t = state.enemies.find((e) => e.id === act.targetId);
          label = `挥斩 ${coord}「${t ? t.name : '敌'}」`;
        } else if (act.type === 'dash') label = act.subkind === 'swap' ? `移星换斗至 ${coord}` : act.subkind === 'leap' ? `烈焰跃斩至 ${coord}` : `疾闪穿刺至 ${coord}`;
        else if (act.type === 'pulse') label = act.subkind === 'pull' ? '发动「寒音引」' : act.subkind === 'nova' ? '发动「聚火引爆」' : `原地发动「震掌」`;
        else if (act.type === 'ultimate') label = `释放满屏大招「${getHeroSpec(state).ult.name}」`;
        else label = `原地「静守」蓄盾`;

        const traits = [];
        if (sim.floorCleared) traits.push('一击清阵');
        if (sim.extraTurn) traits.push('神之一手 · 再动');
        if (sim.chainBlast) traits.push('爆墨连爆');
        if (sim.flankBreaks.length) traits.push('破绽破甲');
        if (sim.inkOpened) traits.push('活砚涌墨');
        else if (sim.starClaimed) traits.push('天元踏星');
        if (sim.inkSeal) traits.push(sim.inkSeal.hostile ? '封口压杀 +12玉' : '以身封口');
        if (sim.reinforcement) traits.push('援兵入阵');
        if (abyssKills > 0) traits.push(`推落墨渊×${abyssKills}`);
        if (sim.friendlyFireHits.length > 0) traits.push(`诱敌误伤×${sim.friendlyFireHits.length}`);
        if (sim.slams.length + sim.collisions.length > 0) traits.push('撞击增伤');
        if (sim.killsThisTurn > 0) traits.push(`斩杀 ${sim.killsThisTurn} 敌`);
        if (sim.damageTakenByPlayer === 0) traits.push(sim.blocks.length > 0 ? '格挡无伤' : '全程无伤');
        else traits.push(`自身受击 -${sim.damageTakenByPlayer}`);

        return {
          index: idx,
          action: act,
          label,
          score,
          dmgDealt,
          kills: sim.killsThisTurn,
          damageTaken: sim.damageTakenByPlayer,
          floorCleared: sim.floorCleared,
          reason: traits.join(' · '),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);

    return { best: scored[0] || null, ranked: scored };
  }

  return {
    createRng,
    inBounds,
    manhattan,
    cloneState,
    getHeroSpec,
    getRank,
    RANK_TIERS,
    hasRelic,
    getActiveSynergies,
    getSlamDamage,
    getPushDistance,
    getDashMaxCooldown,
    getPulseMaxCooldown,
    getLivingEnemies,
    getLivingAllies,
    getUnitAt,
    getAttackImpact,
    areAllFloorsConnected,
    getDailySeed,
    createGame,
    createPuzzleGame,
    createCustomArenaGame,
    generateFloorState,
    isSameAction,
    getValidPlayerActions,
    executeTurn,
    simulatePlayerAction,
    buildBranchingChoices,
    enterNextJourneyMap,
    selectRouteNode,
    resolveEventChoice,
    buyMarketRelic,
    finishMarket,
    chooseRelic,
    rerollRelics,
    healInShop,
    buyAlly,
    continueEndless,
    undoTurn,
    shiftOpeningPosition,
    recommendBestAction,
  };
});
