// 《寸步 · 墨阵》(INKSTEP) — DeepSeek AI Strategist & Custom Stage Forge (with deterministic offline fallback)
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
    root.InkstepAI = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (C, E) {
  const STORAGE_KEY = 'inkstep_deepseek_key_v1';
  let serverKeyReady = false;

  function getApiKey() {
    try {
      return (localStorage.getItem(STORAGE_KEY) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function setApiKey(key) {
    try {
      const clean = String(key || '').trim();
      if (!clean) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, clean);
      return Boolean(clean);
    } catch (_) {
      return false;
    }
  }

  function hasApiKey() {
    return getApiKey().length > 6 || serverKeyReady;
  }

  function isServerKeyReady() {
    return serverKeyReady;
  }

  function isProxyAvailable() {
    return typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol);
  }

  async function refreshServerStatus() {
    if (!isProxyAvailable()) return false;
    try {
      const r = await fetch('/api/deepseek/status');
      if (r.ok) {
        const j = await r.json();
        serverKeyReady = Boolean(j && j.serverConfigured);
      }
    } catch (_) {}
    return serverKeyReady;
  }

  async function callDeepSeek(messages, { temperature = 0.4, max_tokens = 420, jsonMode = true } = {}) {
    const key = getApiKey();
    if (!key && !serverKeyReady) throw new Error('NO_KEY');
    if (!isProxyAvailable()) throw new Error('NO_PROXY');

    const body = {
      model: 'deepseek-chat',
      messages,
      temperature,
      max_tokens,
    };
    if (jsonMode) body.response_format = { type: 'json_object' };

    const headers = { 'Content-Type': 'application/json' };
    if (key) headers['X-DeepSeek-Key'] = key;

    const resp = await fetch('/api/deepseek', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const msg = (data && data.error && (data.error.message || data.error)) || `HTTP ${resp.status}`;
      throw new Error(String(msg));
    }
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error('EMPTY_RESPONSE');
    return content;
  }

  function buildBoardSummary(state) {
    const p = state.player;
    const enemies = E.getLivingEnemies(state).map((e) => {
      const intentStr = e.intent && e.intent.type === 'attack'
        ? `锁定攻击(${e.intent.pattern}, 伤害${e.intent.damage})`
        : '准备逼近';
      return `${e.name}@(${e.x},${e.y}) HP${e.hp}/${e.maxHp} [${intentStr}]`;
    });
    const allies = E.getLivingAllies(state).map((a) => `${a.name}@(${a.x},${a.y}) HP${a.hp}/${a.maxHp}`);
    const abyss = [];
    const pillars = [];
    for (let y = 0; y < C.BOARD_SIZE; y++) {
      for (let x = 0; x < C.BOARD_SIZE; x++) {
        if (state.board[y][x] === C.TILE.ABYSS) abyss.push(`(${x},${y})`);
        else if (state.board[y][x] === C.TILE.PILLAR) pillars.push(`(${x},${y})`);
      }
    }
    return [
      `模式: ${state.mode} | 第${state.floor}阵「${state.floorTitle}」 第${state.turn}回合`,
      `主角墨剑客: (${p.x},${p.y}) HP ${p.hp}/${p.maxHp} 护盾${p.shield} 剑意${p.momentum || 0}/3 疾闪CD${p.cooldowns.dash} 震掌CD${p.cooldowns.pulse}`,
      allies.length ? `己方弈子: ${allies.join('；')}` : '己方弈子: 无',
      `敌阵: ${enemies.join('；')}`,
      `深渊格: ${abyss.join(',') || '无'} | 石柱格: ${pillars.join(',') || '无'}`,
    ].join('\n');
  }

  async function askStrategist(state) {
    const rec = E.recommendBestAction(state);
    if (!rec.best) {
      return {
        source: 'offline',
        action: null,
        tagline: '当前无可行招式',
        advice: '棋局已定，无可落子之处。',
      };
    }

    const topChoices = rec.ranked.slice(0, 5);
    const offlineFallback = {
      source: 'offline',
      action: rec.best.action,
      label: rec.best.label,
      tagline: rec.best.floorCleared ? '绝杀清阵' : rec.best.damageTaken === 0 ? '无伤妙手' : '稳健周旋',
      advice: `推演首选「${rec.best.label}」：${rec.best.reason}。${
        hasApiKey() ? '' : '（配置 DeepSeek API Key 后可开启大模型军师深度讲解）'
      }`,
    };

    if (!hasApiKey() || !isProxyAvailable()) {
      return offlineFallback;
    }

    try {
      const candidateText = topChoices
        .map((c, i) => `[${i}] ${c.label} => 预演结果: ${c.reason} (评分${c.score})`)
        .join('\n');

      const raw = await callDeepSeek(
        [
          {
            role: 'system',
            content:
              '你是《寸步·墨阵》的仙舟罗浮风格「墨灵军师」。请基于已精确预演的合法候选招式选出最优一手，用凝练典雅、直接实用的中文给出战术点评。只输出 JSON：{"choiceIndex":0,"tagline":"四字评语","advice":"不超过55字的实战建议"}。绝不可编造候选之外的坐标。',
          },
          {
            role: 'user',
            content: `${buildBoardSummary(state)}\n\n精确预演的合法候选招式：\n${candidateText}`,
          },
        ],
        { temperature: 0.3, max_tokens: 220, jsonMode: true }
      );

      const parsed = JSON.parse(raw);
      const idx = Number.isInteger(parsed.choiceIndex) && parsed.choiceIndex >= 0 && parsed.choiceIndex < topChoices.length
        ? parsed.choiceIndex
        : 0;
      const chosen = topChoices[idx];
      return {
        source: 'deepseek',
        action: chosen.action,
        label: chosen.label,
        tagline: String(parsed.tagline || '天机妙手').slice(0, 12),
        advice: String(parsed.advice || `${chosen.label}：${chosen.reason}`).slice(0, 120),
      };
    } catch (err) {
      return {
        ...offlineFallback,
        warning: `DeepSeek 连接回退（${err.message}），已切换本地引擎精确推演`,
      };
    }
  }

  function buildOfflineCustomStage(promptText) {
    const text = String(promptText || '').trim();
    const wantsBoss = /墨王|boss|首领|终局/i.test(text);
    const wantsCinder = /火傀|爆炸|爆破|连环/i.test(text);
    const wantsArcher = /弩|箭|远程|误伤/i.test(text);
    const wantsAbyss = /深渊|墨渊|悬崖|坠渊|水/i.test(text);

    const enemies = [];
    if (wantsBoss) {
      enemies.push({ type: 'boss', x: 2, y: 1 }, { type: 'archer', x: 5, y: 1 }, { type: 'striker', x: 1, y: 2 });
    } else if (wantsCinder) {
      enemies.push(
        { type: 'cinder', x: 2, y: 2 },
        { type: 'cinder', x: 3, y: 1 },
        { type: 'brute', x: 4, y: 2 },
        { type: 'archer', x: 1, y: 1 }
      );
    } else if (wantsArcher) {
      enemies.push(
        { type: 'archer', x: 1, y: 1 },
        { type: 'archer', x: 4, y: 2 },
        { type: 'brute', x: 2, y: 2 },
        { type: 'striker', x: 3, y: 1 }
      );
    } else {
      enemies.push(
        { type: 'brute', x: 2, y: 1 },
        { type: 'cinder', x: 3, y: 2 },
        { type: 'archer', x: 5, y: 2 },
        { type: 'striker', x: 1, y: 2 }
      );
    }

    return {
      source: 'offline',
      spec: {
        title: text ? text.slice(0, 8) : '天机幻阵',
        subtitle: wantsBoss ? '墨王临阵 · 绝境试锋' : wantsCinder ? '流火纵横 · 一触即爆' : '本地演武生成器构筑',
        flavorQuote: text
          ? `依「${text.slice(0, 22)}」化形落阵（配置 DeepSeek API Key 可由大模型完全自由造局）`
          : '配置 DeepSeek API Key 可由大模型自由生成剧情与奇阵。',
        biomeFloor: wantsBoss ? 7 : wantsCinder ? 5 : wantsAbyss ? 3 : 2,
        playerX: 2,
        playerY: 4,
        pillars: wantsAbyss ? [[1, 3]] : [[1, 2], [4, 3]],
        abyss: wantsAbyss ? [[0, 1], [5, 1], [3, 0], [4, 4]] : [[0, 2], [5, 2]],
        enemies,
        relics: wantsCinder ? ['heavy_palm'] : ['domino'],
      },
    };
  }

  async function generateCustomStage(promptText) {
    const clean = String(promptText || '').trim();
    if (!hasApiKey() || !isProxyAvailable()) {
      return buildOfflineCustomStage(clean);
    }

    try {
      const raw = await callDeepSeek(
        [
          {
            role: 'system',
            content:
              '你是战棋游戏《寸步·墨阵》的关卡设计师。请根据玩家描述设计一个有趣、公平、有地形击退连击空间的 6x6（坐标 x,y 为 0..5）关卡。严格返回 JSON：{"title":"4-8字阵名","subtitle":"8-16字战术提示","flavorQuote":"一句仙侠战前判词","biomeFloor":1到7整数,"playerX":2,"playerY":4,"pillars":[[x,y]],"abyss":[[x,y]],"enemies":[{"type":"striker|archer|brute|cinder|boss","x":0..5,"y":0..5}],"relics":["heavy_palm|shatter|domino|tailwind|shadow_step|first_strike|jade_guard|crimson_edge"]}。限制：enemies 数量 3-5，不要与玩家或地形重叠，pillars 1-3个，abyss 2-4个，relics 0-1个。',
          },
          {
            role: 'user',
            content: `玩家关卡创意：${clean || '一场围绕深渊与火傀的惊险伏击战'}`,
          },
        ],
        { temperature: 0.75, max_tokens: 460, jsonMode: true }
      );
      const spec = JSON.parse(raw);
      return { source: 'deepseek', spec };
    } catch (err) {
      const fb = buildOfflineCustomStage(clean);
      fb.warning = `DeepSeek 生成回退（${err.message}），已按主题在本地生成关卡`;
      return fb;
    }
  }

  return {
    getApiKey,
    setApiKey,
    hasApiKey,
    isServerKeyReady,
    refreshServerStatus,
    isProxyAvailable,
    askStrategist,
    generateCustomStage,
  };
});
