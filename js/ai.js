window.Warstones = window.Warstones || {};

(function (W) {
  'use strict';

  // [dr, dc, miBorde, bordeOpuesto] en orden [Norte, Este, Sur, Oeste]
  const DIRS = [
    [-1, 0, 0, 2],
    [0, 1, 1, 3],
    [1, 0, 2, 0],
    [0, -1, 3, 1],
  ];

  const DIAGS = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];

  function clampEdge(v) {
    return Math.max(0, Math.min(5, v));
  }

  function cloneBoard(board) {
    return board.map((row) =>
      row.map((cell) => {
        if (!cell) return null;
        if (cell.type !== 'stone') return { ...cell };
        return {
          ...cell,
          modEdges: cell.modEdges ? [...cell.modEdges] : [0, 0, 0, 0],
        };
      })
    );
  }

  function cloneTerrains(terrains, size) {
    if (!terrains) {
      return Array.from({ length: size }, () => Array(size).fill(null));
    }
    return terrains.map((row) => [...row]);
  }

  function applyPermanentDelta(cell, delta, singleEdge) {
    if (!cell || cell.type !== 'stone') return;
    if (!cell.modEdges) cell.modEdges = [0, 0, 0, 0];
    if (typeof singleEdge === 'number') {
      const next = clampEdge(cell.unit.edges[singleEdge] + cell.modEdges[singleEdge] + delta);
      cell.modEdges[singleEdge] = next - cell.unit.edges[singleEdge];
      return;
    }
    for (let i = 0; i < 4; i++) {
      const next = clampEdge(cell.unit.edges[i] + cell.modEdges[i] + delta);
      cell.modEdges[i] = next - cell.unit.edges[i];
    }
  }

  function isTouchingWallOrBunker(board, size, r, c) {
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) return true;
      if (board[nr][nc] && board[nr][nc].type === 'blocked') return true;
    }
    return false;
  }

  function getEffectiveEdges(board, size, r, c, terrains, abilitiesEnabled, defendingEdge) {
    const cell = board[r] && board[r][c];
    if (!cell || cell.type !== 'stone') return [0, 0, 0, 0];

    const base = cell.unit.edges;
    const mod = cell.modEdges || [0, 0, 0, 0];
    const edges = [
      base[0] + mod[0],
      base[1] + mod[1],
      base[2] + mod[2],
      base[3] + mod[3],
    ];

    const tile = terrains && terrains[r] ? terrains[r][c] : null;
    const uid = cell.unit.id;
    const isCmd = cell.unit.category === 'commander';

    // Colina: +1 a los 4 lados (+2 para Bolívar con Paso de los Andes)
    if (tile === 'hill') {
      const hillBonus = abilitiesEnabled && uid === 'bolivar' ? 2 : 1;
      for (let i = 0; i < 4; i++) edges[i] += hillBonus;
    } else if (abilitiesEnabled && uid === 'bolivar' && isTouchingWallOrBunker(board, size, r, c)) {
      // Bolívar en llano pegado a borde o búnker: +1 en los 4 lados
      for (let i = 0; i < 4; i++) edges[i] += 1;
    }

    if (abilitiesEnabled) {
      // Nelson: Cruzar la T (+1 Este y Oeste permanente)
      if (isCmd && uid === 'nelson') {
        edges[1] += 1;
        edges[3] += 1;
      }

      // Conteo de aliados adyacentes y auras (Zhúkov, Juana de Arco, Franco)
      let hasFriendlyAdj = false;
      let joanAura = false;
      let francoDefAura = false;

      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const nb = board[nr][nc];
        if (!nb || nb.type !== 'stone' || nb.owner !== cell.owner) continue;
        hasFriendlyAdj = true;
        if (nb.unit.id === 'joan') joanAura = true;
        if (nb.unit.id === 'franco') francoDefAura = true;
      }

      if (isCmd && uid === 'zhukov' && hasFriendlyAdj) {
        for (let i = 0; i < 4; i++) edges[i] += 1;
      }
      if (joanAura) {
        for (let i = 0; i < 4; i++) edges[i] += 1;
      }

      if (typeof defendingEdge === 'number') {
        if (isCmd && uid === 'wellington') {
          edges[defendingEdge] += 1;
        }
        if (francoDefAura) {
          edges[defendingEdge] += 1;
        }
      }
    }

    return edges.map(clampEdge);
  }

  function sumEdges(arr) {
    return arr[0] + arr[1] + arr[2] + arr[3];
  }

  function computeBoardScore(board, size, terrains, abilitiesEnabled) {
    let player = 0;
    let enemy = 0;
    let empty = 0;
    let playerHq = 0;
    let enemyHq = 0;
    let playerSpikes = 0;
    let enemySpikes = 0;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = board[r][c];
        if (!cell) {
          empty++;
          continue;
        }
        if (cell.type !== 'stone') continue;
        const isHq = terrains && terrains[r] && terrains[r][c] === 'hq';
        const pts = isHq ? 2 : 1;
        const eff = getEffectiveEdges(board, size, r, c, terrains, abilitiesEnabled, null);
        const sp = sumEdges(eff);
        if (cell.owner === 'player') {
          player += pts;
          if (isHq) playerHq++;
          playerSpikes += sp;
        } else {
          enemy += pts;
          if (isHq) enemyHq++;
          enemySpikes += sp;
        }
      }
    }

    let winner = 'draw';
    if (player > enemy) winner = 'player';
    else if (enemy > player) winner = 'enemy';
    else if (playerHq > enemyHq) winner = 'player';
    else if (enemyHq > playerHq) winner = 'enemy';
    else if (playerSpikes > enemySpikes) winner = 'player';
    else if (enemySpikes > playerSpikes) winner = 'enemy';

    return {
      player,
      enemy,
      empty,
      playerHq,
      enemyHq,
      playerSpikes,
      enemySpikes,
      winner,
      tiebreakByHq: player === enemy && playerHq !== enemyHq,
      tiebreakBySpikes: player === enemy && playerHq === enemyHq && playerSpikes !== enemySpikes,
    };
  }

  function resolvePlacement(board, size, r, c, unit, owner, comboOrOpts, legacySimulateOnly) {
    const opts =
      typeof comboOrOpts === 'object' && comboOrOpts !== null
        ? comboOrOpts
        : {
            comboRule: Boolean(comboOrOpts),
            abilitiesEnabled: false,
            terrains: null,
            simulateOnly: Boolean(legacySimulateOnly),
          };

    const comboRule = Boolean(opts.comboRule);
    const abilitiesEnabled = Boolean(opts.abilitiesEnabled);
    const simulateOnly = Boolean(opts.simulateOnly);

    const workBoard = simulateOnly ? cloneBoard(board) : board;
    const workTerrains = simulateOnly
      ? cloneTerrains(opts.terrains, size)
      : opts.terrains || cloneTerrains(null, size);

    const events = [];
    let fogCleared = false;

    const stone = {
      type: 'stone',
      unit,
      owner,
      modEdges: [0, 0, 0, 0],
      shield: false,
    };
    workBoard[r][c] = stone;

    const isCmd = unit.category === 'commander';
    const uid = unit.id;
    const tile = workTerrains[r] ? workTerrains[r][c] : null;

    // 1. Terreno de la casilla ocupada
    if (tile === 'fortress') {
      stone.shield = true;
      events.push({ type: 'shield_gain', r, c, source: 'fortress' });
    } else if (tile === 'mine') {
      workTerrains[r][c] = null;
      if (abilitiesEnabled && (uid === 'blasdelezo' || uid === 'bolivar')) {
        events.push({ type: 'mine_disarm', r, c, unitName: unit.name });
      } else {
        applyPermanentDelta(stone, -1);
        events.push({ type: 'mine_blast', r, c, unitName: unit.name });
      }
    }

    // 2. Efectos previos al combate de Figuras Históricas
    const tempBonus = [0, 0, 0, 0];
    let winTies = false;
    let forceChainThisTurn = false;
    let alexanderChain = false;

    if (abilitiesEnabled && isCmd) {
      if (uid === 'blasdelezo') {
        if (!stone.shield) {
          stone.shield = true;
          events.push({ type: 'shield_gain', r, c, source: 'ability' });
        }
      } else if (uid === 'napoleon') {
        const targets = [];
        for (let i = 0; i < size; i++) {
          if (i !== c) {
            const t = workBoard[r][i];
            if (t && t.type === 'stone' && t.owner !== owner) {
              applyPermanentDelta(t, -1);
              targets.push({ r, c: i });
            }
          }
          if (i !== r) {
            const t = workBoard[i][c];
            if (t && t.type === 'stone' && t.owner !== owner) {
              applyPermanentDelta(t, -1);
              targets.push({ r: i, c });
            }
          }
        }
        if (targets.length > 0) {
          events.push({ type: 'artillery', r, c, targets });
        }
      } else if (uid === 'genghis') {
        const targets = [];
        for (const [dr, dc] of DIAGS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const t = workBoard[nr][nc];
          if (t && t.type === 'stone' && t.owner !== owner) {
            applyPermanentDelta(t, -1);
            targets.push({ r: nr, c: nc });
          }
        }
        if (targets.length > 0) {
          events.push({ type: 'steppe', r, c, targets });
        }
      } else if (uid === 'suntzu') {
        fogCleared = true;
        let bestEnemy = null;
        let bestPow = -1;
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const t = workBoard[nr][nc];
          if (t && t.type === 'stone' && t.owner !== owner) {
            const p = sumEdges(getEffectiveEdges(workBoard, size, nr, nc, workTerrains, true, null));
            if (p > bestPow) {
              bestPow = p;
              bestEnemy = { r: nr, c: nc, cell: t };
            }
          }
        }
        if (bestEnemy) {
          applyPermanentDelta(bestEnemy.cell, -1);
          applyPermanentDelta(stone, 1, 2); // +1 al borde Sur vacío de Sun Tzu
          events.push({ type: 'suntzu_steal', r, c, target: { r: bestEnemy.r, c: bestEnemy.c } });
        } else {
          events.push({ type: 'fog_clear', r, c });
        }
      } else if (uid === 'eisenhower') {
        let weakest = null;
        let lowPow = Infinity;
        for (let rr = 0; rr < size; rr++) {
          for (let cc = 0; cc < size; cc++) {
            if (rr === r && cc === c) continue;
            const t = workBoard[rr][cc];
            if (t && t.type === 'stone' && t.owner === owner) {
              const p = sumEdges(getEffectiveEdges(workBoard, size, rr, cc, workTerrains, true, null));
              if (p < lowPow) {
                lowPow = p;
                weakest = { r: rr, c: cc, cell: t };
              }
            }
          }
        }
        if (weakest) {
          applyPermanentDelta(weakest.cell, 1);
          events.push({ type: 'buff', r: weakest.r, c: weakest.c, source: 'eisenhower' });
        }
      } else if (uid === 'yamamoto') {
        let strongest = null;
        let maxPow = -1;
        for (let rr = 0; rr < size; rr++) {
          for (let cc = 0; cc < size; cc++) {
            const t = workBoard[rr][cc];
            if (t && t.type === 'stone' && t.owner !== owner) {
              const p = sumEdges(getEffectiveEdges(workBoard, size, rr, cc, workTerrains, true, null));
              if (p > maxPow) {
                maxPow = p;
                strongest = { r: rr, c: cc, cell: t };
              }
            }
          }
        }
        if (strongest) {
          applyPermanentDelta(strongest.cell, -1);
          events.push({ type: 'airstrike', r, c, targets: [{ r: strongest.r, c: strongest.c }] });
        }
      } else if (uid === 'saladin') {
        winTies = true;
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const t = workBoard[nr][nc];
          if (t && t.type === 'stone' && t.owner !== owner && t.shield) {
            t.shield = false;
            events.push({ type: 'shield_break', r: nr, c: nc, by: 'saladin' });
          }
        }
      } else if (uid === 'elcid') {
        winTies = true;
      } else if (uid === 'hannibal') {
        let adjEnemies = 0;
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          const t = workBoard[nr][nc];
          if (t && t.type === 'stone' && t.owner !== owner) adjEnemies++;
        }
        if (adjEnemies >= 2) {
          tempBonus[0] = tempBonus[1] = tempBonus[2] = tempBonus[3] = 1;
          events.push({ type: 'buff', r, c, source: 'hannibal' });
        }
      } else if (uid === 'patton') {
        tempBonus[0] = 1;
        tempBonus[1] = 1;
      } else if (uid === 'franco') {
        const eastCell = c + 1 < size ? workBoard[r][c + 1] : null;
        if (eastCell && eastCell.type === 'stone' && eastCell.owner !== owner) {
          tempBonus[1] = 1;
        }
      } else if (uid === 'hitler') {
        tempBonus[1] = 1;
        forceChainThisTurn = true;
      } else if (uid === 'rommel') {
        let adjEmpty = 0;
        for (const [dr, dc] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && !workBoard[nr][nc]) {
            adjEmpty++;
          }
        }
        if (adjEmpty >= 2) {
          tempBonus[0] = tempBonus[1] = tempBonus[2] = tempBonus[3] = 1;
        }
      } else if (uid === 'alexander') {
        alexanderChain = true;
      }
    }

    // 3. Resolución de combates y capturas en cadena
    const captured = [];
    const queue = [{ r, c, depth: 0 }];
    const visitedCapture = new Set();

    while (queue.length > 0) {
      const current = queue.shift();
      const attackerEff = getEffectiveEdges(workBoard, size, current.r, current.c, workTerrains, abilitiesEnabled, null);

      for (const [dr, dc, myEdge, oppEdge] of DIRS) {
        const nr = current.r + dr;
        const nc = current.c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const neighbor = workBoard[nr][nc];
        if (!neighbor || neighbor.type !== 'stone' || neighbor.owner === owner) continue;

        const atkVal = clampEdge(attackerEff[myEdge] + (current.depth === 0 ? tempBonus[myEdge] : 0));
        const defEff = getEffectiveEdges(workBoard, size, nr, nc, workTerrains, abilitiesEnabled, oppEdge);
        const defVal = defEff[oppEdge];

        const wins = current.depth === 0 && winTies ? atkVal >= defVal : atkVal > defVal;
        if (!wins) continue;

        if (neighbor.shield) {
          neighbor.shield = false;
          events.push({ type: 'shield_block', r: nr, c: nc, fromR: current.r, fromC: current.c, dir: myEdge });
          continue;
        }

        const prevOwner = neighbor.owner;
        neighbor.owner = owner;
        const key = `${nr},${nc}`;
        if (!visitedCapture.has(key)) {
          visitedCapture.add(key);
          captured.push({
            r: nr,
            c: nc,
            fromR: current.r,
            fromC: current.c,
            dir: myEdge,
            fromOwner: prevOwner,
            toOwner: owner,
            depth: current.depth,
          });
          if (comboRule || forceChainThisTurn || (alexanderChain && current.depth === 0)) {
            queue.push({ r: nr, c: nc, depth: current.depth + 1 });
          }
        }
      }
    }

    // 4. Efectos post-combate (Julio César: Veni, Vidi, Vici)
    if (abilitiesEnabled && isCmd && uid === 'caesar' && captured.length >= 2 && !stone.shield) {
      stone.shield = true;
      events.push({ type: 'shield_gain', r, c, source: 'caesar' });
    }

    return {
      board: workBoard,
      terrains: workTerrains,
      captured,
      events,
      fogCleared,
    };
  }

  function evaluateBoard(board, size, aiOwner, terrains, abilitiesEnabled) {
    let score = 0;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = board[r][c];
        if (!cell || cell.type !== 'stone') continue;

        const sign = cell.owner === aiOwner ? 1 : -1;
        const tile = terrains && terrains[r] ? terrains[r][c] : null;
        const tileWeight = tile === 'hq' ? 190 : 100;
        score += sign * tileWeight;

        if (cell.shield) score += sign * 28;
        if (tile === 'hill') score += sign * 18;

        const eff = getEffectiveEdges(board, size, r, c, terrains, abilitiesEnabled, null);
        let exposedRisk = 0;
        let exposedPower = 0;
        for (const [dr, dc, myEdge] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          const isWall =
            nr < 0 || nr >= size || nc < 0 || nc >= size ||
            (board[nr][nc] && board[nr][nc].type === 'blocked');

          if (isWall) {
            if (eff[myEdge] === 0) score += sign * 8;
            continue;
          }
          if (!board[nr][nc]) {
            const val = eff[myEdge];
            exposedPower += val * 4.5;
            if (val === 0) exposedRisk += 18;
            else if (val === 1) exposedRisk += 9;
            else if (val >= 3) exposedPower += 6;
          }
        }
        score += sign * (exposedPower - exposedRisk);
      }
    }

    return score;
  }

  function getEmptyCells(board, size) {
    const cells = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!board[r][c]) cells.push({ r, c });
      }
    }
    return cells;
  }

  function minimax(board, size, aiHand, playerHand, depth, isAiTurn, alpha, beta, opts) {
    const emptyCells = getEmptyCells(board, size);
    const activeHand = isAiTurn ? aiHand : playerHand;

    if (depth === 0 || emptyCells.length === 0 || activeHand.length === 0) {
      return evaluateBoard(board, size, 'enemy', opts.terrains, opts.abilitiesEnabled);
    }

    if (isAiTurn) {
      let best = -Infinity;
      for (let hi = 0; hi < aiHand.length; hi++) {
        const unit = aiHand[hi];
        const nextAiHand = aiHand.filter((_, idx) => idx !== hi);
        for (const { r, c } of emptyCells) {
          const res = resolvePlacement(board, size, r, c, unit, 'enemy', {
            comboRule: opts.comboRule,
            abilitiesEnabled: opts.abilitiesEnabled,
            terrains: opts.terrains,
            simulateOnly: true,
          });
          const val = minimax(res.board, size, nextAiHand, playerHand, depth - 1, false, alpha, beta, {
            ...opts,
            terrains: res.terrains,
          });
          if (val > best) best = val;
          if (best > alpha) alpha = best;
          if (beta <= alpha) return best;
        }
      }
      return best;
    }

    let best = Infinity;
    for (let hi = 0; hi < playerHand.length; hi++) {
      const unit = playerHand[hi];
      const nextPlayerHand = playerHand.filter((_, idx) => idx !== hi);
      for (const { r, c } of emptyCells) {
        const res = resolvePlacement(board, size, r, c, unit, 'player', {
          comboRule: opts.comboRule,
          abilitiesEnabled: opts.abilitiesEnabled,
          terrains: opts.terrains,
          simulateOnly: true,
        });
        const val = minimax(res.board, size, aiHand, nextPlayerHand, depth - 1, true, alpha, beta, {
          ...opts,
          terrains: res.terrains,
        });
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) return best;
      }
    }
    return best;
  }

  function chooseMove(state) {
    const { board, size, enemyHand, playerHand, difficulty, comboRule, abilitiesEnabled, terrains } = state;
    const emptyCells = getEmptyCells(board, size);
    if (emptyCells.length === 0 || enemyHand.length === 0) return null;

    const candidates = [];
    for (let hi = 0; hi < enemyHand.length; hi++) {
      const unit = enemyHand[hi];
      for (const { r, c } of emptyCells) {
        const res = resolvePlacement(board, size, r, c, unit, 'enemy', {
          comboRule: Boolean(comboRule),
          abilitiesEnabled: Boolean(abilitiesEnabled),
          terrains: terrains || null,
          simulateOnly: true,
        });
        const immediateScore =
          evaluateBoard(res.board, size, 'enemy', res.terrains, Boolean(abilitiesEnabled)) +
          res.captured.length * 40;
        candidates.push({
          handIndex: hi,
          r,
          c,
          captures: res.captured.length,
          immediateScore,
          nextBoard: res.board,
          nextTerrains: res.terrains,
        });
      }
    }

    if (difficulty === 'recruit') {
      candidates.sort((a, b) => b.captures - a.captures || Math.random() - 0.5);
      if (Math.random() < 0.45 && candidates[0].captures > 0) {
        const topCap = candidates.filter((m) => m.captures === candidates[0].captures);
        return topCap[Math.floor(Math.random() * topCap.length)];
      }
      const decent = candidates.slice(0, Math.min(5, candidates.length));
      return decent[Math.floor(Math.random() * decent.length)];
    }

    if (difficulty === 'veteran') {
      candidates.sort((a, b) => b.immediateScore - a.immediateScore);
      const pool = candidates.slice(0, Math.min(3, candidates.length));
      if (pool.length > 1 && Math.random() < 0.45) {
        return pool[1 + Math.floor(Math.random() * (pool.length - 1))];
      }
      return pool[0];
    }

    const branching = enemyHand.length * emptyCells.length;
    const depth = branching <= 32 ? 2 : 1;
    candidates.sort((a, b) => b.immediateScore - a.immediateScore);
    const searchCandidates = branching > 45 ? candidates.slice(0, 22) : candidates;

    const scored = [];
    let alpha = -Infinity;

    for (const cand of searchCandidates) {
      const nextAiHand = enemyHand.filter((_, idx) => idx !== cand.handIndex);
      const val =
        depth > 1
          ? minimax(cand.nextBoard, size, nextAiHand, playerHand, depth - 1, false, alpha, Infinity, {
              comboRule: Boolean(comboRule),
              abilitiesEnabled: Boolean(abilitiesEnabled),
              terrains: cand.nextTerrains,
            })
          : cand.immediateScore;
      scored.push({ cand, val });
      if (val > alpha) alpha = val;
    }

    scored.sort((a, b) => b.val - a.val);
    const nearBest = scored.filter((s) => scored[0].val - s.val <= 28);
    if (nearBest.length > 1 && Math.random() < 0.45) {
      return nearBest[Math.floor(Math.random() * nearBest.length)].cand;
    }
    return scored[0].cand;
  }

  W.DIRS = DIRS;
  W.getEffectiveEdges = getEffectiveEdges;
  W.computeBoardScore = computeBoardScore;
  W.resolvePlacement = resolvePlacement;
  W.ai = { chooseMove };
})(window.Warstones);
