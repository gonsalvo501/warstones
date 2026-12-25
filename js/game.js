window.Warstones = window.Warstones || {};

(function (W) {
  'use strict';

  const STORAGE_KEY = 'warstones_campaign_v3';

  const SVG_ICONS = {
    star: '<svg viewBox="0 0 36 36" aria-hidden="true"><polygon points="18,3 22,13 33,14 24.5,21 27,32 18,26 9,32 11.5,21 3,14 14,13" fill="currentColor"/></svg>',
    starSm: '<svg viewBox="0 0 20 20" aria-hidden="true"><polygon points="10,1.8 12.5,7.2 18.4,7.9 14,12 15.1,17.8 10,14.9 4.9,17.8 6,12 1.6,7.9 7.5,7.2" fill="currentColor"/></svg>',
    cross: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M9 9L27 27M27 9L9 27" stroke="currentColor" stroke-width="4" stroke-linecap="square"/></svg>',
    draw: '<svg viewBox="0 0 36 36" aria-hidden="true"><line x1="8" y1="13" x2="28" y2="13" stroke="currentColor" stroke-width="4"/><line x1="8" y1="23" x2="28" y2="23" stroke="currentColor" stroke-width="4"/></svg>',
    soundOn: '<svg class="ui-ico" viewBox="0 0 20 20" aria-hidden="true"><polygon points="3,7.5 7,7.5 11.5,3.8 11.5,16.2 7,12.5 3,12.5" fill="currentColor"/><path d="M14 6.5a4.8 4.8 0 010 7M16.2 4.2a8 8 0 010 11.6" stroke="currentColor" stroke-width="1.7" fill="none"/></svg>',
    soundOff: '<svg class="ui-ico" viewBox="0 0 20 20" aria-hidden="true"><polygon points="3,7.5 7,7.5 11.5,3.8 11.5,16.2 7,12.5 3,12.5" fill="currentColor"/><path d="M14 7l4 6M18 7l-4 6" stroke="currentColor" stroke-width="1.8"/></svg>',
    hill: '<svg viewBox="0 0 28 28" aria-hidden="true"><polygon points="3,22 14,6 25,22" fill="none" stroke="currentColor" stroke-width="2.1"/><polyline points="9,16 14,11 19,16" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    fortress: '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 3L23 6.6v6.8c0 5.4-3.7 9.1-9 10.8-5.3-1.7-9-5.4-9-10.8V6.6L14 3z" fill="none" stroke="currentColor" stroke-width="2.1"/></svg>',
    hq: '<svg viewBox="0 0 28 28" aria-hidden="true"><polygon points="14,3 17.3,10 25,11 19.3,16.2 20.8,24 14,20.2 7.2,24 8.7,16.2 3,11 10.7,10" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    mine: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="6" fill="none" stroke="currentColor" stroke-width="2.1"/><line x1="14" y1="3" x2="14" y2="8" stroke="currentColor" stroke-width="2"/><line x1="14" y1="20" x2="14" y2="25" stroke="currentColor" stroke-width="2"/><line x1="3" y1="14" x2="8" y2="14" stroke="currentColor" stroke-width="2"/><line x1="20" y1="14" x2="25" y2="14" stroke="currentColor" stroke-width="2"/></svg>',
  };

  const TACTICAL_TIPS = [
    'Apoya los bordes sin pinchos contra las paredes del tablero o un búnker.',
    'Un lado en Colina puede subir de 4 a 5 pinchos dorados y romper incluso a un Comandante.',
    'Las Fortalezas bloquean la primera captura; Saladino puede romper esos escudos al desplegar.',
    'Los Puestos de Mando valen 2 puntos al final y deciden los empates.',
    'Blas de Lezo y Simón Bolívar desactivan Minas sin sufrir penalización.',
    'Los Jefes de fin de capítulo (10, 20, 30, 40, 50 y 60) se deciden al Mejor de 3 rondas.',
  ];

  const LEGACY_UNIT_MAP = {
    galleon: 'santisima',
    zeppelin: 'hood',
    uboot: 'u47',
    bf109: 'tirpitz',
    spitfire: 'victory',
    stuka: 'memphis_belle',
    zero: 'akagi',
    katyusha: 'enterprise',
    b17: 'enola_gay',
  };

  let saveData = loadSave();
  let activeChapterTab = 1;
  let collectionFilter = 'all';
  let collectionSearch = '';
  let onlyUnlocked = false;
  let activeMatchToken = 0;
  let cutinTimer = null;
  let cutinResolve = null;

  let squadState = {
    context: 'campaign', // 'campaign' | 'skirmish' | 'local_p1' | 'local_p2' | 'online'
    levelNum: 1,
    boardKey: 'open3',
    maxCmds: 1,
    poolIds: [],
    selectedIds: [],
    filter: 'all',
    sort: 'power',
    targetSlotIndex: null,
    justSwappedId: null,
    lastHandsByLevel: {},
    pendingConfig: null,
    p1HandIds: null,
  };

  let skirmishConfig = {
    boardKey: 'bunker3',
    difficulty: 'veteran',
    deckMode: 'free',
    terrain: true,
    abilities: true,
    combo: false,
    fog: false,
  };

  let localConfig = {
    boardKey: 'bunker3',
    deckMode: 'free',
    terrain: true,
    abilities: true,
    combo: false,
    curtain: true,
  };

  let onlineLobby = {
    boardKey: 'bunker3',
    deckMode: 'free',
    terrain: true,
    abilities: true,
    combo: false,
    fog: true,
    myHandIds: null,
    opponentHandIds: null,
    myReady: false,
    opponentReady: false,
    draftSeedHandHost: null,
    draftSeedHandGuest: null,
  };

  let state = {
    matchToken: 0,
    mode: 'campaign', // 'campaign' | 'skirmish' | 'local1v1' | 'online1v1'
    levelNum: 1,
    level: null,
    preset: null,
    size: 3,
    board: [],
    terrains: [],
    abilitiesEnabled: false,
    comboRule: false,
    fogRule: false,
    fogCleared: false,
    difficulty: 'recruit',
    localCurtainEnabled: true,
    waitingRelay: false,
    playerHand: [],
    enemyHand: [],
    customPlayerHand: null,
    customEnemyHand: null,
    turn: 'player',
    selectedHandIndex: null,
    hoverCell: null,
    busy: false,
    gameOver: false,
    lastPlaced: null,
    lastCaptured: [],
    roundNum: 1,
    bossPlayerWins: 0,
    bossEnemyWins: 0,
    totalDiff: 0,
    matchConfig: null,
    onlineRematchMine: false,
    onlineRematchPeer: false,
  };

  const dom = {};

  function createFreshSave() {
    return {
      unlocked: [...W.STARTER_CARDS],
      stars: {},
      highestUnlocked: 1,
    };
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const validIds = new Set(W.UNITS.map((u) => u.id));
        const migrated = (parsed.unlocked || []).map((id) => LEGACY_UNIT_MAP[id] || id);
        const unlocked = Array.from(
          new Set([...W.STARTER_CARDS, ...migrated.filter((id) => validIds.has(id))])
        );
        const stars = parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {};
        const clearedCount = Object.keys(stars).length;
        const highestUnlocked = Math.min(
          W.LEVELS.length,
          Math.max(1, Number(parsed.highestUnlocked) || clearedCount + 1)
        );
        return { unlocked, stars, highestUnlocked };
      }
    } catch (err) {
      console.warn('No se pudo leer el progreso guardado; se inicia partida nueva:', err);
    }
    return createFreshSave();
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (err) {
      console.warn('No se pudo guardar el progreso en localStorage:', err);
    }
  }

  function getProgressStats() {
    const clearedLevels = Object.keys(saveData.stars).length;
    const totalStars = Object.values(saveData.stars).reduce((a, b) => a + (Number(b) || 0), 0);
    const unlockedCount = saveData.unlocked.length;
    const rank = W.getRankForCleared(clearedLevels);
    const nextLevel = Math.min(W.LEVELS.length, saveData.highestUnlocked);
    return { clearedLevels, totalStars, unlockedCount, rank, nextLevel };
  }

  function allUnitIds() {
    return W.UNITS.map((u) => u.id);
  }

  function getMaxCmdsForPreset(preset) {
    return preset && preset.size >= 4 ? 2 : 1;
  }

  function buildTerrainGrid(size, tileList) {
    const grid = Array.from({ length: size }, () => Array(size).fill(null));
    if (Array.isArray(tileList)) {
      tileList.forEach((t) => {
        if (t && t.r >= 0 && t.r < size && t.c >= 0 && t.c < size) {
          grid[t.r][t.c] = t.type;
        }
      });
    }
    return grid;
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildRandomHand(preset, maxCmds) {
    const handSize = preset.handSize;
    const cmds = shuffle(W.UNITS.filter((u) => u.category === 'commander').map((u) => u.id));
    const sups = shuffle(W.UNITS.filter((u) => u.category !== 'commander').map((u) => u.id));
    const hand = [];
    for (let i = 0; i < Math.min(maxCmds, cmds.length); i++) hand.push(cmds[i]);
    for (let i = 0; hand.length < handSize && i < sups.length; i++) hand.push(sups[i]);
    return hand;
  }

  function cacheDom() {
    const byId = (id) => document.getElementById(id);
    dom.startScreen = byId('start-screen');
    dom.gameShell = byId('game-shell');
    dom.startRank = byId('start-rank');
    dom.startProgress = byId('start-progress');
    dom.startCardsCount = byId('start-cards-count');
    dom.startStars = byId('start-stars');
    dom.startShowcase = byId('start-showcase');
    dom.btnMenuStartLabel = byId('btn-menu-start-label');
    dom.btnMenuCardsLabel = byId('btn-menu-cards-label');
    dom.topbarRank = byId('topbar-rank');
    dom.navCardsLabel = byId('nav-cards-label');
    dom.tutorialDemo = byId('tutorial-demo');
    dom.board = byId('board');
    dom.bezel = document.querySelector('.board-bezel');
    dom.boardStampTl = byId('board-stamp-tl');
    dom.fxLayer = byId('fx-layer');
    dom.playerHand = byId('player-hand');
    dom.enemyHand = byId('enemy-hand');
    dom.playerPanel = byId('player-panel');
    dom.enemyPanel = byId('enemy-panel');
    dom.scorePlayer = byId('score-player');
    dom.scoreEnemy = byId('score-enemy');
    dom.p1Name = byId('p1-name');
    dom.p1Subtitle = byId('p1-subtitle');
    dom.p2Name = byId('p2-name');
    dom.p2Subtitle = byId('p2-subtitle');
    dom.modeBadge = byId('mode-badge');
    dom.missionTitle = byId('mission-title');
    dom.levelModifiers = byId('level-modifiers');
    dom.turnBanner = byId('turn-banner');
    dom.turnText = byId('turn-text');
    dom.radioMessage = byId('radio-message');
    dom.unitInspector = byId('unit-inspector');
    dom.tacticalTip = byId('tactical-tip');
    dom.btnChangeSquad = byId('btn-change-squad');
    dom.btnRestart = byId('btn-restart');
    dom.modalResult = byId('modal-result');
    dom.resultEmblem = byId('result-emblem');
    dom.resultStars = byId('result-stars');
    dom.resultTitle = byId('result-title');
    dom.resultSubtitle = byId('result-subtitle');
    dom.resP1Label = byId('res-p1-label');
    dom.resP2Label = byId('res-p2-label');
    dom.resP1Score = byId('res-p1-score');
    dom.resP2Score = byId('res-p2-score');
    dom.resultReward = byId('result-reward');
    dom.rewardUnits = byId('reward-units');
    dom.btnResultNext = byId('btn-result-next');
    dom.btnResultSquad = byId('btn-result-squad');
    dom.btnResultRematch = byId('btn-result-rematch');
    dom.btnResultLevels = byId('btn-result-levels');
    dom.modalLevels = byId('modal-levels');
    dom.levelsRankBadge = byId('levels-rank-badge');
    dom.levelsClearedText = byId('levels-cleared-text');
    dom.levelsStarsText = byId('levels-stars-text');
    dom.levelsCardsText = byId('levels-cards-text');
    dom.btnContinueLevel = byId('btn-continue-level');
    dom.chapterTabs = byId('chapter-tabs');
    dom.chapterBanner = byId('chapter-banner');
    dom.levelsGrid = byId('levels-grid');
    dom.modalArsenal = byId('modal-arsenal');
    dom.arsenalGrid = byId('arsenal-grid');
    dom.arsenalSearch = byId('arsenal-search');
    dom.collectionCount = byId('collection-count');
    dom.collectionDetail = byId('collection-detail');
    dom.btnFilterUnlocked = byId('btn-filter-unlocked');
    dom.modalRules = byId('modal-rules');
    dom.guideAbilitiesGrid = byId('guide-abilities-grid');
    dom.guideAbilitySearch = byId('guide-ability-search');
    dom.modalSquad = byId('modal-squad');
    dom.squadTitle = byId('squad-title');
    dom.squadSubtitle = byId('squad-subtitle');
    dom.squadCountPill = byId('squad-count-pill');
    dom.squadCmdPill = byId('squad-cmd-pill');
    dom.squadPowerPill = byId('squad-power-pill');
    dom.squadLevelPill = byId('squad-level-pill');
    dom.squadMiniBoard = byId('squad-mini-board');
    dom.squadEnemySummary = byId('squad-enemy-summary');
    dom.squadBriefTags = byId('squad-brief-tags');
    dom.squadFeedback = byId('squad-feedback');
    dom.squadSelectedStrip = byId('squad-selected-strip');
    dom.squadPoolGrid = byId('squad-pool-grid');
    dom.btnSquadAuto = byId('btn-squad-auto');
    dom.btnSquadClear = byId('btn-squad-clear');
    dom.btnSquadCancel = byId('btn-squad-cancel');
    dom.btnSquadDeploy = byId('btn-squad-deploy');
    dom.btnSound = byId('btn-sound');

    // Nuevos overlays y modales de expansión
    dom.commanderCutin = byId('commander-cutin');
    dom.cutinImg = byId('cutin-img');
    dom.cutinFaction = byId('cutin-faction');
    dom.cutinName = byId('cutin-name');
    dom.cutinAbilityName = byId('cutin-ability-name');
    dom.cutinAbilityDesc = byId('cutin-ability-desc');

    dom.turnRelayOverlay = byId('turn-relay-overlay');
    dom.relayTitle = byId('relay-title');
    dom.relayDesc = byId('relay-desc');
    dom.btnRelayReady = byId('btn-relay-ready');
    dom.btnRelayOpenHands = byId('btn-relay-open-hands');

    dom.modalSkirmish = byId('modal-skirmish');
    dom.skirmishBoard = byId('skirmish-board');
    dom.skirmishTerrain = byId('skirmish-terrain');
    dom.skirmishAbilities = byId('skirmish-abilities');
    dom.skirmishCombo = byId('skirmish-combo');
    dom.skirmishFog = byId('skirmish-fog');
    dom.skirmishMiniBoard = byId('skirmish-mini-board');
    dom.skirmishBoardInfo = byId('skirmish-board-info');
    dom.btnSkirmishStart = byId('btn-skirmish-start');

    dom.modalDuel = byId('modal-duel');
    dom.duelPanelLocal = byId('duel-panel-local');
    dom.duelPanelOnline = byId('duel-panel-online');
    dom.localBoard = byId('local-board');
    dom.localTerrain = byId('local-terrain');
    dom.localAbilities = byId('local-abilities');
    dom.localCombo = byId('local-combo');
    dom.localCurtain = byId('local-curtain');
    dom.localMiniBoard = byId('local-mini-board');
    dom.localBoardInfo = byId('local-board-info');
    dom.btnLocalStart = byId('btn-local-start');

    dom.onlineStatusBar = byId('online-status-bar');
    dom.onlineBoard = byId('online-board');
    dom.onlineTerrain = byId('online-terrain');
    dom.onlineAbilities = byId('online-abilities');
    dom.onlineCombo = byId('online-combo');
    dom.onlineFog = byId('online-fog');
    dom.btnOnlineCreate = byId('btn-online-create');
    dom.onlineCodePill = byId('online-code-pill');
    dom.onlineCodeText = byId('online-code-text');
    dom.btnOnlineCopy = byId('btn-online-copy');
    dom.btnOnlineCopyLink = byId('btn-online-copy-link');
    dom.onlineJoinInput = byId('online-join-input');
    dom.btnOnlineJoin = byId('btn-online-join');
    dom.onlineReadyBox = byId('online-ready-box');
    dom.onlineReadySummary = byId('online-ready-summary');
    dom.btnOnlinePick = byId('btn-online-pick');
    dom.btnOnlineDisconnect = byId('btn-online-disconnect');
  }

  function populateBoardSelects() {
    const selects = [dom.skirmishBoard, dom.localBoard, dom.onlineBoard].filter(Boolean);
    const entries = Object.entries(W.BOARD_PRESETS);
    selects.forEach((sel) => {
      sel.innerHTML = '';
      entries.forEach(([key, preset]) => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = `${preset.name} (${preset.handSize} fichas)`;
        sel.appendChild(opt);
      });
    });
    if (dom.skirmishBoard) dom.skirmishBoard.value = skirmishConfig.boardKey;
    if (dom.localBoard) dom.localBoard.value = localConfig.boardKey;
    if (dom.onlineBoard) dom.onlineBoard.value = onlineLobby.boardKey;
  }

  function renderMiniBoardInto(container, preset, terrainTiles) {
    if (!container || !preset) return;
    const size = preset.size;
    const blockedSet = new Set(preset.blocked.map(([r, c]) => `${r},${c}`));
    const terrainMap = new Map();
    if (Array.isArray(terrainTiles)) {
      terrainTiles.forEach((t) => terrainMap.set(`${t.r},${t.c}`, t.type));
    }
    container.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    container.style.gridTemplateRows = `repeat(${size}, 1fr)`;
    container.innerHTML = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const key = `${r},${c}`;
        const cell = document.createElement('div');
        let cls = 'mini-cell';
        if (blockedSet.has(key)) cls += ' blocked';
        else if (terrainMap.has(key)) cls += ` mini-t-${terrainMap.get(key)}`;
        cell.className = cls;
        container.appendChild(cell);
      }
    }
  }

  function startMatch(opts) {
    const preset = W.BOARD_PRESETS[opts.boardKey] || W.BOARD_PRESETS.open3;
    const size = preset.size;
    const board = Array.from({ length: size }, () => Array(size).fill(null));
    for (const [br, bc] of preset.blocked) {
      board[br][bc] = { type: 'blocked' };
    }
    const terrains = buildTerrainGrid(size, opts.terrainTiles || []);

    const token = ++activeMatchToken;
    dismissCommanderCutin();
    hideTurnRelay();

    state = {
      matchToken: token,
      mode: opts.mode,
      levelNum: opts.levelNum || 1,
      level: opts.level || null,
      preset,
      size,
      board,
      terrains,
      abilitiesEnabled: Boolean(opts.abilitiesEnabled),
      comboRule: Boolean(opts.comboRule),
      fogRule: Boolean(opts.fogRule),
      fogCleared: false,
      difficulty: opts.difficulty || 'veteran',
      localCurtainEnabled: opts.localCurtainEnabled !== false,
      waitingRelay: false,
      playerHand: opts.playerHandIds.map((id) => W.getUnitById(id)),
      enemyHand: opts.enemyHandIds.map((id) => W.getUnitById(id)),
      customPlayerHand: [...opts.playerHandIds],
      customEnemyHand: [...opts.enemyHandIds],
      turn: opts.firstTurn || 'player',
      selectedHandIndex: null,
      hoverCell: null,
      busy: false,
      gameOver: false,
      lastPlaced: null,
      lastCaptured: [],
      roundNum: opts.roundNum || 1,
      bossPlayerWins: opts.bossPlayerWins || 0,
      bossEnemyWins: opts.bossEnemyWins || 0,
      totalDiff: opts.totalDiff || 0,
      matchConfig: opts.matchConfig || null,
      onlineRematchMine: false,
      onlineRematchPeer: false,
    };

    enterBattleScreen();
    updateProgressUI();
    updateBattleHeaders();
    rotateTip();
    renderAll();

    if (state.mode === 'campaign') {
      const lvl = state.level;
      const roundStr = lvl.rounds > 1 ? (state.roundNum <= 3 ? ` (Ronda ${state.roundNum} de 3)` : ` (Desempate ${state.roundNum})`) : '';
      const starterMsg = state.turn === 'player' ? 'Tienes la iniciativa.' : `${lvl.enemyName} abre fuego.`;
      setRadio(`Nivel ${lvl.num}: ${lvl.title}${roundStr}. ${starterMsg}`);
    } else if (state.mode === 'skirmish') {
      setRadio(`Escaramuza en ${preset.name}. ${state.turn === 'player' ? 'Tienes la iniciativa.' : 'La IA abre fuego.'}`);
    } else if (state.mode === 'local1v1') {
      setRadio(`Duelo 1v1 Local en ${preset.name}. Empieza ${state.turn === 'player' ? 'Jugador 1' : 'Jugador 2'}.`);
      if (state.localCurtainEnabled) {
        showTurnRelay(state.turn);
      }
    } else if (state.mode === 'online1v1') {
      setRadio(`Duelo Online (${W.online.roomCode}). ${state.turn === 'player' ? 'Es tu turno.' : 'Turno del rival.'}`);
    }

    if ((state.mode === 'campaign' || state.mode === 'skirmish') && state.turn === 'enemy') {
      triggerAiTurn();
    }
  }

  function startLevel(levelNum, keepBossSeries, customHandIds) {
    const lvl = W.getLevel(levelNum);
    const preset = W.BOARD_PRESETS[lvl.board] || W.BOARD_PRESETS.open3;
    const roundNum = keepBossSeries ? state.roundNum : 1;
    const bossPlayerWins = keepBossSeries ? state.bossPlayerWins : 0;
    const bossEnemyWins = keepBossSeries ? state.bossEnemyWins : 0;
    const totalDiff = keepBossSeries ? state.totalDiff : 0;

    const rIdx = (roundNum - 1) % lvl.enemyRoundHands.length;
    const chosenIds =
      Array.isArray(customHandIds) && customHandIds.length === preset.handSize
        ? [...customHandIds]
        : keepBossSeries && Array.isArray(state.customPlayerHand) && state.customPlayerHand.length === preset.handSize
        ? [...state.customPlayerHand]
        : W.buildRecommendedHand(lvl.num, saveData.unlocked);

    let firstTurn = lvl.starter || 'player';
    if (lvl.rounds > 1) {
      firstTurn = roundNum % 2 === 1 ? 'player' : 'enemy';
    } else if (firstTurn === 'random') {
      firstTurn = Math.random() < 0.5 ? 'player' : 'enemy';
    }

    startMatch({
      mode: 'campaign',
      levelNum: lvl.num,
      level: lvl,
      boardKey: lvl.board,
      terrainTiles: W.getTerrainForLevel(lvl),
      abilitiesEnabled: W.hasAbilitiesForLevel(lvl),
      comboRule: Boolean(lvl.combo),
      fogRule: Boolean(lvl.fog),
      difficulty: lvl.difficulty,
      playerHandIds: chosenIds,
      enemyHandIds: lvl.enemyRoundHands[rIdx],
      firstTurn,
      roundNum,
      bossPlayerWins,
      bossEnemyWins,
      totalDiff,
    });
  }

  function startSkirmishMatch(cfg, playerHandIds) {
    const preset = W.BOARD_PRESETS[cfg.boardKey] || W.BOARD_PRESETS.bunker3;
    const maxCmds = getMaxCmdsForPreset(preset);
    let pHand = playerHandIds;
    let eHand;

    if (cfg.deckMode === 'mirror') {
      pHand = pHand && pHand.length === preset.handSize ? pHand : buildRandomHand(preset, maxCmds);
      eHand = [...pHand];
    } else if (cfg.deckMode === 'draft') {
      pHand = buildRandomHand(preset, maxCmds);
      eHand = buildRandomHand(preset, maxCmds);
    } else {
      pHand = pHand && pHand.length === preset.handSize ? pHand : buildRandomHand(preset, maxCmds);
      eHand = buildRandomHand(preset, maxCmds);
    }

    const diffLabel = { recruit: 'Recluta', veteran: 'Veterano', general: 'General' }[cfg.difficulty] || 'IA';
    startMatch({
      mode: 'skirmish',
      boardKey: cfg.boardKey,
      level: { title: `Escaramuza: ${preset.name}`, enemyName: `IA ${diffLabel}`, difficulty: cfg.difficulty },
      terrainTiles: cfg.terrain ? preset.tacticalTiles : [],
      abilitiesEnabled: cfg.abilities,
      comboRule: cfg.combo,
      fogRule: cfg.fog,
      difficulty: cfg.difficulty,
      playerHandIds: pHand,
      enemyHandIds: eHand,
      firstTurn: 'player',
      matchConfig: { ...cfg },
    });
  }

  function startLocalDuelMatch(cfg, p1HandIds, p2HandIds) {
    const preset = W.BOARD_PRESETS[cfg.boardKey] || W.BOARD_PRESETS.bunker3;
    const maxCmds = getMaxCmdsForPreset(preset);
    let h1 = p1HandIds;
    let h2 = p2HandIds;

    if (cfg.deckMode === 'mirror') {
      h1 = buildRandomHand(preset, maxCmds);
      h2 = [...h1];
    } else if (cfg.deckMode === 'draft') {
      h1 = buildRandomHand(preset, maxCmds);
      h2 = buildRandomHand(preset, maxCmds);
    }

    startMatch({
      mode: 'local1v1',
      boardKey: cfg.boardKey,
      level: { title: `Duelo Local: ${preset.name}`, enemyName: 'Jugador 2' },
      terrainTiles: cfg.terrain ? preset.tacticalTiles : [],
      abilitiesEnabled: cfg.abilities,
      comboRule: cfg.combo,
      fogRule: false,
      localCurtainEnabled: cfg.curtain,
      playerHandIds: h1,
      enemyHandIds: h2,
      firstTurn: 'player',
      matchConfig: { ...cfg },
    });
  }

  function updateProgressUI() {
    const stats = getProgressStats();
    const totalCards = W.UNITS.length;

    if (dom.startRank) dom.startRank.textContent = stats.rank.toUpperCase();
    if (dom.startProgress) dom.startProgress.textContent = `${stats.nextLevel} / ${W.LEVELS.length}`;
    if (dom.startCardsCount) dom.startCardsCount.textContent = `${stats.unlockedCount} / ${totalCards}`;
    if (dom.startStars) dom.startStars.textContent = `${stats.totalStars} / ${W.LEVELS.length * 3}`;
    if (dom.btnMenuStartLabel) {
      dom.btnMenuStartLabel.textContent = stats.clearedLevels > 0 ? `CAMPAÑA (NV. ${stats.nextLevel})` : 'CAMPAÑA';
    }
    if (dom.btnMenuCardsLabel) dom.btnMenuCardsLabel.textContent = `CARTAS (${stats.unlockedCount}/${totalCards})`;
    if (dom.topbarRank) {
      dom.topbarRank.textContent = `${stats.rank} (${stats.unlockedCount}/${totalCards} cartas)`;
    }
    if (dom.navCardsLabel) dom.navCardsLabel.textContent = `Cartas (${stats.unlockedCount}/${totalCards})`;
  }

  function updateBattleHeaders() {
    const tags = [];
    if (state.mode === 'campaign') {
      const lvl = state.level;
      const chap = W.getChapter(lvl.chapter);
      const diffLabel = { recruit: 'Recluta', veteran: 'Veterano', general: 'General' }[lvl.difficulty] || 'IA';
      const maxCmds = W.getMaxCommandersForLevel(lvl.num);

      dom.modeBadge.textContent = `Nivel ${String(lvl.num).padStart(2, '0')} (${chap.code})`;
      dom.missionTitle.textContent = lvl.title;
      dom.p1Name.textContent = 'COMANDO ALIADO';
      dom.p1Subtitle.textContent = `Tu mano (máx. ${maxCmds} ${maxCmds === 1 ? 'Figura Histórica' : 'Figuras Históricas'})`;
      dom.p2Name.textContent = lvl.enemyName.toUpperCase();
      dom.p2Subtitle.textContent = `IA ${diffLabel}`;

      if (dom.boardStampTl) {
        dom.boardStampTl.textContent = `NV-${String(lvl.num).padStart(2, '0')} / ${state.preset.name.toUpperCase()}`;
      }
      if (lvl.isBoss) {
        tags.push(`<span class="mod-tag mod-boss">JEFE (RONDAS ${state.bossPlayerWins}-${state.bossEnemyWins})</span>`);
      }
      if (lvl.reward) {
        const alreadyOwned = saveData.unlocked.includes(lvl.reward);
        const rewardName = W.getUnitById(lvl.reward).name;
        tags.push(
          `<span class="mod-tag mod-reward">${alreadyOwned ? `Botín obtenido: ${rewardName}` : `Botín: ${rewardName}`}</span>`
        );
      }
      dom.btnChangeSquad.classList.remove('hidden');
      dom.btnRestart.classList.remove('hidden');
    } else if (state.mode === 'skirmish') {
      const diffLabel = { recruit: 'Recluta', veteran: 'Veterano', general: 'General' }[state.difficulty] || 'IA';
      dom.modeBadge.textContent = 'ESCARAMUZA LIBRE';
      dom.missionTitle.textContent = state.preset.name;
      dom.p1Name.textContent = 'COMANDO ALIADO';
      dom.p1Subtitle.textContent = '60 cartas disponibles';
      dom.p2Name.textContent = `IA ${diffLabel.toUpperCase()}`;
      dom.p2Subtitle.textContent = state.matchConfig && state.matchConfig.deckMode === 'mirror' ? 'Mazo Espejo' : 'Escuadrón libre';
      if (dom.boardStampTl) dom.boardStampTl.textContent = `ESCARAMUZA / ${state.preset.name.toUpperCase()}`;
      dom.btnChangeSquad.classList.remove('hidden');
      dom.btnRestart.classList.remove('hidden');
    } else if (state.mode === 'local1v1') {
      dom.modeBadge.textContent = 'DUELO 1V1 LOCAL';
      dom.missionTitle.textContent = state.preset.name;
      dom.p1Name.textContent = 'JUGADOR 1 (ALIADO)';
      dom.p1Subtitle.textContent = state.localCurtainEnabled ? 'Manos privadas' : 'Manos abiertas';
      dom.p2Name.textContent = 'JUGADOR 2 (CARMESÍ)';
      dom.p2Subtitle.textContent = 'Mismo dispositivo';
      if (dom.boardStampTl) dom.boardStampTl.textContent = `1V1 LOCAL / ${state.preset.name.toUpperCase()}`;
      dom.btnChangeSquad.classList.add('hidden');
      dom.btnRestart.classList.remove('hidden');
    } else if (state.mode === 'online1v1') {
      dom.modeBadge.textContent = `1V1 ONLINE (${W.online.roomCode})`;
      dom.missionTitle.textContent = state.preset.name;
      dom.p1Name.textContent = 'TU COMANDO';
      dom.p1Subtitle.textContent = W.online.role === 'host' ? 'Anfitrión' : 'Invitado';
      dom.p2Name.textContent = 'RIVAL ONLINE';
      dom.p2Subtitle.textContent = 'Conexión P2P activa';
      if (dom.boardStampTl) dom.boardStampTl.textContent = `ONLINE ${W.online.roomCode} / ${state.preset.name.toUpperCase()}`;
      dom.btnChangeSquad.classList.add('hidden');
      dom.btnRestart.classList.add('hidden');
    }

    if (state.abilitiesEnabled) tags.push('<span class="mod-tag mod-ability">HABILIDADES</span>');
    const hasTerrain = state.terrains.some((row) => row.some(Boolean));
    if (hasTerrain) tags.push('<span class="mod-tag mod-terrain">TERRENO TÁCTICO</span>');
    if (state.comboRule) tags.push('<span class="mod-tag mod-combo">CADENA</span>');
    if (state.fogRule && !state.fogCleared) tags.push('<span class="mod-tag mod-fog">NIEBLA</span>');
    if (state.fogRule && state.fogCleared) tags.push('<span class="mod-tag mod-reward">NIEBLA DISIPADA</span>');

    dom.levelModifiers.innerHTML = tags.join('');
  }

  function rotateTip() {
    dom.tacticalTip.textContent = TACTICAL_TIPS[Math.floor(Math.random() * TACTICAL_TIPS.length)];
  }

  function renderAll() {
    renderScoresAndTurn();
    renderHands();
    renderBoard();
    renderInspector();
  }

  function countScores() {
    return W.computeBoardScore(state.board, state.size, state.terrains, state.abilitiesEnabled);
  }

  function renderScoresAndTurn() {
    const scores = countScores();
    dom.scorePlayer.textContent = scores.player;
    dom.scoreEnemy.textContent = scores.enemy;

    dom.playerPanel.classList.toggle('active-turn', !state.gameOver && state.turn === 'player');
    dom.enemyPanel.classList.toggle('active-turn', !state.gameOver && state.turn === 'enemy');
    const arenaEl = document.querySelector('.arena');
    if (arenaEl) {
      arenaEl.classList.toggle('local-p2-turn', state.mode === 'local1v1' && state.turn === 'enemy');
    }

    dom.turnBanner.className = 'turn-banner';
    if (state.gameOver) {
      dom.turnBanner.classList.add('turn-done');
      dom.turnText.textContent = 'COMBATE FINALIZADO';
    } else if (state.turn === 'player') {
      dom.turnBanner.classList.add('turn-player');
      dom.turnText.textContent = state.mode === 'local1v1' ? 'TURNO DE JUGADOR 1' : 'TU TURNO';
    } else {
      dom.turnBanner.classList.add('turn-enemy');
      if (state.mode === 'local1v1') dom.turnText.textContent = 'TURNO DE JUGADOR 2';
      else if (state.mode === 'online1v1') dom.turnText.textContent = 'TURNO DEL RIVAL';
      else dom.turnText.textContent = `TURNO DE ${(state.level ? state.level.enemyName : 'IA').toUpperCase()}`;
    }
  }

  function canHumanInteractWith(side) {
    if (state.gameOver || state.busy || state.waitingRelay) return false;
    if (state.mode === 'local1v1') return state.turn === side;
    return side === 'player' && state.turn === 'player';
  }

  function renderHands() {
    const dense = state.preset && state.preset.handSize >= 7;
    dom.playerHand.classList.toggle('dense', dense);
    dom.enemyHand.classList.toggle('dense', dense);
    renderSideHand('player');
    renderSideHand('enemy');
  }

  function renderSideHand(side) {
    const container = side === 'player' ? dom.playerHand : dom.enemyHand;
    const hand = side === 'player' ? state.playerHand : state.enemyHand;
    container.innerHTML = '';

    const canInteract = canHumanInteractWith(side);
    const hideBecauseFog =
      side === 'enemy' && state.mode !== 'local1v1' && state.fogRule && !state.fogCleared;
    const hideBecauseLocalRelay =
      state.mode === 'local1v1' && state.localCurtainEnabled && (state.waitingRelay || state.turn !== side);

    hand.forEach((unit, idx) => {
      const slot = document.createElement('div');
      slot.className = 'hand-slot';

      if (hideBecauseFog || hideBecauseLocalRelay) {
        slot.classList.add('disabled');
        slot.appendChild(W.createCardBackElement(side, { compact: true }));
        const labelEl = document.createElement('div');
        labelEl.className = 'hand-label fog-label';
        labelEl.textContent = hideBecauseLocalRelay ? 'OCULTA' : 'NIEBLA';
        slot.appendChild(labelEl);
        container.appendChild(slot);
        return;
      }

      const isSelected = canInteract && state.selectedHandIndex === idx;
      const isCommander = unit.category === 'commander';

      slot.classList.add(canInteract ? 'selectable' : 'disabled');
      if (isSelected) slot.classList.add('selected');
      if (isCommander) slot.classList.add('slot-commander');

      if (isCommander) {
        const tag = document.createElement('span');
        tag.className = 'slot-tag tag-cmd';
        tag.textContent = state.abilitiesEnabled && unit.ability ? unit.ability.name : 'FIGURA HISTÓRICA';
        slot.appendChild(tag);
      }

      slot.appendChild(W.createStoneElement(unit, side, { compact: true }));

      const labelEl = document.createElement('div');
      labelEl.className = 'hand-label';
      labelEl.textContent = unit.name;
      slot.appendChild(labelEl);

      slot.addEventListener('click', () => {
        if (canInteract) {
          W.audio.playSelect();
          state.selectedHandIndex = state.selectedHandIndex === idx ? null : idx;
          state.hoverCell = null;
          renderHands();
          renderBoard();
          renderInspector();
        } else {
          renderInspector(unit, side);
        }
      });

      if (canInteract) {
        slot.draggable = true;
        slot.addEventListener('dragstart', (e) => {
          W.audio.playSelect();
          state.selectedHandIndex = idx;
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(idx));
          setTimeout(() => {
            renderHands();
            renderInspector();
          }, 0);
        });
        slot.addEventListener('dragend', () => {
          state.hoverCell = null;
          clearHoverPreview();
        });
      }

      container.appendChild(slot);
    });
  }

  function getActiveSelectedUnit() {
    if (state.selectedHandIndex === null) return null;
    const hand = state.turn === 'player' ? state.playerHand : state.enemyHand;
    return hand[state.selectedHandIndex] || null;
  }

  function renderInspector(customUnit, customOwner, cellInfo) {
    let unit = customUnit || null;
    if (!unit && state.selectedHandIndex !== null) {
      unit = getActiveSelectedUnit();
    }

    if (!unit) {
      dom.unitInspector.innerHTML =
        '<div class="inspector-empty">Selecciona una ficha para desplegarla o pulsa cualquier pieza del tablero para ver su ficha y habilidad.</div>';
      return;
    }

    const total = W.getUnitPower(unit);
    const rarity = W.RARITY_META[unit.rarity];
    const factionNote = customOwner === 'enemy' ? ' (Rival)' : '';
    const eraNote = unit.era ? ` (${unit.era})` : '';
    const abilityBlock =
      unit.ability
        ? `<div class="inspector-ability ${state.abilitiesEnabled ? '' : 'inactive'}">
             <strong>${unit.ability.name}${state.abilitiesEnabled ? '' : ' (activa desde Cap. II)'}:</strong> ${unit.ability.summary}
           </div>`
        : '';
    const shieldNote = cellInfo && cellInfo.shield ? ' | Escudo activo' : '';

    dom.unitInspector.innerHTML = `
      <div class="inspector-head">
        <span class="inspector-name">${unit.name}${eraNote}</span>
        <span class="inspector-role" style="color:${rarity.color}">${unit.role}, ${rarity.label}${factionNote}</span>
      </div>
      <div class="inspector-stats">
        <span>Fuerza base: ${total} pinchos${shieldNote}</span>
      </div>
      ${abilityBlock}
      <div class="inspector-desc">${unit.desc}</div>
    `;
  }

  function renderBoard() {
    dom.board.className = `board grid-${state.size}`;
    dom.board.innerHTML = '';

    const activeSide = state.turn;
    const humanCanPlace = canHumanInteractWith(activeSide);
    const selectedUnit = humanCanPlace ? getActiveSelectedUnit() : null;
    const colLetters = ['A', 'B', 'C', 'D', 'E'];

    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        const cellData = state.board[r][c];
        const terrain = state.terrains[r] ? state.terrains[r][c] : null;
        const cellEl = document.createElement('div');
        cellEl.className = 'cell';
        if (terrain) cellEl.classList.add(`terrain-${terrain}`);
        cellEl.dataset.r = r;
        cellEl.dataset.c = c;

        const coord = document.createElement('span');
        coord.className = 'cell-coord';
        coord.textContent = `${colLetters[c]}${r + 1}`;
        cellEl.appendChild(coord);

        if (!cellData) {
          cellEl.classList.add('empty');
          if (selectedUnit) cellEl.classList.add('can-place');

          if (terrain && W.TERRAIN_META[terrain]) {
            const tm = W.TERRAIN_META[terrain];
            cellEl.title = `${tm.label}: ${tm.desc}`;
            const emblem = document.createElement('div');
            emblem.className = `terrain-emblem terrain-emblem-${terrain}`;
            emblem.innerHTML = `${SVG_ICONS[terrain] || ''}<span>${tm.short}</span>`;
            cellEl.appendChild(emblem);
          }

          cellEl.addEventListener('mouseenter', () => {
            if (!selectedUnit) return;
            state.hoverCell = { r, c };
            applyHoverPreview(r, c, selectedUnit, true);
          });

          cellEl.addEventListener('mouseleave', () => {
            if (state.hoverCell && state.hoverCell.r === r && state.hoverCell.c === c) {
              state.hoverCell = null;
              clearHoverPreview();
            }
          });

          cellEl.addEventListener('click', () => {
            if (!humanCanPlace) return;
            if (state.selectedHandIndex === null) {
              W.audio.playInvalid();
              setRadio('Elige primero una ficha de tu escuadrón antes de pulsar una casilla.');
              return;
            }
            executeMove(activeSide, state.selectedHandIndex, r, c);
          });

          cellEl.addEventListener('dragover', (e) => {
            if (!humanCanPlace || state.selectedHandIndex === null) return;
            e.preventDefault();
            cellEl.classList.add('drag-over');
            if (!state.hoverCell || state.hoverCell.r !== r || state.hoverCell.c !== c) {
              state.hoverCell = { r, c };
              applyHoverPreview(r, c, selectedUnit, false);
            }
          });

          cellEl.addEventListener('dragleave', () => {
            cellEl.classList.remove('drag-over');
          });

          cellEl.addEventListener('drop', (e) => {
            e.preventDefault();
            cellEl.classList.remove('drag-over');
            if (!humanCanPlace) return;
            const rawIdx = e.dataTransfer.getData('text/plain');
            const handIdx = rawIdx !== '' ? parseInt(rawIdx, 10) : state.selectedHandIndex;
            if (Number.isInteger(handIdx)) {
              executeMove(activeSide, handIdx, r, c);
            }
          });
        } else if (cellData.type === 'blocked') {
          cellEl.classList.add('blocked');
          cellEl.innerHTML += `
            <div class="blocked-emblem">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <polygon points="5,32 10,14 30,14 35,32" fill="#334155" stroke="#94a3b8" stroke-width="2"/>
                <rect x="13" y="19" width="14" height="5" rx="1" fill="#0f172a"/>
                <line x1="7" y1="7" x2="33" y2="33" stroke="#b89242" stroke-width="2.5"/>
              </svg>
              <span>BÚNKER</span>
            </div>
          `;
        } else if (cellData.type === 'stone') {
          cellEl.classList.add('occupied');
          if (terrain === 'hq' || terrain === 'hill') {
            const pill = document.createElement('span');
            pill.className = `cell-terrain-pill pill-${terrain}`;
            pill.textContent = terrain === 'hq' ? '×2' : '+1';
            pill.title = W.TERRAIN_META[terrain].desc;
            cellEl.appendChild(pill);
          }

          const isLastPlaced = state.lastPlaced && state.lastPlaced.r === r && state.lastPlaced.c === c;
          const capInfo = state.lastCaptured.find((cap) => cap.r === r && cap.c === c);
          const effEdges = W.getEffectiveEdges(
            state.board,
            state.size,
            r,
            c,
            state.terrains,
            state.abilitiesEnabled,
            null
          );

          const stoneOpts = {
            baseEdges: cellData.unit.edges,
            effectiveEdges: effEdges,
            shielded: Boolean(cellData.shield),
            extraClass: isLastPlaced ? 'just-placed' : '',
          };
          if (capInfo) {
            stoneOpts.flipFromOwner = capInfo.fromOwner;
            stoneOpts.flipAxis = capInfo.dir === 0 || capInfo.dir === 2 ? 'x' : 'y';
          }

          cellEl.appendChild(W.createStoneElement(cellData.unit, cellData.owner, stoneOpts));
          cellEl.addEventListener('click', () => renderInspector(cellData.unit, cellData.owner, cellData));
        }

        dom.board.appendChild(cellEl);
      }
    }
  }

  function clearHoverPreview() {
    dom.board.querySelectorAll('.warstone.ghost').forEach((el) => el.remove());
    dom.board.querySelectorAll('.preview-capture').forEach((el) => el.classList.remove('preview-capture'));
    dom.board.querySelectorAll('.capture-target-tag').forEach((el) => el.remove());
  }

  function applyHoverPreview(r, c, unit, showGhost) {
    clearHoverPreview();
    if (!unit || state.board[r][c]) return;
    const activeSide = state.turn;

    if (showGhost !== false) {
      const hoverEl = dom.board.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
      if (hoverEl) {
        hoverEl.appendChild(W.createStoneElement(unit, activeSide, { ghost: true }));
      }
    }

    const sim = W.resolvePlacement(state.board, state.size, r, c, unit, activeSide, {
      comboRule: state.comboRule,
      abilitiesEnabled: state.abilitiesEnabled,
      terrains: state.terrains,
      simulateOnly: true,
    });
    sim.captured.forEach((cap) => {
      const targetCell = dom.board.querySelector(`.cell[data-r="${cap.r}"][data-c="${cap.c}"]`);
      if (targetCell) {
        targetCell.classList.add('preview-capture');
        const tag = document.createElement('span');
        tag.className = 'capture-target-tag';
        tag.textContent = 'CAPTURA';
        targetCell.appendChild(tag);
      }
    });
  }

  function dismissCommanderCutin() {
    if (cutinTimer) {
      clearTimeout(cutinTimer);
      cutinTimer = null;
    }
    if (dom.commanderCutin) dom.commanderCutin.classList.add('hidden');
    if (cutinResolve) {
      const fn = cutinResolve;
      cutinResolve = null;
      fn();
    }
  }

  function showCommanderCutin(unit, owner) {
    if (!dom.commanderCutin || !unit || !unit.ability) return Promise.resolve();
    dismissCommanderCutin();

    dom.cutinImg.src = W.getUnitImage(unit);
    dom.cutinImg.alt = unit.name;
    dom.cutinFaction.textContent = owner === 'player' ? 'COMANDANTE ALIADO DESPLEGADO' : 'COMANDANTE RIVAL DESPLEGADO';
    dom.cutinName.textContent = unit.name.toUpperCase();
    dom.cutinAbilityName.textContent = unit.ability.name.toUpperCase();
    dom.cutinAbilityDesc.textContent = unit.ability.summary;
    dom.commanderCutin.className = `commander-cutin cutin-${owner}`;

    W.audio.playCommanderEntrance();

    return new Promise((resolve) => {
      cutinResolve = resolve;
      cutinTimer = setTimeout(() => {
        dismissCommanderCutin();
      }, 900);
    });
  }

  function spawnEdgeSparks(fromR, fromC, toR, toC, owner) {
    const c1 = dom.board.querySelector(`.cell[data-r="${fromR}"][data-c="${fromC}"]`);
    const c2 = dom.board.querySelector(`.cell[data-r="${toR}"][data-c="${toC}"]`);
    if (!c1 || !c2) return;

    const bezelRect = dom.bezel.getBoundingClientRect();
    const r1 = c1.getBoundingClientRect();
    const r2 = c2.getBoundingClientRect();
    const mx = (r1.left + r1.width / 2 + r2.left + r2.width / 2) / 2 - bezelRect.left;
    const my = (r1.top + r1.height / 2 + r2.top + r2.height / 2) / 2 - bezelRect.top;

    const burst = document.createElement('div');
    burst.className = `fx-sparks sparks-${owner}`;
    burst.style.left = `${mx}px`;
    burst.style.top = `${my}px`;

    for (let i = 0; i < 10; i++) {
      const spark = document.createElement('span');
      spark.className = 'fx-spark-ray';
      const angle = (Math.PI * 2 * i) / 10 + (Math.random() * 0.45 - 0.22);
      const dist = 22 + Math.random() * 26;
      spark.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      spark.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      spark.style.setProperty('--rot', `${(angle * 180) / Math.PI}deg`);
      burst.appendChild(spark);
    }

    dom.fxLayer.appendChild(burst);
    setTimeout(() => burst.remove(), 520);
  }

  function spawnBlastFx(r, c, kind) {
    const cellEl = dom.board.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    if (!cellEl) return;
    const bezelRect = dom.bezel.getBoundingClientRect();
    const rect = cellEl.getBoundingClientRect();
    const cx = rect.left - bezelRect.left + rect.width / 2;
    const cy = rect.top - bezelRect.top + rect.height / 2;

    const blast = document.createElement('div');
    blast.className = `fx-blast fx-blast-${kind || 'explosion'}`;
    blast.style.left = `${cx}px`;
    blast.style.top = `${cy}px`;

    for (let i = 0; i < 6; i++) {
      const puff = document.createElement('span');
      puff.className = 'fx-smoke-puff';
      const angle = (Math.PI * 2 * i) / 6;
      const dist = 16 + Math.random() * 20;
      puff.style.setProperty('--sx', `${Math.cos(angle) * dist}px`);
      puff.style.setProperty('--sy', `${Math.sin(angle) * dist}px`);
      blast.appendChild(puff);
    }

    dom.fxLayer.appendChild(blast);
    setTimeout(() => blast.remove(), 700);
  }

  function showTurnRelay(nextSide) {
    if (!dom.turnRelayOverlay) return;
    state.waitingRelay = true;
    const label = nextSide === 'player' ? 'TURNO DEL JUGADOR 1' : 'TURNO DEL JUGADOR 2';
    dom.relayTitle.textContent = label;
    dom.relayDesc.textContent = 'Pasa el dispositivo al siguiente jugador y pulsa para descubrir su mano.';
    dom.turnRelayOverlay.classList.remove('hidden');
    renderHands();
  }

  function hideTurnRelay() {
    state.waitingRelay = false;
    if (dom.turnRelayOverlay) dom.turnRelayOverlay.classList.add('hidden');
  }

  async function executeMove(owner, handIndex, r, c, moveOpts) {
    moveOpts = moveOpts || {};
    if (state.gameOver || state.busy) return;
    if (state.board[r][c]) {
      W.audio.playInvalid();
      return;
    }

    const hand = owner === 'player' ? state.playerHand : state.enemyHand;
    if (handIndex < 0 || handIndex >= hand.length) return;

    // Si es 1v1 Online y jugamos nosotros, retransmitimos la jugada al rival
    if (state.mode === 'online1v1' && owner === 'player' && !moveOpts.fromRemote) {
      W.online.send({ type: 'move', handIndex, r, c });
    }

    const token = state.matchToken;
    const unit = hand.splice(handIndex, 1)[0];
    state.selectedHandIndex = null;
    state.hoverCell = null;
    state.busy = true;

    // Presentación cinematográfica especial si es Figura Histórica con habilidades activas
    if (state.abilitiesEnabled && unit.category === 'commander' && unit.ability) {
      await showCommanderCutin(unit, owner);
      if (token !== activeMatchToken) return;
    }

    const res = W.resolvePlacement(state.board, state.size, r, c, unit, owner, {
      comboRule: state.comboRule,
      abilitiesEnabled: state.abilitiesEnabled,
      terrains: state.terrains,
      simulateOnly: false,
    });

    if (res.fogCleared && state.fogRule && !state.fogCleared) {
      state.fogCleared = true;
      updateBattleHeaders();
    }

    state.lastPlaced = { r, c };
    state.lastCaptured = res.captured;

    W.audio.playPlace();

    let hadExplosion = false;
    let hadShieldBlock = false;
    res.events.forEach((ev) => {
      if (ev.type === 'mine_blast' || ev.type === 'artillery' || ev.type === 'airstrike' || ev.type === 'steppe') {
        hadExplosion = true;
      }
      if (ev.type === 'shield_block') hadShieldBlock = true;
    });

    if (hadExplosion) W.audio.playExplosion();
    if (hadShieldBlock) W.audio.playShieldBlock();
    if (res.captured.length > 0) {
      res.captured.forEach((_, idx) => W.audio.playCapture(idx));
    }
    if (res.captured.length > 0 || hadExplosion) {
      triggerBoardShake();
    }

    const colLetters = ['A', 'B', 'C', 'D', 'E'];
    const coordStr = `${colLetters[c]}${r + 1}`;
    const actor =
      state.mode === 'local1v1'
        ? owner === 'player'
          ? 'Jugador 1'
          : 'Jugador 2'
        : owner === 'player'
        ? 'Aliados'
        : state.level
        ? state.level.enemyName
        : 'Rival';

    const radioNotes = [];
    if (res.events.some((e) => e.type === 'mine_blast')) radioNotes.push('Mina detonada (-1).');
    if (res.events.some((e) => e.type === 'mine_disarm')) radioNotes.push('Mina desactivada.');
    if (res.events.some((e) => e.type === 'artillery')) radioNotes.push('Gran Batería reduce rivales en cruz.');
    if (res.events.some((e) => e.type === 'airstrike')) radioNotes.push('Ataque Aeronaval sobre el rival más fuerte.');
    if (res.events.some((e) => e.type === 'steppe')) radioNotes.push('Tormenta de la Estepa debilita diagonales.');
    if (res.events.some((e) => e.type === 'shield_block')) radioNotes.push('Escudo de Fortaleza bloqueó una captura.');
    if (res.fogCleared) radioNotes.push('Sun Tzu disipa la Niebla de Guerra.');

    const extraNote = radioNotes.length ? ' ' + radioNotes.join(' ') : '';
    if (res.captured.length === 0) {
      setRadio(`${actor} despliega ${unit.name} en ${coordStr}.${extraNote}`);
    } else if (res.captured.length === 1) {
      setRadio(`${unit.name} (${actor}) toma ${coordStr} y captura 1 posición.${extraNote}`);
    } else {
      setRadio(`${unit.name} (${actor}) captura ${res.captured.length} posiciones desde ${coordStr}.${extraNote}`);
    }

    const scores = countScores();
    if (scores.empty === 0) {
      state.gameOver = true;
    } else {
      state.turn = owner === 'player' ? 'enemy' : 'player';
    }

    renderAll();

    // Dispara partículas visuales sobre el DOM recién pintado
    res.captured.forEach((cap, idx) => {
      setTimeout(() => {
        if (token !== activeMatchToken) return;
        spawnEdgeSparks(cap.fromR, cap.fromC, cap.r, cap.c, owner);
      }, idx * 70);
    });

    res.events.forEach((ev) => {
      if (ev.type === 'mine_blast') {
        spawnBlastFx(ev.r, ev.c, 'explosion');
        spawnFloatText(ev.r, ev.c, 'MINA -1', 'axis');
      } else if (ev.type === 'mine_disarm') {
        spawnFloatText(ev.r, ev.c, 'DESACTIVADA', owner);
      } else if (ev.type === 'artillery' || ev.type === 'airstrike' || ev.type === 'steppe') {
        (ev.targets || []).forEach((t) => spawnBlastFx(t.r, t.c, 'explosion'));
      } else if (ev.type === 'shield_block') {
        spawnEdgeSparks(ev.fromR, ev.fromC, ev.r, ev.c, owner);
        spawnBlastFx(ev.r, ev.c, 'shield');
        spawnFloatText(ev.r, ev.c, 'ESCUDO', owner === 'player' ? 'enemy' : 'player');
      } else if (ev.type === 'buff') {
        spawnFloatText(ev.r, ev.c, 'REFUERZO +1', owner);
      }
    });

    if (res.captured.length === 1) {
      spawnFloatText(r, c, '+1 CAPTURA', owner);
    } else if (res.captured.length === 2) {
      spawnFloatText(r, c, 'DOBLE CAPTURA', owner);
    } else if (res.captured.length >= 3) {
      spawnFloatText(r, c, `${res.captured.length}x CAPTURA`, owner);
    }

    if (state.gameOver) {
      state.busy = false;
      setTimeout(() => {
        if (token !== activeMatchToken) return;
        finishRoundOrLevel();
      }, 720);
      return;
    }

    setTimeout(() => {
      if (token !== activeMatchToken) return;
      state.lastPlaced = null;
      state.lastCaptured = [];
      state.busy = false;

      if ((state.mode === 'campaign' || state.mode === 'skirmish') && state.turn === 'enemy') {
        triggerAiTurn();
      } else if (state.mode === 'local1v1' && state.localCurtainEnabled) {
        showTurnRelay(state.turn);
      } else {
        renderHands();
        renderBoard();
      }
    }, 560);
  }

  function triggerAiTurn() {
    state.busy = true;
    renderScoresAndTurn();

    const token = state.matchToken;
    const delay = state.difficulty === 'general' ? 620 : 480;
    setTimeout(() => {
      if (token !== activeMatchToken || state.gameOver) {
        if (token === activeMatchToken) state.busy = false;
        return;
      }
      const move = W.ai.chooseMove({
        board: state.board,
        size: state.size,
        enemyHand: state.enemyHand,
        playerHand: state.playerHand,
        difficulty: state.difficulty,
        comboRule: state.comboRule,
        abilitiesEnabled: state.abilitiesEnabled,
        terrains: state.terrains,
      });

      state.busy = false;
      if (move) {
        executeMove('enemy', move.handIndex, move.r, move.c);
      }
    }, delay);
  }

  function triggerBoardShake() {
    dom.bezel.classList.remove('shake');
    void dom.bezel.offsetWidth;
    dom.bezel.classList.add('shake');
  }

  function spawnFloatText(r, c, text, owner) {
    const cellEl = dom.board.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    if (!cellEl) return;
    const bezelRect = dom.bezel.getBoundingClientRect();
    const cellRect = cellEl.getBoundingClientRect();
    const x = cellRect.left - bezelRect.left + cellRect.width / 2;
    const y = cellRect.top - bezelRect.top + cellRect.height / 2;

    const el = document.createElement('div');
    el.className = `fx-float ${owner === 'player' ? 'allied' : 'axis'}`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.textContent = text;
    dom.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  function setRadio(msg) {
    dom.radioMessage.textContent = msg;
  }

  function calculateStars(diff, size) {
    if (size === 3) return diff >= 5 ? 3 : diff >= 3 ? 2 : 1;
    if (size === 4) return diff >= 6 ? 3 : diff >= 4 ? 2 : 1;
    return diff >= 7 ? 3 : diff >= 4 ? 2 : 1;
  }

  function renderStarRow(count) {
    let html = '';
    for (let i = 1; i <= 3; i++) {
      html += `<span class="star-ico ${i <= count ? 'lit' : ''}">${SVG_ICONS.starSm}</span>`;
    }
    return html;
  }

  function finishRoundOrLevel() {
    const scores = countScores();
    const { player, enemy, winner, tiebreakByHq, tiebreakBySpikes } = scores;
    const diff = player - enemy;
    const tieNote = tiebreakByHq
      ? ' Desempate decidido por control del Puesto de Mando.'
      : tiebreakBySpikes
      ? ' Desempate decidido por mayor suma total de pinchos.'
      : '';

    dom.resultReward.classList.add('hidden');
    dom.rewardUnits.innerHTML = '';
    dom.resultStars.classList.add('hidden');
    dom.resultStars.innerHTML = '';
    dom.btnResultNext.classList.add('hidden');
    dom.btnResultNext.onclick = null;
    dom.btnResultSquad.classList.remove('hidden');
    dom.btnResultRematch.classList.remove('hidden');
    dom.btnResultLevels.textContent = state.mode === 'campaign' ? 'Mapa de Niveles' : 'Menú Principal';

    if (state.mode !== 'campaign') {
      dom.resP1Label.textContent =
        state.mode === 'local1v1' ? 'Jugador 1' : state.mode === 'online1v1' ? 'Tu Comando' : 'Comando Aliado';
      dom.resP2Label.textContent =
        state.mode === 'local1v1' ? 'Jugador 2' : state.mode === 'online1v1' ? 'Rival Online' : state.level.enemyName;
      dom.resP1Score.textContent = player;
      dom.resP2Score.textContent = enemy;

      if (winner === 'player') {
        W.audio.playVictory();
        dom.resultEmblem.innerHTML = SVG_ICONS.star;
        dom.resultTitle.textContent = state.mode === 'local1v1' ? 'VICTORIA DE JUGADOR 1' : 'VICTORIA TÁCTICA';
        dom.resultSubtitle.textContent = `Has controlado el sector por ${player} a ${enemy}.${tieNote}`;
      } else if (winner === 'enemy') {
        if (state.mode === 'local1v1') W.audio.playVictory();
        else W.audio.playDefeat();
        dom.resultEmblem.innerHTML = state.mode === 'local1v1' ? SVG_ICONS.star : SVG_ICONS.cross;
        dom.resultTitle.textContent = state.mode === 'local1v1' ? 'VICTORIA DE JUGADOR 2' : 'SECTOR PERDIDO';
        dom.resultSubtitle.textContent =
          state.mode === 'local1v1'
            ? `Jugador 2 se impone por ${enemy} a ${player}.${tieNote}`
            : `El rival controla el tablero por ${enemy} a ${player}.${tieNote}`;
      } else {
        W.audio.playDraw();
        dom.resultEmblem.innerHTML = SVG_ICONS.draw;
        dom.resultTitle.textContent = 'EMPATE ABSOLUTO';
        dom.resultSubtitle.textContent = 'Igualdad exacta en puntos, Puestos de Mando y pinchos.';
      }

      if (state.mode === 'skirmish') {
        dom.btnResultSquad.textContent = 'Cambiar Escuadrón';
        dom.btnResultRematch.textContent = 'Revancha';
      } else if (state.mode === 'local1v1') {
        dom.btnResultSquad.textContent = 'Configurar Duelo';
        dom.btnResultRematch.textContent = 'Revancha Rápida';
      } else if (state.mode === 'online1v1') {
        dom.btnResultSquad.classList.add('hidden');
        dom.btnResultRematch.textContent = 'Pedir Revancha Online';
      }

      openModal('modal-result');
      return;
    }

    // Modo Campaña
    const lvl = state.level;
    dom.resP1Label.textContent = 'Comando Aliado';
    dom.resP2Label.textContent = lvl.enemyName;
    dom.resP1Score.textContent = player;
    dom.resP2Score.textContent = enemy;
    dom.btnResultSquad.textContent = 'Cambiar Escuadrón';
    dom.btnResultRematch.textContent = 'Reintentar Nivel';

    if (lvl.rounds > 1) {
      if (winner === 'player') {
        state.bossPlayerWins++;
        state.totalDiff += Math.max(1, diff);
      } else if (winner === 'enemy') {
        state.bossEnemyWins++;
      }

      if (state.bossPlayerWins < 2 && state.bossEnemyWins < 2) {
        if (winner === 'player') {
          W.audio.playVictory();
          dom.resultEmblem.innerHTML = SVG_ICONS.star;
          dom.resultTitle.textContent = `RONDA ${state.roundNum} GANADA`;
          dom.resultSubtitle.textContent = `Serie de Jefe: ${state.bossPlayerWins} a ${state.bossEnemyWins} contra ${lvl.enemyName}.${tieNote}`;
        } else if (winner === 'enemy') {
          W.audio.playDefeat();
          dom.resultEmblem.innerHTML = SVG_ICONS.cross;
          dom.resultTitle.textContent = `RONDA ${state.roundNum} PERDIDA`;
          dom.resultSubtitle.textContent = `Serie de Jefe: ${state.bossPlayerWins} a ${state.bossEnemyWins} contra ${lvl.enemyName}.${tieNote}`;
        } else {
          W.audio.playDraw();
          dom.resultEmblem.innerHTML = SVG_ICONS.draw;
          dom.resultTitle.textContent = `EMPATE EN RONDA ${state.roundNum}`;
          dom.resultSubtitle.textContent = `Marcador igualado (${state.bossPlayerWins}-${state.bossEnemyWins}). Se juega ronda de desempate.`;
        }

        dom.btnResultNext.textContent = 'Siguiente Ronda';
        dom.btnResultNext.classList.remove('hidden');
        dom.btnResultNext.onclick = () => {
          state.roundNum++;
          startLevel(lvl.num, true);
        };
        openModal('modal-result');
        return;
      }
    }

    const wonLevel = lvl.rounds > 1 ? state.bossPlayerWins >= 2 : winner === 'player';
    const drewLevel = lvl.rounds === 1 && winner === 'draw';

    if (wonLevel) {
      W.audio.playVictory();
      const earnedStars = calculateStars(lvl.rounds > 1 ? Math.max(diff, state.totalDiff) : Math.max(1, diff), state.size);
      const prevStars = Number(saveData.stars[String(lvl.num)]) || 0;
      saveData.stars[String(lvl.num)] = Math.max(prevStars, earnedStars);

      if (lvl.num >= saveData.highestUnlocked && lvl.num < W.LEVELS.length) {
        saveData.highestUnlocked = lvl.num + 1;
      }

      let newlyUnlockedUnit = null;
      if (lvl.reward && !saveData.unlocked.includes(lvl.reward)) {
        saveData.unlocked.push(lvl.reward);
        newlyUnlockedUnit = W.getUnitById(lvl.reward);
      }

      persistSave();
      updateProgressUI();

      dom.resultEmblem.innerHTML = SVG_ICONS.star;
      dom.resultStars.innerHTML = renderStarRow(earnedStars);
      dom.resultStars.classList.remove('hidden');
      dom.resultTitle.textContent =
        lvl.num === W.LEVELS.length
          ? 'CAMPAÑA COMPLETADA'
          : lvl.isBoss
          ? `JEFE DERROTADO (NIVEL ${lvl.num})`
          : `NIVEL ${lvl.num} SUPERADO`;
      dom.resultSubtitle.textContent =
        lvl.num === W.LEVELS.length
          ? 'Has completado los 60 niveles y desbloqueado todas las cartas históricas.'
          : newlyUnlockedUnit
          ? `Has desbloqueado a ${newlyUnlockedUnit.name}. Ya puedes elegirla en tu mano.${tieNote}`
          : `${lvl.title} superado. Nivel ${lvl.num + 1} desbloqueado.${tieNote}`;

      if (newlyUnlockedUnit) {
        dom.resultReward.classList.remove('hidden');
        const wrap = document.createElement('div');
        wrap.style.width = '112px';
        wrap.style.textAlign = 'center';
        wrap.appendChild(W.createStoneElement(newlyUnlockedUnit, 'player', { compact: true }));
        const lbl = document.createElement('div');
        lbl.className = 'hand-label';
        lbl.textContent = newlyUnlockedUnit.name;
        wrap.appendChild(lbl);
        dom.rewardUnits.appendChild(wrap);
      }

      if (lvl.num < W.LEVELS.length) {
        dom.btnResultNext.textContent = `Siguiente Nivel (${lvl.num + 1})`;
        dom.btnResultNext.classList.remove('hidden');
        dom.btnResultNext.onclick = () => openSquadModal(lvl.num + 1);
      }
    } else if (drewLevel) {
      W.audio.playDraw();
      dom.resultEmblem.innerHTML = SVG_ICONS.draw;
      dom.resultTitle.textContent = 'EMPATE';
      dom.resultSubtitle.textContent = 'Necesitas controlar más casillas que el rival para superar el nivel.';
    } else {
      W.audio.playDefeat();
      dom.resultEmblem.innerHTML = SVG_ICONS.cross;
      dom.resultTitle.textContent = lvl.isBoss ? 'DERROTA ANTE EL JEFE' : 'SECTOR PERDIDO';
      dom.resultSubtitle.textContent = `${lvl.enemyName} controla el tablero.${tieNote} Reajusta el orden de tus jugadas y vuelve a intentarlo.`;
    }

    openModal('modal-result');
  }

  function openLevelsModal() {
    const stats = getProgressStats();
    activeChapterTab = W.getLevel(stats.nextLevel).chapter;
    renderLevelsModal();
    openModal('modal-levels');
  }

  function renderLevelsModal() {
    const stats = getProgressStats();
    dom.levelsRankBadge.textContent = stats.rank.toUpperCase();
    dom.levelsClearedText.textContent = `${stats.clearedLevels} / ${W.LEVELS.length} niveles`;
    dom.levelsStarsText.textContent = `${stats.totalStars} / ${W.LEVELS.length * 3} estrellas`;
    dom.levelsCardsText.textContent = `${stats.unlockedCount} / ${W.UNITS.length} cartas`;
    dom.btnContinueLevel.textContent =
      stats.clearedLevels >= W.LEVELS.length ? 'Rejugar Nivel 60' : `Jugar Nivel ${stats.nextLevel}`;
    dom.btnContinueLevel.onclick = () => openSquadModal(stats.nextLevel);

    dom.chapterTabs.innerHTML = '';
    W.CHAPTERS.forEach((chap) => {
      const chapLevels = W.LEVELS.filter((l) => l.chapter === chap.id);
      const clearedInChap = chapLevels.filter((l) => saveData.stars[String(l.num)]).length;
      const unlockedChap = chapLevels[0].num <= saveData.highestUnlocked;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chap-tab ${activeChapterTab === chap.id ? 'active' : ''} ${!unlockedChap ? 'locked' : ''}`;
      btn.innerHTML = `<span>${chap.code}</span><small>${clearedInChap}/10</small>`;
      btn.addEventListener('click', () => {
        W.audio.playSelect();
        activeChapterTab = chap.id;
        renderLevelsModal();
      });
      dom.chapterTabs.appendChild(btn);
    });

    const activeChap = W.getChapter(activeChapterTab);
    dom.chapterBanner.innerHTML = `
      <div>
        <h3>${activeChap.title} <span class="chapter-era">(${activeChap.era})</span></h3>
        <p>${activeChap.desc}${activeChap.id >= 2 ? ' Habilidades de Comandantes y terreno táctico activos.' : ''}</p>
      </div>
    `;

    dom.levelsGrid.innerHTML = '';
    W.LEVELS.filter((l) => l.chapter === activeChapterTab).forEach((lvl) => {
      const stars = Number(saveData.stars[String(lvl.num)]) || 0;
      const isCleared = stars > 0;
      const isUnlocked = lvl.num <= saveData.highestUnlocked;
      const isCurrent = lvl.num === stats.nextLevel && !isCleared;
      const preset = W.BOARD_PRESETS[lvl.board];
      const rewardUnit = lvl.reward ? W.getUnitById(lvl.reward) : null;

      const card = document.createElement('div');
      card.className = `level-card ${isCleared ? 'cleared' : ''} ${isCurrent ? 'current' : ''} ${!isUnlocked ? 'locked' : ''} ${lvl.isBoss ? 'boss-card' : ''}`;

      const badges = [`<span class="lvl-pill">${preset.size}×${preset.size}</span>`];
      if (W.hasAbilitiesForLevel(lvl)) badges.push('<span class="lvl-pill ability">TÁCTICO</span>');
      if (lvl.isBoss) badges.push('<span class="lvl-pill boss">JEFE 3R</span>');
      if (lvl.combo) badges.push('<span class="lvl-pill combo">CADENA</span>');
      if (lvl.fog) badges.push('<span class="lvl-pill fog">NIEBLA</span>');

      const rewardLine = rewardUnit
        ? saveData.unlocked.includes(rewardUnit.id)
          ? `Botín obtenido: ${rewardUnit.name}`
          : isUnlocked
          ? `Desbloquea: ${rewardUnit.name}`
          : 'Desbloquea: ???'
        : 'Prueba táctica';

      card.innerHTML = `
        <div class="lvl-top">
          <span class="lvl-num">NIVEL ${String(lvl.num).padStart(2, '0')}</span>
          <span class="lvl-stars">${isCleared ? renderStarRow(stars) : isUnlocked ? 'DISPONIBLE' : 'BLOQUEADO'}</span>
        </div>
        <h4>${lvl.title}</h4>
        <div class="lvl-enemy">Rival: ${lvl.enemyName}</div>
        <div class="lvl-badges">${badges.join('')}</div>
        <div class="lvl-reward">${rewardLine}</div>
        <button class="${isCurrent ? 'accent-btn' : isUnlocked ? 'primary-btn' : 'secondary-btn'} lvl-play-btn" ${!isUnlocked ? 'disabled' : ''}>
          ${isCleared ? 'Rejugar' : isUnlocked ? 'Desplegar' : `Supera Nivel ${lvl.num - 1}`}
        </button>
      `;

      const playBtn = card.querySelector('.lvl-play-btn');
      if (isUnlocked) {
        playBtn.addEventListener('click', () => {
          W.audio.playSelect();
          openSquadModal(lvl.num);
        });
      }

      dom.levelsGrid.appendChild(card);
    });
  }

  function setSquadFeedback(msg, tone) {
    if (!dom.squadFeedback) return;
    dom.squadFeedback.className = 'squad-feedback' + (tone ? ` is-${tone}` : '');
    dom.squadFeedback.textContent =
      msg || 'Pulsa cualquier carta para añadirla o cambiarla al instante, o arrástrala a un hueco.';
  }

  function swapIntoSquadSlot(unitId, slotIndex) {
    const preset = W.BOARD_PRESETS[squadState.boardKey] || W.BOARD_PRESETS.open3;
    const maxCmds = squadState.maxCmds;
    const unit = W.getUnitById(unitId);
    const isCmd = unit.category === 'commander';
    const sel = squadState.selectedIds;

    const existingIdx = sel.indexOf(unitId);
    if (existingIdx !== -1) {
      if (slotIndex < sel.length && existingIdx !== slotIndex) {
        [sel[existingIdx], sel[slotIndex]] = [sel[slotIndex], sel[existingIdx]];
        squadState.justSwappedId = unitId;
        squadState.targetSlotIndex = null;
        W.audio.playSelect();
        setSquadFeedback(`${unit.name} movido a la posición #${slotIndex + 1}.`, 'swap');
        renderSquadModal();
      }
      return;
    }

    const cmdIndices = sel.reduce((acc, id, i) => {
      if (W.getUnitById(id).category === 'commander') acc.push(i);
      return acc;
    }, []);

    if (slotIndex < sel.length) {
      const displaced = W.getUnitById(sel[slotIndex]);
      const displacedIsCmd = displaced.category === 'commander';
      if (isCmd && !displacedIsCmd && cmdIndices.length >= maxCmds) {
        const cmdIdx = cmdIndices[cmdIndices.length - 1];
        const prevCmd = W.getUnitById(sel[cmdIdx]);
        sel[cmdIdx] = unitId;
        squadState.justSwappedId = unitId;
        squadState.targetSlotIndex = null;
        W.audio.playSelect();
        setSquadFeedback(`${unit.name} sustituye a ${prevCmd.name}.`, 'swap');
        renderSquadModal();
        return;
      }
      sel[slotIndex] = unitId;
      squadState.justSwappedId = unitId;
      squadState.targetSlotIndex = null;
      W.audio.playSelect();
      setSquadFeedback(`${unit.name} sustituye a ${displaced.name}.`, 'swap');
      renderSquadModal();
      return;
    }

    if (sel.length < preset.handSize) {
      if (isCmd && cmdIndices.length >= maxCmds) {
        const cmdIdx = cmdIndices[cmdIndices.length - 1];
        const prevCmd = W.getUnitById(sel[cmdIdx]);
        sel[cmdIdx] = unitId;
        squadState.justSwappedId = unitId;
        squadState.targetSlotIndex = null;
        W.audio.playSelect();
        setSquadFeedback(`${unit.name} sustituye a ${prevCmd.name}.`, 'swap');
        renderSquadModal();
        return;
      }
      sel.push(unitId);
      squadState.justSwappedId = unitId;
      squadState.targetSlotIndex = null;
      W.audio.playSelect();
      setSquadFeedback(`${unit.name} añadido a tu mano.`, 'swap');
      renderSquadModal();
    }
  }

  function handlePoolCardClick(unit) {
    const preset = W.BOARD_PRESETS[squadState.boardKey] || W.BOARD_PRESETS.open3;
    const handSize = preset.handSize;
    const maxCmds = squadState.maxCmds;
    const sel = squadState.selectedIds;
    const selIdx = sel.indexOf(unit.id);

    if (selIdx !== -1) {
      W.audio.playSelect();
      squadState.selectedIds = sel.filter((id) => id !== unit.id);
      if (squadState.targetSlotIndex === selIdx) squadState.targetSlotIndex = null;
      else if (squadState.targetSlotIndex !== null && squadState.targetSlotIndex > selIdx) {
        squadState.targetSlotIndex--;
      }
      squadState.justSwappedId = null;
      setSquadFeedback(`${unit.name} retirado de tu mano.`);
      renderSquadModal();
      return;
    }

    if (squadState.targetSlotIndex !== null) {
      swapIntoSquadSlot(unit.id, squadState.targetSlotIndex);
      return;
    }

    const isCmd = unit.category === 'commander';
    const cmdIndices = sel.reduce((acc, id, i) => {
      if (W.getUnitById(id).category === 'commander') acc.push(i);
      return acc;
    }, []);

    if (isCmd && cmdIndices.length >= maxCmds) {
      const replaceIdx = cmdIndices[cmdIndices.length - 1];
      const prevCmd = W.getUnitById(sel[replaceIdx]);
      sel[replaceIdx] = unit.id;
      squadState.justSwappedId = unit.id;
      W.audio.playSelect();
      setSquadFeedback(`${unit.name} entra por ${prevCmd.name}.`, 'swap');
      renderSquadModal();
      return;
    }

    if (sel.length < handSize) {
      sel.push(unit.id);
      squadState.justSwappedId = unit.id;
      W.audio.playSelect();
      setSquadFeedback(`${unit.name} añadido a tu mano.`, 'swap');
      renderSquadModal();
      return;
    }

    let replaceIdx = -1;
    let lowestPow = Infinity;
    sel.forEach((id, i) => {
      const u = W.getUnitById(id);
      if (u.category === 'commander') return;
      const p = W.getUnitPower(u);
      if (p <= lowestPow) {
        lowestPow = p;
        replaceIdx = i;
      }
    });
    if (replaceIdx === -1) replaceIdx = sel.length - 1;
    const displaced = W.getUnitById(sel[replaceIdx]);
    sel[replaceIdx] = unit.id;
    squadState.justSwappedId = unit.id;
    W.audio.playSelect();
    setSquadFeedback(`${unit.name} sustituye a ${displaced.name}.`, 'swap');
    renderSquadModal();
  }

  function openCustomSquadModal(opts) {
    const preset = W.BOARD_PRESETS[opts.boardKey] || W.BOARD_PRESETS.open3;
    const maxCmds = opts.maxCmds || getMaxCmdsForPreset(preset);
    const poolIds = opts.poolIds || allUnitIds();

    squadState.context = opts.context;
    squadState.levelNum = opts.levelNum || 1;
    squadState.boardKey = opts.boardKey;
    squadState.maxCmds = maxCmds;
    squadState.poolIds = poolIds;
    squadState.pendingConfig = opts.pendingConfig || null;
    squadState.p1HandIds = opts.p1HandIds || null;
    squadState.selectedIds = opts.initialIds || buildRandomHand(preset, maxCmds);
    squadState.filter = 'all';
    squadState.sort = 'power';
    squadState.targetSlotIndex = null;
    squadState.justSwappedId = null;

    document.querySelectorAll('#squad-filters .filter-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.filter === 'all');
    });
    document.querySelectorAll('#squad-sort-group .sort-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.sort === 'power');
    });

    setSquadFeedback('');
    renderSquadModal();
    openModal('modal-squad');
  }

  function openSquadModal(levelNum) {
    const lvl = W.getLevel(levelNum);
    const preset = W.BOARD_PRESETS[lvl.board] || W.BOARD_PRESETS.open3;
    const maxCmds = W.getMaxCommandersForLevel(lvl.num);

    const savedHand = squadState.lastHandsByLevel[lvl.num];
    let initial = null;
    if (Array.isArray(savedHand) && savedHand.length === preset.handSize) {
      const allValid = savedHand.every((id) => saveData.unlocked.includes(id));
      const cmdCount = savedHand.filter((id) => W.getUnitById(id).category === 'commander').length;
      if (allValid && cmdCount <= maxCmds) initial = [...savedHand];
    }

    openCustomSquadModal({
      context: 'campaign',
      levelNum: lvl.num,
      boardKey: lvl.board,
      maxCmds,
      poolIds: [...saveData.unlocked],
      initialIds: initial || W.buildRecommendedHand(lvl.num, saveData.unlocked),
    });
  }

  function renderSquadModal() {
    const preset = W.BOARD_PRESETS[squadState.boardKey] || W.BOARD_PRESETS.open3;
    const handSize = preset.handSize;
    const maxCmds = squadState.maxCmds;
    const selected = squadState.selectedIds;
    const cmdCount = selected.filter((id) => W.getUnitById(id).category === 'commander').length;
    const totalPower = selected.reduce((sum, id) => sum + W.getUnitPower(W.getUnitById(id)), 0);
    const isHandFull = selected.length >= handSize;
    const isCmdCap = cmdCount >= maxCmds;
    const ctx = squadState.context;

    let terrainTiles = [];
    if (ctx === 'campaign') {
      const lvl = W.getLevel(squadState.levelNum);
      const diffLabel = { recruit: 'Recluta', veteran: 'Veterano', general: 'General' }[lvl.difficulty] || 'IA';
      terrainTiles = W.getTerrainForLevel(lvl);

      dom.squadTitle.textContent = `NIVEL ${String(lvl.num).padStart(2, '0')}: ${lvl.title.toUpperCase()}`;
      dom.squadSubtitle.textContent =
        `Máximo ${maxCmds} ${maxCmds === 1 ? 'Figura Histórica' : 'Figuras Históricas'}${
          lvl.num <= 15 ? ' (2 a partir del nivel 16)' : ''
        }. Pulsa cualquier carta para añadirla o intercambiarla en un clic.`;

      const enemyPow = lvl.enemyHand.reduce((s, id) => s + W.getUnitPower(W.getUnitById(id)), 0);
      dom.squadEnemySummary.textContent = lvl.fog
        ? `${lvl.enemyName} (IA ${diffLabel}): mano oculta por Niebla.`
        : `${lvl.enemyName} (IA ${diffLabel}): fuerza ${enemyPow} pinchos.`;

      const btags = [];
      if (W.hasAbilitiesForLevel(lvl)) btags.push('<span class="mod-tag mod-ability">HABILIDADES</span>');
      if (lvl.isBoss) btags.push('<span class="mod-tag mod-boss">JEFE 3R</span>');
      if (lvl.combo) btags.push('<span class="mod-tag mod-combo">CADENA</span>');
      if (lvl.fog) btags.push('<span class="mod-tag mod-fog">NIEBLA</span>');
      if (lvl.reward) {
        btags.push(`<span class="mod-tag mod-reward">Botín: ${W.getUnitById(lvl.reward).name}</span>`);
      }
      dom.squadBriefTags.innerHTML = btags.join('');
    } else {
      const cfg = squadState.pendingConfig || {};
      terrainTiles = cfg.terrain ? preset.tacticalTiles : [];
      if (ctx === 'skirmish') {
        dom.squadTitle.textContent = 'ESCUADRÓN DE ESCARAMUZA';
        dom.squadSubtitle.textContent = `Las 60 cartas disponibles (máx. ${maxCmds} ${maxCmds === 1 ? 'Figura Histórica' : 'Figuras Históricas'}).`;
        dom.squadEnemySummary.textContent = `Modo ${cfg.deckMode === 'mirror' ? 'Espejo' : 'Libre'} contra IA.`;
      } else if (ctx === 'local_p1') {
        dom.squadTitle.textContent = 'DUELO 1V1: ESCUADRÓN JUGADOR 1';
        dom.squadSubtitle.textContent = `Jugador 1 arma su mano en secreto (máx. ${maxCmds} ${maxCmds === 1 ? 'Figura Histórica' : 'Figuras Históricas'}).`;
        dom.squadEnemySummary.textContent = 'Después elegirá Jugador 2.';
      } else if (ctx === 'local_p2') {
        dom.squadTitle.textContent = 'DUELO 1V1: ESCUADRÓN JUGADOR 2';
        dom.squadSubtitle.textContent = `Jugador 2 arma su mano (máx. ${maxCmds} ${maxCmds === 1 ? 'Figura Histórica' : 'Figuras Históricas'}).`;
        dom.squadEnemySummary.textContent = 'Jugador 1 ya está listo.';
      } else if (ctx === 'online') {
        dom.squadTitle.textContent = `SALA ${W.online.roomCode}: TU ESCUADRÓN`;
        dom.squadSubtitle.textContent = `Elige tu mano en secreto y pulsa Listo (máx. ${maxCmds} ${maxCmds === 1 ? 'Figura Histórica' : 'Figuras Históricas'}).`;
        dom.squadEnemySummary.textContent = onlineLobby.opponentReady ? 'Tu rival ya está listo.' : 'Esperando al rival.';
      }

      const btags = [];
      if (cfg.abilities) btags.push('<span class="mod-tag mod-ability">HABILIDADES</span>');
      if (cfg.terrain) btags.push('<span class="mod-tag mod-terrain">TERRENO</span>');
      if (cfg.combo) btags.push('<span class="mod-tag mod-combo">CADENA</span>');
      if (cfg.fog) btags.push('<span class="mod-tag mod-fog">NIEBLA</span>');
      dom.squadBriefTags.innerHTML = btags.join('');
    }

    dom.squadCountPill.innerHTML = `Mano: <strong>${selected.length} / ${handSize}</strong>`;
    dom.squadCountPill.classList.toggle('ready', selected.length === handSize);
    dom.squadCmdPill.innerHTML = `Figuras Históricas: <strong>${cmdCount} / ${maxCmds}</strong>`;
    dom.squadCmdPill.classList.toggle('at-cap', isCmdCap);
    dom.squadPowerPill.innerHTML = `Fuerza: <strong>${totalPower}</strong>`;
    dom.squadLevelPill.textContent = preset.name;
    renderMiniBoardInto(dom.squadMiniBoard, preset, terrainTiles);

    const poolUnitsAll = squadState.poolIds.map((id) => W.getUnitById(id)).filter(Boolean);
    const catCounts = {
      all: poolUnitsAll.length,
      commander: poolUnitsAll.filter((u) => u.category === 'commander').length,
      machine: poolUnitsAll.filter((u) => u.category === 'machine').length,
      regiment: poolUnitsAll.filter((u) => u.category === 'regiment').length,
    };
    const catLabels = {
      all: 'Todas',
      commander: 'Figuras Históricas',
      machine: 'Máquinas',
      regiment: 'Unidades',
    };
    document.querySelectorAll('#squad-filters .filter-btn').forEach((btn) => {
      const f = btn.dataset.filter;
      btn.textContent = `${catLabels[f]} (${catCounts[f]})`;
    });

    const slotOwner = ctx === 'local_p2' ? 'enemy' : 'player';
    dom.squadSelectedStrip.innerHTML = '';
    for (let i = 0; i < handSize; i++) {
      const uid = selected[i];
      const slot = document.createElement('div');
      const isTargeted = squadState.targetSlotIndex === i;

      if (uid) {
        const unit = W.getUnitById(uid);
        slot.className = `squad-slot${unit.category === 'commander' ? ' is-cmd' : ''}${isTargeted ? ' swap-target' : ''}${
          squadState.justSwappedId === uid ? ' slot-pop' : ''
        }`;
        slot.title = `Pulsa para sustituir a ${unit.name}`;

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'squad-slot-remove';
        removeBtn.setAttribute('aria-label', `Quitar a ${unit.name}`);
        removeBtn.innerHTML =
          '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.9"/></svg>';
        removeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          W.audio.playSelect();
          squadState.selectedIds = squadState.selectedIds.filter((id) => id !== uid);
          squadState.targetSlotIndex = null;
          squadState.justSwappedId = null;
          setSquadFeedback(`${unit.name} retirado de tu mano.`);
          renderSquadModal();
        });
        slot.appendChild(removeBtn);

        slot.appendChild(W.createStoneElement(unit, slotOwner, { compact: true }));
        const nameEl = document.createElement('div');
        nameEl.className = 'squad-slot-name';
        nameEl.textContent = unit.name;
        slot.appendChild(nameEl);

        slot.addEventListener('click', () => {
          W.audio.playSelect();
          if (squadState.targetSlotIndex === i) {
            squadState.targetSlotIndex = null;
            setSquadFeedback('');
          } else {
            squadState.targetSlotIndex = i;
            setSquadFeedback(`Sustituyendo a ${unit.name}: pulsa cualquier carta abajo para ponerla en este hueco.`, 'target');
          }
          squadState.justSwappedId = null;
          renderSquadModal();
        });
      } else {
        slot.className = `squad-slot empty-slot${isTargeted ? ' swap-target' : ''}`;
        slot.textContent = `+ HUECO ${i + 1}`;
        slot.addEventListener('click', () => {
          W.audio.playSelect();
          squadState.targetSlotIndex = isTargeted ? null : i;
          squadState.justSwappedId = null;
          setSquadFeedback(isTargeted ? '' : `Elige una carta abajo para llenar el hueco ${i + 1}.`, isTargeted ? '' : 'target');
          renderSquadModal();
        });
      }

      slot.addEventListener('dragover', (e) => {
        e.preventDefault();
        slot.classList.add('drag-over-slot');
      });
      slot.addEventListener('dragleave', () => {
        slot.classList.remove('drag-over-slot');
      });
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('drag-over-slot');
        const draggedId = e.dataTransfer.getData('text/plain');
        if (draggedId && squadState.poolIds.includes(draggedId)) {
          swapIntoSquadSlot(draggedId, i);
        }
      });

      dom.squadSelectedStrip.appendChild(slot);
    }

    const edgeSortMap = { top: 0, right: 1, bottom: 2, left: 3 };
    const visibleUnits = poolUnitsAll
      .filter((u) => squadState.filter === 'all' || u.category === squadState.filter)
      .sort((a, b) => {
        if (squadState.sort in edgeSortMap) {
          const ei = edgeSortMap[squadState.sort];
          const de = b.edges[ei] - a.edges[ei];
          if (de !== 0) return de;
        }
        const dp = W.getUnitPower(b) - W.getUnitPower(a);
        return dp !== 0 ? dp : a.name.localeCompare(b.name, 'es');
      });

    dom.squadPoolGrid.innerHTML = '';
    visibleUnits.forEach((unit) => {
      const selIdx = selected.indexOf(unit.id);
      const isSelected = selIdx !== -1;
      const isCmd = unit.category === 'commander';

      const card = document.createElement('div');
      card.className = 'arsenal-item unlocked-card';
      card.draggable = true;
      if (isSelected) card.classList.add('in-squad');
      if (isCmd) card.classList.add('is-cmd-card');

      if (isCmd) {
        const tag = document.createElement('span');
        tag.className = 'squad-badge-cmd';
        tag.textContent = 'FIGURA HISTÓRICA';
        card.appendChild(tag);
      }

      if (isSelected) {
        const badge = document.createElement('span');
        badge.className = 'squad-badge-sel';
        badge.textContent = `#${selIdx + 1}`;
        card.appendChild(badge);
      }

      card.appendChild(W.createStoneElement(unit, slotOwner, { compact: true }));

      const meta = document.createElement('div');
      meta.className = 'arsenal-meta';
      const abLine = unit.ability ? `<div class="arsenal-ability-mini">${unit.ability.name}</div>` : '';
      meta.innerHTML = `
        <div class="arsenal-unit-name">${unit.name}</div>
        <div class="arsenal-unit-sub">${unit.role}</div>
        ${abLine}
      `;
      card.appendChild(meta);

      const hint = document.createElement('span');
      hint.className = 'squad-action-hint';
      if (isSelected) hint.textContent = 'EN MANO';
      else if (squadState.targetSlotIndex !== null) hint.textContent = 'COLOCAR AQUÍ';
      else if (isCmd && isCmdCap) hint.textContent = 'CAMBIAR FIGURA';
      else if (isHandFull) hint.textContent = 'SUSTITUIR';
      else hint.textContent = '+ AÑADIR';
      card.appendChild(hint);

      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', unit.id);
      });
      card.addEventListener('click', () => handlePoolCardClick(unit));

      dom.squadPoolGrid.appendChild(card);
    });

    squadState.justSwappedId = null;

    const canDeploy = selected.length === handSize && cmdCount <= maxCmds;
    dom.btnSquadDeploy.disabled = !canDeploy;
    if (!canDeploy) {
      dom.btnSquadDeploy.textContent = `Elige ${handSize - selected.length} ${handSize - selected.length === 1 ? 'carta más' : 'cartas más'}`;
    } else if (ctx === 'campaign') {
      dom.btnSquadDeploy.textContent = `Desplegar en Nivel ${squadState.levelNum}`;
    } else if (ctx === 'skirmish') {
      dom.btnSquadDeploy.textContent = 'Iniciar Escaramuza';
    } else if (ctx === 'local_p1') {
      dom.btnSquadDeploy.textContent = 'Confirmar Jugador 1';
    } else if (ctx === 'local_p2') {
      dom.btnSquadDeploy.textContent = 'Iniciar Duelo 1v1';
    } else if (ctx === 'online') {
      dom.btnSquadDeploy.textContent = 'Confirmar y Marcar Listo';
    }
  }

  // ---- Modales de Escaramuza y Duelo 1v1 ----

  function renderSkirmishPreview() {
    const preset = W.BOARD_PRESETS[skirmishConfig.boardKey] || W.BOARD_PRESETS.bunker3;
    const tiles = skirmishConfig.terrain ? preset.tacticalTiles : [];
    renderMiniBoardInto(dom.skirmishMiniBoard, preset, tiles);
    dom.skirmishBoardInfo.textContent = `${preset.name}: ${preset.handSize} fichas, máx. ${getMaxCmdsForPreset(preset)} ${
      getMaxCmdsForPreset(preset) === 1 ? 'Figura Histórica' : 'Figuras Históricas'
    }.`;
    dom.btnSkirmishStart.textContent =
      skirmishConfig.deckMode === 'free' ? 'Elegir Escuadrón' : 'Iniciar Escaramuza';
  }

  function renderLocalPreview() {
    const preset = W.BOARD_PRESETS[localConfig.boardKey] || W.BOARD_PRESETS.bunker3;
    const tiles = localConfig.terrain ? preset.tacticalTiles : [];
    renderMiniBoardInto(dom.localMiniBoard, preset, tiles);
    dom.localBoardInfo.textContent = `${preset.name}: ${preset.handSize} fichas por jugador, máx. ${getMaxCmdsForPreset(preset)} ${
      getMaxCmdsForPreset(preset) === 1 ? 'Figura Histórica' : 'Figuras Históricas'
    }.`;
    dom.btnLocalStart.textContent =
      localConfig.deckMode === 'free' ? 'Elegir Escuadrón (Jugador 1)' : 'Iniciar Duelo Local';
  }

  function setOnlineStatus(msg, tone) {
    if (!dom.onlineStatusBar) return;
    dom.onlineStatusBar.className = 'online-status-bar' + (tone ? ` is-${tone}` : '');
    dom.onlineStatusBar.textContent = msg;
  }

  function updateOnlineReadyBox() {
    if (!W.online.isActive()) {
      dom.onlineReadyBox.classList.add('hidden');
      return;
    }
    dom.onlineReadyBox.classList.remove('hidden');
    const preset = W.BOARD_PRESETS[onlineLobby.boardKey] || W.BOARD_PRESETS.bunker3;
    const myTxt = onlineLobby.myReady ? 'Tú: LISTO' : 'Tú: eligiendo';
    const oppTxt = onlineLobby.opponentReady ? 'Rival: LISTO' : 'Rival: eligiendo';
    dom.onlineReadySummary.textContent = `${preset.name} | ${myTxt} / ${oppTxt}`;
    dom.btnOnlinePick.disabled = onlineLobby.myReady;
    dom.btnOnlinePick.textContent = onlineLobby.myReady
      ? 'Esperando a que tu rival marque Listo...'
      : onlineLobby.deckMode === 'free'
      ? 'Elegir Escuadrón y Marcar Listo'
      : 'Marcar Listo (Mazo Automático)';
  }

  function syncOnlineConfigToPeer() {
    if (W.online.isActive() && W.online.role === 'host') {
      W.online.send({
        type: 'config',
        config: {
          boardKey: onlineLobby.boardKey,
          deckMode: onlineLobby.deckMode,
          terrain: onlineLobby.terrain,
          abilities: onlineLobby.abilities,
          combo: onlineLobby.combo,
          fog: onlineLobby.fog,
        },
      });
    }
  }

  function tryLaunchOnlineMatchAsHost() {
    if (W.online.role !== 'host' || !onlineLobby.myReady || !onlineLobby.opponentReady) return;
    const preset = W.BOARD_PRESETS[onlineLobby.boardKey] || W.BOARD_PRESETS.bunker3;
    const maxCmds = getMaxCmdsForPreset(preset);

    let hostHand = onlineLobby.myHandIds;
    let guestHand = onlineLobby.opponentHandIds;
    if (onlineLobby.deckMode === 'mirror') {
      hostHand = buildRandomHand(preset, maxCmds);
      guestHand = [...hostHand];
    } else if (onlineLobby.deckMode === 'draft') {
      hostHand = buildRandomHand(preset, maxCmds);
      guestHand = buildRandomHand(preset, maxCmds);
    }

    const hostStarts = Math.random() < 0.5;
    const cfg = {
      boardKey: onlineLobby.boardKey,
      deckMode: onlineLobby.deckMode,
      terrain: onlineLobby.terrain,
      abilities: onlineLobby.abilities,
      combo: onlineLobby.combo,
      fog: onlineLobby.fog,
    };

    W.online.send({
      type: 'match_start',
      config: cfg,
      hostStarts,
      hostHand,
      guestHand,
    });

    launchOnlineMatch(cfg, hostHand, guestHand, hostStarts ? 'player' : 'enemy');
  }

  function launchOnlineMatch(cfg, myHandIds, oppHandIds, firstTurn) {
    const preset = W.BOARD_PRESETS[cfg.boardKey] || W.BOARD_PRESETS.bunker3;
    onlineLobby.myReady = false;
    onlineLobby.opponentReady = false;
    startMatch({
      mode: 'online1v1',
      boardKey: cfg.boardKey,
      level: { title: `Duelo Online: ${preset.name}`, enemyName: 'Rival Online' },
      terrainTiles: cfg.terrain ? preset.tacticalTiles : [],
      abilitiesEnabled: cfg.abilities,
      comboRule: cfg.combo,
      fogRule: cfg.fog,
      playerHandIds: myHandIds,
      enemyHandIds: oppHandIds,
      firstTurn,
      matchConfig: { ...cfg },
    });
  }

  function setupOnlineHandlers() {
    W.online.setHandlers({
      onStatus(msg, tone) {
        setOnlineStatus(msg, tone);
      },
      onConnected(role) {
        onlineLobby.myReady = false;
        onlineLobby.opponentReady = false;
        onlineLobby.myHandIds = null;
        onlineLobby.opponentHandIds = null;
        if (role === 'host') {
          syncOnlineConfigToPeer();
        }
        updateOnlineReadyBox();
      },
      onDisconnected() {
        updateOnlineReadyBox();
        if (state.mode === 'online1v1' && !state.gameOver) {
          setRadio('El rival se desconectó de la partida.');
          state.gameOver = true;
          renderScoresAndTurn();
        }
      },
      onMessage(msg) {
        if (msg.type === 'config' && msg.config) {
          Object.assign(onlineLobby, msg.config);
          if (dom.onlineBoard) dom.onlineBoard.value = onlineLobby.boardKey;
          if (dom.onlineTerrain) dom.onlineTerrain.checked = onlineLobby.terrain;
          if (dom.onlineAbilities) dom.onlineAbilities.checked = onlineLobby.abilities;
          if (dom.onlineCombo) dom.onlineCombo.checked = onlineLobby.combo;
          if (dom.onlineFog) dom.onlineFog.checked = onlineLobby.fog;
          document.querySelectorAll('#online-deck .seg-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.val === onlineLobby.deckMode);
          });
          setOnlineStatus('Reglas recibidas del anfitrión. Pulsa para preparar tu escuadrón.', 'ok');
          updateOnlineReadyBox();
        } else if (msg.type === 'ready') {
          onlineLobby.opponentReady = true;
          onlineLobby.opponentHandIds = msg.handIds || null;
          updateOnlineReadyBox();
          if (W.online.role === 'host') {
            tryLaunchOnlineMatchAsHost();
          }
        } else if (msg.type === 'match_start') {
          const myHand = W.online.role === 'host' ? msg.hostHand : msg.guestHand;
          const oppHand = W.online.role === 'host' ? msg.guestHand : msg.hostHand;
          const firstTurn =
            (W.online.role === 'host' && msg.hostStarts) || (W.online.role === 'guest' && !msg.hostStarts)
              ? 'player'
              : 'enemy';
          launchOnlineMatch(msg.config, myHand, oppHand, firstTurn);
        } else if (msg.type === 'move') {
          if (state.mode === 'online1v1' && state.turn === 'enemy') {
            executeMove('enemy', msg.handIndex, msg.r, msg.c, { fromRemote: true });
          }
        } else if (msg.type === 'rematch_req') {
          state.onlineRematchPeer = true;
          if (state.onlineRematchMine) {
            openDuelModal('online');
          } else {
            dom.resultSubtitle.textContent = 'Tu rival pide revancha. Pulsa "Pedir Revancha Online" para aceptar.';
          }
        }
      },
    });
  }

  function openSkirmishModal() {
    renderSkirmishPreview();
    openModal('modal-skirmish');
  }

  function openDuelModal(defaultTab) {
    const tab = defaultTab || 'local';
    document.querySelectorAll('#duel-tabs .duel-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    dom.duelPanelLocal.classList.toggle('hidden', tab !== 'local');
    dom.duelPanelOnline.classList.toggle('hidden', tab !== 'online');
    renderLocalPreview();
    updateOnlineReadyBox();
    openModal('modal-duel');
  }

  // ---- Colección ----

  function openCollectionModal() {
    collectionSearch = '';
    if (dom.arsenalSearch) dom.arsenalSearch.value = '';
    if (dom.collectionDetail) dom.collectionDetail.classList.add('hidden');
    renderCollectionModal();
    openModal('modal-arsenal');
  }

  function renderCollectionModal() {
    dom.arsenalGrid.innerHTML = '';
    dom.collectionCount.textContent = saveData.unlocked.length;
    if (dom.btnFilterUnlocked) {
      dom.btnFilterUnlocked.classList.toggle('active-toggle', onlyUnlocked);
    }

    const norm = (s) =>
      String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const q = norm(collectionSearch.trim());

    const visibleUnits = W.UNITS.filter((unit) => {
      const unlocked = saveData.unlocked.includes(unit.id);
      if (onlyUnlocked && !unlocked) return false;
      if (collectionFilter !== 'all' && unit.category !== collectionFilter) return false;
      if (q) {
        const hay = unlocked
          ? norm(`${unit.name} ${unit.role} ${unit.era || ''} ${unit.desc} ${unit.ability ? unit.ability.name : ''}`)
          : norm(`${unit.role} nivel ${W.getUnlockLevelForUnit(unit.id)}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      const ua = saveData.unlocked.includes(a.id) ? 0 : 1;
      const ub = saveData.unlocked.includes(b.id) ? 0 : 1;
      if (ua !== ub) return ua - ub;
      return (W.getUnlockLevelForUnit(a.id) || 99) - (W.getUnlockLevelForUnit(b.id) || 99);
    });

    visibleUnits.forEach((unit) => {
      const unlocked = saveData.unlocked.includes(unit.id);
      const unlockLv = W.getUnlockLevelForUnit(unit.id);

      const card = document.createElement('div');
      card.className = `arsenal-item ${unlocked ? 'unlocked-card' : 'locked'}`;

      if (!unlocked) {
        const lock = document.createElement('span');
        lock.className = 'arsenal-lock-tag';
        lock.textContent = unlockLv ? `NIVEL ${unlockLv}` : 'BLOQUEADA';
        card.appendChild(lock);
      } else if (unlockLv === 0) {
        const badge = document.createElement('span');
        badge.className = 'arsenal-starter-tag';
        badge.textContent = 'INICIAL';
        card.appendChild(badge);
      }

      const stoneWrap = document.createElement('div');
      stoneWrap.style.width = '112px';
      stoneWrap.appendChild(
        unlocked
          ? W.createStoneElement(unit, 'player', { compact: true })
          : W.createCardBackElement('player', { compact: true })
      );
      card.appendChild(stoneWrap);

      const meta = document.createElement('div');
      meta.className = 'arsenal-meta';
      if (unlocked) {
        const subLabel = unit.era ? `${unit.role} (${unit.era})` : unit.role;
        const abTag = unit.ability ? `<span class="arsenal-ability-mini">${unit.ability.name}</span>` : '';
        meta.innerHTML = `<strong class="arsenal-unit-name">${unit.name}</strong><span class="arsenal-unit-sub">${subLabel}</span>${abTag}`;
        card.addEventListener('click', () => {
          W.audio.playSelect();
          showCollectionDetail(unit);
        });
      } else {
        meta.innerHTML = `<strong class="arsenal-unit-name">BLOQUEADA</strong><span class="arsenal-unit-sub">Se desbloquea en Nivel ${unlockLv || '?'}</span>`;
      }
      card.appendChild(meta);
      dom.arsenalGrid.appendChild(card);
    });
  }

  function showCollectionDetail(unit) {
    if (!dom.collectionDetail) return;
    const rarity = W.RARITY_META[unit.rarity];
    const lv = W.getUnlockLevelForUnit(unit.id);
    const abilityLine = unit.ability
      ? `<p class="detail-ability"><strong>${unit.ability.name}:</strong> ${unit.ability.summary}</p>`
      : '';
    dom.collectionDetail.classList.remove('hidden');
    dom.collectionDetail.innerHTML = `
      <div class="detail-row">
        <div>
          <strong class="detail-title">${unit.name}</strong>
          <span class="detail-meta">${unit.role} (${unit.era || ''}), ${rarity.label}, ${W.getUnitPower(unit)} pinchos, ${lv === 0 ? 'carta inicial' : `Nivel ${lv}`}</span>
          ${abilityLine}
          <p class="detail-desc">${unit.desc}</p>
        </div>
      </div>
    `;
  }

  function openModal(id) {
    closeAllModals();
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
  }

  function openStartMenu() {
    activeMatchToken++;
    dismissCommanderCutin();
    hideTurnRelay();
    closeAllModals();
    updateProgressUI();
    renderStartShowcase();
    dom.gameShell.classList.add('hidden');
    dom.startScreen.classList.remove('hidden');
  }

  function enterBattleScreen() {
    closeAllModals();
    dom.startScreen.classList.add('hidden');
    dom.gameShell.classList.remove('hidden');
  }

  function renderStartShowcase() {
    if (!dom.startShowcase) return;
    dom.startShowcase.innerHTML = '';
    const featured = [
      { id: 'napoleon', owner: 'player' },
      { id: 'bismarck', owner: 'player' },
      { id: 'tiger', owner: 'enemy' },
      { id: 'alexander', owner: 'player' },
      { id: 'deadmen', owner: 'enemy' },
    ];
    featured.forEach(({ id, owner }) => {
      const unit = W.getUnitById(id);
      const wrap = document.createElement('div');
      wrap.className = 'showcase-card';
      wrap.appendChild(W.createStoneElement(unit, owner, { compact: true }));
      const lbl = document.createElement('div');
      lbl.className = 'hand-label';
      lbl.textContent = unit.name;
      wrap.appendChild(lbl);
      dom.startShowcase.appendChild(wrap);
    });
  }

  function renderTutorialDemo() {
    if (!dom.tutorialDemo) return;
    dom.tutorialDemo.innerHTML = '';

    const leftUnit = W.getUnitById('bismarck');
    const rightUnit = W.getUnitById('blue_div');

    const leftWrap = document.createElement('div');
    leftWrap.className = 'demo-unit';
    leftWrap.appendChild(W.createStoneElement(leftUnit, 'player', { compact: true }));
    const lLbl = document.createElement('div');
    lLbl.className = 'hand-label';
    lLbl.textContent = `${leftUnit.name} (4 der.)`;
    leftWrap.appendChild(lLbl);

    const mid = document.createElement('div');
    mid.className = 'demo-clash';
    mid.innerHTML = `
      <span class="demo-clash-badge">4 &gt; 1 = CAPTURA</span>
      <span class="demo-clash-sub">Más pinchos en el borde enfrentado ganan</span>
    `;

    const rightWrap = document.createElement('div');
    rightWrap.className = 'demo-unit';
    rightWrap.appendChild(W.createStoneElement(rightUnit, 'enemy', { compact: true }));
    const rLbl = document.createElement('div');
    rLbl.className = 'hand-label';
    rLbl.textContent = `${rightUnit.name} (1 izq.)`;
    rightWrap.appendChild(rLbl);

    dom.tutorialDemo.appendChild(leftWrap);
    dom.tutorialDemo.appendChild(mid);
    dom.tutorialDemo.appendChild(rightWrap);
  }

  function renderGuideAbilities(filterText) {
    if (!dom.guideAbilitiesGrid) return;
    const norm = (s) =>
      String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const q = norm((filterText || '').trim());

    const commanders = W.UNITS.filter((u) => u.category === 'commander' && u.ability).filter((u) => {
      if (!q) return true;
      return norm(`${u.name} ${u.role} ${u.era} ${u.ability.name} ${u.ability.summary}`).includes(q);
    });

    dom.guideAbilitiesGrid.innerHTML = '';
    commanders.forEach((u) => {
      const card = document.createElement('div');
      card.className = 'guide-ability-card';
      card.innerHTML = `
        <img class="guide-ability-photo" src="${W.getUnitImage(u)}" alt="${u.name}" loading="lazy" />
        <div class="guide-ability-info">
          <div class="guide-ability-top">
            <strong>${u.name}</strong>
            <span>${u.role} (${u.era || ''})</span>
          </div>
          <div class="guide-ability-title">${u.ability.name}</div>
          <p>${u.ability.summary}</p>
        </div>
      `;
      dom.guideAbilitiesGrid.appendChild(card);
    });

    if (commanders.length === 0) {
      dom.guideAbilitiesGrid.innerHTML = '<div class="inspector-empty">No se encontró ninguna Figura Histórica con ese filtro.</div>';
    }
  }

  function openRulesModal(defaultTab) {
    const tab = defaultTab || 'tutorial';
    renderTutorialDemo();
    renderGuideAbilities(dom.guideAbilitySearch ? dom.guideAbilitySearch.value : '');
    document.querySelectorAll('#rules-tabs .rules-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.rtab === tab);
    });
    ['tutorial', 'tiles', 'abilities', 'modes'].forEach((id) => {
      const el = document.getElementById(`rtab-${id}`);
      if (el) el.classList.toggle('hidden', id !== tab);
    });
    openModal('modal-rules');
  }

  function copyToClipboard(text, btnEl, doneLabel, origLabel) {
    if (!text) return;
    const finish = () => {
      if (btnEl) {
        btnEl.textContent = doneLabel;
        setTimeout(() => {
          btnEl.textContent = origLabel;
        }, 1400);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(finish).catch(() => {
        fallbackCopy(text);
        finish();
      });
    } else {
      fallbackCopy(text);
      finish();
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (_) {}
    ta.remove();
  }

  function bindSegmented(groupId, onChange) {
    document.querySelectorAll(`#${groupId} .seg-btn`).forEach((btn) => {
      btn.addEventListener('click', () => {
        W.audio.playSelect();
        document.querySelectorAll(`#${groupId} .seg-btn`).forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        onChange(btn.dataset.val);
      });
    });
  }

  function bindEvents() {
    document.getElementById('btn-menu-start').addEventListener('click', () => {
      W.audio.playSelect();
      openLevelsModal();
    });
    document.getElementById('btn-menu-skirmish').addEventListener('click', () => {
      W.audio.playSelect();
      openSkirmishModal();
    });
    document.getElementById('btn-menu-duel').addEventListener('click', () => {
      W.audio.playSelect();
      openDuelModal('local');
    });
    document.getElementById('btn-menu-tutorial').addEventListener('click', () => {
      W.audio.playSelect();
      openRulesModal('tutorial');
    });
    document.getElementById('btn-menu-instructions').addEventListener('click', () => {
      W.audio.playSelect();
      openRulesModal('tiles');
    });
    document.getElementById('btn-menu-cards').addEventListener('click', () => {
      W.audio.playSelect();
      openCollectionModal();
    });

    document.getElementById('btn-back-menu').addEventListener('click', () => {
      W.audio.playSelect();
      if (state.mode === 'online1v1') W.online.disconnect();
      openStartMenu();
    });
    document.getElementById('btn-levels').addEventListener('click', () => {
      W.audio.playSelect();
      openLevelsModal();
    });
    document.getElementById('btn-arsenal').addEventListener('click', () => {
      W.audio.playSelect();
      openCollectionModal();
    });
    document.getElementById('btn-rules').addEventListener('click', () => {
      W.audio.playSelect();
      openRulesModal('tiles');
    });

    document.querySelectorAll('#rules-tabs .rules-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        W.audio.playSelect();
        const tab = btn.dataset.rtab;
        document.querySelectorAll('#rules-tabs .rules-tab').forEach((b) => b.classList.toggle('active', b === btn));
        ['tutorial', 'tiles', 'abilities', 'modes'].forEach((id) => {
          const el = document.getElementById(`rtab-${id}`);
          if (el) el.classList.toggle('hidden', id !== tab);
        });
      });
    });

    if (dom.guideAbilitySearch) {
      dom.guideAbilitySearch.addEventListener('input', (e) => {
        renderGuideAbilities(e.target.value);
      });
    }

    dom.btnSound.addEventListener('click', () => {
      const muted = W.audio.toggleMute();
      dom.btnSound.innerHTML = muted ? SVG_ICONS.soundOff : SVG_ICONS.soundOn;
      dom.btnSound.title = muted ? 'Audio silenciado' : 'Audio activado';
    });

    dom.commanderCutin.addEventListener('click', () => dismissCommanderCutin());

    dom.btnRelayReady.addEventListener('click', () => {
      W.audio.playSelect();
      hideTurnRelay();
      renderHands();
      renderBoard();
    });

    dom.btnRelayOpenHands.addEventListener('click', () => {
      W.audio.playSelect();
      state.localCurtainEnabled = false;
      hideTurnRelay();
      updateBattleHeaders();
      renderHands();
      renderBoard();
    });

    dom.btnChangeSquad.addEventListener('click', () => {
      W.audio.playSelect();
      if (state.mode === 'campaign') {
        openSquadModal(state.levelNum);
      } else if (state.mode === 'skirmish') {
        openSkirmishModal();
      }
    });

    dom.btnRestart.addEventListener('click', () => {
      W.audio.playSelect();
      if (state.mode === 'campaign') {
        startLevel(state.levelNum, false, state.customPlayerHand);
      } else if (state.mode === 'skirmish') {
        startSkirmishMatch(state.matchConfig || skirmishConfig, state.customPlayerHand);
      } else if (state.mode === 'local1v1') {
        startLocalDuelMatch(state.matchConfig || localConfig, state.customPlayerHand, state.customEnemyHand);
      }
    });

    dom.btnResultSquad.addEventListener('click', () => {
      W.audio.playSelect();
      if (state.mode === 'campaign') openSquadModal(state.levelNum);
      else if (state.mode === 'skirmish') openSkirmishModal();
      else if (state.mode === 'local1v1') openDuelModal('local');
    });

    dom.btnResultRematch.addEventListener('click', () => {
      W.audio.playSelect();
      if (state.mode === 'campaign') {
        startLevel(state.levelNum, false, state.customPlayerHand);
      } else if (state.mode === 'skirmish') {
        startSkirmishMatch(state.matchConfig || skirmishConfig, state.customPlayerHand);
      } else if (state.mode === 'local1v1') {
        startLocalDuelMatch(state.matchConfig || localConfig, state.customPlayerHand, state.customEnemyHand);
      } else if (state.mode === 'online1v1') {
        if (!W.online.isActive()) {
          openDuelModal('online');
          return;
        }
        state.onlineRematchMine = true;
        W.online.send({ type: 'rematch_req' });
        if (state.onlineRematchPeer) {
          openDuelModal('online');
        } else {
          dom.btnResultRematch.textContent = 'Esperando al rival...';
        }
      }
    });

    dom.btnResultLevels.addEventListener('click', () => {
      W.audio.playSelect();
      if (state.mode === 'campaign') openLevelsModal();
      else {
        if (state.mode === 'online1v1') W.online.disconnect();
        openStartMenu();
      }
    });

    // Filtros y orden del selector de escuadrón
    document.querySelectorAll('#squad-filters .filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        W.audio.playSelect();
        squadState.filter = btn.dataset.filter;
        document.querySelectorAll('#squad-filters .filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderSquadModal();
      });
    });

    document.querySelectorAll('#squad-sort-group .sort-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        W.audio.playSelect();
        squadState.sort = btn.dataset.sort;
        document.querySelectorAll('#squad-sort-group .sort-chip').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderSquadModal();
      });
    });

    dom.btnSquadAuto.addEventListener('click', () => {
      W.audio.playSelect();
      const preset = W.BOARD_PRESETS[squadState.boardKey] || W.BOARD_PRESETS.open3;
      if (squadState.context === 'campaign') {
        squadState.selectedIds = W.buildRecommendedHand(squadState.levelNum, saveData.unlocked);
      } else {
        squadState.selectedIds = buildRandomHand(preset, squadState.maxCmds);
      }
      squadState.targetSlotIndex = null;
      setSquadFeedback('Mano recomendada cargada.', 'swap');
      renderSquadModal();
    });

    dom.btnSquadClear.addEventListener('click', () => {
      W.audio.playSelect();
      squadState.selectedIds = [];
      squadState.targetSlotIndex = null;
      setSquadFeedback('Mano vaciada. Pulsa cartas abajo para armarla.');
      renderSquadModal();
    });

    dom.btnSquadCancel.addEventListener('click', () => {
      W.audio.playSelect();
      if (squadState.context === 'online') {
        openDuelModal('online');
      } else if (squadState.context === 'local_p1' || squadState.context === 'local_p2') {
        openDuelModal('local');
      } else if (squadState.context === 'skirmish') {
        openSkirmishModal();
      } else {
        closeAllModals();
      }
    });

    dom.btnSquadDeploy.addEventListener('click', () => {
      const preset = W.BOARD_PRESETS[squadState.boardKey] || W.BOARD_PRESETS.open3;
      const cmdCount = squadState.selectedIds.filter((id) => W.getUnitById(id).category === 'commander').length;
      if (squadState.selectedIds.length !== preset.handSize || cmdCount > squadState.maxCmds) {
        W.audio.playInvalid();
        return;
      }
      W.audio.playSelect();
      const chosen = [...squadState.selectedIds];

      if (squadState.context === 'campaign') {
        squadState.lastHandsByLevel[squadState.levelNum] = chosen;
        startLevel(squadState.levelNum, false, chosen);
      } else if (squadState.context === 'skirmish') {
        startSkirmishMatch(squadState.pendingConfig, chosen);
      } else if (squadState.context === 'local_p1') {
        const cfg = squadState.pendingConfig;
        openCustomSquadModal({
          context: 'local_p2',
          boardKey: cfg.boardKey,
          maxCmds: getMaxCmdsForPreset(preset),
          poolIds: allUnitIds(),
          pendingConfig: cfg,
          p1HandIds: chosen,
          initialIds: buildRandomHand(preset, getMaxCmdsForPreset(preset)),
        });
      } else if (squadState.context === 'local_p2') {
        startLocalDuelMatch(squadState.pendingConfig, squadState.p1HandIds, chosen);
      } else if (squadState.context === 'online') {
        onlineLobby.myHandIds = chosen;
        onlineLobby.myReady = true;
        W.online.send({ type: 'ready', handIds: chosen });
        openDuelModal('online');
        if (W.online.role === 'host') {
          tryLaunchOnlineMatchAsHost();
        }
      }
    });

    // Eventos de Escaramuza
    dom.skirmishBoard.addEventListener('change', () => {
      skirmishConfig.boardKey = dom.skirmishBoard.value;
      renderSkirmishPreview();
    });
    bindSegmented('skirmish-diff', (val) => {
      skirmishConfig.difficulty = val;
    });
    bindSegmented('skirmish-deck', (val) => {
      skirmishConfig.deckMode = val;
      renderSkirmishPreview();
    });
    [
      [dom.skirmishTerrain, 'terrain'],
      [dom.skirmishAbilities, 'abilities'],
      [dom.skirmishCombo, 'combo'],
      [dom.skirmishFog, 'fog'],
    ].forEach(([el, key]) => {
      el.addEventListener('change', () => {
        skirmishConfig[key] = el.checked;
        renderSkirmishPreview();
      });
    });

    dom.btnSkirmishStart.addEventListener('click', () => {
      W.audio.playSelect();
      const preset = W.BOARD_PRESETS[skirmishConfig.boardKey];
      if (skirmishConfig.deckMode === 'free') {
        openCustomSquadModal({
          context: 'skirmish',
          boardKey: skirmishConfig.boardKey,
          maxCmds: getMaxCmdsForPreset(preset),
          poolIds: allUnitIds(),
          pendingConfig: { ...skirmishConfig },
        });
      } else {
        startSkirmishMatch({ ...skirmishConfig });
      }
    });

    // Eventos de Duelo 1v1 (pestañas Local y Online)
    document.querySelectorAll('#duel-tabs .duel-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        W.audio.playSelect();
        const t = tab.dataset.tab;
        document.querySelectorAll('#duel-tabs .duel-tab').forEach((b) => b.classList.toggle('active', b === tab));
        dom.duelPanelLocal.classList.toggle('hidden', t !== 'local');
        dom.duelPanelOnline.classList.toggle('hidden', t !== 'online');
      });
    });

    dom.localBoard.addEventListener('change', () => {
      localConfig.boardKey = dom.localBoard.value;
      renderLocalPreview();
    });
    bindSegmented('local-deck', (val) => {
      localConfig.deckMode = val;
      renderLocalPreview();
    });
    [
      [dom.localTerrain, 'terrain'],
      [dom.localAbilities, 'abilities'],
      [dom.localCombo, 'combo'],
      [dom.localCurtain, 'curtain'],
    ].forEach(([el, key]) => {
      el.addEventListener('change', () => {
        localConfig[key] = el.checked;
        renderLocalPreview();
      });
    });

    dom.btnLocalStart.addEventListener('click', () => {
      W.audio.playSelect();
      const preset = W.BOARD_PRESETS[localConfig.boardKey];
      if (localConfig.deckMode === 'free') {
        openCustomSquadModal({
          context: 'local_p1',
          boardKey: localConfig.boardKey,
          maxCmds: getMaxCmdsForPreset(preset),
          poolIds: allUnitIds(),
          pendingConfig: { ...localConfig },
        });
      } else {
        startLocalDuelMatch({ ...localConfig });
      }
    });

    // Online P2P
    dom.onlineBoard.addEventListener('change', () => {
      onlineLobby.boardKey = dom.onlineBoard.value;
      syncOnlineConfigToPeer();
      updateOnlineReadyBox();
    });
    bindSegmented('online-deck', (val) => {
      onlineLobby.deckMode = val;
      syncOnlineConfigToPeer();
      updateOnlineReadyBox();
    });
    [
      [dom.onlineTerrain, 'terrain'],
      [dom.onlineAbilities, 'abilities'],
      [dom.onlineCombo, 'combo'],
      [dom.onlineFog, 'fog'],
    ].forEach(([el, key]) => {
      el.addEventListener('change', () => {
        onlineLobby[key] = el.checked;
        syncOnlineConfigToPeer();
      });
    });

    dom.btnOnlineCreate.addEventListener('click', async () => {
      W.audio.playSelect();
      dom.btnOnlineCreate.disabled = true;
      try {
        const code = await W.online.createRoom();
        dom.onlineCodeText.textContent = code;
        dom.onlineCodePill.classList.remove('hidden');
      } catch (err) {
        setOnlineStatus(err.message || 'Error creando sala.', 'error');
      } finally {
        dom.btnOnlineCreate.disabled = false;
      }
    });

    dom.btnOnlineCopy.addEventListener('click', () => {
      copyToClipboard(dom.onlineCodeText.textContent, dom.btnOnlineCopy, 'Copiado', 'Copiar código');
    });

    if (dom.btnOnlineCopyLink) {
      dom.btnOnlineCopyLink.addEventListener('click', () => {
        copyToClipboard(W.online.getInviteUrl(), dom.btnOnlineCopyLink, 'Enlace copiado', 'Copiar enlace');
      });
    }

    dom.onlineJoinInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        dom.btnOnlineJoin.click();
      }
    });

    dom.btnOnlineJoin.addEventListener('click', async () => {
      W.audio.playSelect();
      dom.btnOnlineJoin.disabled = true;
      try {
        await W.online.joinRoom(dom.onlineJoinInput.value);
      } catch (err) {
        setOnlineStatus(err.message || 'Error al unirse.', 'error');
      } finally {
        dom.btnOnlineJoin.disabled = false;
      }
    });

    dom.btnOnlinePick.addEventListener('click', () => {
      if (!W.online.isActive()) return;
      W.audio.playSelect();
      const preset = W.BOARD_PRESETS[onlineLobby.boardKey] || W.BOARD_PRESETS.bunker3;
      if (onlineLobby.deckMode === 'free') {
        openCustomSquadModal({
          context: 'online',
          boardKey: onlineLobby.boardKey,
          maxCmds: getMaxCmdsForPreset(preset),
          poolIds: allUnitIds(),
          pendingConfig: { ...onlineLobby },
        });
      } else {
        onlineLobby.myReady = true;
        onlineLobby.myHandIds = null;
        W.online.send({ type: 'ready', handIds: null });
        updateOnlineReadyBox();
        if (W.online.role === 'host') {
          tryLaunchOnlineMatchAsHost();
        }
      }
    });

    dom.btnOnlineDisconnect.addEventListener('click', () => {
      W.audio.playSelect();
      W.online.disconnect();
      dom.onlineCodePill.classList.add('hidden');
      updateOnlineReadyBox();
      setOnlineStatus('Sala cerrada. Puedes crear una nueva o unirte con un código.', '');
      closeAllModals();
    });

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeAllModals());
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeAllModals();
      });
    });

    document.querySelectorAll('#arsenal-filters .filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        W.audio.playSelect();
        collectionFilter = btn.dataset.filter;
        document.querySelectorAll('#arsenal-filters .filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderCollectionModal();
      });
    });

    if (dom.arsenalSearch) {
      dom.arsenalSearch.addEventListener('input', (e) => {
        collectionSearch = e.target.value;
        renderCollectionModal();
      });
    }

    if (dom.btnFilterUnlocked) {
      dom.btnFilterUnlocked.addEventListener('click', () => {
        W.audio.playSelect();
        onlyUnlocked = !onlyUnlocked;
        renderCollectionModal();
      });
    }

    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      if (!confirm('¿Reiniciar toda la campaña de 60 niveles y volver a las 6 cartas iniciales?')) return;
      saveData = createFreshSave();
      persistSave();
      updateProgressUI();
      renderCollectionModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.commanderCutin && !dom.commanderCutin.classList.contains('hidden')) {
          dismissCommanderCutin();
          return;
        }
        const open = document.querySelector('.modal-backdrop:not(.hidden)');
        if (open) {
          closeAllModals();
        } else if (state.selectedHandIndex !== null) {
          state.selectedHandIndex = null;
          state.hoverCell = null;
          renderHands();
          renderBoard();
          renderInspector();
        }
      }
    });
  }

  function checkUrlRoomInvite() {
    try {
      const params = new URLSearchParams(window.location.search);
      const sala = params.get('sala');
      if (sala) {
        const code = W.normalizeRoomCode(sala);
        if (code) {
          openDuelModal('online');
          dom.onlineJoinInput.value = code;
          W.online.joinRoom(code).catch((err) => {
            setOnlineStatus(err.message || 'No se pudo conectar a la sala.', 'error');
          });
        }
      }
    } catch (_) {}
  }

  function init() {
    cacheDom();
    populateBoardSelects();
    setupOnlineHandlers();
    bindEvents();
    renderTutorialDemo();
    openStartMenu();
    checkUrlRoomInvite();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.Warstones);
