// 《寸步 · 墨阵》(INKSTEP) — Star Rail Xianzhou UI, Multi-Mode Lobby, Auto-Chess Shop & DeepSeek AI Controller
(function () {
  const C = window.InkstepConstants;
  const E = window.InkstepEngine;
  const AI = window.InkstepAI;
  const { SoundEngine } = window.InkstepAudio;
  const { BoardRenderer } = window.InkstepRenderer;

  const BEST_STORAGE_KEY = 'inkstep_best_record_v2';
  const RING_CIRCUMFERENCE = 2 * Math.PI * 30;

  const dom = {
    canvas: document.getElementById('gameCanvas'),
    lobbyOverlay: document.getElementById('lobbyOverlay'),
    lobbyBestScore: document.getElementById('lobbyBestScore'),
    lobbyBestFloor: document.getElementById('lobbyBestFloor'),
    lobbyDailySeed: document.getElementById('lobbyDailySeed'),
    btnLobbyMusic: document.getElementById('btnLobbyMusic'),
    lobbyMusicLabel: document.getElementById('lobbyMusicLabel'),
    btnLobbyAiConfig: document.getElementById('btnLobbyAiConfig'),
    btnLobbyAiDock: document.getElementById('btnLobbyAiDock'),
    btnLobbyPuzzleQuick: document.getElementById('btnLobbyPuzzleQuick'),
    btnQuickStart: document.getElementById('btnQuickStart'),
    lobbyAiDot: document.getElementById('lobbyAiDot'),
    lobbyAiLabel: document.getElementById('lobbyAiLabel'),
    btnOpenAiForge: document.getElementById('btnOpenAiForge'),
    btnResumeMatch: document.getElementById('btnResumeMatch'),
    hudLayer: document.getElementById('hudLayer'),
    heroOrbWrap: document.getElementById('heroOrbWrap'),
    intentRingFill: document.getElementById('intentRingFill'),
    intentReadyTag: document.getElementById('intentReadyTag'),
    intentDiamonds: document.getElementById('intentDiamonds'),
    modeBadge: document.getElementById('modeBadge'),
    floorTag: document.getElementById('floorTag'),
    turnPill: document.getElementById('turnPill'),
    floorTitle: document.getElementById('floorTitle'),
    floorDots: document.getElementById('floorDots'),
    hpPips: document.getElementById('hpPips'),
    hpNum: document.getElementById('hpNum'),
    shieldBadge: document.getElementById('shieldBadge'),
    goldVal: document.getElementById('goldVal'),
    scoreVal: document.getElementById('scoreVal'),
    bestScoreVal: document.getElementById('bestScoreVal'),
    relicList: document.getElementById('relicList'),
    actionOrderList: document.getElementById('actionOrderList'),
    synergyPanel: document.getElementById('synergyPanel'),
    readoutBar: document.getElementById('readoutBar'),
    readoutHeadline: document.getElementById('readoutHeadline'),
    readoutTags: document.getElementById('readoutTags'),
    advisorCard: document.getElementById('advisorCard'),
    advisorBadge: document.getElementById('advisorBadge'),
    advisorTagline: document.getElementById('advisorTagline'),
    advisorText: document.getElementById('advisorText'),
    btnCloseAdvisor: document.getElementById('btnCloseAdvisor'),
    btnDash: document.getElementById('btnDash'),
    btnPulse: document.getElementById('btnPulse'),
    btnGuard: document.getElementById('btnGuard'),
    btnUndo: document.getElementById('btnUndo'),
    dashCd: document.getElementById('dashCd'),
    pulseCd: document.getElementById('pulseCd'),
    guardInfo: document.getElementById('guardInfo'),
    undoCount: document.getElementById('undoCount'),
    btnAdvisor: document.getElementById('btnAdvisor'),
    btnSpeed: document.getElementById('btnSpeed'),
    btnCodex: document.getElementById('btnCodex'),
    codexDrawer: document.getElementById('codexDrawer'),
    btnCloseCodex: document.getElementById('btnCloseCodex'),
    tabRules: document.getElementById('tabRules'),
    tabSynergy: document.getElementById('tabSynergy'),
    tabEnemies: document.getElementById('tabEnemies'),
    tabAi: document.getElementById('tabAi'),
    paneRules: document.getElementById('paneRules'),
    paneSynergy: document.getElementById('paneSynergy'),
    paneEnemies: document.getElementById('paneEnemies'),
    paneAi: document.getElementById('paneAi'),
    synergyGuide: document.getElementById('synergyGuide'),
    enemyGuide: document.getElementById('enemyGuide'),
    inputDeepSeekKey: document.getElementById('inputDeepSeekKey'),
    btnSaveAiKey: document.getElementById('btnSaveAiKey'),
    btnClearAiKey: document.getElementById('btnClearAiKey'),
    aiKeyStatusMsg: document.getElementById('aiKeyStatusMsg'),
    btnMusic: document.getElementById('btnMusic'),
    btnSound: document.getElementById('btnSound'),
    btnRestart: document.getElementById('btnRestart'),
    btnLobby: document.getElementById('btnLobby'),
    modalBackdrop: document.getElementById('modalBackdrop'),
    modalTitle: document.getElementById('modalTitle'),
    modalSubtitle: document.getElementById('modalSubtitle'),
    modalBody: document.getElementById('modalBody'),
    modalActions: document.getElementById('modalActions'),
  };

  const audio = new SoundEngine();
  const renderer = new BoardRenderer(dom.canvas, audio);

  let state = null;
  let validActions = [];
  let activeMode = 'default'; // 'default' | 'dash'
  let hoverTile = null;
  let currentPreview = null;
  let inspectedEnemyId = null;
  let armedAction = null;
  let armedCardType = null;
  let dragState = null;
  let selectedRelicId = null;
  let advisorBusy = false;
  let inMatch = false;
  let fastPace = false;
  try {
    fastPace = localStorage.getItem('inkstep_pace_fast_v1') === '1';
  } catch (_) {
    fastPace = false;
  }
  renderer.setPaceScale(fastPace ? 0.62 : 1.0);

  function syncSpeedButton() {
    if (!dom.btnSpeed) return;
    dom.btnSpeed.textContent = fastPace ? '1.5×' : '1×';
    dom.btnSpeed.classList.toggle('fast', fastPace);
    dom.btnSpeed.title = fastPace ? '当前：1.5× 疾行节奏（点击切回 1× 从容节奏）' : '当前：1× 从容节奏（点击切换 1.5× 疾行）';
  }

  renderer.onActiveActorChange((actorId) => {
    if (!dom.actionOrderList) return;
    dom.actionOrderList.querySelectorAll('.ao-node').forEach((node) => {
      const uid = node.getAttribute('data-unit') || node.getAttribute('data-enemy-id');
      node.classList.toggle('is-acting', Boolean(actorId && uid === actorId));
    });
  });

  let bestRecord = loadBestRecord();

  function loadBestRecord() {
    try {
      const raw = localStorage.getItem(BEST_STORAGE_KEY);
      if (!raw) return { score: 0, floor: 0, puzzlesSolved: [] };
      const p = JSON.parse(raw);
      return {
        score: Number(p.score) || 0,
        floor: Number(p.floor) || 0,
        puzzlesSolved: Array.isArray(p.puzzlesSolved) ? p.puzzlesSolved : [],
      };
    } catch (_) {
      return { score: 0, floor: 0, puzzlesSolved: [] };
    }
  }

  function saveBestRecord() {
    try {
      localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(bestRecord));
    } catch (_) {}
  }

  function updateBestRecord(st) {
    let changed = false;
    if (st.score > bestRecord.score) {
      bestRecord.score = st.score;
      changed = true;
    }
    if (st.mode !== 'puzzle' && st.floor > bestRecord.floor) {
      bestRecord.floor = st.floor;
      changed = true;
    }
    if (st.mode === 'puzzle' && st.phase === 'victory' && st.puzzleIndex >= 0) {
      if (!bestRecord.puzzlesSolved.includes(st.puzzleIndex)) {
        bestRecord.puzzlesSolved.push(st.puzzleIndex);
        changed = true;
      }
    }
    if (changed) saveBestRecord();
  }

  function syncAiStatusIndicators() {
    const connected = AI.hasApiKey();
    const isServer = AI.isServerKeyReady && AI.isServerKeyReady();
    dom.lobbyAiDot.classList.toggle('online', connected);
    dom.lobbyAiLabel.textContent = connected ? 'AI 就绪' : '接入 AI';
    dom.inputDeepSeekKey.value = AI.getApiKey() ? '••••••••••••••••' : '';
    dom.aiKeyStatusMsg.textContent = isServer
      ? '✓ 已通过本机 .env.local 安全接入 DeepSeek，军师与 AI 定制墨阵已全面启用。'
      : connected
      ? '✓ 已检测到浏览器本地 DeepSeek API Key，军师与自定义造局将直连大模型。'
      : '未配置密钥：当前使用本地精确战术推演引擎（无需联网）。';
  }

  function showLobby() {
    inMatch = false;
    hideModal();
    clearAdvisor();
    dom.codexDrawer.classList.add('hidden');
    dom.hudLayer.classList.add('hidden');
    dom.lobbyOverlay.classList.remove('hidden');
    dom.lobbyBestScore.textContent = String(bestRecord.score);
    dom.lobbyBestFloor.textContent = bestRecord.floor > 0 ? `第 ${bestRecord.floor} 阵` : '—';
    dom.lobbyDailySeed.textContent = `DAILY #${E.getDailySeed()}`;
    dom.btnResumeMatch.classList.toggle('hidden', !state || state.phase === 'defeat');
    syncAiStatusIndicators();
    syncMusicForState();
  }

  function isBossEncounter(st) {
    if (!st) return false;
    return Boolean(
      st.isBossFloor ||
        st.floor === C.CAMPAIGN_FLOORS ||
        (st.endless && st.floor > C.CAMPAIGN_FLOORS && st.floor % 4 === 0) ||
        (st.enemies && st.enemies.some((e) => e.hp > 0 && e.type === 'boss'))
    );
  }

  function syncMusicButtons(ms) {
    const info = ms || audio.getMusicState();
    if (dom.btnMusic) {
      dom.btnMusic.textContent = info.muted ? '哑' : '乐';
      dom.btnMusic.classList.toggle('muted', info.muted);
      dom.btnMusic.classList.toggle('music-playing', info.playing && info.trackId !== 'boss');
      dom.btnMusic.classList.toggle('music-boss', info.playing && info.trackId === 'boss');
      dom.btnMusic.title = info.muted
        ? '背景配乐已静音（点击开启）[M]'
        : `背景配乐：${info.trackTitle}${info.playing ? '（播放中）' : '（点击任意处启播）'} [M]`;
    }
    if (dom.btnLobbyMusic) {
      dom.btnLobbyMusic.classList.toggle('muted', info.muted);
      dom.btnLobbyMusic.classList.toggle('music-playing', info.playing);
      dom.btnLobbyMusic.title = info.muted ? '点击开启背景配乐 [M]' : `正在配乐：${info.trackTitle}（点击静音）[M]`;
    }
    if (dom.lobbyMusicLabel) {
      dom.lobbyMusicLabel.textContent = info.muted ? '配乐已关' : info.trackTitle;
    }
  }

  function syncMusicForState() {
    if (!inMatch || !state) {
      audio.setMusicScene('sanctuary');
      audio.setMusicMood('lobby');
      syncMusicButtons();
      return;
    }
    audio.setMusicScene(isBossEncounter(state) ? 'boss' : 'sanctuary');
    const codexOpen = !dom.codexDrawer.classList.contains('hidden');
    if (state.phase === 'victory') audio.setMusicMood('victory');
    else if (state.phase === 'defeat') audio.setMusicMood('defeat');
    else if (state.phase === 'relic_choice') audio.setMusicMood('relic');
    else if (codexOpen) audio.setMusicMood('codex');
    else audio.setMusicMood('battle');
    syncMusicButtons();
  }

  audio.onMusicStateChange(syncMusicButtons);

  function enterMatchView() {
    inMatch = true;
    dom.lobbyOverlay.classList.add('hidden');
    dom.hudLayer.classList.remove('hidden');
    syncMusicForState();
  }

  function clearArmed() {
    armedAction = null;
    armedCardType = null;
    renderer.setInteraction({ armedAction: null, dragVisual: null });
    renderTacticCards();
  }

  function clearAdvisor() {
    dom.advisorCard.classList.add('hidden');
    renderer.setInteraction({ aiBeacon: null });
  }

  function mountNewState(nextState, introBanner = null) {
    activeMode = 'default';
    hoverTile = null;
    currentPreview = null;
    inspectedEnemyId = null;
    armedAction = null;
    armedCardType = null;
    dragState = null;
    selectedRelicId = null;
    dom.canvas.classList.remove('dragging');

    state = nextState;
    validActions = E.getValidPlayerActions(state);
    renderer.syncState(state, validActions);
    renderer.setInteraction({
      activeMode,
      hoverTile: null,
      preview: null,
      inspectedEnemyId: null,
      armedAction: null,
      dragVisual: null,
      aiBeacon: null,
      validActions,
    });
    clearAdvisor();
    hideModal();
    enterMatchView();
    renderAllUi();

    if (introBanner) {
      showToast(introBanner.headline, introBanner.tags || [], introBanner.tone || 'gold');
    } else if (state.mode === 'puzzle' && state.puzzleHint) {
      showToast(`残局目标：${state.floorSubtitle}`, [{ text: `限 ${state.puzzleParTurns} 回合`, tone: 'gold' }], 'gold');
    } else if (state.mode === 'autochess') {
      showToast('青瓷剑侍已随行出阵', [{ text: '清阵后可招募更多弈子', tone: 'jade' }], 'safe');
    } else if (state.mode === 'ai_custom' && state.flavorQuote) {
      showToast(state.floorTitle, [{ text: state.flavorQuote.slice(0, 22), tone: 'gold' }], 'gold');
    } else {
      hideToast();
    }
  }

  function startMode(mode, extra = {}) {
    audio.playUiClick();
    if (mode === 'puzzle') {
      if (extra.puzzleIndex !== undefined) {
        mountNewState(E.createPuzzleGame(extra.puzzleIndex));
      } else {
        showPuzzlePickerModal();
      }
      return;
    }
    mountNewState(E.createGame({ mode }));
  }

  function restartCurrentMatch() {
    if (!state) {
      startMode('campaign');
      return;
    }
    if (state.mode === 'puzzle') {
      mountNewState(E.createPuzzleGame(state.puzzleIndex));
    } else if (state.mode === 'ai_custom') {
      showAiForgeModal();
    } else {
      mountNewState(E.createGame({ mode: state.mode }));
    }
  }

  function findActionForTile(gx, gy, allowAutoDash = false) {
    if (activeMode === 'dash') {
      return validActions.find((a) => a.type === 'dash' && a.x === gx && a.y === gy) || null;
    }
    if (gx === state.player.x && gy === state.player.y) {
      return validActions.find((a) => a.type === 'guard') || null;
    }
    const direct = validActions.find(
      (a) => (a.type === 'move' || a.type === 'strike') && a.x === gx && a.y === gy
    );
    if (direct) return direct;
    if (allowAutoDash) {
      return validActions.find((a) => a.type === 'dash' && a.x === gx && a.y === gy) || null;
    }
    return null;
  }

  function isSameAction(a, b) {
    return Boolean(a && b && a.type === b.type && a.x === b.x && a.y === b.y);
  }

  function toggleDashMode() {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player') return;
    if (!validActions.some((a) => a.type === 'dash')) return;
    clearArmed();
    activeMode = activeMode === 'dash' ? 'default' : 'dash';
    audio.playUiClick();
    currentPreview = null;
    inspectedEnemyId = null;
    renderer.setInteraction({ activeMode, preview: null, inspectedEnemyId: null });
    renderTacticCards();
    if (activeMode === 'dash') {
      showToast('选择青色格位发动「疾闪」', [{ text: '也可直接长拖主角', tone: 'jade' }], 'safe');
    } else {
      hideToast();
    }
  }

  async function commitAction(action) {
    if (!action || renderer.isAnimating || state.phase !== 'player') return;
    const prevState = E.cloneState(state);
    const result = E.executeTurn(state, action);
    if (!result.valid) return;

    activeMode = 'default';
    currentPreview = null;
    inspectedEnemyId = null;
    armedAction = null;
    armedCardType = null;
    dragState = null;
    dom.canvas.classList.remove('dragging');
    clearAdvisor();
    renderer.setInteraction({
      activeMode,
      preview: null,
      inspectedEnemyId: null,
      armedAction: null,
      dragVisual: null,
      aiBeacon: null,
    });
    hideToast();

    await renderer.playTurnResult(prevState, result);

    state = result.state;
    updateBestRecord(state);
    validActions = E.getValidPlayerActions(state);
    renderer.setInteraction({ activeMode, validActions, preview: null, inspectedEnemyId: null });

    renderAllUi();
    syncModalForPhase();
    syncMusicForState();

    if (state.phase === 'player' && hoverTile) {
      updateHoverForTile(hoverTile);
    }
  }

  function handleUndo() {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player') return;
    const restored = E.undoTurn(state);
    if (!restored) return;
    audio.playUndo();
    state = restored;
    activeMode = 'default';
    currentPreview = null;
    inspectedEnemyId = null;
    armedAction = null;
    armedCardType = null;
    clearAdvisor();
    validActions = E.getValidPlayerActions(state);
    renderer.syncState(state, validActions);
    renderer.setInteraction({
      activeMode,
      validActions,
      preview: null,
      inspectedEnemyId: null,
      armedAction: null,
      dragVisual: null,
      aiBeacon: null,
    });
    renderAllUi();
    syncMusicForState();
    showToast('已悔棋', [{ text: '退回上一回合', tone: 'gold' }], 'safe');
  }

  async function handleAskAdvisor() {
    if (!inMatch || advisorBusy || renderer.isAnimating || state.phase !== 'player') return;
    advisorBusy = true;
    audio.playUiClick();
    dom.advisorCard.classList.remove('hidden');
    dom.advisorBadge.textContent = AI.hasApiKey() ? '✦ DeepSeek 推演中…' : '✦ 墨灵推演中…';
    dom.advisorTagline.textContent = '推算天机';
    dom.advisorText.textContent = '正在遍历全部合法落子与敌阵联动…';

    const res = await AI.askStrategist(state);
    advisorBusy = false;
    if (!inMatch || state.phase !== 'player') return;

    dom.advisorBadge.textContent = res.source === 'deepseek' ? '✦ DeepSeek 军师' : '✦ 墨灵军师（本地）';
    dom.advisorTagline.textContent = res.tagline || '天机妙手';
    dom.advisorText.textContent = res.warning ? `${res.advice} (${res.warning})` : res.advice;

    if (res.action) {
      renderer.setInteraction({
        aiBeacon: {
          x: res.action.x,
          y: res.action.y,
          type: res.action.type,
          tag: res.action.type === 'pulse' ? '✦ 荐·震掌' : res.action.type === 'guard' ? '✦ 荐·静守' : '✦ 军师荐',
        },
      });
    }
  }

  function showToast(headline, tags = [], tone = '') {
    dom.readoutBar.classList.remove('idle', 'tone-safe', 'tone-gold', 'tone-danger');
    if (tone) dom.readoutBar.classList.add(`tone-${tone}`);
    dom.readoutHeadline.textContent = headline;
    dom.readoutTags.innerHTML = tags
      .map((t) => `<span class="rtag rtag-${t.tone}">${t.text}</span>`)
      .join('');
  }

  function hideToast() {
    dom.readoutBar.classList.add('idle');
  }

  function narratePreview(pv, confirmHint = false) {
    const act = pv.action;
    let headline = '';
    const tags = [];

    if (act.type === 'move') {
      headline = `步移（${['一', '二', '三', '四', '五', '六'][act.x]}·${['甲', '乙', '丙', '丁', '戊', '己'][act.y]}）`;
    } else if (act.type === 'strike') {
      const target = state.enemies.find((e) => e.id === act.targetId);
      const empowered = (state.player.momentum || 0) >= 3;
      headline = empowered ? `破势斩「${target ? target.name : '敌'}」` : `挥斩「${target ? target.name : '敌'}」`;
      if (empowered) tags.push({ text: '2伤+重退', tone: 'gold' });
    } else if (act.type === 'dash') {
      headline = act.piercedIds.length > 0 ? `疾闪穿刺 ${act.piercedIds.length} 敌` : '疾闪位移';
    } else if (act.type === 'pulse') {
      headline = `震掌推退 ${act.targetIds.length} 敌`;
    } else if (act.type === 'guard') {
      const shield = E.hasRelic(state, 'jade_guard') ? 2 : 1;
      headline = `静守 +${shield} 盾`;
    }

    if (pv.abyssDrops.some((e) => e.targetId !== 'player')) tags.push({ text: '坠渊必杀', tone: 'gold' });
    if (pv.slams.length > 0) tags.push({ text: `撞击×${pv.slams.length}`, tone: 'gold' });
    if (pv.collisions.length > 0) tags.push({ text: `相撞×${pv.collisions.length}`, tone: 'gold' });
    if (pv.friendlyFireHits.length > 0) tags.push({ text: `诱敌误伤×${pv.friendlyFireHits.length}`, tone: 'gold' });
    if (pv.killsThisTurn > 0) tags.push({ text: `斩杀 ${pv.killsThisTurn}`, tone: 'jade' });
    if (pv.floorCleared) tags.push({ text: '清阵', tone: 'jade' });

    if (pv.damageTakenByPlayer > 0) tags.push({ text: `受击-${pv.damageTakenByPlayer}`, tone: 'red' });
    else if (pv.blocks.length > 0) tags.push({ text: '格挡无伤', tone: 'jade' });
    else tags.push({ text: '无伤', tone: 'jade' });

    if (confirmHint) tags.push({ text: '再点确认', tone: 'gold' });

    const tone =
      pv.damageTakenByPlayer > 0
        ? 'danger'
        : pv.friendlyFireHits.length > 0 || pv.abyssDrops.length > 0 || pv.killsThisTurn > 0
        ? 'gold'
        : 'safe';

    showToast(headline, tags, tone);
  }

  function updateHoverForTile(tile) {
    if (!inMatch || dragState || armedAction) return;
    if (!tile || renderer.isAnimating || state.phase !== 'player') {
      currentPreview = null;
      inspectedEnemyId = null;
      renderer.setInteraction({ hoverTile: null, preview: null, inspectedEnemyId: null });
      if (activeMode !== 'dash') hideToast();
      return;
    }

    const action = findActionForTile(tile.x, tile.y, false);
    if (action) {
      const pv = E.simulatePlayerAction(state, action);
      currentPreview = pv;
      inspectedEnemyId = null;
      renderer.setInteraction({ hoverTile: tile, preview: pv, inspectedEnemyId: null });
      if (pv) narratePreview(pv, false);
      return;
    }

    currentPreview = null;
    const unit = E.getUnitAt(state, tile.x, tile.y);
    if (unit && unit.isAlly) {
      inspectedEnemyId = null;
      renderer.setInteraction({ hoverTile: tile, preview: null, inspectedEnemyId: null });
      showToast(`友方弈子 · ${unit.name} ${unit.hp}/${unit.maxHp}血`, [{ text: '主角行动后自动协战', tone: 'jade' }], 'safe');
      return;
    }
    if (unit && unit.id !== 'player') {
      inspectedEnemyId = unit.id;
      const spec = C.ENEMY_TYPES[unit.type];
      const tag =
        unit.intent && unit.intent.type === 'attack'
          ? { text: '已锁攻·可击退移位', tone: 'red' }
          : { text: unit.intent && unit.intent.steps === 2 ? '将疾步2格' : '将逼近1格', tone: 'gold' };
      renderer.setInteraction({ hoverTile: tile, preview: null, inspectedEnemyId });
      showToast(`${spec.name} ${unit.hp}/${unit.maxHp}血`, [tag], unit.intent && unit.intent.type === 'attack' ? 'danger' : 'gold');
      return;
    }

    inspectedEnemyId = null;
    renderer.setInteraction({ hoverTile: tile, preview: null, inspectedEnemyId: null });
    const t = state.board[tile.y][tile.x];
    if (t === C.TILE.ABYSS) {
      showToast('墨渊深潭', [{ text: '推入必杀', tone: 'gold' }], 'gold');
    } else if (t === C.TILE.PILLAR) {
      showToast('古刹石灯柱', [{ text: `撞击 +${E.getSlamDamage(state)}伤`, tone: 'gold' }], 'gold');
    } else if (activeMode !== 'dash') {
      hideToast();
    }
  }

  function previewButtonAction(actionType) {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player' || armedCardType) return;
    const act = validActions.find((a) => a.type === actionType);
    if (!act) return;
    const pv = E.simulatePlayerAction(state, act);
    currentPreview = pv;
    renderer.setInteraction({ preview: pv, inspectedEnemyId: null });
    if (pv) narratePreview(pv, false);
  }

  function clearButtonPreview() {
    if (hoverTile || armedCardType) return;
    currentPreview = null;
    renderer.setInteraction({ preview: null });
    if (activeMode !== 'dash') hideToast();
  }

  // --- Mobile-First Chess Piece Direct-Drag + Touch Tap-Confirm + Mouse Input ---
  dom.canvas.addEventListener('pointerdown', (e) => {
    if (!inMatch || e.button === 2 || renderer.isAnimating || state.phase !== 'player') return;
    const tile = renderer.screenToTile(e.clientX, e.clientY);
    if (!tile) {
      if (armedAction || activeMode === 'dash') {
        activeMode = 'default';
        clearArmed();
        renderer.setInteraction({ activeMode, preview: null });
        hideToast();
      }
      return;
    }

    if (tile.x === state.player.x && tile.y === state.player.y && activeMode === 'default') {
      dragState = {
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        targetTile: tile,
        targetAction: null,
      };
      try {
        dom.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      return;
    }

    if (e.pointerType === 'touch') {
      const action = findActionForTile(tile.x, tile.y, false);
      if (action) {
        if (isSameAction(armedAction, action)) {
          commitAction(action);
        } else {
          armedAction = action;
          armedCardType = null;
          const pv = E.simulatePlayerAction(state, action);
          currentPreview = pv;
          renderer.setInteraction({ hoverTile: tile, preview: pv, armedAction: action, inspectedEnemyId: null });
          renderTacticCards();
          audio.playHover();
          if (pv) narratePreview(pv, true);
        }
      } else {
        clearArmed();
        if (activeMode === 'dash') {
          activeMode = 'default';
          renderer.setInteraction({ activeMode, preview: null });
          renderTacticCards();
        }
        updateHoverForTile(tile);
      }
      return;
    }

    const action = findActionForTile(tile.x, tile.y, false);
    if (action) {
      commitAction(action);
    } else if (activeMode === 'dash' || armedAction) {
      activeMode = 'default';
      clearArmed();
      renderer.setInteraction({ activeMode, preview: null });
      hideToast();
    }
  });

  dom.canvas.addEventListener('pointermove', (e) => {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player') return;

    if (dragState && dragState.pointerId === e.pointerId) {
      const distMoved = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      if (!dragState.moved && distMoved > 14) {
        dragState.moved = true;
        clearArmed();
        dom.canvas.classList.add('dragging');
        audio.playHover();
      }
      if (!dragState.moved) return;

      const rect = dom.canvas.getBoundingClientRect();
      const pointerCanvasX = e.clientX - rect.left;
      const pointerCanvasY = e.clientY - rect.top;
      const tile = renderer.screenToTile(e.clientX, e.clientY);

      let targetAction = null;
      if (tile && !(tile.x === state.player.x && tile.y === state.player.y)) {
        targetAction = findActionForTile(tile.x, tile.y, true);
      }

      const prevAction = dragState.targetAction;
      dragState.targetTile = tile;
      dragState.targetAction = targetAction;

      if (targetAction) {
        if (!isSameAction(prevAction, targetAction)) audio.playHover();
        const pv = E.simulatePlayerAction(state, targetAction);
        currentPreview = pv;
        renderer.setInteraction({
          hoverTile: tile,
          preview: pv,
          dragVisual: {
            pointerX: pointerCanvasX,
            pointerY: pointerCanvasY,
            targetTile: tile,
            actionType: targetAction.type,
            valid: true,
          },
        });
        if (pv) narratePreview(pv, false);
      } else {
        currentPreview = null;
        renderer.setInteraction({
          hoverTile: tile,
          preview: null,
          dragVisual: {
            pointerX: pointerCanvasX,
            pointerY: pointerCanvasY,
            targetTile: null,
            actionType: null,
            valid: false,
          },
        });
        showToast('拖动主角至高亮格落子', [{ text: '长拖2–4格可疾闪', tone: 'jade' }], 'safe');
      }
      return;
    }

    if (e.pointerType !== 'mouse') return;
    const tile = renderer.screenToTile(e.clientX, e.clientY);
    const changed =
      (!tile && hoverTile) ||
      (tile && (!hoverTile || tile.x !== hoverTile.x || tile.y !== hoverTile.y));
    if (!changed) return;
    hoverTile = tile;
    if (tile && findActionForTile(tile.x, tile.y, false)) audio.playHover();
    updateHoverForTile(tile);
  });

  function finishDrag(e, cancelled = false) {
    if (!dragState || dragState.pointerId !== e.pointerId) return;
    const ds = dragState;
    dragState = null;
    dom.canvas.classList.remove('dragging');
    try {
      dom.canvas.releasePointerCapture(e.pointerId);
    } catch (_) {}

    renderer.setInteraction({ dragVisual: null });

    if (cancelled) {
      renderer.setInteraction({ preview: null });
      hideToast();
      return;
    }

    if (ds.moved) {
      if (ds.targetAction) commitAction(ds.targetAction);
      else {
        renderer.setInteraction({ preview: null });
        hideToast();
      }
      return;
    }

    const guardAct = validActions.find((a) => a.type === 'guard');
    if (!guardAct) return;
    if (ds.pointerType === 'touch') {
      if (isSameAction(armedAction, guardAct)) commitAction(guardAct);
      else {
        armedAction = guardAct;
        armedCardType = 'guard';
        const pv = E.simulatePlayerAction(state, guardAct);
        renderer.setInteraction({ preview: pv, armedAction: guardAct });
        renderTacticCards();
        if (pv) narratePreview(pv, true);
      }
    } else {
      commitAction(guardAct);
    }
  }

  dom.canvas.addEventListener('pointerup', (e) => finishDrag(e, false));
  dom.canvas.addEventListener('pointercancel', (e) => finishDrag(e, true));
  dom.canvas.addEventListener('mouseleave', () => {
    if (!dragState) {
      hoverTile = null;
      updateHoverForTile(null);
    }
  });
  dom.canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (activeMode !== 'default' || armedAction) {
      activeMode = 'default';
      clearArmed();
      renderer.setInteraction({ activeMode, preview: null });
      hideToast();
    }
  });

  // ==================== HUD RENDERING ====================
  function renderAllUi() {
    renderStageCrest();
    renderVitality();
    renderRelics();
    renderActionOrder();
    renderSynergies();
    renderTacticCards();
    renderSynergyGuide();
    renderEnemyGuide();
    dom.btnSound.textContent = audio.muted ? '静' : '声';
    dom.btnSound.classList.toggle('muted', audio.muted);
    syncSpeedButton();
  }

  function renderStageCrest() {
    const modeNames = {
      campaign: '演武',
      autochess: '协战',
      puzzle: '残局',
      daily: '每日',
      ai_custom: '天机',
    };
    dom.modeBadge.textContent = modeNames[state.mode] || '演武';

    if (state.mode === 'puzzle') {
      dom.floorTag.textContent = `${state.puzzleIndex + 1}/${C.PUZZLES.length}`;
      dom.turnPill.textContent = `限${state.puzzleParTurns}回`;
    } else if (state.mode === 'ai_custom') {
      dom.floorTag.textContent = '定制';
      dom.turnPill.textContent = `R${String(state.turn).padStart(2, '0')}`;
    } else {
      dom.floorTag.textContent = state.endless ? `∞${state.floor}` : `${state.floor}/${C.CAMPAIGN_FLOORS}`;
      dom.turnPill.textContent = `R${String(state.turn).padStart(2, '0')}`;
    }

    dom.floorTitle.textContent = state.floorTitle;
    dom.scoreVal.textContent = String(state.score);
    dom.bestScoreVal.textContent = String(bestRecord.score);
    dom.goldVal.textContent = String(state.gold || 0);

    if (state.mode === 'puzzle' || state.mode === 'ai_custom') {
      dom.floorDots.innerHTML = '';
      return;
    }

    const totalDots = state.endless ? Math.max(C.CAMPAIGN_FLOORS, state.floor) : C.CAMPAIGN_FLOORS;
    const visibleDots = Math.min(totalDots, 10);
    const startFloor = Math.max(1, totalDots - visibleDots + 1);
    let dotsHtml = '';
    for (let f = startFloor; f < startFloor + visibleDots; f++) {
      const cls = ['floor-dot'];
      if (f < state.floor) cls.push('cleared');
      else if (f === state.floor) cls.push('current');
      if (f === C.CAMPAIGN_FLOORS || (f > C.CAMPAIGN_FLOORS && f % 4 === 0)) cls.push('boss');
      dotsHtml += `<span class="${cls.join(' ')}"></span>`;
    }
    dom.floorDots.innerHTML = dotsHtml;
  }

  function renderVitality() {
    const { hp, maxHp, shield, momentum = 0 } = state.player;
    let pips = '';
    for (let i = 0; i < maxHp; i++) {
      pips += `<span class="hp-gem ${i < hp ? 'filled' : ''}"></span>`;
    }
    dom.hpPips.innerHTML = pips;
    dom.hpNum.textContent = `${hp}/${maxHp}`;

    if (shield > 0) {
      dom.shieldBadge.textContent = `盾${shield}`;
      dom.shieldBadge.classList.remove('hidden');
    } else {
      dom.shieldBadge.classList.add('hidden');
    }

    const frac = Math.min(1, Math.max(0, momentum / 3));
    dom.intentRingFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - frac));
    dom.heroOrbWrap.classList.toggle('empowered', momentum >= 3);
    dom.intentReadyTag.classList.toggle('hidden', momentum < 3);

    if (dom.intentDiamonds) {
      dom.intentDiamonds.innerHTML = [0, 1, 2]
        .map((i) => `<span class="idiamond ${i < momentum ? (momentum >= 3 ? 'max' : 'lit') : ''}"></span>`)
        .join('');
    }
  }

  function renderRelics() {
    if (state.relics.length === 0) {
      dom.relicList.innerHTML = '';
      return;
    }
    dom.relicList.innerHTML = state.relics
      .map((id) => {
        const r = C.RELICS.find((x) => x.id === id);
        if (!r) return '';
        return `<span class="relic-coin path-${r.path}" data-tip="${r.name}（${r.tag}）：${r.desc}">${r.glyph}</span>`;
      })
      .join('');
  }

  function renderActionOrder() {
    const nodes = [];
    const heroHpPct = Math.round((state.player.hp / Math.max(1, state.player.maxHp)) * 100);
    nodes.push(`
      <div class="ao-node is-hero" data-unit="player" title="墨剑客 · 当前行动 (${state.player.hp}/${state.player.maxHp} 血)">
        <span class="ao-idx">1</span>
        <div class="ao-portrait">
          <img src="assets/sprites/hero.png" alt="墨剑客" />
          <div class="ao-hp-bar"><div class="ao-hp-fill" style="width:${heroHpPct}%"></div></div>
        </div>
      </div>
    `);

    let seq = 2;
    for (const ally of E.getLivingAllies(state)) {
      const hpPct = Math.round((ally.hp / Math.max(1, ally.maxHp)) * 100);
      nodes.push(`
        <div class="ao-node is-ally" data-unit="${ally.id}" title="${ally.name} · 自动协战 (${ally.hp}/${ally.maxHp} 血)">
          <span class="ao-idx">${seq++}</span>
          <div class="ao-portrait">
            <img src="assets/sprites/${ally.sprite || 'striker'}.png" alt="${ally.name}" />
            <span class="ao-flag ally">协</span>
            <div class="ao-hp-bar"><div class="ao-hp-fill" style="width:${hpPct}%"></div></div>
          </div>
        </div>
      `);
    }

    const enemies = E.getLivingEnemies(state).sort((a, b) => a.order - b.order);
    for (const enemy of enemies.slice(0, 5)) {
      const primed = enemy.intent && enemy.intent.type === 'attack';
      const hpPct = Math.round((enemy.hp / Math.max(1, enemy.maxHp)) * 100);
      nodes.push(`
        <div class="ao-node ${primed ? 'is-primed' : ''}" data-enemy-id="${enemy.id}" title="${enemy.name} · ${primed ? '已锁攻' : '准备逼近'} (${enemy.hp}/${enemy.maxHp} 血)">
          <span class="ao-idx">${seq++}</span>
          <div class="ao-portrait">
            <img src="assets/sprites/${enemy.type}.png" alt="${enemy.name}" />
            ${primed ? '<span class="ao-flag">攻</span>' : ''}
            <div class="ao-hp-bar"><div class="ao-hp-fill" style="width:${hpPct}%"></div></div>
          </div>
        </div>
      `);
    }

    dom.actionOrderList.innerHTML = nodes.join('');

    dom.actionOrderList.querySelectorAll('[data-enemy-id]').forEach((el) => {
      const eid = el.getAttribute('data-enemy-id');
      el.addEventListener('mouseenter', () => {
        if (!renderer.isAnimating && state.phase === 'player') {
          renderer.setInteraction({ inspectedEnemyId: eid });
        }
      });
      el.addEventListener('mouseleave', () => {
        if (!renderer.isAnimating) renderer.setInteraction({ inspectedEnemyId: null });
      });
      el.addEventListener('click', () => {
        if (!renderer.isAnimating && state.phase === 'player') {
          const next = inspectedEnemyId === eid ? null : eid;
          inspectedEnemyId = next;
          renderer.setInteraction({ inspectedEnemyId: next });
          const enemy = state.enemies.find((x) => x.id === eid);
          if (enemy && next) {
            const spec = C.ENEMY_TYPES[enemy.type];
            const tag =
              enemy.intent && enemy.intent.type === 'attack'
                ? { text: '已锁攻·击退可移位', tone: 'red' }
                : { text: '下回合将逼近', tone: 'gold' };
            showToast(`${spec.name} ${enemy.hp}/${enemy.maxHp}血`, [tag], enemy.intent && enemy.intent.type === 'attack' ? 'danger' : 'gold');
          } else {
            hideToast();
          }
        }
      });
    });
  }

  function renderSynergies() {
    const syn = E.getActiveSynergies(state);
    const list = [C.PATHS.destruction, C.PATHS.hunt, C.PATHS.preservation];
    dom.synergyPanel.innerHTML = list
      .map((p) => {
        const count = syn.counts[p.id] || 0;
        const active = Boolean(syn[p.id]);
        return `
          <div class="syn-pill ${active ? 'active' : ''}" style="--syn-color:${p.color}" title="${p.name}：${p.bonusDesc}">
            <span class="syn-left"><span class="syn-dot"></span>${p.short}</span>
            <span class="syn-count">${count}/${p.threshold}</span>
          </div>
        `;
      })
      .join('');
  }

  function renderTacticCards() {
    const canPlay = state.phase === 'player' && !renderer.isAnimating;
    const hasDash = canPlay && validActions.some((a) => a.type === 'dash');
    const hasPulse = canPlay && validActions.some((a) => a.type === 'pulse');
    const hasUndo = canPlay && state.undoLeft > 0 && Boolean(state.undoSnapshot);

    dom.btnDash.classList.toggle('armed', activeMode === 'dash');
    dom.btnDash.disabled = !hasDash;

    dom.btnPulse.classList.toggle('armed', armedCardType === 'pulse');
    dom.btnPulse.classList.toggle('ready-glow', hasPulse && armedCardType !== 'pulse');
    dom.btnPulse.disabled = !hasPulse;

    dom.btnGuard.classList.toggle('armed', armedCardType === 'guard');
    dom.btnGuard.disabled = !canPlay;
    dom.btnUndo.disabled = !hasUndo;

    const dashCd = state.player.cooldowns.dash;
    dom.dashCd.textContent = dashCd > 0 ? String(dashCd) : '';
    dom.dashCd.classList.toggle('hidden', dashCd === 0);

    const pulseCd = state.player.cooldowns.pulse;
    dom.pulseCd.textContent = pulseCd > 0 ? String(pulseCd) : '';
    dom.pulseCd.classList.toggle('hidden', pulseCd === 0);

    const guardVal = E.hasRelic(state, 'jade_guard') ? 2 : 1;
    dom.guardInfo.textContent = `盾+${guardVal}`;
    dom.undoCount.textContent = state.undoLeft > 0 ? `悔 ${state.undoLeft}` : '已用';
  }

  function renderSynergyGuide() {
    const syn = E.getActiveSynergies(state);
    dom.synergyGuide.innerHTML = [C.PATHS.destruction, C.PATHS.hunt, C.PATHS.preservation]
      .map((p) => {
        const count = syn.counts[p.id] || 0;
        const active = syn[p.id] ? ' · 已激活' : '';
        return `
          <div class="syn-guide-card" style="--syn-color:${p.color}">
            <strong>${p.name}（${count}/${p.threshold}${active}）</strong>
            <p>${p.bonusDesc}</p>
          </div>
        `;
      })
      .join('');
  }

  function renderEnemyGuide() {
    const presentTypes = new Set(state.enemies.filter((e) => e.hp > 0).map((e) => e.type));
    const orderedKeys = ['striker', 'archer', 'brute', 'cinder'];
    if (presentTypes.has('boss') || state.isBossFloor) orderedKeys.push('boss');

    dom.enemyGuide.innerHTML = orderedKeys
      .map((key) => {
        const spec = C.ENEMY_TYPES[key];
        const isPresent = presentTypes.has(key);
        return `
          <div class="enemy-row ${isPresent ? 'present' : ''}">
            <span class="enemy-avatar"><img src="assets/sprites/${key}.png" alt="${spec.name}" /></span>
            <div class="enemy-row-meta">
              <strong>${spec.name}</strong>
              <span class="enemy-hp-tag">${spec.maxHp} 血</span>
              <span class="enemy-desc">${spec.summary}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ==================== STAR RAIL MODALS ====================
  function hideModal() {
    dom.modalBackdrop.classList.add('hidden');
  }

  function syncModalForPhase() {
    if (state.phase === 'relic_choice') showRelicModal();
    else if (state.phase === 'victory') showVictoryModal();
    else if (state.phase === 'defeat') showDefeatModal();
    else hideModal();
  }

  function showRelicModal() {
    const syn = E.getActiveSynergies(state);
    const cards = state.pendingRelics
      .map((id) => C.RELICS.find((r) => r.id === id))
      .filter(Boolean);

    if (!selectedRelicId || !state.pendingRelics.includes(selectedRelicId)) {
      selectedRelicId = cards[0] ? cards[0].id : null;
    }

    dom.modalTitle.textContent = `第 ${state.floor} 阵破 · 择取赐福`;
    dom.modalSubtitle.textContent = `当前得分 ${state.score} · 择一方命途赐福铭刻于剑，集齐 2 件同命途激活共鸣`;

    const canReroll = (state.gold || 0) >= (state.rerollCost || 18) && C.RELICS.length - state.relics.length > 3;
    const canHeal = (state.gold || 0) >= 20 && state.player.hp < state.player.maxHp;
    const isAutoChess = state.mode === 'autochess';
    const rosterCount = (state.allyRoster || []).length;

    dom.modalBody.innerHTML = `
      <div class="blessing-grid">
        ${cards
          .map((r) => {
            const pathInfo = C.PATHS[r.path] || C.PATHS.destruction;
            const stars = '★'.repeat(r.rarity === 3 ? 4 : 3);
            const curCount = syn.counts[r.path] || 0;
            const completesSynergy = curCount === pathInfo.threshold - 1;
            const isSelected = selectedRelicId === r.id;
            return `
              <button type="button" class="blessing-card path-${r.path} ${isSelected ? 'selected' : ''}" data-relic="${r.id}">
                <span class="blessing-selected-ribbon">已选</span>
                <div class="blessing-art-wrap">
                  <span class="blessing-stars">${stars}</span>
                  ${completesSynergy ? '<span class="blessing-resonance-tag">✦ 激活共鸣</span>' : ''}
                  <img src="${pathInfo.art}" alt="${pathInfo.name}" />
                </div>
                <div class="blessing-content">
                  <span class="blessing-path-tag">${r.tag}</span>
                  <h3 class="blessing-name">${r.name}</h3>
                  <p class="blessing-desc">${r.desc}</p>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>

      <div class="shop-strip">
        <div class="shop-wallet">
          <span>◆ 墨玉 <b>${state.gold || 0}</b></span>
          ${isAutoChess ? `<span class="shop-roster">助战弈子 ${rosterCount}/2</span>` : ''}
        </div>
        <div class="shop-btns">
          <button type="button" class="shop-btn" id="btnShopReroll" ${canReroll ? '' : 'disabled'}>↻ 刷新赐福 ◆${state.rerollCost || 18}</button>
          <button type="button" class="shop-btn" id="btnShopHeal" ${canHeal ? '' : 'disabled'}>♥ 淬炼回血 ◆20</button>
          ${
            isAutoChess
              ? `
            <button type="button" class="shop-btn ally-btn" id="btnBuyBlade" ${rosterCount < 2 && state.gold >= 35 ? '' : 'disabled'}>＋ 青瓷剑侍 ◆35</button>
            <button type="button" class="shop-btn ally-btn" id="btnBuyArcher" ${rosterCount < 2 && state.gold >= 40 ? '' : 'disabled'}>＋ 机关灵弩 ◆40</button>
          `
              : ''
          }
        </div>
      </div>
    `;

    dom.modalActions.innerHTML = `
      <button type="button" class="hsr-confirm-btn" id="btnConfirmBlessing" ${selectedRelicId ? '' : 'disabled'}>确认铭刻 · 步入第 ${state.floor + 1} 阵</button>
    `;

    function applySelectedRelic() {
      if (!selectedRelicId) return;
      audio.playUiClick();
      state = E.chooseRelic(state, selectedRelicId);
      selectedRelicId = null;
      validActions = E.getValidPlayerActions(state);
      activeMode = 'default';
      clearArmed();
      renderer.syncState(state, validActions);
      renderer.setInteraction({ activeMode, validActions, preview: null, inspectedEnemyId: null, aiBeacon: null });
      hideModal();
      renderAllUi();
      syncMusicForState();
      hideToast();
    }

    dom.modalBody.querySelectorAll('.blessing-card').forEach((card) => {
      card.addEventListener('click', () => {
        const rid = card.getAttribute('data-relic');
        audio.playHover();
        if (selectedRelicId === rid) {
          applySelectedRelic();
          return;
        }
        selectedRelicId = rid;
        dom.modalBody.querySelectorAll('.blessing-card').forEach((c) => {
          c.classList.toggle('selected', c.getAttribute('data-relic') === rid);
        });
      });
    });

    document.getElementById('btnConfirmBlessing').addEventListener('click', applySelectedRelic);

    document.getElementById('btnShopReroll').addEventListener('click', () => {
      const next = E.rerollRelics(state);
      if (!next) return;
      audio.playUiClick();
      state = next;
      selectedRelicId = state.pendingRelics[0] || null;
      renderAllUi();
      showRelicModal();
    });

    document.getElementById('btnShopHeal').addEventListener('click', () => {
      const next = E.healInShop(state);
      if (!next) return;
      audio.playGuard();
      state = next;
      renderAllUi();
      showRelicModal();
    });

    const buyBlade = document.getElementById('btnBuyBlade');
    if (buyBlade) {
      buyBlade.addEventListener('click', () => {
        const next = E.buyAlly(state, 'ally_blade');
        if (!next) return;
        audio.playGuard();
        state = next;
        renderAllUi();
        showRelicModal();
      });
    }
    const buyArcher = document.getElementById('btnBuyArcher');
    if (buyArcher) {
      buyArcher.addEventListener('click', () => {
        const next = E.buyAlly(state, 'ally_archer');
        if (!next) return;
        audio.playGuard();
        state = next;
        renderAllUi();
        showRelicModal();
      });
    }

    dom.modalBackdrop.classList.remove('hidden');
  }

  function showPuzzlePickerModal() {
    dom.modalTitle.textContent = '残局破阵 · 择关入局';
    dom.modalSubtitle.textContent = '每一关均可在限定回合内无伤全歼，考验击退、坠渊与诱敌误伤';

    dom.modalBody.innerHTML = `
      <div class="puzzle-grid">
        ${C.PUZZLES.map((pz, idx) => {
          const solved = bestRecord.puzzlesSolved.includes(idx);
          return `
            <button type="button" class="puzzle-card" data-pz="${idx}">
              <span class="puzzle-num">残局 0${idx + 1}</span>
              <span class="puzzle-name">${pz.title}</span>
              <span class="puzzle-sub">${pz.subtitle}</span>
              <span class="puzzle-solved">${solved ? '✓ 已破阵' : `限 ${pz.parTurns} 回合`}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;
    dom.modalActions.innerHTML = `<button type="button" class="hsr-ghost-btn" id="btnClosePicker">返回大厅</button>`;

    dom.modalBody.querySelectorAll('.puzzle-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-pz'));
        audio.playUiClick();
        mountNewState(E.createPuzzleGame(idx));
      });
    });
    document.getElementById('btnClosePicker').addEventListener('click', hideModal);
    dom.modalBackdrop.classList.remove('hidden');
  }

  function showAiConfigModal() {
    dom.modalTitle.textContent = 'DeepSeek AI 接入配置';
    dom.modalSubtitle.textContent = '密钥仅保存在本机浏览器 localStorage，经本地 Node 代理转发至 api.deepseek.com';

    const connected = AI.hasApiKey();
    dom.modalBody.innerHTML = `
      <div class="forge-box">
        <label class="ai-label" for="modalDeepSeekKey">DeepSeek API Key</label>
        <input type="password" class="ai-input" id="modalDeepSeekKey" placeholder="sk-xxxxxxxxxxxxxxxx" value="${connected ? '••••••••••••••••' : ''}" autocomplete="off" />
        <p class="ai-status-msg" id="modalAiStatus">${
          connected ? '✓ 已配置 DeepSeek API Key（可直接体验 AI 军师与自定义造局）' : '未配置时，游戏仍内置本地精确推演军师与预设生成器。'
        }</p>
      </div>
    `;
    dom.modalActions.innerHTML = `
      <button type="button" class="hsr-confirm-btn sm" id="btnModalSaveKey">保存并启用</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnModalClearKey">清除密钥</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnModalCloseKey">关闭</button>
    `;

    document.getElementById('btnModalSaveKey').addEventListener('click', () => {
      const val = document.getElementById('modalDeepSeekKey').value.trim();
      if (val && !val.startsWith('••')) {
        AI.setApiKey(val);
        syncAiStatusIndicators();
        document.getElementById('modalAiStatus').textContent = '✓ 已保存！现在点击「✦ 军师」或「✦ AI 定制墨阵」即可调用 DeepSeek。';
        audio.playGuard();
      }
    });
    document.getElementById('btnModalClearKey').addEventListener('click', () => {
      AI.setApiKey('');
      document.getElementById('modalDeepSeekKey').value = '';
      syncAiStatusIndicators();
      document.getElementById('modalAiStatus').textContent = '已清除密钥，恢复本地引擎模式。';
    });
    document.getElementById('btnModalCloseKey').addEventListener('click', hideModal);
    dom.modalBackdrop.classList.remove('hidden');
  }

  function showAiForgeModal() {
    dom.modalTitle.textContent = 'AI 定制墨阵 · 天机造局';
    dom.modalSubtitle.textContent = AI.hasApiKey()
      ? 'DeepSeek 已就绪 · 输入任意创意场景，为你即时生成专属 6×6 战棋险局'
      : '未配置 DeepSeek Key 时将使用本地主题构筑器；配置 Key 后由大模型完全自由造局';

    dom.modalBody.innerHTML = `
      <div class="forge-box">
        <div class="forge-presets">
          <button type="button" class="forge-chip" data-preset="火傀连环爆破阵，四周环绕墨渊深潭">🔥 火傀深渊连爆</button>
          <button type="button" class="forge-chip" data-preset="双弩手交叉火力，需要诱敌误伤破局">🏹 双弩诱敌误伤</button>
          <button type="button" class="forge-chip" data-preset="墨王亲临红枫古坛，率铁卫与步卒合围">👑 墨王古坛决战</button>
        </div>
        <textarea class="ai-textarea" id="forgePromptInput" placeholder="例如：三只火傀和一名铁卫镇守石柱群，周围有深渊，开局给我重掌印…"></textarea>
        <p class="ai-status-msg" id="forgeStatusMsg"></p>
      </div>
    `;
    dom.modalActions.innerHTML = `
      <button type="button" class="hsr-confirm-btn sm" id="btnForgeLaunch">✦ 推演落阵</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnForgeKey">配置 API Key</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnForgeCancel">取消</button>
    `;

    dom.modalBody.querySelectorAll('.forge-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.getElementById('forgePromptInput').value = chip.getAttribute('data-preset');
      });
    });

    document.getElementById('btnForgeLaunch').addEventListener('click', async () => {
      const btn = document.getElementById('btnForgeLaunch');
      const status = document.getElementById('forgeStatusMsg');
      const prompt = document.getElementById('forgePromptInput').value.trim();
      btn.disabled = true;
      status.textContent = AI.hasApiKey() ? 'DeepSeek 正在构筑连通棋盘与地形连击…' : '正在本地构筑主题险局…';

      const res = await AI.generateCustomStage(prompt);
      const customState = E.createCustomArenaGame(res.spec);
      mountNewState(customState, {
        headline: `${res.source === 'deepseek' ? 'DeepSeek 造局' : '天机造局'}：${customState.floorTitle}`,
        tags: [{ text: res.warning ? '已本地回退' : customState.floorSubtitle, tone: 'gold' }],
        tone: 'gold',
      });
    });

    document.getElementById('btnForgeKey').addEventListener('click', showAiConfigModal);
    document.getElementById('btnForgeCancel').addEventListener('click', hideModal);
    dom.modalBackdrop.classList.remove('hidden');
  }

  function buildStatsGridHtml() {
    const s = state.stats;
    return `
      <div class="summary-grid">
        <div class="summary-box"><span class="summary-box-val">${state.score}</span><span class="summary-box-label">总得分</span></div>
        <div class="summary-box"><span class="summary-box-val">${state.floor} 阵</span><span class="summary-box-label">抵达阵次</span></div>
        <div class="summary-box"><span class="summary-box-val">${s.kills}</span><span class="summary-box-label">累计斩敌</span></div>
        <div class="summary-box"><span class="summary-box-val">${s.abyssKills}</span><span class="summary-box-label">推落墨渊</span></div>
        <div class="summary-box"><span class="summary-box-val">${s.friendlyFireKills}</span><span class="summary-box-label">诱敌误伤</span></div>
        <div class="summary-box"><span class="summary-box-val">${s.turns}</span><span class="summary-box-label">总回合数</span></div>
      </div>
    `;
  }

  function showVictoryModal() {
    if (state.mode === 'puzzle') {
      const hasNext = state.puzzleIndex + 1 < C.PUZZLES.length;
      dom.modalTitle.textContent = `残局破阵 · ${state.floorTitle}`;
      dom.modalSubtitle.textContent = '一击定乾坤！巧借地形与招式完美清场。';
      dom.modalBody.innerHTML = buildStatsGridHtml();
      dom.modalActions.innerHTML = `
        ${hasNext ? '<button type="button" class="hsr-confirm-btn sm" id="btnNextPuzzle">下一残局 ▸</button>' : ''}
        <button type="button" class="hsr-ghost-btn sm" id="btnPuzzleList">残局列表</button>
        <button type="button" class="hsr-ghost-btn sm" id="btnBackLobby">返回大厅</button>
      `;
      if (hasNext) {
        document.getElementById('btnNextPuzzle').addEventListener('click', () => {
          mountNewState(E.createPuzzleGame(state.puzzleIndex + 1));
        });
      }
      document.getElementById('btnPuzzleList').addEventListener('click', showPuzzlePickerModal);
      document.getElementById('btnBackLobby').addEventListener('click', showLobby);
      dom.modalBackdrop.classList.remove('hidden');
      return;
    }

    if (state.mode === 'ai_custom') {
      dom.modalTitle.textContent = `天机破阵 · ${state.floorTitle}`;
      dom.modalSubtitle.textContent = '成功破解定制险局！可再造新阵或返回大厅。';
      dom.modalBody.innerHTML = buildStatsGridHtml();
      dom.modalActions.innerHTML = `
        <button type="button" class="hsr-confirm-btn sm" id="btnForgeAgain">✦ 再造新阵</button>
        <button type="button" class="hsr-ghost-btn sm" id="btnBackLobby">返回大厅</button>
      `;
      document.getElementById('btnForgeAgain').addEventListener('click', showAiForgeModal);
      document.getElementById('btnBackLobby').addEventListener('click', showLobby);
      dom.modalBackdrop.classList.remove('hidden');
      return;
    }

    dom.modalTitle.textContent = '七阵尽破 · 墨王伏诛';
    dom.modalSubtitle.textContent = '以寸步之谋破千军之阵。可携现有命途赐福与弈子继续挑战无尽墨阵！';
    dom.modalBody.innerHTML = buildStatsGridHtml();
    dom.modalActions.innerHTML = `
      <button type="button" class="hsr-confirm-btn sm" id="btnEnterEndless">踏入无尽墨阵</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnVictoryRestart">重开新局</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnBackLobby">返回大厅</button>
    `;
    document.getElementById('btnEnterEndless').addEventListener('click', () => {
      audio.playUiClick();
      state = E.continueEndless(state);
      validActions = E.getValidPlayerActions(state);
      renderer.syncState(state, validActions);
      renderAllUi();
      syncModalForPhase();
      syncMusicForState();
    });
    document.getElementById('btnVictoryRestart').addEventListener('click', () => {
      audio.playUiClick();
      restartCurrentMatch();
    });
    document.getElementById('btnBackLobby').addEventListener('click', showLobby);
    dom.modalBackdrop.classList.remove('hidden');
  }

  function showDefeatModal() {
    const isTurnLimit = state.defeatReason === 'turn_limit';
    dom.modalTitle.textContent = isTurnLimit ? '步数耗尽 · 残局未破' : '剑折墨阵';
    dom.modalSubtitle.textContent = isTurnLimit
      ? `提示：${state.puzzleHint || '试着利用击退、坠渊或敌方误伤一击清场'}`
      : `止步于第 ${state.floor} 阵「${state.floorTitle}」 · 历史最高 ${bestRecord.score} 分`;
    dom.modalBody.innerHTML = buildStatsGridHtml();
    dom.modalActions.innerHTML = `
      <button type="button" class="hsr-confirm-btn sm" id="btnDefeatRestart">再战此局</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnBackLobby">返回大厅</button>
    `;
    document.getElementById('btnDefeatRestart').addEventListener('click', () => {
      audio.playUiClick();
      restartCurrentMatch();
    });
    document.getElementById('btnBackLobby').addEventListener('click', showLobby);
    dom.modalBackdrop.classList.remove('hidden');
  }

  // ==================== BUTTON & KEYBOARD WIRING ====================
  dom.lobbyOverlay.querySelectorAll('.mode-card').forEach((card) => {
    card.addEventListener('click', () => {
      startMode(card.getAttribute('data-mode'));
    });
  });
  dom.btnLobbyAiConfig.addEventListener('click', () => {
    audio.playUiClick();
    showAiConfigModal();
  });
  if (dom.btnLobbyAiDock) {
    dom.btnLobbyAiDock.addEventListener('click', () => {
      audio.playUiClick();
      showAiConfigModal();
    });
  }
  if (dom.btnLobbyPuzzleQuick) {
    dom.btnLobbyPuzzleQuick.addEventListener('click', () => {
      startMode('puzzle');
    });
  }
  if (dom.btnQuickStart) {
    dom.btnQuickStart.addEventListener('click', () => {
      startMode('campaign');
    });
  }
  dom.btnOpenAiForge.addEventListener('click', () => {
    audio.playUiClick();
    showAiForgeModal();
  });
  dom.btnResumeMatch.addEventListener('click', () => {
    audio.playUiClick();
    enterMatchView();
  });

  function handleTacticCardTap(type) {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player') return;
    const act = validActions.find((a) => a.type === type);
    if (!act) return;
    if (armedCardType === type && isSameAction(armedAction, act)) {
      commitAction(act);
    } else {
      activeMode = 'default';
      armedAction = act;
      armedCardType = type;
      const pv = E.simulatePlayerAction(state, act);
      currentPreview = pv;
      renderer.setInteraction({ activeMode, preview: pv, armedAction: act, inspectedEnemyId: null });
      renderTacticCards();
      audio.playHover();
      if (pv) narratePreview(pv, true);
    }
  }

  dom.btnDash.addEventListener('click', toggleDashMode);
  dom.btnPulse.addEventListener('click', () => handleTacticCardTap('pulse'));
  dom.btnPulse.addEventListener('mouseenter', () => previewButtonAction('pulse'));
  dom.btnPulse.addEventListener('mouseleave', clearButtonPreview);

  dom.btnGuard.addEventListener('click', () => handleTacticCardTap('guard'));
  dom.btnGuard.addEventListener('mouseenter', () => previewButtonAction('guard'));
  dom.btnGuard.addEventListener('mouseleave', clearButtonPreview);

  dom.btnUndo.addEventListener('click', handleUndo);
  dom.btnAdvisor.addEventListener('click', handleAskAdvisor);
  dom.btnCloseAdvisor.addEventListener('click', clearAdvisor);
  if (dom.btnSpeed) {
    dom.btnSpeed.addEventListener('click', () => {
      fastPace = !fastPace;
      try {
        localStorage.setItem('inkstep_pace_fast_v1', fastPace ? '1' : '0');
      } catch (_) {}
      renderer.setPaceScale(fastPace ? 0.62 : 1.0);
      syncSpeedButton();
      audio.playUiClick();
      showToast(fastPace ? '战斗节奏：1.5× 疾行' : '战斗节奏：1× 从容清晰', [{ text: '随时可切换', tone: 'jade' }], 'safe');
    });
  }

  function setCodexTab(tabKey) {
    const map = [
      ['rules', dom.tabRules, dom.paneRules],
      ['synergy', dom.tabSynergy, dom.paneSynergy],
      ['enemies', dom.tabEnemies, dom.paneEnemies],
      ['ai', dom.tabAi, dom.paneAi],
    ];
    for (const [k, btn, pane] of map) {
      const on = k === tabKey;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', String(on));
      pane.classList.toggle('hidden', !on);
    }
  }

  dom.btnCodex.addEventListener('click', () => {
    audio.playUiClick();
    syncAiStatusIndicators();
    dom.codexDrawer.classList.toggle('hidden');
    syncMusicForState();
  });
  dom.btnCloseCodex.addEventListener('click', () => {
    dom.codexDrawer.classList.add('hidden');
    syncMusicForState();
  });
  dom.tabRules.addEventListener('click', () => setCodexTab('rules'));
  dom.tabSynergy.addEventListener('click', () => setCodexTab('synergy'));
  dom.tabEnemies.addEventListener('click', () => setCodexTab('enemies'));
  dom.tabAi.addEventListener('click', () => setCodexTab('ai'));

  dom.btnSaveAiKey.addEventListener('click', () => {
    const val = dom.inputDeepSeekKey.value.trim();
    if (val && !val.startsWith('••')) {
      AI.setApiKey(val);
      syncAiStatusIndicators();
      audio.playGuard();
    }
  });
  dom.btnClearAiKey.addEventListener('click', () => {
    AI.setApiKey('');
    syncAiStatusIndicators();
  });

  function handleToggleMusic() {
    audio.toggleMusic();
    syncMusicButtons();
    if (!audio.muted) audio.playUiClick();
  }
  if (dom.btnLobbyMusic) dom.btnLobbyMusic.addEventListener('click', handleToggleMusic);
  if (dom.btnMusic) dom.btnMusic.addEventListener('click', handleToggleMusic);

  // Unlock adaptive BGM gracefully on the player's first gesture (respecting browser autoplay policy)
  const unlockOnce = () => audio.unlockMusic();
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  dom.btnSound.addEventListener('click', () => {
    audio.toggleMute();
    renderAllUi();
    if (!audio.muted) audio.playUiClick();
  });
  dom.btnRestart.addEventListener('click', () => {
    audio.playUiClick();
    restartCurrentMatch();
  });
  dom.btnLobby.addEventListener('click', () => {
    audio.playUiClick();
    showLobby();
  });

  window.addEventListener('keydown', (e) => {
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      handleToggleMusic();
      return;
    }
    if (!inMatch || !dom.modalBackdrop.classList.contains('hidden')) return;
    if (renderer.isAnimating || state.phase !== 'player') return;
    const key = e.key.toLowerCase();

    if (key === 'q') {
      e.preventDefault();
      toggleDashMode();
      return;
    }
    if (key === 'e') {
      e.preventDefault();
      const act = validActions.find((a) => a.type === 'pulse');
      if (act) commitAction(act);
      return;
    }
    if (key === ' ') {
      e.preventDefault();
      const act = validActions.find((a) => a.type === 'guard');
      if (act) commitAction(act);
      return;
    }
    if (key === 'z') {
      e.preventDefault();
      handleUndo();
      return;
    }
    if (key === 'a') {
      e.preventDefault();
      handleAskAdvisor();
      return;
    }
    if (key === 'h') {
      e.preventDefault();
      dom.codexDrawer.classList.toggle('hidden');
      return;
    }
    if (key === 'escape') {
      if (!dom.codexDrawer.classList.contains('hidden')) {
        dom.codexDrawer.classList.add('hidden');
      } else if (activeMode !== 'default' || armedAction) {
        activeMode = 'default';
        clearArmed();
        renderer.setInteraction({ activeMode, preview: null });
        hideToast();
      }
      return;
    }

    const dirMap = {
      arrowup: { dx: 0, dy: -1 },
      w: { dx: 0, dy: -1 },
      arrowdown: { dx: 0, dy: 1 },
      s: { dx: 0, dy: 1 },
      arrowleft: { dx: -1, dy: 0 },
      arrowright: { dx: 1, dy: 0 },
      d: { dx: 1, dy: 0 },
    };
    const dir = dirMap[key];
    if (dir) {
      e.preventDefault();
      const act = validActions.find(
        (a) => (a.type === 'move' || a.type === 'strike') && a.dx === dir.dx && a.dy === dir.dy
      );
      if (act) commitAction(act);
    }
  });

  window.addEventListener('resize', () => renderer.resize());

  // Mount an initial animated sanctuary scene behind the Lobby right away so the 3D Blender island glows live!
  const bgPreviewState = E.createGame({ mode: 'campaign' });
  renderer.syncState(bgPreviewState, []);
  showLobby();
  if (AI.refreshServerStatus) {
    AI.refreshServerStatus().then(() => syncAiStatusIndicators());
  }
})();
