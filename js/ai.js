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

  function resolvePlacement(board, size, r, c, unit, owner, comboRule, simulateOnly) {
    const workBoard = simulateOnly
      ? board.map((row) => row.map((cell) => (cell ? { ...cell } : null)))
      : board;

    workBoard[r][c] = { type: 'stone', unit, owner };

    const captured = [];
    const queue = [{ r, c, unit, depth: 0 }];
    const visitedCapture = new Set();

    while (queue.length > 0) {
      const current = queue.shift();
      for (const [dr, dc, myEdge, oppEdge] of DIRS) {
        const nr = current.r + dr;
        const nc = current.c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const neighbor = workBoard[nr][nc];
        if (!neighbor || neighbor.type !== 'stone' || neighbor.owner === owner) continue;

        if (current.unit.edges[myEdge] > neighbor.unit.edges[oppEdge]) {
          neighbor.owner = owner;
          const key = `${nr},${nc}`;
          if (!visitedCapture.has(key)) {
            visitedCapture.add(key);
            captured.push({ r: nr, c: nc, dir: myEdge, depth: current.depth });
            if (comboRule) {
              queue.push({ r: nr, c: nc, unit: neighbor.unit, depth: current.depth + 1 });
            }
          }
        }
      }
    }

    return { board: workBoard, captured };
  }

  function evaluateBoard(board, size, aiOwner) {
    let score = 0;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = board[r][c];
        if (!cell || cell.type !== 'stone') continue;

        const sign = cell.owner === aiOwner ? 1 : -1;
        score += sign * 100;

        let exposedRisk = 0;
        let exposedPower = 0;
        for (const [dr, dc, myEdge] of DIRS) {
          const nr = r + dr;
          const nc = c + dc;
          const isWall =
            nr < 0 || nr >= size || nc < 0 || nc >= size ||
            (board[nr][nc] && board[nr][nc].type === 'blocked');

          if (isWall) {
            if (cell.unit.edges[myEdge] === 0) score += sign * 8;
            continue;
          }
          if (!board[nr][nc]) {
            const val = cell.unit.edges[myEdge];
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

  function minimax(board, size, aiHand, playerHand, depth, isAiTurn, alpha, beta, comboRule) {
    const emptyCells = getEmptyCells(board, size);
    const activeHand = isAiTurn ? aiHand : playerHand;

    if (depth === 0 || emptyCells.length === 0 || activeHand.length === 0) {
      return evaluateBoard(board, size, 'enemy');
    }

    if (isAiTurn) {
      let best = -Infinity;
      for (let hi = 0; hi < aiHand.length; hi++) {
        const unit = aiHand[hi];
        const nextAiHand = aiHand.filter((_, idx) => idx !== hi);
        for (const { r, c } of emptyCells) {
          const { board: nextBoard } = resolvePlacement(board, size, r, c, unit, 'enemy', comboRule, true);
          const val = minimax(nextBoard, size, nextAiHand, playerHand, depth - 1, false, alpha, beta, comboRule);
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
        const { board: nextBoard } = resolvePlacement(board, size, r, c, unit, 'player', comboRule, true);
        const val = minimax(nextBoard, size, aiHand, nextPlayerHand, depth - 1, true, alpha, beta, comboRule);
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) return best;
      }
    }
    return best;
  }

  function chooseMove(state) {
    const { board, size, enemyHand, playerHand, difficulty, comboRule } = state;
    const emptyCells = getEmptyCells(board, size);
    if (emptyCells.length === 0 || enemyHand.length === 0) return null;

    const candidates = [];
    for (let hi = 0; hi < enemyHand.length; hi++) {
      const unit = enemyHand[hi];
      for (const { r, c } of emptyCells) {
        const { board: nextBoard, captured } = resolvePlacement(
          board, size, r, c, unit, 'enemy', comboRule, true
        );
        const immediateScore = evaluateBoard(nextBoard, size, 'enemy') + captured.length * 40;
        candidates.push({ handIndex: hi, r, c, captures: captured.length, immediateScore, nextBoard });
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

    // Limita profundidad y rama en tableros 4x4/5x5 para mantener respuesta instantánea y justa
    const branching = enemyHand.length * emptyCells.length;
    const depth = branching <= 35 ? 2 : 1;
    candidates.sort((a, b) => b.immediateScore - a.immediateScore);
    const searchCandidates = branching > 50 ? candidates.slice(0, 24) : candidates;

    const scored = [];
    let alpha = -Infinity;

    for (const cand of searchCandidates) {
      const nextAiHand = enemyHand.filter((_, idx) => idx !== cand.handIndex);
      const val =
        depth > 1
          ? minimax(cand.nextBoard, size, nextAiHand, playerHand, depth - 1, false, alpha, Infinity, comboRule)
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
  W.resolvePlacement = resolvePlacement;
  W.ai = { chooseMove };
})(window.Warstones);
