/* Football Links – game core (board geometry, data links, generation). Works in browser and Node. */
(function (root) {
  const COACHES20 = [
    ['mourinho','Mourinho','José Mourinho'],['glasner','Glasner','Oliver Glasner'],['luis_enrique','Luis Enrique','Luis Enrique'],
    ['benitez','Benítez','Rafael Benítez'],['capello','Capello','Fabio Capello'],['ranieri','Ranieri','Claudio Ranieri'],
    ['hodgson','Hodgson','Roy Hodgson'],['allardyce','Allardyce','Sam Allardyce'],['postecoglou','Postecoglou','Ange Postecoglou'],
    ['tuchel','Tuchel','Thomas Tuchel'],['alonso','Alonso','Xabi Alonso'],['iraola','Iraola','Andoni Iraola'],
    ['pochettino','Pochettino','Mauricio Pochettino'],['ancelotti','Ancelotti','Carlo Ancelotti'],['guardiola','Guardiola','Pep Guardiola'],
    ['conte','Conte','Antonio Conte'],['van_gaal','Van Gaal','Louis van Gaal'],['klopp','Klopp','Jürgen Klopp'],
    ['emery','Emery','Unai Emery'],['nuno','Nuno','Nuno Espírito Santo']
  ].map(([key, label, full]) => ({ key, label, full }));

  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, rnd) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- board geometry: 25 columns, 105 cells ---------- */
  const COLS = [3, 4, 3]; for (let j = 0; j < 19; j++) COLS.push(j % 2 === 0 ? 4 : 5); COLS.push(3, 4, 3);
  function buildGeometry() {
    const cells = []; const byCol = [];
    COLS.forEach((n, c) => { byCol[c] = []; for (let r = 0; r < n; r++) { const cell = { id: cells.length, col: c, row: r, n, y: r - (n - 1) / 2, zone: null, side: null }; cells.push(cell); byCol[c].push(cell); } });
    cells.forEach(a => { a.nb = []; cells.forEach(b => { if (a === b) return; const dc = Math.abs(a.col - b.col), dy = Math.abs(a.y - b.y); if ((dc === 0 && dy === 1) || (dc === 1 && dy === 0.5)) a.nb.push(b.id); }); });
    const last = COLS.length - 1;
    cells.forEach(c => {
      for (const side of ['red', 'blue']) {
        const k = side === 'red' ? c.col : last - c.col;
        if (k === 0) { c.zone = 'power'; c.side = side; }
        else if (k === 1 || k === 2) { c.zone = 'gold'; c.side = side; }
        else if (k === 3 && Math.abs(c.y) === 0.5) { c.zone = 'gold'; c.side = side; }
        else if (k === 4 && c.y === 0) { c.zone = 'gold'; c.side = side; }
      }
    });
    return { cells, byCol, total: cells.length };
  }
  const GEO = buildGeometry();

  /* ---------- data index ---------- */
  function indexData(D) {
    const P = D.players.length;
    const sets = [];
    D.players.forEach((p, i) => {
      const m = new Map();
      p.c.forEach(x => m.set('c:' + x, null));
      p.t.forEach(x => m.set('n:' + x, null));
      p.h.forEach(x => m.set('h:' + x, null));
      p.m.forEach(([co, kind, where]) => m.set('m:' + co, { kind, where }));
      sets.push(m);
    });
    const cache = new Map();
    function shared(a, b) {
      const k = a < b ? a * 1000 + b : b * 1000 + a;
      let r = cache.get(k); if (r) return r;
      r = []; const A = sets[a], B = sets[b];
      const [s, t] = A.size < B.size ? [A, B] : [B, A];
      for (const key of s.keys()) if (t.has(key)) r.push(key);
      cache.set(k, r); return r;
    }
    const coachPlayers = new Map();
    D.players.forEach((p, i) => p.m.forEach(([co]) => { if (!coachPlayers.has(co)) coachPlayers.set(co, []); coachPlayers.get(co).push(i); }));
    // featured coaches -> data index
    const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const featured = COACHES20.map(f => {
      let idx = D.coaches.findIndex(c => norm(c.n) === norm(f.full));
      if (idx < 0) idx = D.coaches.findIndex(c => norm(c.n) === norm(f.full.replace('Rafael', 'Rafa')));
      return { ...f, idx };
    });
    return { D, sets, shared, coachPlayers, featured, norm, P };
  }
  function chipLabel(X, key) {
    const [t, i] = [key[0], +key.slice(2)];
    const D = X.D;
    return t === 'c' ? D.clubs[i].n : t === 'n' ? D.nations[i].n : t === 'm' ? D.coaches[i].n : D.honours[i].n;
  }
  const TYPE_NAME = { c: 'Club', n: 'Country', m: 'Managed by', h: 'Achievement' };

  /* ---------- route finding (distinct chips) ---------- */
  function findRoute(X, board, side, rnd, budget = 40000) {
    const opp = side === 'red' ? 'blue' : 'red';
    const cells = GEO.cells; const last = COLS.length - 1;
    const starts = shuffle(cells.filter(c => c.zone === 'power' && c.side === side), rnd);
    const isTarget = c => c.side === opp && c.zone === 'gold';
    let nodes = 0; const best = { path: null };
    const dirScore = c => side === 'red' ? -c.col : c.col;
    const results = [];
    for (const st of starts) {
      const visited = new Set([st.id]); const used = new Set(); const path = [st.id]; const links = [];
      const dfs = (cur) => {
        if (++nodes > budget) return false;
        const c = cells[cur];
        let nbs = c.nb.map(i => cells[i]).filter(n => !visited.has(n.id) && !(n.zone === 'power') && !(n.side === side && n.zone === 'power'));
        nbs.sort((a, b) => dirScore(a) - dirScore(b) + (rnd() - 0.5) * 1.2);
        for (const n of nbs) {
          const sh = X.shared(board[cur], board[n.id]);
          if (!sh.length) continue;
          const k = sh[Math.floor(rnd() * sh.length)];
          visited.add(n.id); used.add(k); path.push(n.id); links.push(k);
          if (isTarget(n)) return true;
          if (dfs(n.id)) return true;
          visited.delete(n.id); used.delete(k); path.pop(); links.pop();
          if (nodes > budget) return false;
        }
        return false;
      };
      if (!dfs(st.id)) return null;
      results.push({ path: path.slice(), links: links.slice() });
    }
    return results.reduce((a, b) => (a.path.length <= b.path.length ? a : b));
  }

  /* ---------- board generation ---------- */
  function generateBoard(X, coachRed, coachBlue, rnd) {
    const D = X.D; const cells = GEO.cells;
    for (let attempt = 0; attempt < 400; attempt++) {
      const board = new Array(cells.length).fill(-1); const used = new Set();
      let ok = true;
      for (const [side, co] of [['red', coachRed], ['blue', coachBlue]]) {
        const pool = (X.coachPlayers.get(co) || []).filter(p => !used.has(p));
        if (pool.length < 3) { ok = false; break; }
        const powers = shuffle(pool, rnd).slice(0, 3);
        const pc = cells.filter(c => c.side === side && c.zone === 'power').sort((a, b) => a.y - b.y);
        powers.forEach((p, i) => { board[pc[i].id] = p; used.add(p); });
      }
      if (!ok) continue;
      for (const side of ['red', 'blue']) {
        const order = cells.filter(c => c.side === side && c.zone === 'gold').sort((a, b) => (side === 'red' ? a.col - b.col : b.col - a.col) || a.y - b.y);
        for (const c of order) {
          // must connect to EVERY already-placed neighbour inside this team's zone (power or gold)
          const nbAssigned = c.nb.filter(i => board[i] >= 0 && cells[i].side === side && cells[i].zone);
          const cand = [];
          for (let p = 0; p < X.P; p++) {
            if (used.has(p)) continue;
            if (nbAssigned.every(i => X.shared(p, board[i]).length > 0)) cand.push(p);
          }
          if (!cand.length) { ok = false; break; }
          const pick = cand[Math.floor(rnd() * cand.length)];
          board[c.id] = pick; used.add(pick);
        }
        if (!ok) break;
      }
      if (!ok) continue;
      // every touching pair inside a zone must link (verify), and each power player needs a gold neighbour
      const zoneCells = cells.filter(c => c.zone);
      if (!zoneCells.every(c => c.nb.every(i => !(cells[i].zone && cells[i].side === c.side) || X.shared(board[c.id], board[i]).length > 0))) continue;
      if (!cells.filter(c => c.zone === 'power').every(c => c.nb.some(i => cells[i].side === c.side && cells[i].zone === 'gold'))) continue;
      // fill the remaining cells
      const rest = shuffle(Array.from({ length: X.P }, (_, i) => i).filter(i => !used.has(i)), rnd);
      let k = 0; cells.forEach(c => { if (board[c.id] < 0) board[c.id] = rest[k++]; });
      const rr = findRoute(X, board, 'red', rnd), rb = findRoute(X, board, 'blue', rnd);
      if (rr && rb) return { board, routes: { red: rr, blue: rb }, attempts: attempt + 1 };
      // try reshuffling only the grey cells a few times
      const grey = cells.filter(c => !c.zone).map(c => c.id);
      for (let t = 0; t < 25; t++) {
        const vals = shuffle(grey.map(i => board[i]), rnd); grey.forEach((i, j) => board[i] = vals[j]);
        const a = findRoute(X, board, 'red', rnd), b = findRoute(X, board, 'blue', rnd);
        if (a && b) return { board, routes: { red: a, blue: b }, attempts: attempt + 1 };
      }
    }
    return null;
  }

  const api = { COACHES20, GEO, COLS, mulberry32, shuffle, indexData, chipLabel, TYPE_NAME, generateBoard, findRoute };
  if (typeof module !== 'undefined') module.exports = api; else root.FL = api;
})(typeof window !== 'undefined' ? window : globalThis);
