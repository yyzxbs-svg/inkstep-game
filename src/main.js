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
    lobbyHeroProfile: document.getElementById('lobbyHeroProfile'),
    lobbyHeroAvatar: document.getElementById('lobbyHeroAvatar'),
    lobbyHeroTag: document.getElementById('lobbyHeroTag'),
    lobbyBestScore: document.getElementById('lobbyBestScore'),
    lobbyBestFloor: document.getElementById('lobbyBestFloor'),
    lobbyDailySeed: document.getElementById('lobbyDailySeed'),
    btnLobbyMusic: document.getElementById('btnLobbyMusic'),
    lobbyMusicLabel: document.getElementById('lobbyMusicLabel'),
    btnLobbyAiConfig: document.getElementById('btnLobbyAiConfig'),
    btnLobbyHero: document.getElementById('btnLobbyHero'),
    btnLobbySkin: document.getElementById('btnLobbySkin'),
    btnLobbyAiDock: document.getElementById('btnLobbyAiDock'),
    btnLobbyPuzzleQuick: document.getElementById('btnLobbyPuzzleQuick'),
    btnQuickStart: document.getElementById('btnQuickStart'),
    lobbyAiDot: document.getElementById('lobbyAiDot'),
    lobbyAiLabel: document.getElementById('lobbyAiLabel'),
    btnOpenAiForge: document.getElementById('btnOpenAiForge'),
    btnResumeMatch: document.getElementById('btnResumeMatch'),
    hudLayer: document.getElementById('hudLayer'),
    heroOrbWrap: document.getElementById('heroOrbWrap'),
    hudHeroAvatar: document.getElementById('hudHeroAvatar'),
    hudHeroName: document.getElementById('hudHeroName'),
    intentRingFill: document.getElementById('intentRingFill'),
    intentReadyTag: document.getElementById('intentReadyTag'),
    intentDiamonds: document.getElementById('intentDiamonds'),
    modeBadge: document.getElementById('modeBadge'),
    floorTag: document.getElementById('floorTag'),
    turnPill: document.getElementById('turnPill'),
    floorTitle: document.getElementById('floorTitle'),
    affixBadge: document.getElementById('affixBadge'),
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
    moveSeal: document.getElementById('moveSeal'),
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
    dashLabel: document.getElementById('dashLabel'),
    pulseLabel: document.getElementById('pulseLabel'),
    dashCd: document.getElementById('dashCd'),
    pulseCd: document.getElementById('pulseCd'),
    guardInfo: document.getElementById('guardInfo'),
    undoCount: document.getElementById('undoCount'),
    btnAdvisor: document.getElementById('btnAdvisor'),
    btnSkin: document.getElementById('btnSkin'),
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
  let pinnedEnemyId = null;
  let sealTimer;
  const stepChoices = document.getElementById('stepChoices');
  const moreMenu = document.getElementById('moreMenu');
  const btnMore = document.getElementById('btnMore');
  function setMore(open) {
    moreMenu.classList.toggle('hidden', !open);
    btnMore.setAttribute('aria-expanded', String(open));
  }
  btnMore.addEventListener('click', () => {
    const open = moreMenu.classList.contains('hidden');
    if (open) {
      clearArmed();
      hideToast();
      dom.codexDrawer.classList.add('hidden');
    }
    setMore(open);
  });
  moreMenu.addEventListener('click', (e) => {
    if (e.target.closest('button')) setMore(false);
  });
  document.addEventListener('pointerdown', (e) => {
    if (moreMenu.classList.contains('hidden') || moreMenu.contains(e.target) || btnMore.contains(e.target)) return;
    setMore(false);
    if (e.target === dom.canvas) e.stopPropagation();
  }, true);

  let armedAction = null;
  let armedCardType = null;
  let dragState = null;
  let selectedHeroId = 'ink_blade';
  let selectedSkinId = 'auto';
  try {
    const savedHero = localStorage.getItem('inkstep_hero_v2');
    if (savedHero && C.HEROES && C.HEROES[savedHero]) selectedHeroId = savedHero;
    const savedSkin = localStorage.getItem('inkstep_skin_v2');
    if (savedSkin && (savedSkin === 'auto' || (C.BOARD_SKINS && C.BOARD_SKINS[savedSkin]))) selectedSkinId = savedSkin;
  } catch (_) {}
  renderer.setBoardSkin(selectedSkinId);

  function syncLobbyHeroVisual() {
    const hero = (C.HEROES && C.HEROES[selectedHeroId]) || C.HEROES.ink_blade;
    if (dom.lobbyHeroAvatar) dom.lobbyHeroAvatar.src = hero.spriteFile;
    if (dom.lobbyHeroTag) dom.lobbyHeroTag.textContent = hero.shortName;
  }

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
      if (actorId && uid === actorId) node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
    clearSeal();
    if (state) {
      clearArmed();
      releaseInspection();
      hideToast();
    }
    hideModal();
    clearAdvisor();
    dom.codexDrawer.classList.add('hidden');
    dom.hudLayer.classList.add('hidden');
    if (typeof audio.stopAllVoices === 'function') audio.stopAllVoices();
    dom.lobbyOverlay.classList.remove('hidden');
    dom.lobbyBestScore.textContent = String(bestRecord.score);
    dom.lobbyBestFloor.textContent = bestRecord.floor > 0 ? `第 ${bestRecord.floor} 阵` : '—';
    dom.lobbyDailySeed.textContent = `DAILY #${E.getDailySeed()}`;
    dom.btnResumeMatch.classList.toggle('hidden', !state || state.phase === 'defeat');
    syncLobbyHeroVisual();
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
    renderer.resize();
    syncMusicForState();
  }

  function clearArmed() {
    stepChoices.replaceChildren();
    armedAction = null;
    armedCardType = null;
    currentPreview = null;
    renderer.setInteraction({ armedAction: null, dragVisual: null, preview: null });
    renderTacticCards();
  }

  function clearAdvisor() {
    dom.advisorCard.classList.add('hidden');
    renderer.setInteraction({ aiBeacon: null });
  }

  function mountNewState(nextState, introBanner = null) {
    stepChoices.replaceChildren();
    setMore(false);
    if (typeof audio.stopAllVoices === 'function') audio.stopAllVoices();
    activeMode = 'default';
    hoverTile = null;
    currentPreview = null;
    pinnedEnemyId = null;
    clearSeal();
    armedAction = null;
    armedCardType = null;
    dragState = null;
    selectedRelicId = null;
    dom.canvas.classList.remove('dragging');

    if (!nextState.stats.turns) renderer.ultimateSeen = false;
    renderer.inkEffects = [];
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
    if (state.phase !== 'player') {
      syncModalForPhase();
      return;
    }
    renderer.playStageIntro(state).then(() => {
      if (inMatch && state === nextState) renderTacticCards();
    });

    if (introBanner) {
      showToast(introBanner.headline, introBanner.tags || [], introBanner.tone || 'gold');
    } else if (state.mode === 'puzzle' && state.puzzleHint) {
      showToast(`残局目标：${state.floorSubtitle}`, [{ text: `限 ${state.puzzleParTurns} 回合`, tone: 'gold' }], 'gold');
    } else if (state.mode === 'autochess' && state.floor > 1) {
      showToast('弈子协战', [{ text: '清阵后可招募弈子', tone: 'jade' }], 'safe');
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
    const useBranchingMap = mode === 'campaign' || mode === 'autochess';
    mountNewState(E.createGame({ mode, heroId: selectedHeroId, useBranchingMap }));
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
      const useBranchingMap = state.mode === 'campaign' || state.mode === 'autochess';
      mountNewState(E.createGame({ mode: state.mode, heroId: selectedHeroId, useBranchingMap }));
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
      (a) => (a.type === 'move' || a.type === 'strike' || a.type === 'strike_jar') && a.x === gx && a.y === gy
    );
    if (direct) return direct;
    if (allowAutoDash) {
      return validActions.find((a) => a.type === 'dash' && a.x === gx && a.y === gy) || null;
    }
    return null;
  }

  const isSameAction = E.isSameAction;

  function stepsAt(action) {
    if (action?.type !== 'move' || isOpeningSpot(action)) return [];
    return validActions.filter((a) => a.type === 'move' && a.x === action.x && a.y === action.y);
  }

  function stepName(action) {
    if (!action.stance) return '普通步';
    const dir = action.stanceDir;
    const side = dir && C.DIRS.find((d) => d.dx === dir.dx && d.dy === dir.dy);
    return (side ? side.label + ' · ' : '') + C.STANCES[state.stanceId].name;
  }

  function showStepChoices(action) {
    const steps = stepsAt(action);
    if (steps.length < 2 || dragState) return;
    for (const step of steps) {
      const selected = isSameAction(step, action);
      const seal = document.createElement('button');
      seal.type = 'button';
      seal.textContent = stepName(step);
      seal.className = step.stance ? 'gold-step' : 'plain-step';
      seal.setAttribute('aria-pressed', String(selected));
      seal.title = (step.stance ? C.STANCES[state.stanceId].desc : '普通移动') + ' · 再点施放';
      seal.setAttribute('aria-label', stepName(step) + (selected && armedAction ? '，确认落子' : '，预演'));
      seal.addEventListener('click', () => playOrPreview(step, true));
      stepChoices.append(seal);
    }
  }

  function toggleDashMode() {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player') return;
    if (!validActions.some((a) => a.type === 'dash')) return;
    clearArmed();
    activeMode = activeMode === 'dash' ? 'default' : 'dash';
    audio.playUiClick();
    currentPreview = null;
    releaseInspection();
    renderer.setInteraction({ activeMode, preview: null, inspectedEnemyId: null });
    renderTacticCards();
    if (activeMode === 'dash') {
      const hero = E.getHeroSpec(state);
      const hint =
        hero.id === 'frost_guqin'
          ? '点选高亮敌兵发动「移星换斗」'
          : hero.id === 'ember_artificer'
          ? '点选高亮空地发动「烈焰跃斩」'
          : '点选青色格位发动「疾闪」';
      showToast(hint, [{ text: hero.skill1.name, tone: 'jade' }], 'safe');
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
    pinnedEnemyId = null;
    clearSeal();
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
    stepChoices.replaceChildren();
    dom.readoutBar.classList.add('idle');
    markRibbon(null);
    const playback = renderer.playTurnResult(prevState, result, showMoveSeal);
    renderTacticCards();
    await playback;

    updateBestRecord(result.state);
    if (result.state.floor !== state.floor) {
      mountNewState(result.state);
      return;
    }
    state = result.state;
    validActions = E.getValidPlayerActions(state);
    renderer.setInteraction({ activeMode, validActions, preview: null, inspectedEnemyId: null });

    renderAllUi();
    syncModalForPhase();
    syncMusicForState();

    if (state.phase === 'player') {
      if (hoverTile) updateHoverForTile(hoverTile);
      else if (state.inkRifts?.length) hideToast();
    }
  }

  function handleUndo() {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player') return;
    if (typeof audio.stopAllVoices === 'function') audio.stopAllVoices();
    const restored = E.undoTurn(state);
    if (!restored) return;
    audio.playUndo();
    state = restored;
    activeMode = 'default';
    currentPreview = null;
    pinnedEnemyId = null;
    clearSeal();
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
          tag: res.action.stance ? stepName(res.action) : res.action.type === 'pulse' ? '✦ 荐·震掌' : res.action.type === 'guard' ? '✦ 荐·静守' : '✦ 军师荐',
        },
      });
    }
  }

  function showToast(headline, tags = [], tone = '') {
    stepChoices.replaceChildren();
    dom.readoutBar.classList.remove('idle', 'tone-safe', 'tone-gold', 'tone-danger');
    if (tone) dom.readoutBar.classList.add(`tone-${tone}`);
    dom.readoutHeadline.textContent = headline;
    dom.readoutTags.replaceChildren(...tags.map(({ tone, text }) => {
      const tag = document.createElement('span');
      tag.className = 'rtag rtag-' + tone;
      tag.textContent = text;
      return tag;
    }));
  }

  function isOpeningSpot(tile) {
    return activeMode === 'default' && state.turn === 1 && !state.usedOpeningShift &&
      (tile.x !== state.player.x || tile.y !== state.player.y) &&
      state.openingSpots?.some((s) => s.x === tile.x && s.y === tile.y);
  }

  function hideToast() {
    stepChoices.replaceChildren();
    if (inMatch && state.phase === 'player' && state.inkRifts?.length && activeMode === 'default') {
      const due = state.inkRifts.some((r) => r.turnsLeft === 0);
      showToast('活砚涌墨', [{ text: due ? '下次敌动前封口 · 压敌得 12 玉，空位出援兵' : '再动不计时 · 敌动一次后可封口', tone: 'ink' }], 'gold');
      return;
    }
    if (inMatch && state.phase === 'player' && state.floor === 1 && !state.stats.turns &&
        !state.usedOpeningShift && activeMode === 'default' && state.mode !== 'puzzle' && state.mode !== 'ai_custom') {
      const hint = state.openingSpots?.some(isOpeningSpot)
        ? '点亮格免费换位一次，不耗回合'
        : '点行动序里的敌兵，看它下一步怎么走';
      showToast('妙手微提示', [{ text: hint, tone: 'jade' }], 'safe');
      return;
    }
    dom.readoutBar.classList.add('idle');
  }

  function clearSeal() {
    clearTimeout(sealTimer);
    dom.moveSeal.classList.add('hidden');
    dom.moveSeal.replaceChildren();
  }

  // One compact running verdict per move. Each stamp appears on its own combat beat.
  function showMoveSeal(ev) {
    let title;
    switch (ev.type) {
      case 'star_claim': title = ev.well ? '活砚涌墨' : '天元一击'; break;
      case 'stance_step': title = C.STANCES[state.stanceId]?.name; break;
      case 'ink_seal': title = ev.hostile ? '封口压杀 · +12玉' : '以身封口'; break;
      case 'ink_spawn': title = '援兵入阵'; break;
      case 'flank_break': title = '妙手破甲'; break;
      case 'kill':
        if (ev.friendlyFire) title = '借刀诱杀';
        else if (ev.blast === 'jar') title = '爆墨绝杀';
        break;
      case 'chain_blast': title = `鬼手连爆 ×${ev.count}`; break;
      case 'multi_kill': title = `绝杀 ×${ev.count}`; break;
      case 'brilliant_extra_turn': title = '神之一手 · 再动'; break;
    }
    if (!title || !inMatch) return;
    const seal = document.createElement('span');
    seal.textContent = title;
    if (ev.type === 'brilliant_extra_turn') seal.className = 'brilliant';
    if (dom.moveSeal.lastElementChild?.textContent === title) return;
    dom.moveSeal.classList.remove('hidden');
    dom.moveSeal.append(seal);
    if (dom.moveSeal.childElementCount > 3) dom.moveSeal.firstElementChild.remove();
    clearTimeout(sealTimer);
    sealTimer = setTimeout(clearSeal, 1550);
  }

  function narratePreview(pv, confirmHint = false) {
    const act = pv.action;
    let headline = '';
    const tags = [];

    if (act.type === 'move') {
      headline = act.stance ? stepName(act) : '步移 · ' + '一二三四五六'[act.x] + '甲乙丙丁戊己'[act.y];
      if (pv.inkSeal?.hostile) headline += ' · 封口 +12玉';
      else if (pv.friendlyFireHits.some((hit) => hit.killed)) headline += ' · 诱杀';
      else if (act.stance === 'poise') headline += ' · 保势得盾';
    } else if (act.type === 'strike_jar') {
      headline = '劈碎爆墨坛';
      tags.push({ text: E.hasRelic(state, 'burning_jar') ? '十字 3 伤并击退' : '十字 2 伤并击退', tone: 'gold' });
    } else if (act.type === 'strike') {
      const target = state.enemies.find((e) => e.id === act.targetId);
      const empowered = (state.player.momentum || 0) >= 3;
      headline = empowered ? `破势斩「${target ? target.name : '敌'}」` : `挥斩「${target ? target.name : '敌'}」`;
      if (empowered) tags.push({ text: '2伤+重退', tone: 'gold' });
    } else if (act.type === 'dash') {
      const hero = E.getHeroSpec(state);
      if (act.subkind === 'swap') headline = '移星换斗 · 互换敌位';
      else if (act.subkind === 'leap') headline = `烈焰跃斩 · 震退 ${act.piercedIds.length} 敌`;
      else headline = act.piercedIds.length > 0 ? `${hero.skill1.name}穿刺 ${act.piercedIds.length} 敌` : `${hero.skill1.name}位移`;
    } else if (act.type === 'pulse') {
      const hero = E.getHeroSpec(state);
      headline = `${hero.skill2.name} · 命中 ${act.targetIds.length} 敌`;
    } else if (act.type === 'ultimate') {
      const hero = E.getHeroSpec(state);
      const hits = pv.playerHits;
      const damage = hits.reduce((sum, hit) => sum + hit.damage, 0);
      const kills = hits.filter((hit) => hit.killed).length;
      headline = `${hero.ult.name} · ${damage} 伤 / ${kills} 杀`;
      tags.push({ text: confirmHint ? '再点释放' : '点按锁定预览', tone: 'gold' });
      if (pv.killsThisTurn > kills) tags.push({ text: `后续另斩 ${pv.killsThisTurn - kills} 敌`, tone: 'jade' });
    } else if (act.type === 'guard') {
      const shield = pv.events.find((ev) => ev.type === 'player_guard').shield;
      headline = `静守 · ${shield} 盾`;
    }

    const ultimate = act.type === 'ultimate';
    if (pv.damageTakenByPlayer > 0) {
      const fatal = pv.nextState.player.hp <= 0;
      tags.unshift({ text: `${fatal ? '致命' : '失血'} −${pv.damageTakenByPlayer}`, tone: 'red' });
    } else {
      tags.push({ text: pv.blocks.some((b) => b.targetId === 'player') ? '格挡无伤' : '无伤', tone: 'jade' });
    }
    if (pv.inkSeal && !(act.type === 'move' && pv.inkSeal.hostile)) {
      tags.push({ text: pv.inkSeal.hostile ? '封口 +12玉' : '以身封口', tone: 'ink' });
    }
    if (pv.reinforcement) tags.push({ text: '涌出援卒', tone: 'ink' });
    if (confirmHint && !ultimate && !stepsAt(act).some((a) => a.stance)) tags.unshift({ text: '再点确认', tone: 'gold' });
    if (pv.extraTurn) tags.push({ text: '神之一手 · 再动', tone: 'gold' });
    if (pv.starClaimed) {
      const star = pv.events.find((ev) => ev.type === 'star_claim');
      const gained = star.shieldGain;
      const heal = star.healed;
      tags.push({ text: `${star.well ? '活砚' : '夺星'} · 战意${star.momentum}/3${gained > 0 ? ' 盾+' + gained : ''}${heal ? ' 回血+1' : ''}`, tone: star.well ? 'ink' : 'gold' });
    }
    if (pv.chainBlast) tags.push({ text: '爆墨连爆', tone: 'gold' });
    else if (pv.cinderChainBooms.length) tags.push({ text: '火傀殉爆', tone: 'gold' });
    else if (pv.jarExplosions.length && act.type !== 'strike_jar') tags.push({ text: '引爆墨坛', tone: 'gold' });
    if (pv.flankBreaks.length) {
      const bonus = pv.events.find((ev) => ev.type === 'kill' && ev.extraGold)?.extraGold;
      tags.push({ text: `破绽 +${pv.flankBreaks[0].bonus} 伤${bonus ? ' · 墨玉 +' + bonus : ''}`, tone: 'gold' });
    }
    if (pv.shieldBlocked.length) tags.push({ text: '正面被盾挡', tone: 'red' });
    if (pv.abyssDrops.some((e) => e.targetId === 'player')) tags.unshift({ text: '坠渊', tone: 'red' });
    if (!ultimate) {
      if (pv.abyssDrops.some((e) => state.enemies.some((enemy) => e.targetId === enemy.id))) tags.push({ text: '坠渊必杀', tone: 'gold' });
      if (pv.friendlyFireHits.length && !headline.includes('诱杀')) {
        tags.push({ text: '诱敌误伤 ×' + pv.friendlyFireHits.length, tone: 'gold' });
      }
      if (pv.killsThisTurn) tags.push({ text: `斩杀 ${pv.killsThisTurn}`, tone: 'jade' });
      if (pv.slams.length) tags.push({ text: `撞击 ×${pv.slams.length}`, tone: 'gold' });
      if (pv.collisions.length) tags.push({ text: `相撞 ×${pv.collisions.length}`, tone: 'gold' });
    }
    const outOfTurns = pv.nextState.phase === 'defeat' && pv.nextState.defeatReason === 'turn_limit';
    if (outOfTurns) tags.unshift({ text: '步数耗尽', tone: 'red' });
    if (pv.floorCleared) tags.push({ text: '清阵', tone: 'jade' });

    const tone =
      outOfTurns || pv.damageTakenByPlayer > 0
        ? 'danger'
        : pv.extraTurn || pv.starClaimed || pv.friendlyFireHits.length > 0 || pv.abyssDrops.length > 0 || pv.killsThisTurn > 0
        ? 'gold'
        : 'safe';

    showToast(headline, tags.slice(0, stepsAt(act).length > 1 ? 2 : 4), tone);
    showStepChoices(act);
  }

  function markRibbon(id) {
    for (const node of dom.actionOrderList.querySelectorAll('[data-enemy-id]')) {
      node.classList.toggle('inspecting', node.dataset.enemyId === id);
      node.setAttribute('aria-pressed', String(node.dataset.enemyId === pinnedEnemyId));
    }
  }

  function releaseInspection() {
    pinnedEnemyId = null;
    markRibbon(null);
    renderer.setInteraction({ inspectedEnemyId: null, hoverTile: null });
  }

  function inspectEnemy(unit) {
    if (!armedAction) currentPreview = null;
    markRibbon(unit.id);
    renderer.setInteraction({ hoverTile: null, preview: null, armedAction: null, inspectedEnemyId: unit.id });
    const spec = C.ENEMY_TYPES[unit.type];
    const attack = unit.intent?.type === 'attack';
    const attackNames = { ray: '直线放箭', detonate: '十字自爆', melee: '挥砍', cleave: '重劈', boss_diag: '象势', boss_surge: '车势' };
    const intent = unit.intent?.reason?.split('（')[0] || (attack ? attackNames[unit.intent.pattern] || '已锁攻' : '待机');
    const bonus = E.hasRelic(state, 'exploit') ? 2 : 1;
    let weakness = spec.weakness;
    let rule = spec.ruleShort;
    if (unit.type === 'brute' && !unit.shieldDir) {
      rule = '近身重劈';
      weakness = '未举盾 · 可直接挥斩击退';
    } else if (unit.type === 'brute') {
      const { dx, dy } = unit.shieldDir;
      const dir = dx === 1 ? '右' : dx === -1 ? '左' : dy === 1 ? '下' : '上';
      weakness = `金盾朝${dir} · 侧背普攻 +${bonus} 伤`;
    } else if (unit.type === 'striker') {
      weakness = `${unit.exposed ? '已露背' : '疾冲两格后露背'} · 普攻 +${bonus} 伤`;
    } else if (unit.type === 'cinder') {
      weakness = `击杀可炸伤相邻敌兵 ${E.hasRelic(state, 'burning_jar') ? 3 : 2} 点`;
    }
    showToast(
      `${unit.isCommander ? '主将 · ' : ''}${spec.name} ${unit.hp}/${unit.maxHp}　${rule}`,
      [
        { text: intent + (attack ? ` · ${unit.intent.damage} 伤` : ''), tone: attack ? 'red' : 'gold' },
        { text: weakness, tone: 'jade' },
      ],
      attack ? 'danger' : 'gold'
    );
  }

  function updateHoverForTile(tile) {
    if (!inMatch || dragState || armedAction || renderer.isAnimating || state.phase !== 'player') return;
    currentPreview = null;
    const pinned = pinnedEnemyId && state.enemies.find((unit) => unit.id === pinnedEnemyId);
    if (pinned) return inspectEnemy(pinned);
    markRibbon(null);
    renderer.setInteraction({ hoverTile: tile, preview: null, inspectedEnemyId: null });
    if (!tile) {
      if (activeMode !== 'dash') hideToast();
      return;
    }
    if (isOpeningSpot(tile)) {
      showToast('定子开局 · 免费换位', [{ text: '不耗回合，敌兵会重新瞄准', tone: 'jade' }], 'safe');
      return;
    }
    const action = findActionForTile(tile.x, tile.y);
    if (action) {
      currentPreview = E.simulatePlayerAction(state, action);
      renderer.setInteraction({ preview: currentPreview });
      if (currentPreview) narratePreview(currentPreview);
      return;
    }
    const unit = E.getUnitAt(state, tile.x, tile.y);
    if (unit?.isAlly) {
      showToast(`友方弈子 · ${unit.name} ${unit.hp}/${unit.maxHp}血`, [{ text: '主角行动后自动协战', tone: 'jade' }], 'safe');
      return;
    }
    if (unit && unit.id !== 'player') return inspectEnemy(unit);
    const t = state.board[tile.y][tile.x];
    if (t === C.TILE.INKWELL) {
      showToast('活砚涌墨', [{ text: '战意 +2 · 护盾 +1 · 下手封口', tone: 'ink' }], 'gold');
    } else if (t === C.TILE.STAR) {
      const extra = !E.hasRelic(state, 'star_blessing') ? '' : state.player.hp < state.player.maxHp ? ' · 回血 1' : ' · 满血再得 2 盾';
      showToast('天元星位', [{ text: '战意 +2 · 护盾 +1' + extra, tone: 'gold' }], 'gold');
    } else if (t === C.TILE.JAR) {
      showToast('爆墨坛', [{ text: `劈碎或撞入 · 十字 ${E.hasRelic(state, 'burning_jar') ? 3 : 2} 伤并击退`, tone: 'gold' }], 'gold');
    } else if (t === C.TILE.ABYSS) {
      showToast('墨渊深潭', [{ text: '推入必杀 · 墨王受 2 伤', tone: 'gold' }], 'gold');
    } else if (t === C.TILE.PILLAR) {
      showToast('古刹石灯柱', [{ text: `撞击 +${E.getSlamDamage(state)}伤`, tone: 'gold' }], 'gold');
    } else if (t === C.TILE.THUNDER) {
      showToast('雷鼓阵眼', [{ text: '推敌入眼降天雷 2 伤', tone: 'gold' }], 'gold');
    } else if (activeMode !== 'dash') {
      hideToast();
    }
  }

  function previewButtonAction(actionType) {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player' || armedAction || dragState) return;
    const act = validActions.find((a) => a.type === actionType);
    if (!act) return;
    currentPreview = E.simulatePlayerAction(state, act);
    markRibbon(null);
    renderer.setInteraction({ preview: currentPreview, hoverTile: null, inspectedEnemyId: null });
    if (currentPreview) narratePreview(currentPreview);
  }

  function clearButtonPreview() {
    if (!armedAction) {
      updateHoverForTile(hoverTile);
    } else if (currentPreview && renderer.inspectedEnemyId) {
      releaseInspection();
      renderer.setInteraction({ preview: currentPreview, armedAction, hoverTile: armedAction });
      narratePreview(currentPreview, true);
    }
  }

  function playOrPreview(action, requireTap = false) {
    if (isSameAction(armedAction, action)) return commitAction(action);
    const pv = E.simulatePlayerAction(state, action);
    if (!pv) return;
    if (!requireTap && !pv.damageTakenByPlayer) return commitAction(action);
    activeMode = action.type === 'dash' ? 'dash' : 'default';
    armedAction = action;
    armedCardType = ['guard', 'pulse', 'ultimate'].includes(action.type) ? action.type : null;
    currentPreview = pv;
    renderer.setInteraction({ activeMode, hoverTile: { x: action.x, y: action.y }, preview: pv, armedAction: action, inspectedEnemyId: null });
    renderTacticCards();
    audio.playHover();
    narratePreview(pv, true);
  }

  // Consume only the gesture that skips the intro, including its synthetic click.
  let skippedPointer = false;
  document.addEventListener('pointerdown', (event) => {
    skippedPointer = false;
    if (!inMatch || !dom.modalBackdrop.classList.contains('hidden') || !renderer.skipIntro()) return;
    skippedPointer = true;
    event.preventDefault();
    event.stopPropagation();
    renderTacticCards();
  }, true);
  document.addEventListener('click', (event) => {
    if (!skippedPointer || !event.detail) return;
    skippedPointer = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  // --- Mobile-First Chess Piece Direct-Drag + Touch Tap-Confirm + Mouse Input ---
  dom.canvas.addEventListener('pointerdown', (e) => {
    if (!inMatch || e.button === 2 || renderer.isAnimating || state.phase !== 'player' || dragState) return;
    if (!dom.codexDrawer.classList.contains('hidden')) {
      dom.btnCloseCodex.click();
      return;
    }
    if (e.pointerType !== 'mouse') hoverTile = null;
    const tile = renderer.screenToTile(e.clientX, e.clientY);
    if (pinnedEnemyId || armedCardType === 'ultimate') {
      releaseInspection();
      clearArmed();
      updateHoverForTile(tile);
      return;
    }
    releaseInspection();
    if (!tile) {
      if (armedAction || activeMode === 'dash') {
        activeMode = 'default';
        clearArmed();
        renderer.setInteraction({ activeMode, preview: null });
        hideToast();
      }
      return;
    }

    if (isOpeningSpot(tile)) {
      const shifted = E.shiftOpeningPosition(state, tile.x, tile.y);
      if (shifted) {
        state = shifted;
        validActions = E.getValidPlayerActions(state);
        clearArmed();
        renderer.syncState(state, validActions);
        renderer.setInteraction({ hoverTile: tile, preview: null, validActions });
        audio.playMove(0);
        renderAllUi();
        showToast('定子换位开局', [{ text: '不耗回合 · 敌阵意图已重算', tone: 'jade' }], 'safe');
        return;
      }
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

    const sameTile = armedAction?.type === 'move' && armedAction.x === tile.x && armedAction.y === tile.y;
    const action = sameTile ? armedAction : findActionForTile(tile.x, tile.y);
    if (action) {
      playOrPreview(action, e.pointerType !== 'mouse' || stepsAt(action).length > 1);
    } else {
      activeMode = 'default';
      clearArmed();
      renderer.setInteraction({ activeMode });
      updateHoverForTile(tile);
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
      const tile = renderer.screenToTile(e.clientX, e.clientY, true);

      let targetAction = null;
      if (tile && !(tile.x === state.player.x && tile.y === state.player.y)) {
        targetAction = findActionForTile(tile.x, tile.y, true);
      }

      const prevAction = dragState.targetAction;
      dragState.targetTile = tile;
      dragState.targetAction = targetAction;

      if (targetAction) {
        const changedAction = !isSameAction(prevAction, targetAction);
        if (changedAction) audio.playHover();
        const pv = changedAction ? E.simulatePlayerAction(state, targetAction) : currentPreview;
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
        if (changedAction && pv) narratePreview(pv, false);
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
    if (!pinnedEnemyId && !armedAction && tile && findActionForTile(tile.x, tile.y)) audio.playHover();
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
      if (ds.targetAction) playOrPreview(ds.targetAction);
      else {
        renderer.setInteraction({ preview: null });
        hideToast();
      }
      return;
    }

    const guardAct = validActions.find((a) => a.type === 'guard');
    if (!guardAct) return;
    playOrPreview(guardAct, ds.pointerType !== 'mouse');
  }

  dom.canvas.addEventListener('pointerup', (e) => finishDrag(e, false));
  dom.canvas.addEventListener('pointercancel', (e) => finishDrag(e, true));
  dom.canvas.addEventListener('pointerleave', (e) => {
    if (stepChoices.contains(e.relatedTarget)) return;
    if (!dragState && e.pointerType === 'mouse') {
      hoverTile = null;
      updateHoverForTile(null);
    }
  });
  dom.canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (activeMode !== 'default' || armedAction || pinnedEnemyId) {
      releaseInspection();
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
    } else if (state.useBranchingMap && !state.endless) {
      dom.floorTag.textContent = `${state.journeyStep || state.floor}/${state.journeyTotal || C.JOURNEY_STEPS}`;
      dom.turnPill.textContent = `R${String(state.turn).padStart(2, '0')}`;
    } else {
      dom.floorTag.textContent = state.endless ? `∞${state.floor}` : `${state.floor}/${C.CAMPAIGN_FLOORS}`;
      dom.turnPill.textContent = `R${String(state.turn).padStart(2, '0')}`;
    }

    dom.floorTitle.textContent = state.floorTitle;
    dom.floorTitle.title = state.floorTitle;
    dom.floorTitle.classList.toggle('long', state.floorTitle.length > 6);
    if (dom.affixBadge) {
      const af = C.BOARD_AFFIXES && state.affix && state.affix !== 'none' ? C.BOARD_AFFIXES[state.affix] : null;
      if (af) {
        dom.affixBadge.textContent = af.name;
        dom.affixBadge.className = `crest-affix affix-${af.id}`;
        dom.affixBadge.title = af.desc;
      } else {
        dom.affixBadge.className = 'crest-affix hidden';
      }
    }
    dom.scoreVal.textContent = String(state.score);
    dom.bestScoreVal.textContent = String(bestRecord.score);
    dom.goldVal.textContent = String(state.gold || 0);

    if (state.mode === 'puzzle' || state.mode === 'ai_custom') {
      dom.floorDots.innerHTML = '';
      return;
    }

    const journey = state.useBranchingMap && !state.endless;
    const current = journey ? (state.journeyStep || state.floor) : state.floor;
    const totalDots = journey ? (state.journeyTotal || C.JOURNEY_STEPS) : state.endless ? Math.max(C.CAMPAIGN_FLOORS, state.floor) : C.CAMPAIGN_FLOORS;
    const visibleDots = Math.min(totalDots, 10);
    const startFloor = Math.max(1, totalDots - visibleDots + 1);
    let dotsHtml = '';
    for (let f = startFloor; f < startFloor + visibleDots; f++) {
      const cls = ['floor-dot'];
      if (f < current) cls.push('cleared');
      else if (f === current) cls.push('current');
      if (journey ? f % 3 === 0 : f === C.CAMPAIGN_FLOORS || (f > C.CAMPAIGN_FLOORS && f % 4 === 0)) cls.push('boss');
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

    const hero = E.getHeroSpec(state);
    if (dom.hudHeroAvatar) dom.hudHeroAvatar.src = hero.spriteFile;
    if (dom.hudHeroName) dom.hudHeroName.textContent = hero.shortName;

    const energy = hero.id === 'frost_guqin' ? '音律' : hero.id === 'ember_artificer' ? '炉火' : '剑意';
    dom.intentDiamonds.previousElementSibling.textContent = energy;
    dom.intentDiamonds.title = energy + '满 3 层可释放「' + hero.ult.name + '」';
    dom.heroOrbWrap.title = hero.ult.name + ' [R] · ' + energy + ' ' + momentum + '/3 · 点按预览，再点释放';
    dom.heroOrbWrap.style.setProperty('--hero-color', hero.accent);
    const frac = Math.min(1, Math.max(0, momentum / 3));
    dom.intentRingFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - frac));
    dom.heroOrbWrap.classList.toggle('empowered', momentum >= 3);
    dom.intentReadyTag.classList.toggle('hidden', momentum < 3);
    dom.hudHeroAvatar.alt = hero.shortName;

    if (dom.intentDiamonds) {
      dom.intentDiamonds.innerHTML = [0, 1, 2]
        .map((i) => `<span class="idiamond ${i < momentum ? (momentum >= 3 ? 'max' : 'lit') : ''}"></span>`)
        .join('');
    }
  }

  function renderRelics() {
    const step = C.STANCES[state.stanceId];
    if (state.relics.length === 0 && !step) {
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
    if (step && state.mode !== 'puzzle') {
      const seal = document.createElement('span');
      seal.className = 'step-status' + (state.stanceUsedThisFloor ? ' spent' : '');
      seal.textContent = step.name + (state.stanceUsedThisFloor ? ' · 已用' : '');
      seal.title = step.desc + ' · 每阵一次';
      dom.relicList.prepend(seal);
      dom.relicList.scrollLeft = 0;
    }
  }

  function renderActionOrder() {
    const nodes = [];
    const hero = E.getHeroSpec(state);
    const heroHpPct = Math.round((state.player.hp / Math.max(1, state.player.maxHp)) * 100);
    nodes.push(`
      <div class="ao-node is-hero" data-unit="player" title="${hero.name} · 当前行动 (${state.player.hp}/${state.player.maxHp} 血)">
        <span class="ao-idx">1</span>
        <div class="ao-portrait">
          <img src="${hero.spriteFile}" alt="${hero.shortName}" />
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
    for (const enemy of enemies) {
      const primed = enemy.intent && enemy.intent.type === 'attack';
      const hpPct = Math.round((enemy.hp / Math.max(1, enemy.maxHp)) * 100);
      nodes.push(`
        <button type="button" class="ao-node ${primed ? 'is-primed' : ''}" data-enemy-id="${enemy.id}"
          aria-label="查看${enemy.name}，行动序第 ${seq} 位，${enemy.hp} 血" aria-pressed="false" aria-controls="gameCanvas readoutBar">
          <span class="ao-idx">${seq++}</span>
          <span class="ao-portrait">
            <img src="assets/sprites/${enemy.type}.png" alt="" />
            ${primed ? '<span class="ao-flag">攻</span>' : ''}
            <span class="ao-hp-bar"><span class="ao-hp-fill" style="width:${hpPct}%"></span></span>
          </span>
        </button>
      `);
    }

    dom.actionOrderList.innerHTML = nodes.join('');
    dom.actionOrderList.scrollLeft = 0;

    markRibbon(pinnedEnemyId);
    dom.actionOrderList.querySelectorAll('[data-enemy-id]').forEach((node) => {
      const enemy = enemies.find((unit) => unit.id === node.dataset.enemyId);
      const canInspect = () => inMatch && !renderer.isAnimating && state.phase === 'player' && !dragState;
      const peek = () => {
        if (canInspect()) inspectEnemy(enemy);
      };
      node.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'touch') peek();
      });
      node.addEventListener('focus', peek);
      node.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'touch') clearButtonPreview();
      });
      node.addEventListener('blur', clearButtonPreview);
      node.addEventListener('click', () => {
        if (!canInspect()) return;
        activeMode = 'default';
        clearArmed();
        hoverTile = null;
        renderer.setInteraction({ activeMode });
        if (pinnedEnemyId === enemy.id) {
          releaseInspection();
          hideToast();
          return;
        }
        pinnedEnemyId = enemy.id;
        inspectEnemy(enemy);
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
    const skills = [
      ['dash', dom.btnDash], ['pulse', dom.btnPulse], ['guard', dom.btnGuard], ['ultimate', dom.heroOrbWrap],
    ];
    for (const [type, button] of skills) {
      const hint = canPlay && !armedAction && renderer.skillHints?.get(type);
      if (hint) button.dataset.hint = hint;
      else delete button.dataset.hint;
    }
    btnMore.disabled = renderer.isAnimating;
    dom.btnRestart.disabled = renderer.isAnimating;
    dom.btnLobby.disabled = renderer.isAnimating;
    const armedUlt = armedCardType === 'ultimate';
    dom.heroOrbWrap.classList.toggle('armed', armedUlt);
    dom.heroOrbWrap.setAttribute('aria-pressed', String(armedUlt));
    dom.intentReadyTag.textContent = armedUlt ? '释放' : '大招';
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
    dom.heroOrbWrap.disabled = !canPlay;

    const dashCd = state.player.cooldowns.dash;
    dom.dashCd.textContent = dashCd > 0 ? String(dashCd) : '';
    dom.dashCd.classList.toggle('hidden', dashCd === 0);

    const pulseCd = state.player.cooldowns.pulse;
    dom.pulseCd.textContent = pulseCd > 0 ? String(pulseCd) : '';
    dom.pulseCd.classList.toggle('hidden', pulseCd === 0);

    const hero = E.getHeroSpec(state);
    if (dom.dashLabel) dom.dashLabel.textContent = hero.skill1.short;
    if (dom.pulseLabel) dom.pulseLabel.textContent = hero.skill2.short;
    dom.btnDash.setAttribute('data-tip', `${hero.skill1.name} [Q]：${hero.skill1.desc}`);
    dom.btnPulse.setAttribute('data-tip', `${hero.skill2.name} [E]：${hero.skill2.desc}`);

    const guardVal = Math.max(state.player.shield || 0, E.hasRelic(state, 'jade_guard') ? 2 : 1);
    dom.guardInfo.textContent = `守 ${guardVal} 盾`;
    dom.undoCount.textContent = state.undoLeft > 0 ? `悔 ${state.undoLeft}` : '已用';
  }

  function renderSynergyGuide() {
    const syn = E.getActiveSynergies(state);
    const combos = builds.map(([name, a, b]) => {
      const pair = [a, b].map((id) => C.RELICS.find((r) => r.id === id).name);
      return `<div><strong>${name}</strong>　${pair.join(' ＋ ')}</div>`;
    }).join('');
    dom.synergyGuide.innerHTML = '<div class="seal-pairs">' + combos + '</div>' + Object.values(C.PATHS).map((path) => {
      const seals = C.RELICS.filter((r) => r.path === path.id).map((r) => {
        const owned = E.hasRelic(state, r.id);
        return `<li class="${owned ? 'owned' : ''}">
          <span class="relic-coin path-${r.path}">${r.glyph}</span>
          <div><strong>${r.name}</strong>${owned ? '<em>已铭刻</em>' : ''}<p>${r.desc}</p></div>
        </li>`;
      });
      return `
        <section class="syn-guide-card" style="--syn-color:${path.color}">
          <strong>${path.name}　${syn.counts[path.id] || 0}/${path.threshold}${syn[path.id] ? ' · 已共鸣' : ''}</strong>
          <p>${path.bonusDesc}</p>
          <ul class="seal-list">${seals.join('')}</ul>
        </section>`;
    }).join('');
  }

  // Pair suggestions are independent of the two-seal path threshold.
  const builds = [
    ['连爆', 'burning_jar', 'heavy_palm'],
    ['破绽再动', 'exploit', 'victory_rush'],
    ['星位大招', 'star_blessing', 'jade_guard'],
    ['连环撞击', 'domino', 'shatter'],
  ];

  function buildTip(relic) {
    const pair = builds.find(([, a, b]) => a === relic.id || b === relic.id);
    if (!pair) return '';
    const [name, a, b] = pair;
    const mate = C.RELICS.find((r) => r.id === (a === relic.id ? b : a));
    const linked = E.hasRelic(state, mate.id);
    return `<span class="build-tip">${name} · ${linked ? '已持' : '可搭'}${mate.name}</span>`;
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
    else if (state.phase === 'map_choice') showRouteMapModal();
    else if (state.phase === 'event_choice') showEventModal();
    else if (state.phase === 'market_choice') showMarketModal();
    else if (state.phase === 'victory') showVictoryModal();
    else if (state.phase === 'defeat') showDefeatModal();
    else hideModal();
  }

  function showHeroPickerModal() {
    const hero = C.HEROES[selectedHeroId];
    dom.modalTitle.textContent = '切换出战弈者';
    dom.modalSubtitle.textContent = '点选弈者查看招式与终结技，可随时在大厅切换';

    dom.modalBody.innerHTML = `
      <div class="hero-showcase" style="--hero-accent:${hero.accent}">
        <img src="${hero.ultArt}" alt="" />
        <div class="hero-pick-meta">
          <span class="hero-pick-role">${hero.title}</span>
          <strong class="hero-pick-name">${hero.name}</strong>
        </div>
      </div>
      <div class="hero-roster-list">
        ${C.HERO_ORDER.map((hid) => {
          const h = C.HEROES[hid];
          const active = hid === selectedHeroId;
          return `
            <button type="button" class="hero-pick-card ${active ? 'active' : ''}" data-hero="${hid}" aria-pressed="${active}" aria-label="${h.name}">
              <span class="hero-pick-portrait"><img src="${h.spriteFile}" alt="" /></span>
              ${h.name.split(' · ').pop()}
            </button>
          `;
        }).join('')}
      </div>
      <div class="hero-pick-skills" aria-live="polite">
        ${[hero.skill1, hero.skill2, hero.ult].map((move) => `
          <div class="hero-move">
            <b>${move.hotkey || '终结'}</b>
            <div><strong>${move.name}</strong>　${move.desc}</div>
          </div>
        `).join('')}
      </div>
    `;

    dom.modalActions.innerHTML = `<button type="button" class="hsr-confirm-btn sm" id="btnCloseHeroModal">确认出战</button>`;
    dom.modalBackdrop.classList.remove('hidden');

    dom.modalBody.querySelectorAll('.hero-pick-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedHeroId = btn.getAttribute('data-hero');
        try { localStorage.setItem('inkstep_hero_v2', selectedHeroId); } catch (_) {}
        audio.playGuard();
        if (typeof audio.playHeroVoice === 'function') {
          audio.playHeroVoice(selectedHeroId, 'select', { force: true });
        }
        syncLobbyHeroVisual();
        showHeroPickerModal();
      });
    });
    document.getElementById('btnCloseHeroModal').addEventListener('click', () => {
      audio.playUiClick();
      hideModal();
    });
  }

  function showSkinPickerModal() {
    dom.modalTitle.textContent = '棋盘四季皮肤';
    dom.modalSubtitle.textContent = '点选即刻换景，选四季轮回可随幕次自动切换';

    const items = [
      { id: 'auto', name: '四季轮回', tag: '随幕自动', backdrop: 'assets/skins/skin_spring.jpg' },
      ...C.SKIN_ORDER.map((sid) => ({
        id: sid,
        name: C.BOARD_SKINS[sid].name,
        tag: C.BOARD_SKINS[sid].seasonTag,
        backdrop: C.BOARD_SKINS[sid].backdrop,
      })),
    ];

    dom.modalBody.innerHTML = `
      <div class="skin-grid">
        ${items
          .map(
            (s) => `
          <button type="button" class="skin-card ${selectedSkinId === s.id ? 'active' : ''}" data-skin="${s.id}" aria-pressed="${selectedSkinId === s.id}">
            <span class="skin-preview" style="background-image:url('${s.backdrop}')" aria-hidden="true">
              ${s.id === 'auto' ? ['spring', 'summer', 'autumn', 'winter'].map((season) =>
                `<i style="background-image:url('${C.BOARD_SKINS[season].backdrop}')"></i>`).join('') : ''}
            </span>
            <span class="skin-name">${s.name}</span>
            <span class="skin-tag">${s.tag}</span>
          </button>
        `
          )
          .join('')}
      </div>
    `;

    dom.modalActions.innerHTML = `<button type="button" class="hsr-confirm-btn sm" id="btnCloseSkinModal">完成</button>`;
    dom.modalBackdrop.classList.remove('hidden');

    dom.modalBody.querySelectorAll('.skin-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSkinId = btn.getAttribute('data-skin');
        try { localStorage.setItem('inkstep_skin_v2', selectedSkinId); } catch (_) {}
        renderer.setBoardSkin(selectedSkinId);
        audio.playGuard();
        showSkinPickerModal();
      });
    });
    document.getElementById('btnCloseSkinModal').addEventListener('click', () => {
      audio.playUiClick();
      hideModal();
    });
  }

  function showRouteMapModal() {
    const step = state.journeyStep || state.floor;
    const total = state.journeyTotal || C.JOURNEY_STEPS;
    const act = Math.min(3, Math.ceil((step + 1) / 3));
    const actNames = { 1: '第一幕 · 落樱入局', 2: '第二幕 · 碧荷烟雨', 3: '第三幕 · 丹枫墨王' };
    const routes = state.pendingRoutes || [];
    const icons = { battle: '弈', elite: '锋', event: '缘', market: '市', boss: '王' };
    const season = ['spring', 'summer', 'autumn'][act - 1];

    dom.modalTitle.textContent = '天机棋路图';
    dom.modalSubtitle.textContent = `进度 ${step}/${total}　·　血量 ${state.player.hp}/${state.player.maxHp}　·　墨玉 ${state.gold || 0}`;

    // Nodes and paths share a normalized rail. Each third node marks an act boss.
    const nodeX = (i) => [32, 25, 42][i % 3];
    let track = `M${nodeX(1)} 50`;
    let pips = '';
    for (let i = 1; i <= total; i++) {
      const y = i * 100 - 50;
      if (i > 1) track += ` C${nodeX(i - 1)} ${y - 50} ${nodeX(i)} ${y - 50} ${nodeX(i)} ${y}`;
      const cls = ['route-pip'];
      if (i <= step) cls.push('done');
      else if (i === step + 1) cls.push('now');
      if (i % 3 === 0) cls.push('boss');
      pips += `<span class="${cls.join(' ')}" style="left:${nodeX(i)}%;top:${y / total}%">${i}</span>`;
    }
    const activeY = step * 100 + 50;
    const branches = routes.map((_, index) => {
      const endY = (index + .5) * total * 100 / routes.length;
      return `<path d="M${nodeX(step + 1)} ${activeY} C88 ${activeY} 53 ${endY} 100 ${endY}" />`;
    }).join('');

    dom.modalBody.innerHTML = `
      <div class="route-illustration" style="background-image:url('${C.BOARD_SKINS[season].backdrop}')" aria-hidden="true"></div>
      <div class="route-caption">${actNames[act]}<span>择道入第 ${step + 1} 阵</span></div>
      <div class="route-atlas">
        <div class="route-progress" aria-hidden="true">
          <svg viewBox="0 0 100 ${total * 100}" preserveAspectRatio="none" fill="none">
            <path class="route-track" d="${track}" />
            ${branches}
          </svg>
          ${pips}
        </div>
        <div class="route-list">
        ${routes
          .map((r) => {
            const af = r.affix && r.affix !== 'none' && C.BOARD_AFFIXES[r.affix] ? ` · ${C.BOARD_AFFIXES[r.affix].name}` : '';
            return `
              <button type="button" class="route-card kind-${r.kind}" data-route="${r.id}">
                ${r.kind === 'boss' ? '<img class="route-boss" alt="" src="assets/sprites/boss.png" />' : ''}
                <span class="route-icon" aria-hidden="true">${icons[r.kind] || '弈'}</span>
                <span class="route-badge">${r.badge}${af}</span>
                <strong class="route-title">${r.title}</strong>
                <span class="route-desc">${r.kind === 'battle' && C.BOARD_AFFIXES[r.affix] ? C.BOARD_AFFIXES[r.affix].desc : r.subtitle}</span>
                <span class="route-reward">${r.reward}</span>
              </button>
            `;
          })
          .join('')}
        </div>
      </div>
    `;
    dom.modalActions.innerHTML = '';
    dom.modalBackdrop.classList.remove('hidden');

    dom.modalBody.querySelectorAll('.route-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playUiClick();
        const next = E.selectRouteNode(state, btn.getAttribute('data-route'));
        if (next.phase === 'player') {
          mountNewState(next);
        } else {
          state = next;
          renderAllUi();
          syncModalForPhase();
        }
      });
    });
  }

  function showEventModal() {
    const ev = state.activeEvent;
    if (!ev) return;
    dom.modalTitle.textContent = `仙舟奇遇 · ${ev.title}`;
    dom.modalSubtitle.textContent = ev.subtitle;

    dom.modalBody.innerHTML = `
      <div class="event-story" data-event="${ev.id}">${ev.desc}</div>
      <div class="event-choice-list">
        ${ev.choices
          .map((ch) => {
            const disabled = ch.id === 'gold_relic' && (state.gold || 0) < 25 ? 'disabled' : '';
            return `
              <button type="button" class="event-choice-btn" data-choice="${ch.id}" data-tone="${ch.tone}" ${disabled}>
                <strong>${ch.label}</strong>
                <span>${disabled ? '墨玉不足 · ' : ''}${ch.desc}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
    dom.modalActions.innerHTML = '';
    dom.modalBackdrop.classList.remove('hidden');

    dom.modalBody.querySelectorAll('.event-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playGuard();
        state = E.resolveEventChoice(state, btn.getAttribute('data-choice'));
        renderAllUi();
        syncModalForPhase();
      });
    });
  }

  function showMarketModal() {
    const cards = (state.pendingRelics || []).map((id) => C.RELICS.find((r) => r.id === id)).filter(Boolean);
    const rosterCount = (state.allyRoster || []).length;
    const canHeal = (state.gold || 0) >= 20 && state.player.hp < state.player.maxHp;

    dom.modalTitle.textContent = '流云墨玉坊 · 市集整备';
    dom.modalSubtitle.textContent = `墨玉 ${state.gold || 0}　·　血量 ${state.player.hp}/${state.player.maxHp}　·　点选即购入`;

    dom.modalBody.innerHTML = `
      <div class="blessing-grid">
        ${
          cards.length > 0
            ? cards
                .map((r) => {
                  const pathInfo = C.PATHS[r.path] || C.PATHS.destruction;
                  return `
                    <button type="button" class="blessing-card path-${r.path}" data-buy-relic="${r.id}" ${(state.gold || 0) < 26 ? 'disabled' : ''}>
                      <div class="blessing-art-wrap"><img src="${pathInfo.art}" alt="${pathInfo.name}" /></div>
                      <div class="blessing-content">
                        <span class="blessing-path-tag">${r.tag} · 售价 ◆26</span>
                        <h3 class="blessing-name">${r.name}</h3>
                        <p class="blessing-desc">${r.desc}</p>${buildTip(r)}
                      </div>
                    </button>
                  `;
                })
                .join('')
            : '<p class="ai-note">货架已空，可继续整备或启程前行。</p>'
        }
      </div>
      <div class="shop-strip">
        <div class="shop-wallet"><span>◆ 墨玉 <b>${state.gold || 0}</b></span><span class="shop-roster">助战弈子 ${rosterCount}/2</span></div>
        <div class="shop-btns">
          <button type="button" class="shop-btn" id="btnMktHeal" ${canHeal ? '' : 'disabled'}>♥ 淬炼回血 ◆20</button>
          <button type="button" class="shop-btn ally-btn" id="btnMktBlade" ${rosterCount < 2 && state.gold >= 35 ? '' : 'disabled'}>＋ 青瓷剑侍 ◆35</button>
          <button type="button" class="shop-btn ally-btn" id="btnMktArcher" ${rosterCount < 2 && state.gold >= 40 ? '' : 'disabled'}>＋ 机关灵弩 ◆40</button>
        </div>
      </div>
    `;
    dom.modalActions.innerHTML = `<button type="button" class="hsr-confirm-btn" id="btnLeaveMarket">整备完毕 · 择路前行</button>`;
    dom.modalBackdrop.classList.remove('hidden');

    dom.modalBody.querySelectorAll('[data-buy-relic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = E.buyMarketRelic(state, btn.getAttribute('data-buy-relic'));
        if (!next) return;
        audio.playGuard();
        state = next;
        renderAllUi();
        showMarketModal();
      });
    });
    document.getElementById('btnMktHeal').addEventListener('click', () => {
      const next = E.healInShop(state);
      if (!next) return;
      audio.playGuard();
      state = next;
      renderAllUi();
      showMarketModal();
    });
    document.getElementById('btnMktBlade').addEventListener('click', () => {
      const next = E.buyAlly(state, 'ally_blade');
      if (!next) return;
      audio.playGuard();
      state = next;
      renderAllUi();
      showMarketModal();
    });
    document.getElementById('btnMktArcher').addEventListener('click', () => {
      const next = E.buyAlly(state, 'ally_archer');
      if (!next) return;
      audio.playGuard();
      state = next;
      renderAllUi();
      showMarketModal();
    });
    document.getElementById('btnLeaveMarket').addEventListener('click', () => {
      audio.playUiClick();
      state = E.finishMarket(state);
      renderAllUi();
      syncModalForPhase();
    });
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
    dom.modalSubtitle.textContent = state.stanceId ? '同命途两印共鸣 · 再点已选印即可铭刻' : '一印一式 · 首印定本局步法，每阵可用一次';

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
            const step = Object.values(C.STANCES).find((s) => s.path === r.path);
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
                  ${!state.stanceId && step ? '<p class="step-lesson"><b>' + step.name + '</b>　' + step.desc + '</p>' : buildTip(r)}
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
      const next = E.chooseRelic(state, selectedRelicId);
      selectedRelicId = null;
      if (next.phase === 'map_choice') {
        state = next;
        renderAllUi();
        syncModalForPhase();
        return;
      }
      mountNewState(next);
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
              <span class="puzzle-num">0${idx + 1}</span>
              <span class="puzzle-name">${pz.title}</span>
              <span class="puzzle-sub">${pz.subtitle}</span>
              <span class="puzzle-solved ${solved ? 'done' : ''}">${solved ? '已破阵' : `限 ${pz.parTurns} 回合`}</span>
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
        <p class="ai-status-msg" id="modalAiStatus" role="status">${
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
    dom.modalTitle.textContent = '天机造局 · AI 定制';
    dom.modalSubtitle.textContent = AI.hasApiKey()
      ? 'DeepSeek 已就绪 · 输入任意创意场景，为你即时生成专属 6×6 战棋险局'
      : '未配置 DeepSeek Key 时将使用本地主题构筑器；配置 Key 后由大模型完全自由造局';

    dom.modalBody.innerHTML = `
      <div class="forge-box">
        <div class="forge-presets">
          <button type="button" class="forge-chip" data-preset="火傀连环爆破阵，四周环绕墨渊深潭">火傀深渊连爆</button>
          <button type="button" class="forge-chip" data-preset="双弩手交叉火力，需要诱敌误伤破局">双弩诱敌误伤</button>
          <button type="button" class="forge-chip" data-preset="墨王亲临红枫古坛，率铁卫与步卒合围">墨王古坛决战</button>
        </div>
        <textarea class="ai-textarea" id="forgePromptInput" aria-label="造局设想" placeholder="例如：三只火傀和一名铁卫镇守石柱群，周围有深渊，开局给我重掌印…"></textarea>
        <p class="ai-status-msg" id="forgeStatusMsg" role="status"></p>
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
    const rank = E.getRank(state);
    const goal = rank.nextName ? `距「${rank.nextName}」还差 ${rank.nextAt - rank.points} 点` : '已登棋圣之境';
    const location = state.mode === 'puzzle' ? `残局 ${state.puzzleIndex + 1}` : `第 ${state.floor} 阵`;
    const rows = [
      ['神之一手', s.extraTurns], ['借刀诱杀', s.friendlyFireKills], ['爆墨连爆', s.chainBlasts],
      ['绕背破甲', s.flankBreaks], ['爆坛斩敌', s.jarKills], ['踏取天元', s.starsClaimed],
      ['一招多杀', s.multiKills], ['推落墨渊', s.abyssKills], ['撞击斩敌', s.slamKills],
    ];
    return `
      <section class="rank-scroll" aria-label="本局棋手段位">
        <span class="rank-chop">棋评</span>
        <div><h3>${rank.name}</h3><span>棋力 ${rank.points} · ${goal}</span></div>
      </section>
      <div class="run-line">${location}　${s.turns} 手　斩敌 ${s.kills}　总分 <b>${state.score}</b></div>
      <div class="summary-grid">
        ${rows.map(([label, value]) => `<div class="summary-box ${value ? 'achieved' : ''}">
          <span class="summary-box-val">${value || 0}</span><span class="summary-box-label">${label}</span>
        </div>`).join('')}
      </div>
      <details class="rank-rules">
        <summary>棋力如何计算</summary>
        <p>${E.RANK_TIERS.map(([points, name]) => `${points} · ${name}`).join('　')}</p>
        <p>每破一阵 +10。斩敌、坠渊、撞杀、踏星各 +2。坛杀、破甲、多杀各 +3。再动、诱杀、连爆各 +5。同一手可累加。</p>
      </details>`;
  }

  function showVictoryModal() {
    if (state.mode === 'puzzle') {
      const hasNext = state.puzzleIndex + 1 < C.PUZZLES.length;
      dom.modalTitle.textContent = `破阵 · ${C.PUZZLES[state.puzzleIndex].title}`;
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

    dom.modalTitle.textContent = state.useBranchingMap ? '九阵尽破 · 墨王伏诛' : '七阵尽破 · 墨王伏诛';
    dom.modalSubtitle.textContent = '以寸步之谋破千军之阵。可携现有命途赐福与弈子继续挑战无尽墨阵！';
    dom.modalBody.innerHTML = buildStatsGridHtml();
    dom.modalActions.innerHTML = `
      <button type="button" class="hsr-confirm-btn sm" id="btnEnterEndless">踏入无尽墨阵</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnVictoryRestart">重开新局</button>
      <button type="button" class="hsr-ghost-btn sm" id="btnBackLobby">返回大厅</button>
    `;
    document.getElementById('btnEnterEndless').addEventListener('click', () => {
      audio.playUiClick();
      mountNewState(E.continueEndless(state));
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
    syncModalForPhase();
  });

  function handleTacticCardTap(type) {
    if (!inMatch || renderer.isAnimating || state.phase !== 'player' || dragState) return;
    const act = validActions.find((a) => a.type === type);
    if (!act) return;
    activeMode = 'default';
    releaseInspection();
    playOrPreview(act, true);
  }

  if (dom.lobbyHeroProfile) {
    dom.lobbyHeroProfile.addEventListener('click', () => {
      audio.playUiClick();
      showHeroPickerModal();
    });
  }
  if (dom.btnLobbyHero) {
    dom.btnLobbyHero.addEventListener('click', () => {
      audio.playUiClick();
      showHeroPickerModal();
    });
  }
  if (dom.btnLobbySkin) {
    dom.btnLobbySkin.addEventListener('click', () => {
      audio.playUiClick();
      showSkinPickerModal();
    });
  }
  if (dom.btnSkin) {
    dom.btnSkin.addEventListener('click', () => {
      audio.playUiClick();
      showSkinPickerModal();
    });
  }
  if (dom.heroOrbWrap) {
    dom.heroOrbWrap.addEventListener('mouseenter', () => previewButtonAction('ultimate'));
    dom.heroOrbWrap.addEventListener('mouseleave', clearButtonPreview);
    dom.heroOrbWrap.addEventListener('focus', () => previewButtonAction('ultimate'));
    dom.heroOrbWrap.addEventListener('blur', clearButtonPreview);
    dom.heroOrbWrap.addEventListener('click', () => {
      if (!inMatch || renderer.isAnimating || state.phase !== 'player') return;
      const ultAct = validActions.find((a) => a.type === 'ultimate');
      if (ultAct) {
        handleTacticCardTap('ultimate');
      } else {
        const hero = E.getHeroSpec(state);
        showToast(`${hero.ult.name}（能量 ${state.player.momentum || 0}/3）`, [{ text: '进攻或斩杀蓄满 3 层释放满屏大招', tone: 'gold' }], 'gold');
      }
    });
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
    if (!dom.codexDrawer.classList.contains('hidden')) {
      clearArmed();
      releaseInspection();
      hideToast();
    }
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
    if (!moreMenu.classList.contains('hidden')) {
      if (e.key === 'Escape') { setMore(false); btnMore.focus(); }
      return;
    }
    if (renderer.isAnimating || state.phase !== 'player') return;
    const key = e.key.toLowerCase();
    if (!dom.codexDrawer.classList.contains('hidden') && !['h', 'escape'].includes(key)) return;
    if (dragState) return;

    if (key === 'shift' && !e.repeat) {
      const current = armedAction || currentPreview?.action;
      const steps = stepsAt(current);
      if (steps.length > 1) {
        e.preventDefault();
        const index = steps.findIndex((step) => isSameAction(step, current));
        playOrPreview(steps[(index + 1) % steps.length], true);
      }
      return;
    }
    if (key === 'enter' && armedAction?.type === 'move' && !e.repeat && !stepChoices.contains(e.target)) {
      e.preventDefault();
      commitAction(armedAction);
      return;
    }

    if (key === 'q') {
      e.preventDefault();
      toggleDashMode();
      return;
    }
    if (key === ' ' && e.target.closest?.('button:focus-visible')) return;
    if (key === 'e' || key === ' ') {
      e.preventDefault();
      const act = validActions.find((a) => a.type === (key === 'e' ? 'pulse' : 'guard'));
      if (act && !e.repeat) {
        releaseInspection();
        playOrPreview(act);
      }
      return;
    }
    if (key === 'r') {
      e.preventDefault();
      if (!e.repeat) handleTacticCardTap('ultimate');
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
      dom.btnCodex.click();
      return;
    }
    if (key === 'escape') {
      if (!dom.codexDrawer.classList.contains('hidden')) {
        dom.btnCloseCodex.click();
      } else if (activeMode !== 'default' || armedAction || pinnedEnemyId) {
        releaseInspection();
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
        (a) => ['move', 'strike', 'strike_jar'].includes(a.type) && a.dx === dir.dx && a.dy === dir.dy
      );
      if (act && !e.repeat) {
        releaseInspection();
        playOrPreview(act, stepsAt(act).length > 1);
      }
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
