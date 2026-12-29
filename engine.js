// Chess engine: full rules (castling, en passant, promotion), SAN, FEN and an alpha-beta AI.
// 0x88 board: a8 = 0, h1 = 119. Pieces: uppercase = White, lowercase = Black.
(function (root) {
  'use strict';
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const N = -16, S = 16, E = 1, W = -1;
  const KN = [-33, -31, -18, -14, 14, 18, 31, 33];
  const KG = [-17, -16, -15, -1, 1, 15, 16, 17];
  const BD = [-17, -15, 15, 17], RD = [-16, -1, 1, 16];
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const CR = { K: 1, Q: 2, k: 4, q: 8 };
  // Castling-rights mask per square (king/rook home squares)
  const CMASK = new Array(128).fill(15);
  CMASK[116] = 15 & ~3; CMASK[119] = 15 & ~1; CMASK[112] = 15 & ~2;
  CMASK[4] = 15 & ~12; CMASK[7] = 15 & ~4; CMASK[0] = 15 & ~8;

  const isW = p => p && p === p.toUpperCase();
  const colorOf = p => (p ? (isW(p) ? 'w' : 'b') : null);
  const sqName = s => 'abcdefgh'[s & 7] + (8 - (s >> 4));
  const sqIdx = n => (8 - +n[1]) * 16 + 'abcdefgh'.indexOf(n[0]);

  // Piece-square tables (White's view, index 0 = a8)
  const PST = {
    p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
    ke: [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50]
  };

  function Chess(fen) {
    this.load(fen || START);
  }
  const P = Chess.prototype;

  P.load = function (fen) {
    const f = fen.trim().split(/\s+/);
    this.b = new Array(128).fill(null);
    let s = 0;
    for (const ch of f[0]) {
      if (ch === '/') s += 8;
      else if (/\d/.test(ch)) s += +ch;
      else { this.b[s] = ch; s++; }
    }
    this.turn = f[1] || 'w';
    this.cr = 0;
    for (const ch of f[2] || '-') if (CR[ch]) this.cr |= CR[ch];
    this.ep = f[3] && f[3] !== '-' ? sqIdx(f[3]) : -1;
    this.half = +(f[4] || 0); this.full = +(f[5] || 1);
    this.hist = []; this.keys = [];
    this.kings = { w: -1, b: -1 };
    for (let i = 0; i < 128; i++) if (!(i & 0x88)) {
      if (this.b[i] === 'K') this.kings.w = i;
      if (this.b[i] === 'k') this.kings.b = i;
    }
    this.keys.push(this.posKey());
    return this;
  };

  P.fen = function () {
    let out = '';
    for (let r = 0; r < 8; r++) {
      let e = 0;
      for (let c = 0; c < 8; c++) {
        const p = this.b[r * 16 + c];
        if (!p) e++; else { if (e) out += e; e = 0; out += p; }
      }
      if (e) out += e;
      if (r < 7) out += '/';
    }
    let c = '';
    if (this.cr & 1) c += 'K'; if (this.cr & 2) c += 'Q'; if (this.cr & 4) c += 'k'; if (this.cr & 8) c += 'q';
    return `${out} ${this.turn} ${c || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
  };
  P.posKey = function () { return this.fen().split(' ').slice(0, 4).join(' '); };
  P.get = function (name) { return this.b[sqIdx(name)]; };

  P.attacked = function (sq, by) {
    const b = this.b, white = by === 'w';
    // pawns
    const pd = white ? [15, 17] : [-15, -17], pc = white ? 'P' : 'p';
    for (const d of pd) { const t = sq + d; if (!(t & 0x88) && b[t] === pc) return true; }
    const n = white ? 'N' : 'n', k = white ? 'K' : 'k';
    for (const d of KN) { const t = sq + d; if (!(t & 0x88) && b[t] === n) return true; }
    for (const d of KG) { const t = sq + d; if (!(t & 0x88) && b[t] === k) return true; }
    const bq = white ? 'BQ' : 'bq', rq = white ? 'RQ' : 'rq';
    for (const d of BD) {
      let t = sq + d;
      while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === bq[0] || p === bq[1]) return true; break; } t += d; }
    }
    for (const d of RD) {
      let t = sq + d;
      while (!(t & 0x88)) { const p = b[t]; if (p) { if (p === rq[0] || p === rq[1]) return true; break; } t += d; }
    }
    return false;
  };
  P.inCheck = function (c) { c = c || this.turn; if (this.kings[c] < 0) return false; return this.attacked(this.kings[c], c === 'w' ? 'b' : 'w'); };

  P.pseudo = function (capturesOnly) {
    const out = [], b = this.b, us = this.turn, them = us === 'w' ? 'b' : 'w';
    const add = (from, to, flag, promo) => {
      const piece = b[from], cap = flag === 'e' ? (us === 'w' ? 'p' : 'P') : b[to];
      if (promo) for (const pr of 'qrbn') out.push({ from, to, piece, captured: cap, promo: us === 'w' ? pr.toUpperCase() : pr, flag });
      else out.push({ from, to, piece, captured: cap, flag });
    };
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p || colorOf(p) !== us) continue;
      const t = p.toLowerCase();
      if (t === 'p') {
        const dir = us === 'w' ? N : S, startR = us === 'w' ? 6 : 1, lastR = us === 'w' ? 0 : 7;
        const one = s + dir;
        if (!capturesOnly && !(one & 0x88) && !b[one]) {
          add(s, one, 'n', (one >> 4) === lastR);
          const two = one + dir;
          if ((s >> 4) === startR && !b[two]) add(s, two, 'b');
        }
        for (const d of [dir - 1, dir + 1]) {
          const to = s + d;
          if (to & 0x88) continue;
          if (b[to] && colorOf(b[to]) === them) add(s, to, 'c', (to >> 4) === lastR);
          else if (to === this.ep) add(s, to, 'e');
        }
      } else {
        const dirs = t === 'n' ? KN : t === 'k' ? KG : t === 'b' ? BD : t === 'r' ? RD : KG;
        const slide = t === 'b' || t === 'r' || t === 'q';
        for (const d of dirs) {
          let to = s + d;
          while (!(to & 0x88)) {
            const q = b[to];
            if (q) { if (colorOf(q) === them) add(s, to, 'c'); break; }
            if (!capturesOnly) add(s, to, 'n');
            if (!slide) break;
            to += d;
          }
        }
        if (t === 'k' && !capturesOnly) {
          const home = us === 'w' ? 116 : 4;
          if (s === home && !this.attacked(s, them)) {
            const ks = us === 'w' ? 1 : 4, qs = us === 'w' ? 2 : 8;
            if ((this.cr & ks) && !b[s + 1] && !b[s + 2] && b[s + 3] === (us === 'w' ? 'R' : 'r') && !this.attacked(s + 1, them) && !this.attacked(s + 2, them)) add(s, s + 2, 'k');
            if ((this.cr & qs) && !b[s - 1] && !b[s - 2] && !b[s - 3] && b[s - 4] === (us === 'w' ? 'R' : 'r') && !this.attacked(s - 1, them) && !this.attacked(s - 2, them)) add(s, s - 2, 'q');
          }
        }
      }
    }
    return out;
  };

  P.make = function (m) {
    const b = this.b, us = this.turn;
    this.hist.push({ m, cr: this.cr, ep: this.ep, half: this.half, full: this.full });
    b[m.to] = m.promo || m.piece; b[m.from] = null;
    if (m.flag === 'e') b[m.to + (us === 'w' ? S : N)] = null;
    if (m.flag === 'k') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = null; }
    if (m.flag === 'q') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = null; }
    if (m.piece.toLowerCase() === 'k') this.kings[us] = m.to;
    this.cr &= CMASK[m.from] & CMASK[m.to];
    this.ep = m.flag === 'b' ? (m.from + m.to) >> 1 : -1;
    this.half = (m.captured || m.piece.toLowerCase() === 'p') ? 0 : this.half + 1;
    if (us === 'b') this.full++;
    this.turn = us === 'w' ? 'b' : 'w';
  };
  P.unmake = function () {
    const h = this.hist.pop(); if (!h) return null;
    const m = h.m, b = this.b;
    this.turn = this.turn === 'w' ? 'b' : 'w';
    const us = this.turn;
    b[m.from] = m.piece; b[m.to] = m.flag === 'e' ? null : (m.captured || null);
    if (m.flag === 'e') b[m.to + (us === 'w' ? S : N)] = m.captured;
    if (m.flag === 'k') { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = null; }
    if (m.flag === 'q') { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = null; }
    if (m.piece.toLowerCase() === 'k') this.kings[us] = m.from;
    this.cr = h.cr; this.ep = h.ep; this.half = h.half; this.full = h.full;
    return m;
  };

  P.moves = function (capturesOnly) {
    const us = this.turn, legal = [];
    for (const m of this.pseudo(capturesOnly)) {
      this.make(m);
      if (!this.attacked(this.kings[us], this.turn)) legal.push(m);
      this.unmake();
    }
    return legal;
  };

  P.san = function (m, legal) {
    let s;
    if (m.flag === 'k') s = 'O-O';
    else if (m.flag === 'q') s = 'O-O-O';
    else {
      const t = m.piece.toLowerCase(), cap = !!m.captured;
      if (t === 'p') s = (cap ? sqName(m.from)[0] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
      else {
        legal = legal || this.moves();
        const amb = legal.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
        let dis = '';
        if (amb.length) {
          const sameFile = amb.some(o => (o.from & 7) === (m.from & 7));
          const sameRank = amb.some(o => (o.from >> 4) === (m.from >> 4));
          if (!sameFile) dis = sqName(m.from)[0];
          else if (!sameRank) dis = sqName(m.from)[1];
          else dis = sqName(m.from);
        }
        s = t.toUpperCase() + dis + (cap ? 'x' : '') + sqName(m.to);
      }
    }
    this.make(m);
    if (this.inCheck()) s += this.moves().length ? '+' : '#';
    this.unmake();
    return s;
  };

  // Play a move: SAN string ("Nf3"), UCI ("g1f3"), or an object {from,to,promo}
  P.move = function (mv) {
    const legal = this.moves();
    let found = null;
    if (typeof mv === 'string') {
      const clean = x => x.replace(/[+#!?]/g, '').replace(/0/g, 'O');
      if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(mv)) mv = { from: mv.slice(0, 2), to: mv.slice(2, 4), promo: mv[4] };
      else found = legal.find(m => clean(this.san(m, legal)) === clean(mv));
    }
    if (!found && typeof mv === 'object') {
      const f = typeof mv.from === 'string' ? sqIdx(mv.from) : mv.from, t = typeof mv.to === 'string' ? sqIdx(mv.to) : mv.to;
      found = legal.find(m => m.from === f && m.to === t && (!m.promo || m.promo.toLowerCase() === (mv.promo || 'q').toLowerCase()));
    }
    if (!found) return null;
    const san = this.san(found, legal);
    this.make(found);
    this.keys.push(this.posKey());
    return Object.assign({}, found, { san, fromSq: sqName(found.from), toSq: sqName(found.to), uci: sqName(found.from) + sqName(found.to) + (found.promo ? found.promo.toLowerCase() : '') });
  };
  P.undo = function () { if (!this.hist.length) return null; this.keys.pop(); return this.unmake(); };

  P.insufficient = function () {
    const ps = [];
    for (let i = 0; i < 128; i++) if (!(i & 0x88) && this.b[i] && this.b[i].toLowerCase() !== 'k') ps.push(this.b[i].toLowerCase());
    return ps.length === 0 || (ps.length === 1 && (ps[0] === 'n' || ps[0] === 'b'));
  };
  P.repetition = function () { const k = this.keys[this.keys.length - 1]; return this.keys.filter(x => x === k).length >= 3; };
  P.status = function () {
    const n = this.moves().length;
    if (!n) return this.inCheck() ? 'checkmate' : 'stalemate';
    if (this.insufficient()) return 'insufficient';
    if (this.half >= 100) return 'fifty';
    if (this.repetition()) return 'repetition';
    return null;
  };

  // ---------- Evaluation & search ----------
  P.evaluate = function () { // from White's point of view, in centipawns
    let score = 0, nonPawn = 0;
    for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = this.b[s]; if (p && 'nbrqNBRQ'.includes(p)) nonPawn += VAL[p.toLowerCase()]; }
    const endgame = nonPawn <= 1300;
    let wb = 0, bb = 0;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = this.b[s]; if (!p) continue;
      const t = p.toLowerCase(), i = (s >> 4) * 8 + (s & 7);
      const tbl = PST[t === 'k' && endgame ? 'ke' : t];
      if (isW(p)) { score += VAL[t] + tbl[i]; if (t === 'b') wb++; }
      else { score -= VAL[t] + tbl[(7 - (s >> 4)) * 8 + (s & 7)]; if (t === 'b') bb++; }
    }
    if (wb >= 2) score += 30; if (bb >= 2) score -= 30;
    // In won endgames, drive the losing king to the edge (helps mate with K+Q / K+R vs K)
    if (endgame) {
      const edge = sq => { const f = sq & 7, r = sq >> 4; return Math.max(3 - f, f - 4) + Math.max(3 - r, r - 4); };
      const dist = Math.max(Math.abs((this.kings.w & 7) - (this.kings.b & 7)), Math.abs((this.kings.w >> 4) - (this.kings.b >> 4)));
      if (score > 300) score += 10 * edge(this.kings.b) + 4 * (7 - dist);
      if (score < -300) score -= 10 * edge(this.kings.w) + 4 * (7 - dist);
    }
    return score;
  };

  const MATE = 100000;
  function order(ms, best) {
    for (const m of ms) m.o = (best && m.from === best.from && m.to === best.to && m.promo === best.promo) ? 1e6 : (m.captured ? 10 * VAL[m.captured.toLowerCase()] - VAL[m.piece.toLowerCase()] + 1000 : 0) + (m.promo ? 900 : 0);
    return ms.sort((a, b) => b.o - a.o);
  }

  P.quiesce = function (alpha, beta, ctx, qd) {
    ctx.nodes++;
    const sign = this.turn === 'w' ? 1 : -1;
    const stand = sign * this.evaluate();
    if (stand >= beta) return beta;
    if (alpha < stand) alpha = stand;
    if (qd > 6) return alpha;
    for (const m of order(this.moves(true))) {
      this.make(m);
      const sc = -this.quiesce(-beta, -alpha, ctx, qd + 1);
      this.unmake();
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  };

  P.negamax = function (depth, alpha, beta, ply, ctx) {
    if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) ctx.stop = true;
    if (ctx.stop) return 0;
    if (ply > 0 && (this.half >= 100 || this.keys.length && this.hist.length && this.repeatedInSearch())) return 0;
    const check = this.inCheck();
    if (check) depth++;
    if (depth <= 0) return this.quiesce(alpha, beta, ctx, 0);
    ctx.nodes++;
    const ms = this.moves();
    if (!ms.length) return check ? -MATE + ply : 0;
    const key = ply === 0 ? null : this.posKey();
    const ttBest = key ? ctx.tt.get(key) : ctx.rootBest;
    let best = null;
    for (const m of order(ms, ttBest)) {
      this.make(m);
      const sc = -this.negamax(depth - 1, -beta, -alpha, ply + 1, ctx);
      this.unmake();
      if (ctx.stop) return 0;
      if (sc > alpha) { alpha = sc; best = m; }
      if (alpha >= beta) break;
    }
    if (key && best) ctx.tt.set(key, best);
    return alpha;
  };
  P.repeatedInSearch = function () { // simple repetition check: same position two full moves ago
    const h = this.hist, n = h.length;
    if (n < 4) return false;
    const a = h[n - 1].m, b = h[n - 3].m, c = h[n - 2].m, d = h[n - 4].m;
    return a.from === b.to && a.to === b.from && c.from === d.to && c.to === d.from && !a.captured && !c.captured;
  };

  // Find the best move. opts: {timeMs, maxDepth, noise, scoreAll}. Score is from the side to move.
  P.search = function (opts) {
    opts = opts || {};
    const ctx = { nodes: 0, deadline: Date.now() + (opts.timeMs || 1000), stop: false, tt: new Map(), rootBest: null };
    const legal = this.moves();
    if (!legal.length) return null;
    let best = legal[0], bestScore = 0, depthDone = 0, scored = [];
    for (let d = 1; d <= (opts.maxDepth || 64); d++) {
      let alpha = -MATE - 1, dBest = null, list = [];
      for (const m of order(legal.slice(), ctx.rootBest)) {
        this.make(m);
        // scoreAll/noise: full window so every root move gets an exact score (easy levels)
        const sc = -this.negamax(d - 1, -MATE - 1, opts.scoreAll || opts.noise ? MATE + 1 : -alpha, 1, ctx);
        this.unmake();
        if (ctx.stop) break;
        list.push({ m, sc });
        if (sc > alpha) { alpha = sc; dBest = m; }
      }
      if (ctx.stop && d > 1) break;
      if (dBest) { best = dBest; bestScore = alpha; ctx.rootBest = dBest; depthDone = d; scored = list; }
      if (Math.abs(bestScore) > MATE - 1000) break;
      if (Date.now() > ctx.deadline) break;
    }
    scored.sort((a, b) => b.sc - a.sc);
    const top = scored.length ? scored[0].sc : bestScore;
    // Low levels: pick randomly among moves that are not much worse
    if (opts.noise && scored.length > 1) {
      const pool = scored.filter(x => x.sc >= bestScore - opts.noise);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      best = pick.m; bestScore = pick.sc;
    }
    const pv = this.pv(best, ctx, 6);
    return { top, move: best, san: this.san(best, legal), uci: sqName(best.from) + sqName(best.to) + (best.promo ? best.promo.toLowerCase() : ''), score: bestScore, depth: depthDone, nodes: ctx.nodes, scored: scored.map(x => ({ san: this.san(x.m, legal), uci: sqName(x.m.from) + sqName(x.m.to), sc: x.sc })), pv };
  };
  P.pv = function (first, ctx, n) {
    const out = [], made = [];
    let m = first;
    for (let i = 0; i < n && m; i++) {
      const legal = this.moves();
      if (!legal.find(x => x.from === m.from && x.to === m.to && x.promo === m.promo)) break;
      out.push(this.san(m, legal)); this.make(m); made.push(m);
      m = ctx.tt.get(this.posKey());
    }
    for (let i = 0; i < made.length; i++) this.unmake();
    return out;
  };

  Chess.START = START; Chess.VAL = VAL; Chess.MATE = MATE;
  Chess.sqName = sqName; Chess.sqIdx = sqIdx; Chess.colorOf = colorOf;
  root.Chess = Chess;
  if (typeof module !== 'undefined') module.exports = Chess;
})(typeof window !== 'undefined' ? window : globalThis);
