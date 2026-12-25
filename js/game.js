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
  };

  const TACTICAL_TIPS = [
    'Apoya los bordes sin pinchos contra las paredes del tablero o un búnker.',
    'Un lado con 4 pinchos (Franco, Hitler, Bismarck o Tiger) resiste cualquier captura estándar.',
    'Puedes elegir hasta 1 Figura Histórica en los niveles 1 a 15, y hasta 2 a partir del nivel 16.',
    'Adapta tu escuadrón al rival y al tablero antes de cada batalla con tus cartas desbloqueadas.',
    'Con Niebla de Guerra conviene asegurar el centro antes de exponer flancos débiles.',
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

  let squadState = {
    levelNum: 1,
    selectedIds: [],
    filter: 'all',
    sort: 'power',
    targetSlotIndex: null,
    justSwappedId: null,
    lastHandsByLevel: {},
  };

  let state = {
    matchToken: 0,
    levelNum: 1,
    level: null,
    preset: null,
    size: 3,
    board: [],
    playerHand: [],
    enemyHand: [],
    customPlayerHand: null,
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
      // Fail-open intencional: file:// o modo privado puede restringir localStorage
      console.warn('No se pudo leer el progreso guardado; se inicia partida nueva:', err);
    }
    return createFreshSave();
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (err) {
      // Fail-open intencional: permite seguir jugando si el navegador bloquea storage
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

  function cacheDom() {
    const byId = (id) => document.getElementById(id);
    dom.startScreen = byId('start-screen');
    dom.gameShell = byId('game-shell');
    dom.startShowcase = byId('start-showcase');
    dom.tutorialDemo = byId('tutorial-demo');
    dom.startRank = byId('start-rank');
    dom.startProgress = byId('start-progress');
    dom.startCardsCount = byId('start-cards-count');
    dom.startStars = byId('start-stars');
    dom.btnMenuStartLabel = byId('btn-menu-start-label');
    dom.btnMenuCardsLabel = byId('btn-menu-cards-label');
    dom.topbarRank = byId('topbar-rank');
    dom.navCardsLabel = byId('nav-cards-label');
    dom.board = byId('board');
    dom.bezel = document.querySelector('.board-bezel');
    dom.fxLayer = byId('fx-layer');
    dom.boardStampTl = byId('board-stamp-tl');
    dom.levelModifiers = byId('level-modifiers');
    dom.playerPanel = byId('player-panel');
    dom.enemyPanel = byId('enemy-panel');
    dom.playerHand = byId('player-hand');
    dom.enemyHand = byId('enemy-hand');
    dom.scorePlayer = byId('score-player');
    dom.scoreEnemy = byId('score-enemy');
    dom.p1Name = byId('p1-name');
    dom.p1Subtitle = byId('p1-subtitle');
    dom.p2Name = byId('p2-name');
    dom.p2Subtitle = byId('p2-subtitle');
    dom.modeBadge = byId('mode-badge');
    dom.missionTitle = byId('mission-title');
    dom.turnBanner = byId('turn-banner');
    dom.turnText = byId('turn-text');
    dom.radioMessage = byId('radio-message');
    dom.unitInspector = byId('unit-inspector');
    dom.tacticalTip = byId('tactical-tip');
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
  }

  function startLevel(levelNum, keepBossSeries, customHandIds) {
    const lvl = W.getLevel(levelNum);
    const preset = W.BOARD_PRESETS[lvl.board] || W.BOARD_PRESETS.open3;
    const size = preset.size;

    const board = Array.from({ length: size }, () => Array(size).fill(null));
    for (const [br, bc] of preset.blocked) {
      board[br][bc] = { type: 'blocked' };
    }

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

    const playerHand = chosenIds.map((id) => W.getUnitById(id));
    const enemyHand = lvl.enemyRoundHands[rIdx].map((id) => W.getUnitById(id));

    let firstTurn = lvl.starter || 'player';
    if (lvl.rounds > 1) {
      // En Jefes al Mejor de 3 alterna iniciativa: R1 jugador, R2 jefe, R3 jugador
      firstTurn = roundNum % 2 === 1 ? 'player' : 'enemy';
    } else if (firstTurn === 'random') {
      firstTurn = Math.random() < 0.5 ? 'player' : 'enemy';
    }

    const token = ++activeMatchToken;

    state = {
      matchToken: token,
      levelNum: lvl.num,
      level: lvl,
      preset,
      size,
      board,
      playerHand,
      enemyHand,
      customPlayerHand: chosenIds,
      turn: firstTurn,
      selectedHandIndex: null,
      hoverCell: null,
      busy: false,
      gameOver: false,
      lastPlaced: null,
      lastCaptured: [],
      roundNum,
      bossPlayerWins,
      bossEnemyWins,
      totalDiff,
    };

    enterBattleScreen();
    updateProgressUI();
    updateBattleHeaders();
    rotateTip();
    renderAll();

    const roundStr = lvl.rounds > 1 ? (roundNum <= 3 ? ` (Ronda ${roundNum} de 3)` : ` (Desempate ${roundNum})`) : '';
    const starterMsg = firstTurn === 'player' ? 'Tienes la iniciativa.' : `${lvl.enemyName} abre fuego.`;
    setRadio(`Nivel ${lvl.num}: ${lvl.title}${roundStr}. ${starterMsg}`);

    if (state.turn === 'enemy') {
      triggerAiTurn();
    }
  }

  function updateProgressUI() {
    const stats = getProgressStats();
    const totalCards = W.UNITS.length;

    if (dom.startRank) dom.startRank.textContent = stats.rank.toUpperCase();
    if (dom.startProgress) dom.startProgress.textContent = `${stats.nextLevel} / ${W.LEVELS.length}`;
    if (dom.startCardsCount) dom.startCardsCount.textContent = `${stats.unlockedCount} / ${totalCards}`;
    if (dom.startStars) dom.startStars.textContent = `${stats.totalStars} / ${W.LEVELS.length * 3}`;
    if (dom.btnMenuStartLabel) {
      dom.btnMenuStartLabel.textContent = stats.clearedLevels > 0 ? `CONTINUAR NV. ${stats.nextLevel}` : 'INICIO';
    }
    if (dom.btnMenuCardsLabel) dom.btnMenuCardsLabel.textContent = `CARTAS (${stats.unlockedCount}/${totalCards})`;
    if (dom.topbarRank) {
      dom.topbarRank.textContent = `${stats.rank} (${stats.unlockedCount}/${totalCards} cartas)`;
    }
    if (dom.navCardsLabel) dom.navCardsLabel.textContent = `Cartas (${stats.unlockedCount}/${totalCards})`;
  }

  function updateBattleHeaders() {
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

    const tags = [];
    if (lvl.isBoss) {
      tags.push(`<span class="mod-tag mod-boss">JEFE (RONDAS ${state.bossPlayerWins}-${state.bossEnemyWins})</span>`);
    }
    if (lvl.combo) tags.push('<span class="mod-tag mod-combo">CADENA</span>');
    if (lvl.fog) tags.push('<span class="mod-tag mod-fog">NIEBLA DE GUERRA</span>');
    if (lvl.reward) {
      const alreadyOwned = saveData.unlocked.includes(lvl.reward);
      const rewardName = W.getUnitById(lvl.reward).name;
      tags.push(
        `<span class="mod-tag mod-reward">${alreadyOwned ? `Botín obtenido: ${rewardName}` : `Botín: ${rewardName}`}</span>`
      );
    }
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
    let player = 0;
    let enemy = 0;
    let empty = 0;
    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        const cell = state.board[r][c];
        if (!cell) empty++;
        else if (cell.type === 'stone') {
          if (cell.owner === 'player') player++;
          else enemy++;
        }
      }
    }
    return { player, enemy, empty };
  }

  function renderScoresAndTurn() {
    const { player, enemy } = countScores();
    dom.scorePlayer.textContent = player;
    dom.scoreEnemy.textContent = enemy;

    dom.playerPanel.classList.toggle('active-turn', !state.gameOver && state.turn === 'player');
    dom.enemyPanel.classList.toggle('active-turn', !state.gameOver && state.turn === 'enemy');

    dom.turnBanner.className = 'turn-banner';
    if (state.gameOver) {
      dom.turnBanner.classList.add('turn-done');
      dom.turnText.textContent = 'COMBATE FINALIZADO';
    } else if (state.turn === 'player') {
      dom.turnBanner.classList.add('turn-player');
      dom.turnText.textContent = 'TU TURNO';
    } else {
      dom.turnBanner.classList.add('turn-enemy');
      dom.turnText.textContent = `TURNO DE ${state.level.enemyName.toUpperCase()}`;
    }
  }

  function isHumanTurn() {
    return !state.gameOver && !state.busy && state.turn === 'player';
  }

  function renderHands() {
    const dense = state.preset && state.preset.handSize >= 7;
    dom.playerHand.classList.toggle('dense', dense);
    dom.enemyHand.classList.toggle('dense', dense);
    renderPlayerHand();
    renderEnemyHand();
  }

  function renderPlayerHand() {
    dom.playerHand.innerHTML = '';
    const canInteract = isHumanTurn();

    state.playerHand.forEach((unit, idx) => {
      const slot = document.createElement('div');
      slot.className = 'hand-slot';
      const isSelected = canInteract && state.selectedHandIndex === idx;
      const isCommander = unit.category === 'commander';

      slot.classList.add(canInteract ? 'selectable' : 'disabled');
      if (isSelected) slot.classList.add('selected');
      if (isCommander) slot.classList.add('slot-commander');

      if (isCommander) {
        const tag = document.createElement('span');
        tag.className = 'slot-tag tag-cmd';
        tag.textContent = 'FIGURA HISTÓRICA';
        slot.appendChild(tag);
      }

      slot.appendChild(W.createStoneElement(unit, 'player', { compact: true }));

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
          renderInspector(unit, 'player');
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

      dom.playerHand.appendChild(slot);
    });
  }

  function renderEnemyHand() {
    dom.enemyHand.innerHTML = '';
    const isFog = Boolean(state.level && state.level.fog);

    state.enemyHand.forEach((unit) => {
      const slot = document.createElement('div');
      slot.className = 'hand-slot disabled';

      if (isFog) {
        slot.appendChild(W.createCardBackElement('enemy', { compact: true }));
        const labelEl = document.createElement('div');
        labelEl.className = 'hand-label fog-label';
        labelEl.textContent = 'OCULTA';
        slot.appendChild(labelEl);
      } else {
        slot.appendChild(W.createStoneElement(unit, 'enemy', { compact: true }));
        const labelEl = document.createElement('div');
        labelEl.className = 'hand-label';
        labelEl.textContent = unit.name;
        slot.appendChild(labelEl);
        slot.addEventListener('click', () => renderInspector(unit, 'enemy'));
      }

      dom.enemyHand.appendChild(slot);
    });
  }

  function renderInspector(customUnit, customOwner) {
    let unit = customUnit || null;
    if (!unit && state.selectedHandIndex !== null) {
      unit = state.playerHand[state.selectedHandIndex] || null;
    }

    if (!unit) {
      dom.unitInspector.innerHTML =
        '<div class="inspector-empty">Selecciona una ficha para desplegarla o pulsa cualquier pieza del tablero para ver su ficha.</div>';
      return;
    }

    const total = W.getUnitPower(unit);
    const rarity = W.RARITY_META[unit.rarity];
    const factionNote = customOwner === 'enemy' ? ' (Rival)' : '';
    const eraNote = unit.era ? ` (${unit.era})` : '';

    dom.unitInspector.innerHTML = `
      <div class="inspector-head">
        <span class="inspector-name">${unit.name}${eraNote}</span>
        <span class="inspector-role" style="color:${rarity.color}">${unit.role}, ${rarity.label}${factionNote}</span>
      </div>
      <div class="inspector-stats">
        <span>Fuerza total: ${total} pinchos</span>
      </div>
      <div class="inspector-desc">${unit.desc}</div>
    `;
  }

  function getActiveSelectedUnit() {
    if (state.selectedHandIndex === null) return null;
    return state.playerHand[state.selectedHandIndex] || null;
  }

  function renderBoard() {
    dom.board.className = `board grid-${state.size}`;
    dom.board.innerHTML = '';

    const humanCanPlace = isHumanTurn();
    const selectedUnit = humanCanPlace ? getActiveSelectedUnit() : null;
    const colLetters = ['A', 'B', 'C', 'D', 'E'];

    for (let r = 0; r < state.size; r++) {
      for (let c = 0; c < state.size; c++) {
        const cellData = state.board[r][c];
        const cellEl = document.createElement('div');
        cellEl.className = 'cell';
        cellEl.dataset.r = r;
        cellEl.dataset.c = c;

        const coord = document.createElement('span');
        coord.className = 'cell-coord';
        coord.textContent = `${colLetters[c]}${r + 1}`;
        cellEl.appendChild(coord);

        if (!cellData) {
          cellEl.classList.add('empty');
          if (selectedUnit) cellEl.classList.add('can-place');

          cellEl.addEventListener('mouseenter', () => {
            if (!selectedUnit) return;
            state.hoverCell = { r, c };
            applyHoverPreview(r, c, selectedUnit);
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
            executeMove('player', state.selectedHandIndex, r, c);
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
              executeMove('player', handIdx, r, c);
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
          const isLastPlaced = state.lastPlaced && state.lastPlaced.r === r && state.lastPlaced.c === c;
          const isCaptured = state.lastCaptured.some((cap) => cap.r === r && cap.c === c);
          const extraClass = isLastPlaced ? 'just-placed' : isCaptured ? 'just-captured' : '';

          cellEl.appendChild(W.createStoneElement(cellData.unit, cellData.owner, { extraClass }));
          cellEl.addEventListener('click', () => renderInspector(cellData.unit, cellData.owner));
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

    if (showGhost !== false) {
      const hoverEl = dom.board.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
      if (hoverEl) {
        hoverEl.appendChild(W.createStoneElement(unit, 'player', { ghost: true }));
      }
    }

    const sim = W.resolvePlacement(
      state.board,
      state.size,
      r,
      c,
      unit,
      'player',
      Boolean(state.level && state.level.combo),
      true
    );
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

  function executeMove(owner, handIndex, r, c) {
    if (state.gameOver || state.busy) return;
    if (state.board[r][c]) {
      W.audio.playInvalid();
      return;
    }

    const hand = owner === 'player' ? state.playerHand : state.enemyHand;
    if (handIndex < 0 || handIndex >= hand.length) return;

    const unit = hand.splice(handIndex, 1)[0];
    state.selectedHandIndex = null;
    state.hoverCell = null;

    const { captured } = W.resolvePlacement(
      state.board,
      state.size,
      r,
      c,
      unit,
      owner,
      Boolean(state.level && state.level.combo),
      false
    );

    state.lastPlaced = { r, c };
    state.lastCaptured = captured;

    W.audio.playPlace();
    if (captured.length > 0) {
      captured.forEach((_, idx) => W.audio.playCapture(idx));
      if (captured.length >= 2) triggerBoardShake();
    }

    const colLetters = ['A', 'B', 'C', 'D', 'E'];
    const coordStr = `${colLetters[c]}${r + 1}`;
    const actor = owner === 'player' ? 'Aliados' : state.level.enemyName;

    if (captured.length === 0) {
      setRadio(`${actor} despliega ${unit.name} en ${coordStr}.`);
    } else if (captured.length === 1) {
      setRadio(`${unit.name} (${actor}) toma ${coordStr} y captura 1 posición.`);
      spawnFloatText(r, c, '+1 CAPTURA', owner);
    } else if (captured.length === 2) {
      setRadio(`Doble captura: ${unit.name} (${actor}) arrolla 2 posiciones desde ${coordStr}.`);
      spawnFloatText(r, c, 'DOBLE CAPTURA', owner);
    } else {
      setRadio(`${unit.name} (${actor}) captura ${captured.length} posiciones desde ${coordStr}.`);
      spawnFloatText(r, c, `${captured.length}x CAPTURA`, owner);
    }

    const { empty } = countScores();
    const token = state.matchToken;
    if (empty === 0) {
      state.gameOver = true;
      renderAll();
      setTimeout(() => {
        if (token !== activeMatchToken) return;
        finishRoundOrLevel();
      }, 620);
      return;
    }

    state.turn = owner === 'player' ? 'enemy' : 'player';
    renderAll();

    setTimeout(() => {
      if (token !== activeMatchToken) return;
      state.lastPlaced = null;
      state.lastCaptured = [];
    }, 560);

    if (state.turn === 'enemy') {
      triggerAiTurn();
    }
  }

  function triggerAiTurn() {
    state.busy = true;
    renderScoresAndTurn();

    const token = state.matchToken;
    const delay = state.level.difficulty === 'general' ? 680 : 540;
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
        difficulty: state.level.difficulty,
        comboRule: Boolean(state.level.combo),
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
    const lvl = state.level;
    const { player, enemy } = countScores();
    const diff = player - enemy;

    dom.resP1Label.textContent = 'Comando Aliado';
    dom.resP2Label.textContent = lvl.enemyName;
    dom.resP1Score.textContent = player;
    dom.resP2Score.textContent = enemy;

    dom.resultReward.classList.add('hidden');
    dom.rewardUnits.innerHTML = '';
    dom.resultStars.classList.add('hidden');
    dom.resultStars.innerHTML = '';
    dom.btnResultNext.classList.add('hidden');
    dom.btnResultNext.onclick = null;
    dom.btnResultRematch.textContent = 'Reintentar Nivel';

    // Jefes al Mejor de 3: el primero en sumar 2 rondas gana el nivel
    if (lvl.rounds > 1) {
      if (player > enemy) {
        state.bossPlayerWins++;
        state.totalDiff += diff;
      } else if (enemy > player) {
        state.bossEnemyWins++;
      }

      if (state.bossPlayerWins < 2 && state.bossEnemyWins < 2) {
        if (player > enemy) {
          W.audio.playVictory();
          dom.resultEmblem.innerHTML = SVG_ICONS.star;
          dom.resultTitle.textContent = `RONDA ${state.roundNum} GANADA`;
          dom.resultSubtitle.textContent = `Serie de Jefe: ${state.bossPlayerWins} a ${state.bossEnemyWins} contra ${lvl.enemyName}.`;
        } else if (enemy > player) {
          W.audio.playDefeat();
          dom.resultEmblem.innerHTML = SVG_ICONS.cross;
          dom.resultTitle.textContent = `RONDA ${state.roundNum} PERDIDA`;
          dom.resultSubtitle.textContent = `Serie de Jefe: ${state.bossPlayerWins} a ${state.bossEnemyWins} contra ${lvl.enemyName}.`;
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

    const wonLevel = lvl.rounds > 1 ? state.bossPlayerWins >= 2 : player > enemy;
    const drewLevel = lvl.rounds === 1 && player === enemy;

    if (wonLevel) {
      W.audio.playVictory();
      const earnedStars = calculateStars(lvl.rounds > 1 ? Math.max(diff, state.totalDiff) : diff, state.size);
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
          ? `Has desbloqueado a ${newlyUnlockedUnit.name}. Ya puedes elegirla en tu mano.`
          : `${lvl.title} superado. Nivel ${lvl.num + 1} desbloqueado.`;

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
      dom.resultSubtitle.textContent = `${lvl.enemyName} controla el tablero. Reajusta el orden de tus jugadas y vuelve a intentarlo.`;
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
        <p>${activeChap.desc}</p>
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

  function renderSquadMiniBoard(preset) {
    if (!dom.squadMiniBoard) return;
    const size = preset.size;
    const blockedSet = new Set(preset.blocked.map(([r, c]) => `${r},${c}`));
    dom.squadMiniBoard.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    dom.squadMiniBoard.style.gridTemplateRows = `repeat(${size}, 1fr)`;
    dom.squadMiniBoard.innerHTML = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = document.createElement('div');
        cell.className = 'mini-cell' + (blockedSet.has(`${r},${c}`) ? ' blocked' : '');
        dom.squadMiniBoard.appendChild(cell);
      }
    }
  }

  function swapIntoSquadSlot(unitId, slotIndex) {
    const lvl = W.getLevel(squadState.levelNum);
    const preset = W.BOARD_PRESETS[lvl.board] || W.BOARD_PRESETS.open3;
    const maxCmds = W.getMaxCommandersForLevel(lvl.num);
    const unit = W.getUnitById(unitId);
    const isCmd = unit.category === 'commander';
    const sel = squadState.selectedIds;

    // Si ya está en la mano, la intercambia de posición con el hueco destino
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
      const displacedId = sel[slotIndex];
      const displaced = W.getUnitById(displacedId);
      const displacedIsCmd = displaced.category === 'commander';
      if (isCmd && !displacedIsCmd && cmdIndices.length >= maxCmds) {
        const cmdIdx = cmdIndices[cmdIndices.length - 1];
        const prevCmd = W.getUnitById(sel[cmdIdx]);
        sel[cmdIdx] = unitId;
        squadState.justSwappedId = unitId;
        squadState.targetSlotIndex = null;
        W.audio.playSelect();
        setSquadFeedback(`${unit.name} sustituye a ${prevCmd.name} (máx. ${maxCmds} ${maxCmds === 1 ? 'Figura Histórica' : 'Figuras Históricas'}).`, 'swap');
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
    const lvl = W.getLevel(squadState.levelNum);
    const preset = W.BOARD_PRESETS[lvl.board] || W.BOARD_PRESETS.open3;
    const handSize = preset.handSize;
    const maxCmds = W.getMaxCommandersForLevel(lvl.num);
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

    // Intercambio directo 1 clic si ya alcanzaste el tope de Figuras Históricas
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

    // Mano llena: sustituye automáticamente el apoyo de menor fuerza en 1 clic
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

  function openSquadModal(levelNum) {
    const lvl = W.getLevel(levelNum);
    const preset = W.BOARD_PRESETS[lvl.board] || W.BOARD_PRESETS.open3;
    const maxCmds = W.getMaxCommandersForLevel(lvl.num);

    const savedHand = squadState.lastHandsByLevel[lvl.num];
    let initial = null;
    if (Array.isArray(savedHand) && savedHand.length === preset.handSize) {
      const allValid = savedHand.every((id) => saveData.unlocked.includes(id));
      const cmdCount = savedHand.filter((id) => W.getUnitById(id).category === 'commander').length;
      if (allValid && cmdCount <= maxCmds) {
        initial = [...savedHand];
      }
    }

    squadState.levelNum = lvl.num;
    squadState.selectedIds = initial || W.buildRecommendedHand(lvl.num, saveData.unlocked);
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

  function renderSquadModal() {
    const lvl = W.getLevel(squadState.levelNum);
    const preset = W.BOARD_PRESETS[lvl.board] || W.BOARD_PRESETS.open3;
    const handSize = preset.handSize;
    const maxCmds = W.getMaxCommandersForLevel(lvl.num);
    const diffLabel = { recruit: 'Recluta', veteran: 'Veterano', general: 'General' }[lvl.difficulty] || 'IA';

    const selected = squadState.selectedIds;
    const cmdCount = selected.filter((id) => W.getUnitById(id).category === 'commander').length;
    const totalPower = selected.reduce((sum, id) => sum + W.getUnitPower(W.getUnitById(id)), 0);
    const isHandFull = selected.length >= handSize;
    const isCmdCap = cmdCount >= maxCmds;

    dom.squadTitle.textContent = `NIVEL ${String(lvl.num).padStart(2, '0')}: ${lvl.title.toUpperCase()}`;
    dom.squadSubtitle.textContent =
      `Máximo ${maxCmds} ${maxCmds === 1 ? 'Figura Histórica' : 'Figuras Históricas'}${
        lvl.num <= 15 ? ' (2 a partir del nivel 16)' : ''
      }. Pulsa cualquier carta para añadirla o intercambiarla en un clic.`;

    dom.squadCountPill.innerHTML = `Mano: <strong>${selected.length} / ${handSize}</strong>`;
    dom.squadCountPill.classList.toggle('ready', selected.length === handSize);

    dom.squadCmdPill.innerHTML = `Figuras Históricas: <strong>${cmdCount} / ${maxCmds}</strong>`;
    dom.squadCmdPill.classList.toggle('at-cap', isCmdCap);

    if (dom.squadPowerPill) {
      dom.squadPowerPill.innerHTML = `Fuerza: <strong>${totalPower}</strong>`;
    }

    renderSquadMiniBoard(preset);
    dom.squadLevelPill.textContent = `${preset.name}`;
    if (dom.squadEnemySummary) {
      const enemyPow = lvl.enemyHand.reduce((s, id) => s + W.getUnitPower(W.getUnitById(id)), 0);
      dom.squadEnemySummary.textContent = lvl.fog
        ? `${lvl.enemyName} (IA ${diffLabel}): mano oculta por Niebla.`
        : `${lvl.enemyName} (IA ${diffLabel}): fuerza ${enemyPow} pinchos.`;
    }
    if (dom.squadBriefTags) {
      const btags = [];
      if (lvl.isBoss) btags.push('<span class="mod-tag mod-boss">JEFE 3R</span>');
      if (lvl.combo) btags.push('<span class="mod-tag mod-combo">CADENA</span>');
      if (lvl.fog) btags.push('<span class="mod-tag mod-fog">NIEBLA</span>');
      if (lvl.reward) {
        const rw = W.getUnitById(lvl.reward);
        btags.push(`<span class="mod-tag mod-reward">Botín: ${rw.name}</span>`);
      }
      dom.squadBriefTags.innerHTML = btags.join('');
    }

    // Actualiza contadores en las pestañas de categoría
    const unlockedAll = saveData.unlocked.map((id) => W.getUnitById(id)).filter(Boolean);
    const catCounts = {
      all: unlockedAll.length,
      commander: unlockedAll.filter((u) => u.category === 'commander').length,
      machine: unlockedAll.filter((u) => u.category === 'machine').length,
      regiment: unlockedAll.filter((u) => u.category === 'regiment').length,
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

        slot.appendChild(W.createStoneElement(unit, 'player', { compact: true }));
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
        if (draggedId && saveData.unlocked.includes(draggedId)) {
          swapIntoSquadSlot(draggedId, i);
        }
      });

      dom.squadSelectedStrip.appendChild(slot);
    }

    const edgeSortMap = { top: 0, right: 1, bottom: 2, left: 3 };
    const unlockedUnits = unlockedAll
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
    unlockedUnits.forEach((unit) => {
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

      card.appendChild(W.createStoneElement(unit, 'player', { compact: true }));

      const meta = document.createElement('div');
      meta.className = 'arsenal-meta';
      meta.innerHTML = `
        <div class="arsenal-unit-name">${unit.name}</div>
        <div class="arsenal-unit-sub">${unit.role}</div>
      `;
      card.appendChild(meta);

      const hint = document.createElement('span');
      hint.className = 'squad-action-hint';
      if (isSelected) {
        hint.textContent = 'EN MANO';
      } else if (squadState.targetSlotIndex !== null) {
        hint.textContent = 'COLOCAR AQUÍ';
      } else if (isCmd && isCmdCap) {
        hint.textContent = 'CAMBIAR FIGURA';
      } else if (isHandFull) {
        hint.textContent = 'SUSTITUIR';
      } else {
        hint.textContent = '+ AÑADIR';
      }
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
    dom.btnSquadDeploy.textContent = canDeploy
      ? `Desplegar en Nivel ${lvl.num}`
      : `Elige ${handSize - selected.length} ${handSize - selected.length === 1 ? 'carta más' : 'cartas más'}`;
  }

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
          ? norm(`${unit.name} ${unit.role} ${unit.era || ''} ${unit.desc}`)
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
        meta.innerHTML = `<strong class="arsenal-unit-name">${unit.name}</strong><span class="arsenal-unit-sub">${subLabel}</span>`;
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
    dom.collectionDetail.classList.remove('hidden');
    dom.collectionDetail.innerHTML = `
      <div class="detail-row">
        <div>
          <strong class="detail-title">${unit.name}</strong>
          <span class="detail-meta">${unit.role} (${unit.era || ''}), ${rarity.label}, ${W.getUnitPower(unit)} pinchos, ${lv === 0 ? 'carta inicial' : `Nivel ${lv}`}</span>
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

  function bindEvents() {
    document.getElementById('btn-menu-start').addEventListener('click', () => {
      W.audio.playSelect();
      openLevelsModal();
    });

    document.getElementById('btn-menu-tutorial').addEventListener('click', () => {
      W.audio.playSelect();
      renderTutorialDemo();
      openModal('modal-rules');
    });

    document.getElementById('btn-menu-cards').addEventListener('click', () => {
      W.audio.playSelect();
      openCollectionModal();
    });

    document.getElementById('btn-back-menu').addEventListener('click', () => {
      W.audio.playSelect();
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
      renderTutorialDemo();
      openModal('modal-rules');
    });

    dom.btnSound.addEventListener('click', () => {
      const muted = W.audio.toggleMute();
      dom.btnSound.innerHTML = muted ? SVG_ICONS.soundOff : SVG_ICONS.soundOn;
      dom.btnSound.title = muted ? 'Audio silenciado' : 'Audio activado';
    });

    document.getElementById('btn-change-squad').addEventListener('click', () => {
      W.audio.playSelect();
      openSquadModal(state.levelNum);
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      W.audio.playSelect();
      startLevel(state.levelNum, false, state.customPlayerHand);
    });

    dom.btnResultSquad.addEventListener('click', () => {
      W.audio.playSelect();
      openSquadModal(state.levelNum);
    });

    dom.btnResultRematch.addEventListener('click', () => {
      W.audio.playSelect();
      startLevel(state.levelNum, false, state.customPlayerHand);
    });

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
      squadState.selectedIds = W.buildRecommendedHand(squadState.levelNum, saveData.unlocked);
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
      closeAllModals();
    });

    dom.btnSquadDeploy.addEventListener('click', () => {
      const lvl = W.getLevel(squadState.levelNum);
      const preset = W.BOARD_PRESETS[lvl.board] || W.BOARD_PRESETS.open3;
      const maxCmds = W.getMaxCommandersForLevel(lvl.num);
      const cmdCount = squadState.selectedIds.filter((id) => W.getUnitById(id).category === 'commander').length;
      if (squadState.selectedIds.length !== preset.handSize || cmdCount > maxCmds) {
        W.audio.playInvalid();
        return;
      }
      W.audio.playSelect();
      squadState.lastHandsByLevel[lvl.num] = [...squadState.selectedIds];
      startLevel(lvl.num, false, [...squadState.selectedIds]);
    });

    document.getElementById('btn-result-levels').addEventListener('click', () => {
      W.audio.playSelect();
      openLevelsModal();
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

  function init() {
    cacheDom();
    bindEvents();
    renderTutorialDemo();
    openStartMenu();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.Warstones);
