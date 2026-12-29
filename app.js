/* GM Camp: application logic */
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const PNAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const PVAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const LEVELS = {
  1: { name: 'Beginner', time: 300, noise: 250, elo: 800 },
  2: { name: 'Club player', time: 500, noise: 110, elo: 1200 },
  3: { name: 'Strong', time: 900, noise: 45, elo: 1550 },
  4: { name: 'Master', time: 1600, noise: 12, elo: 1850 },
  5: { name: 'GM Mode', time: 3000, noise: 0, elo: 2100 },
};
const THEMES = {
  any: 'Mixed (all themes)', hanging: 'Hanging pieces', fork: 'Forks', pin: 'Pins', discovered: 'Discovered attacks',
  mate1: 'Mate in 1', mate2: 'Mate in 2', mate3: 'Mate in 3+', backrank: 'Back-rank mate', sacrifice: 'Sacrifices',
  defense: 'Defence (only move)', long: 'Long calculation', promotion: 'Promotion', weak: 'My weakest themes'
};
const MATE = Chess.MATE;
const side = c => c === 'w' ? 'White' : 'Black';

// ---------- Storage ----------
const KEY = 'gmcamp-v1';
const blank = () => ({ start: Date.now(), pr: 1200, gr: 1200, solved: {}, theme: {}, days: {}, games: [], rush: { 3: 0, 5: 0 }, openings: {}, endgames: {} });
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = blank(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable: progress lasts this session only */ } };

function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => el.style.display = 'none', ms || 2200); }
function modal(html) { $('#modalBody').innerHTML = html; $('#modal').classList.add('on'); }
$('#modalX').onclick = () => $('#modal').classList.remove('on');
$('#modal').onclick = e => { if (e.target.id === 'modal') $('#modal').classList.remove('on'); };
function ask(text, yes) { modal(`<h3>${text}</h3><div class="row"><button class="btn pri" id="askY">Yes</button><button class="btn" id="askN">Cancel</button></div>`); $('#askY').onclick = () => { $('#modal').classList.remove('on'); yes(); }; $('#askN').onclick = () => $('#modal').classList.remove('on'); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- AI engine (Web Worker, main-thread fallback) ----------
const AI = (() => {
  let w = null, id = 0; const pend = {};
  try {
    w = new Worker('worker.js');
    w.onmessage = e => { const p = pend[e.data.id]; delete pend[e.data.id]; p && p(e.data.result); };
    w.onerror = () => { w = null; };
  } catch (e) { w = null; }
  return {
    search(fen, history, opts) {
      if (w) return new Promise(res => { const i = ++id; pend[i] = res; w.postMessage({ id: i, fen, history, opts }); });
      return new Promise(res => setTimeout(() => { const c = new Chess(fen); (history || []).forEach(u => c.move(u)); res(c.search(opts)); }, 20));
    }
  };
})();

// ---------- Board component ----------
class Board {
  constructor(el, onMove) {
    this.el = el; this.onMove = onMove; this.flip = false; this.game = null; this.movable = null;
    this.sel = null; this.last = null; this.marks = {}; this.arrows = [];
    this.squares = [];
    for (let i = 0; i < 64; i++) { const d = document.createElement('div'); d.className = 'sq'; el.appendChild(d); this.squares.push(d); }
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('viewBox', '0 0 8 8'); this.svg.classList.add('arrows'); el.appendChild(this.svg);
    el.addEventListener('pointerdown', e => this.down(e));
    window.addEventListener('pointermove', e => this.moveG(e));
    window.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  sqAt(x, y) {
    const r = this.el.getBoundingClientRect();
    if (x < r.left || y < r.top || x >= r.right || y >= r.bottom) return null;
    let c = Math.floor((x - r.left) / r.width * 8), rw = Math.floor((y - r.top) / r.height * 8);
    if (this.flip) { c = 7 - c; rw = 7 - rw; }
    return 'abcdefgh'[c] + (8 - rw);
  }
  set(game, movable) { this.game = game; this.movable = movable; this.sel = null; this.render(); }
  targets(from) { if (!this.game) return []; const f = Chess.sqIdx(from); return this.game.moves().filter(m => m.from === f).map(m => Chess.sqName(m.to)); }
  canMove(sq) { const p = this.game && this.game.get(sq); return p && this.movable && Chess.colorOf(p) === this.movable && this.game.turn === this.movable; }
  down(e) {
    const sq = this.sqAt(e.clientX, e.clientY); if (!sq || !this.game) return;
    e.preventDefault();
    if (this.sel && this.sel !== sq && this.targets(this.sel).includes(sq)) { const f = this.sel; this.sel = null; this.tryMove(f, sq); return; }
    if (this.canMove(sq)) {
      this.sel = sq; this.render();
      const p = this.game.get(sq);
      const g = document.createElement('div'); g.className = 'pc ghost ' + (Chess.colorOf(p)); g.textContent = GLYPH[p.toLowerCase()] + '\uFE0E';
      g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; document.body.appendChild(g);
      this.drag = { from: sq, g, moved: false };
      const idx = this.idxOf(sq); const pc = this.squares[idx].querySelector('.pc'); if (pc) pc.style.opacity = .35;
    } else { this.sel = null; this.render(); }
  }
  moveG(e) { if (!this.drag) return; this.drag.moved = true; this.drag.g.style.left = e.clientX + 'px'; this.drag.g.style.top = e.clientY + 'px'; }
  up(e) {
    if (!this.drag) return;
    const d = this.drag; this.drag = null; d.g.remove();
    const sq = this.sqAt(e.clientX, e.clientY);
    if (sq && sq !== d.from && this.targets(d.from).includes(sq)) { this.sel = null; this.tryMove(d.from, sq); }
    else this.render();
  }
  tryMove(from, to) {
    const p = this.game.get(from);
    const needPromo = p.toLowerCase() === 'p' && (to[1] === '8' || to[1] === '1');
    if (needPromo) return this.askPromo(Chess.colorOf(p), pr => this.onMove(from, to, pr));
    this.onMove(from, to);
  }
  askPromo(color, cb) {
    const o = document.createElement('div'); o.className = 'promo';
    for (const t of 'qrbn') { const b = document.createElement('button'); b.setAttribute('aria-label', 'Promote to ' + PNAME[t]); b.innerHTML = `<span class="pc ${color}">${GLYPH[t]}&#xFE0E;</span>`; b.onclick = ev => { ev.stopPropagation(); o.remove(); cb(t); }; o.appendChild(b); }
    o.addEventListener('pointerdown', ev => ev.stopPropagation());
    this.el.appendChild(o);
  }
  idxOf(sq) { let c = 'abcdefgh'.indexOf(sq[0]), r = 8 - +sq[1]; if (this.flip) { c = 7 - c; r = 7 - r; } return r * 8 + c; }
  render() {
    const g = this.game, tg = this.sel ? this.targets(this.sel) : [];
    let checkSq = null;
    if (g && g.inCheck()) checkSq = Chess.sqName(g.kings[g.turn]);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const fc = this.flip ? 7 - c : c, fr = this.flip ? 7 - r : r;
      const sq = 'abcdefgh'[fc] + (8 - fr), el = this.squares[r * 8 + c];
      const p = g ? g.get(sq) : null;
      let cls = 'sq ' + ((fc + fr) % 2 ? 'd' : 'l');
      if (this.last && (this.last[0] === sq || this.last[1] === sq)) cls += ' last';
      if (this.sel === sq) cls += ' sel';
      if (tg.includes(sq)) cls += p ? ' cap' : ' dot';
      if (checkSq === sq) cls += ' chk';
      if (this.marks[sq]) cls += ' ' + this.marks[sq];
      el.className = cls;
      let h = p ? `<span class="pc ${Chess.colorOf(p)}">${GLYPH[p.toLowerCase()]}&#xFE0E;</span>` : '';
      if (c === 0) h += `<span class="co r">${8 - fr}</span>`;
      if (r === 7) h += `<span class="co f">${'abcdefgh'[fc]}</span>`;
      el.innerHTML = h;
    }
    this.drawArrows();
  }
  xy(sq) { let c = 'abcdefgh'.indexOf(sq[0]), r = 8 - +sq[1]; if (this.flip) { c = 7 - c; r = 7 - r; } return [c + .5, r + .5]; }
  drawArrows() {
    let h = '<defs>';
    const cols = { g: '#3fbf7f', r: '#e84b4b', b: '#4b8bf0', y: '#e0b04a' };
    for (const k in cols) h += `<marker id="ah-${k}-${this.el.id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L10 5L0 10z" fill="${cols[k]}"/></marker>`;
    h += '</defs>';
    for (const a of this.arrows) {
      const [x1, y1] = this.xy(a.from), [x2, y2] = this.xy(a.to), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      const ex = x2 - dx / L * .32, ey = y2 - dy / L * .32;
      h += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${cols[a.c || 'g']}" stroke-width=".16" stroke-linecap="round" opacity=".85" marker-end="url(#ah-${a.c || 'g'}-${this.el.id})"/>`;
    }
    this.svg.innerHTML = h;
  }
  shake() { this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake'); }
  clearMarks() { this.marks = {}; this.arrows = []; }
}

// ---------- Position helpers (for the coach's explanations) ----------
function attackersOf(g, sq, color) { // pieces of 'color' attacking square sq
  const s = typeof sq === 'string' ? Chess.sqIdx(sq) : sq;
  const keepT = g.turn, keepEp = g.ep, keepP = g.b[s];
  const enemy = color === 'w' ? 'b' : 'w';
  if (!keepP || Chess.colorOf(keepP) === color) g.b[s] = enemy === 'w' ? 'P' : 'p';
  g.turn = color; g.ep = -1;
  const res = g.pseudo(true).filter(m => m.to === s && m.flag !== 'k' && m.flag !== 'q').map(m => m.piece.toLowerCase());
  g.turn = keepT; g.ep = keepEp; g.b[s] = keepP;
  return res;
}
function hangingPieces(g, color) {
  const enemy = color === 'w' ? 'b' : 'w', out = [];
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) { s += 7; continue; }
    const p = g.b[s]; if (!p || Chess.colorOf(p) !== color || p.toLowerCase() === 'k') continue;
    const atk = attackersOf(g, s, enemy); if (!atk.length) continue;
    const def = attackersOf(g, s, color);
    const minA = Math.min(...atk.map(t => PVAL[t]));
    if (!def.length || minA < PVAL[p.toLowerCase()]) out.push({ sq: Chess.sqName(s), t: p.toLowerCase() });
  }
  return out;
}
function nullMoveFen(g) { const f = g.fen().split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; return f.join(' '); }
function fmtScore(sc) {
  if (sc >= MATE) return 'Checkmate';
  if (sc > MATE - 1000) return 'Mate in ' + Math.ceil((MATE - sc) / 2);
  if (sc < -MATE + 1000) return 'Mated in ' + Math.ceil((MATE + sc) / 2);
  return (sc >= 0 ? '+' : '') + (sc / 100).toFixed(1);
}
const clampSc = s => Math.max(-2000, Math.min(2000, s));
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function explainMove(g, uci, score) {
  // g: position BEFORE the move. Returns a short reason in plain English.
  const c = new Chess(g.fen()); const me = c.turn, enemy = me === 'w' ? 'b' : 'w';
  const from = uci.slice(0, 2), to = uci.slice(2, 4), p = c.get(from), t = p.toLowerCase(), cap = c.get(to);
  const why = [];
  if (score > MATE - 1000) why.push(`leads to <b>mate in ${Math.ceil((MATE - score) / 2)}</b>`);
  const wasAttacked = attackersOf(c, from, enemy).length > 0 && hangingPieces(c, me).some(h => h.sq === from);
  const hangBefore = hangingPieces(c, me);
  const mv = c.move(uci); if (!mv) return '';
  if (mv.san.includes('#')) { why.length = 0; why.push('delivers <b>checkmate</b>'); }
  if (mv.flag === 'k' || mv.flag === 'q') why.push('<b>castles</b> the king to safety');
  if (cap) why.push(`captures the ${PNAME[cap.toLowerCase()]} on ${to}`);
  if (mv.promo) why.push('<b>promotes</b> the pawn');
  if (mv.san.includes('+')) why.push('gives <b>check</b>');
  if (mv.san.includes('#')) return why.join(', ');
  if (wasAttacked && !cap) why.push(`rescues the attacked ${PNAME[t]}`);
  // fork: the moved piece hits >= 2 valuable targets
  const tgts = [];
  const keepT = c.turn; c.turn = me; c.ep = -1;
  for (const m of c.pseudo(true)) if (m.from === Chess.sqIdx(to)) { const v = m.captured.toLowerCase(); if (v === 'k' || PVAL[v] > PVAL[t] || !attackersOf(c, m.to, enemy).length) tgts.push(PNAME[v] + ' on ' + Chess.sqName(m.to)); }
  c.turn = keepT;
  if (tgts.length >= 2) why.push(`creates a <b>double attack</b> on the ${list(tgts.slice(0, 3))}`);
  const hangAfter = hangingPieces(c, me).map(h => h.sq);
  const saved = hangBefore.filter(h => h.sq !== from && !hangAfter.includes(h.sq));
  if (saved.length && !why.length) why.push(`protects the ${PNAME[saved[0].t]} on ${saved[0].sq}`);
  if (!why.length && 'nb'.includes(t) && (from[1] === '1' || from[1] === '8') && g.full <= 15) why.push(`<b>develops</b> the ${PNAME[t]} to an active square`);
  if (!why.length && t === 'p' && ['d4', 'e4', 'd5', 'e5', 'c4', 'c5', 'f4', 'f5'].includes(to)) why.push('fights for the <b>centre</b>');
  if (!why.length && t === 'p') why.push('improves the pawn structure and gains space');
  if (!why.length && t === 'r') why.push('activates the rook (open file or key rank)');
  if (!why.length && t === 'k' && g.full > 25) why.push('activates the king for the endgame');
  if (!why.length) why.push(`improves the ${PNAME[t]}`);
  return why.join(', ');
}
function sanFromUci(fen, uci) { const c = new Chess(fen); const m = c.move(uci); return m ? m.san : uci; }
function pvText(startFen, pv) {
  if (!pv || !pv.length) return '';
  const c = new Chess(startFen); let out = c.turn === 'b' ? c.full + '…' : '';
  pv.forEach(s => { if (c.turn === 'w') out += ' ' + c.full + '.'; out += ' ' + s; c.move(s); });
  return out.trim();
}

// ---------- Navigation ----------
function show(v) {
  $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v));
  $$('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  if (v === 'home') renderHome(); if (v === 'stats') renderStats(); if (v === 'openings' && !OP.active) renderOpList(); if (v === 'endgames' && !EG.active) renderEgList();
  window.scrollTo(0, 0);
}
$$('nav.tabs button').forEach(b => b.onclick = () => show(b.dataset.v));

// ---------- Daily-programme task context ----------
let taskCtx = null; // {day, i}
function completeTask(kind) {
  if (!taskCtx) return;
  const d = CURRICULUM.find(x => x.day === taskCtx.day), t = d && d.tasks[taskCtx.i];
  if (!t || t.t !== kind) return;
  S.days[d.day] = S.days[d.day] || {}; S.days[d.day][taskCtx.i] = true; save();
  toast('✅ Day ' + d.day + ' task complete!', 2600);
  taskCtx = null;
}
const dayDone = d => d.tasks.every((_, i) => S.days[d.day] && S.days[d.day][i]);
const dayPct = d => d.tasks.filter((_, i) => S.days[d.day] && S.days[d.day][i]).length / d.tasks.length;
function currentDay() { const d = CURRICULUM.find(x => !dayDone(x)); return d ? d.day : 30; }
function taskLabel(t) {
  if (t.t === 'puzzle') return `🎯 ${t.n} tactics puzzles: ${THEMES[t.theme] || t.theme}`;
  if (t.t === 'opening') { const o = DATA.openings.find(x => x.id === t.id); return `📖 Master the line: ${o ? o.name : t.id}`; }
  if (t.t === 'endgame') { const o = DATA.endgames.find(x => x.id === t.id); return `♔ Endgame drill: ${o ? o.name : t.id}`; }
  if (t.t === 'game') { const o = t.from && DATA.openings.find(x => x.id === t.from); return `⚔️ Simulation vs Coach level ${t.level} (${LEVELS[t.level].name}), ${side(t.color)}, ${t.tc}${o ? ' · from ' + o.name : ''}`; }
  if (t.t === 'rush') return `⚡ ${t.min}-minute Puzzle Rush: target ${t.target} puzzles`;
  return '';
}
function startTask(day, i) {
  const d = CURRICULUM.find(x => x.day === day), t = d.tasks[i];
  taskCtx = { day, i }; $('#modal').classList.remove('on');
  if (t.t === 'puzzle') { show('tactics'); PZ.start(t.theme, t.n); }
  else if (t.t === 'rush') { show('tactics'); PZ.rush(t.min, t.target); }
  else if (t.t === 'opening') { show('openings'); OP.start(t.id); }
  else if (t.t === 'endgame') { show('endgames'); EG.start(t.id); }
  else if (t.t === 'game') { show('play'); $('#setLevel').value = t.level; $('#setColor').value = t.color; $('#setTc').value = t.tc; $('#setFrom').value = t.from ? 'op:' + t.from : ''; $('#setFen').value = ''; PLAY.start(); }
}
function openDay(day) {
  const d = CURRICULUM.find(x => x.day === day);
  modal(`<div class="muted small">Week ${d.week} · Day ${d.day}</div><h2>${esc(d.title)}</h2><div class="lesson">${esc(d.lesson)}</div><h3>Today's tasks</h3>` +
    d.tasks.map((t, i) => { const ok = S.days[day] && S.days[day][i]; return `<div class="task ${ok ? 'ok' : ''}"><div class="ck">${ok ? '✓' : ''}</div><div class="d">${taskLabel(t)}</div><button class="btn sm ${ok ? '' : 'pri'}" data-task="${i}">${ok ? 'Repeat' : 'Start'}</button></div>`; }).join(''));
  $$('#modalBody [data-task]').forEach(b => b.onclick = () => startTask(day, +b.dataset.task));
}
function renderHome() {
  const cd = currentDay(), done = CURRICULUM.filter(dayDone).length;
  $('#homeDay').textContent = done === 30 ? 'Programme complete 🏆' : 'Day ' + cd;
  $('#homePct').textContent = Math.round(done / 30 * 100) + '%';
  $('#homeBar').style.width = (done / 30 * 100) + '%';
  const d = CURRICULUM.find(x => x.day === cd);
  $('#homeToday').innerHTML = `<div style="margin-top:6px"><b>${esc(d.title)}</b></div><div class="small muted">${d.tasks.length} tasks · ${Math.round(dayPct(d) * 100)}% done</div><div class="row" style="margin-top:8px"><button class="btn pri" id="goToday">Open today's lesson</button></div>`;
  $('#goToday').onclick = () => openDay(cd);
  const weeks = { 1: 'Week 1: The Tactics Engine', 2: 'Week 2: Openings & Principles', 3: 'Week 3: Strategy, Attack & Defence', 4: 'Week 4: Endgames, Calculation & Final Exam' };
  let h = '';
  for (const w of [1, 2, 3, 4]) {
    h += `<div class="weekh">${weeks[w]}</div><div class="days">`;
    for (const x of CURRICULUM.filter(x => x.week === w)) h += `<div class="day ${dayDone(x) ? 'done' : ''} ${x.day === cd ? 'today' : ''}" data-day="${x.day}"><div class="n">Day ${x.day}${dayDone(x) ? ' ✓' : ''}</div><div class="t">${esc(x.title)}</div><div class="bar"><i style="width:${dayPct(x) * 100}%"></i></div></div>`;
    h += '</div>';
  }
  $('#dayGrid').innerHTML = h;
  $$('#dayGrid .day').forEach(el => el.onclick = () => openDay(+el.dataset.day));
  $('#hdrRating').textContent = Math.round(S.pr);
}

// ---------- PLAY MODE: vs the coach ----------
const PLAY = {
  board: null, g: null, startFen: null, history: [], sans: [], me: 'w', level: 3, tc: null, clocks: null, timer: null,
  thinking: false, over: true, coachOn: true, userBest: null, userBestP: null, stats: null, assisted: false, token: 0,
  init() {
    this.board = new Board($('#playBoard'), (f, t, p) => this.userMove(f, t, p));
    this.board.set(new Chess(), null);
    const sel = $('#setFrom');
    for (const o of DATA.openings) sel.insertAdjacentHTML('beforeend', `<option value="op:${o.id}">Opening: ${esc(o.name)}</option>`);
    for (const e of DATA.endgames) sel.insertAdjacentHTML('beforeend', `<option value="eg:${e.id}">Endgame: ${esc(e.name)}</option>`);
    $('#btnStart').onclick = () => { taskCtx = null; this.start(); };
    $('#btnNew').onclick = () => { this.stop(); $('#playSetup').style.display = ''; $('#playLive').style.display = 'none'; };
    $('#btnFlip').onclick = () => { this.board.flip = !this.board.flip; this.board.render(); this.renderClocks(); };
    $('#btnResign').onclick = () => { if (!this.over) ask('Resign this game?', () => this.finish(this.me === 'w' ? '0-1' : '1-0', 'you resigned')); };
    $('#btnUndo').onclick = () => this.undo();
    $('#btnHint').onclick = () => this.hint();
    $('#btnThreat').onclick = () => this.threat();
    $('#btnPgn').onclick = () => { const t = this.pgn(); (navigator.clipboard ? navigator.clipboard.writeText(t).then(() => toast('PGN copied')) : Promise.reject()).catch(() => modal(`<h3>PGN</h3><textarea style="width:100%;height:200px">${esc(t)}</textarea>`)); };
  },
  start() {
    this.stop();
    const lv = +$('#setLevel').value, col = $('#setColor').value, tc = $('#setTc').value, from = $('#setFrom').value;
    this.level = lv; this.me = col === 'r' ? (Math.random() < .5 ? 'w' : 'b') : col;
    this.coachOn = $('#setCoach').checked; this.assisted = false;
    let fen = Chess.START, pre = [], op = null;
    const custom = $('#setFen').value.trim();
    if (custom) { try { const t = new Chess(custom); if (t.kings.w < 0 || t.kings.b < 0) throw 0; fen = t.fen(); } catch (e) { toast('Invalid FEN'); return; } }
    else if (from.startsWith('op:')) { op = DATA.openings.find(x => x.id === from.slice(3)); pre = op.moves.split(' '); }
    else if (from.startsWith('eg:')) { fen = DATA.endgames.find(x => x.id === from.slice(3)).fen; }
    this.startFen = fen; this.g = new Chess(fen); this.history = []; this.sans = []; this.result = null; this.lastEngine = null;
    for (const s of pre) { const m = this.g.move(s); this.history.push(m.uci); this.sans.push(m.san); }
    if (tc && tc !== '0') { const [m, inc] = tc.split('+').map(Number); this.tc = { base: m * 60000, inc: inc * 1000 }; this.clocks = { w: m * 60000, b: m * 60000 }; } else { this.tc = null; this.clocks = null; }
    this.stats = { losses: [], best: 0, good: 0, inacc: 0, mist: 0, blun: 0 };
    this.over = false; this.board.flip = this.me === 'b'; this.board.last = null; this.board.clearMarks();
    $('#playSetup').style.display = 'none'; $('#playLive').style.display = '';
    $('#coachLog').innerHTML = '';
    this.say('gm', `Game on. You are playing <b>${side(this.me)}</b>${op ? ' from the <b>' + esc(op.name) + '</b> position' : ''}. ${this.tc ? 'The clock is running: manage your time.' : 'No clock: take your time to calculate.'}`);
    if (op) this.say('info', '<b>Plan in this position:</b> ' + esc(op.idea));
    this.renderMoves(); this.renderClocks(); this.setEval(0);
    this.lastTick = Date.now(); this.timer = setInterval(() => this.tick(), 100);
    this.next();
  },
  stop() { clearInterval(this.timer); this.token++; this.over = true; this.thinking = false; },
  tick() {
    if (!this.clocks || this.over) return;
    const now = Date.now(), dt = now - this.lastTick; this.lastTick = now;
    this.clocks[this.g.turn] -= dt;
    if (this.clocks[this.g.turn] <= 0) { this.clocks[this.g.turn] = 0; this.renderClocks(); this.finish(this.g.turn === 'w' ? '0-1' : '1-0', (this.g.turn === this.me ? 'you ran out of time' : 'the coach ran out of time')); return; }
    this.renderClocks();
  },
  renderClocks() {
    const f = ms => { if (ms == null) return '--:--'; const s = Math.max(0, ms) / 1000; return s < 20 ? s.toFixed(1) : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
    const topC = this.board.flip ? 'w' : 'b', botC = topC === 'w' ? 'b' : 'w';
    const top = $('#clkTop'), bot = $('#clkBot');
    top.textContent = this.clocks ? f(this.clocks[topC]) : '--:--'; bot.textContent = this.clocks ? f(this.clocks[botC]) : '--:--';
    top.className = 't' + (!this.over && this.g && this.g.turn === topC ? ' run' : '') + (this.clocks && this.clocks[topC] < 20000 ? ' low' : '');
    bot.className = 't' + (!this.over && this.g && this.g.turn === botC ? ' run' : '') + (this.clocks && this.clocks[botC] < 20000 ? ' low' : '');
    $('#botName').textContent = botC === this.me ? 'You' : `GM Coach · Level ${this.level}`; $('#topName').textContent = topC === this.me ? 'You' : `GM Coach · Level ${this.level}`;
  },
  say(cls, html) { $('#coachLog').insertAdjacentHTML('afterbegin', `<div class="msg ${cls}">${html}</div>`); },
  setEval(scWhite) { const v = clampSc(scWhite); const pct = 50 + 50 * Math.tanh(v / 450); $('#evalbar i').style.height = (this.board.flip ? 100 - pct : pct) + '%'; $('#evalbar').style.transform = this.board.flip ? 'rotate(180deg)' : ''; },
  renderMoves() {
    const c = new Chess(this.startFen); let h = '';
    this.sans.forEach((s, i) => { if (c.turn === 'w') h += `<span class="mn">${c.full}.</span> `; else if (i === 0) h += `<span class="mn">${c.full}…</span> `; h += `<span class="mv ${i === this.sans.length - 1 ? 'cur' : ''}">${s}</span> `; c.move(s); });
    $('#moveList').innerHTML = h || '<span class="muted">No moves yet.</span>';
    $('#moveList').scrollTop = 1e6;
  },
  engineTime() {
    let t = LEVELS[this.level].time;
    if (this.clocks) { const rem = this.clocks[this.g.turn]; t = Math.min(t, rem / 35 + this.tc.inc * .7); }
    return Math.max(120, t);
  },
  next() {
    if (this.over) return;
    this.board.set(this.g, this.g.turn === this.me ? this.me : null);
    const st = this.g.status();
    if (st) return this.finish(st === 'checkmate' ? (this.g.turn === 'w' ? '0-1' : '1-0') : '1/2-1/2', { checkmate: 'checkmate', stalemate: 'stalemate (draw)', insufficient: 'insufficient material (draw)', fifty: 'fifty-move rule (draw)', repetition: 'threefold repetition (draw)' }[st]);
    if (this.g.turn === this.me) {
      $('#playStatus').textContent = 'Your move';
      // analyse the player's position (best move) in the background
      const tok = this.token, fen = this.startFen, hist = this.history.slice();
      const t = this.clocks ? Math.min(900, this.engineTime()) : 900;
      this.userBest = null;
      this.userBestP = AI.search(fen, hist, { timeMs: t }).then(r => { if (tok === this.token) this.userBest = r; return r; });
    } else this.engineMove();
  },
  // Coach comment after its own move: its expected continuation + dangers to the player
  engineSay(m, r, verb) {
    if (!this.coachOn) return;
    const hang = hangingPieces(this.g, this.me);
    let txt = `${verb} <b>${m.san}</b>.`;
    if (r.pv && r.pv.length > 1) txt += ` <span class="muted">Expected continuation: ${esc(r.pv.slice(1, 4).join(' '))}</span>`;
    if (m.san.includes('+')) txt += ' <b>Check!</b> Your options: move the king, block, or capture the checking piece.';
    if (hang.length) txt += `<br>⚠️ Careful: your ${list(hang.map(h => PNAME[h.t] + ' on ' + h.sq))} ${hang.length > 1 ? 'are' : 'is'} in danger (attacked and not defended well enough).`;
    if (r.top > MATE - 1000) txt += `<br>🚨 I can see <b>mate in ${Math.ceil((MATE - r.top) / 2)}</b>. Can you find a defence?`;
    this.say('info', txt);
  },
  async engineMove() {
    this.thinking = true; $('#playStatus').textContent = 'Coach is thinking…';
    const tok = this.token, lv = LEVELS[this.level];
    const r = await AI.search(this.startFen, this.history, { timeMs: this.engineTime(), noise: lv.noise });
    if (tok !== this.token || this.over) return;
    this.thinking = false;
    const m = this.g.move(r.uci); this.history.push(m.uci); this.sans.push(m.san);
    if (this.clocks) this.clocks[m.piece === m.piece.toUpperCase() ? 'w' : 'b'] += this.tc.inc;
    this.board.last = [m.fromSq, m.toSq]; this.board.clearMarks();
    const engSide = this.me === 'w' ? 'b' : 'w';
    this.setEval(engSide === 'w' ? r.top : -r.top);
    this.renderMoves(); this.lastEngine = r;
    this.engineSay(m, r, 'I play');
    this.next();
  },
  async userMove(f, t, promo) {
    if (this.over || this.g.turn !== this.me || this.thinking) return;
    const before = new Chess(this.g.fen());
    const m = this.g.move({ from: f, to: t, promo });
    if (!m) return this.board.render();
    if (this.clocks) this.clocks[this.me] += this.tc.inc;
    this.history.push(m.uci); this.sans.push(m.san);
    this.board.last = [m.fromSq, m.toSq]; this.board.clearMarks(); this.board.set(this.g, null); this.renderMoves();
    if (this.coachOn) {
      const tok = this.token;
      const best = this.userBest || await this.userBestP;
      if (tok !== this.token) return;
      this.pendingReview = { before, m, best };
    }
    if (this.g.status()) { this.review(null); return this.next(); }
    // Engine reply; its search score also grades the player's move
    this.thinking = true; $('#playStatus').textContent = 'Coach is thinking…';
    const tok = this.token, lv = LEVELS[this.level];
    const r = await AI.search(this.startFen, this.history, { timeMs: this.engineTime(), noise: lv.noise });
    if (tok !== this.token || this.over) return;
    this.review(r);
    this.thinking = false;
    const em = this.g.move(r.uci); this.history.push(em.uci); this.sans.push(em.san);
    if (this.clocks) this.clocks[this.me === 'w' ? 'b' : 'w'] += this.tc.inc;
    this.board.last = [em.fromSq, em.toSq]; this.board.clearMarks();
    this.setEval(this.me === 'w' ? -r.top : r.top);
    this.renderMoves(); this.lastEngine = r;
    this.engineSay(em, r, 'I reply');
    this.next();
  },
  review(r) {
    const pr = this.pendingReview; this.pendingReview = null;
    if (!pr || !pr.best) return;
    const { before, m, best } = pr;
    let after;
    const st = this.g.status();
    if (st === 'checkmate') after = MATE; else if (st) after = 0; else if (r) after = -r.top; else return;
    const loss = Math.max(0, clampSc(best.top) - clampSc(after));
    const isBest = m.uci === best.uci || (after >= MATE - 1000 && best.top >= MATE - 1000) || loss <= 10;
    let cls, label;
    if (isBest) { cls = 'best'; label = 'Best'; this.stats.best++; }
    else if (loss <= 50) { cls = 'good'; label = 'Good'; this.stats.good++; }
    else if (loss <= 120) { cls = 'inacc'; label = 'Inaccuracy'; this.stats.inacc++; }
    else if (loss <= 300) { cls = 'mist'; label = 'Mistake'; this.stats.mist++; }
    else { cls = 'blun'; label = 'Blunder'; this.stats.blun++; }
    this.stats.losses.push(Math.min(loss, 1000));
    const badge = { best: 'b-best', good: 'b-good', inacc: 'b-inacc', mist: 'b-mist', blun: 'b-blun' }[cls];
    let h = `<span class="badge ${badge}">${label}</span><b>${m.san}</b> <span class="muted small">(eval: ${fmtScore(after)})</span>`;
    if (cls === 'best') h += `<br>This move ${explainMove(before, m.uci, best.top)}.`;
    else {
      h += `<br>Better was <b>${best.san}</b> (${fmtScore(best.top)}): it ${explainMove(before, best.uci, best.top)}.`;
      if (best.pv && best.pv.length > 1) h += `<br><span class="muted small">GM line: ${esc(pvText(before.fen(), best.pv))}</span>`;
      if (r && (cls === 'mist' || cls === 'blun')) {
        h += `<br>The punishment I have ready: <b>${r.san}</b>${r.pv && r.pv.length > 1 ? ' → ' + esc(r.pv.slice(1, 4).join(' ')) : ''}.`;
        const hang = hangingPieces(this.g, this.me);
        if (hang.length) h += ` Your move left your ${list(hang.map(x => PNAME[x.t] + ' on ' + x.sq))} without enough protection.`;
        h += '<br><i>Safety scan: before every move, check checks, captures and threats (CCT) for your opponent.</i>';
      }
    }
    this.say(cls, h);
    if (cls === 'mist' || cls === 'blun') { this.board.arrows = [{ from: best.uci.slice(0, 2), to: best.uci.slice(2, 4), c: 'g' }]; }
  },
  async hint() {
    if (this.over || this.g.turn !== this.me) return;
    this.assisted = true;
    const b = this.userBest || await this.userBestP; if (!b) return;
    this.board.arrows = [{ from: b.uci.slice(0, 2), to: b.uci.slice(2, 4), c: 'g' }]; this.board.render();
    this.say('gm', `💡 Hint: consider <b>${b.san}</b>, which ${explainMove(this.g, b.uci, b.top)}. <span class="muted small">(${fmtScore(b.top)})</span>`);
  },
  async threat() {
    if (this.over || this.g.turn !== this.me) return;
    if (this.g.inCheck()) return this.say('gm', 'You are in <b>check</b>: the biggest threat is already on the board. Deal with the check first.');
    const fen = nullMoveFen(this.g);
    const tc = new Chess(fen); const r = await AI.search(fen, [], { timeMs: 600 });
    if (!r) return;
    const base = this.lastEngine ? -this.lastEngine.top : 0; // rough current score from the opponent's side
    this.board.arrows = [{ from: r.uci.slice(0, 2), to: r.uci.slice(2, 4), c: 'r' }]; this.board.render();
    let txt;
    if (r.top > MATE - 1000) txt = `🚨 Your opponent threatens <b>mate</b>, starting with <b>${r.san}</b>! Priority: defend the king (cover the critical squares, trade off attackers, or give check first).`;
    else if (r.top - base >= 150) txt = `⚠️ Your opponent threatens <b>${r.san}</b> (it ${explainMove(tc, r.uci, r.top)}). Options: (1) move or protect the target, (2) block the line, or (3) <b>counterattack</b> with a bigger threat (a check or an attack on a more valuable piece).`;
    else txt = `No direct tactical threat (your opponent's idea: ${r.san}). Time to carry out your own plan: improve your worst piece or create a threat.`;
    this.assisted = true;
    this.say('gm', txt);
  },
  undo() {
    if (this.over || this.thinking || this.history.length < 2) return;
    // step back until it's the player's turn again
    this.token++;
    do { this.g.undo(); this.history.pop(); this.sans.pop(); } while (this.g.turn !== this.me && this.history.length);
    if (this.g.turn !== this.me) { this.next(); return; }
    this.assisted = true; this.board.last = null; this.board.clearMarks(); this.renderMoves();
    this.say('gm', '↩ Move taken back. Try to find a stronger move. <span class="muted small">(This game won\'t count for your rating.)</span>');
    this.next();
  },
  pgn() {
    const res = this.result || '*';
    const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const head = `[Event "GM Camp"]\n[Date "${date}"]\n[White "${this.me === 'w' ? 'You' : 'GM Coach L' + this.level}"]\n[Black "${this.me === 'b' ? 'You' : 'GM Coach L' + this.level}"]\n[Result "${res}"]\n` + (this.startFen !== Chess.START ? `[SetUp "1"]\n[FEN "${this.startFen}"]\n` : '');
    const c = new Chess(this.startFen); let body = '';
    this.sans.forEach((s, i) => { if (c.turn === 'w') body += c.full + '. '; else if (i === 0) body += c.full + '... '; body += s + ' '; c.move(s); });
    return head + '\n' + body + res;
  },
  finish(result, why) {
    if (this.over && this.result) return;
    clearInterval(this.timer); this.over = true; this.token++; this.thinking = false; this.result = result;
    this.board.set(this.g, null); this.renderClocks();
    const myScore = result === '1/2-1/2' ? .5 : ((result === '1-0') === (this.me === 'w') ? 1 : 0);
    const ls = this.stats.losses, acpl = ls.length ? ls.reduce((a, b) => a + b, 0) / ls.length : 0;
    const acc = Math.max(0, Math.min(100, Math.round(103 * Math.exp(-0.0105 * acpl) - 3)));
    let dr = 0;
    const rated = !this.assisted && this.startFen === Chess.START && this.sans.length >= 10;
    if (rated) { const exp = 1 / (1 + Math.pow(10, (LEVELS[this.level].elo - S.gr) / 400)); dr = Math.round(32 * (myScore - exp)); S.gr += dr; }
    S.games.unshift({ d: Date.now(), lv: this.level, me: this.me, res: result, sc: myScore, acc: this.coachOn ? acc : null, bl: this.stats.blun, mi: this.stats.mist, n: this.sans.length, tc: this.tc ? (this.tc.base / 60000) + '+' + (this.tc.inc / 1000) : '-' });
    S.games = S.games.slice(0, 60); save();
    $('#playStatus').textContent = myScore === 1 ? '🏆 You win!' : myScore === .5 ? '🤝 Draw' : 'The coach wins';
    const s = this.stats;
    let h = `<b>Game over: ${result}</b> (${why}).<br>`;
    if (this.coachOn && ls.length) h += `Your accuracy: <b>${acc}%</b> · Best ${s.best} · Good ${s.good} · Inaccuracies ${s.inacc} · Mistakes ${s.mist} · Blunders ${s.blun}.<br>`;
    h += rated ? `Game rating: ${Math.round(S.gr)} (${dr >= 0 ? '+' : ''}${dr}).` : '<span class="muted small">Not rated (hints/takebacks used, a custom start position, or fewer than 10 moves).</span>';
    if (this.coachOn) {
      if (s.blun > 1) h += '<br><b>GM note:</b> blunders are enemy number one. Run the safety scan on every move, and train the "Hanging pieces" theme.';
      else if (s.mist > 2) h += '<br><b>GM note:</b> your mistakes come in complicated positions. Calculate your candidate moves more carefully ("Long calculation" puzzles).';
      else if (myScore < 1) h += '<br><b>GM note:</b> a solid game. To win, look for moments to create threats and counterattacks.';
      else h += '<br><b>GM note:</b> excellent! Raise the coach\'s level.';
    }
    this.say('gm', h);
    if (taskCtx) completeTask('game');
  }
};

// ---------- TACTICS MODE ----------
const PZ = {
  board: null, list: [], idx: 0, cur: null, step: 0, g: null, failed: false, t0: 0, timer: null, mode: 'set', rushEnd: 0, strikes: 0, score: 0, target: 0, solvedCount: 0, need: 0,
  init() {
    this.board = new Board($('#pzBoard'), (f, t, p) => this.userMove(f, t, p));
    this.board.set(new Chess('8/8/8/8/8/8/8/8 w - - 0 1'), null);
    const sel = $('#pzTheme');
    for (const k in THEMES) { const n = k === 'any' || k === 'weak' ? DATA.puzzles.length : DATA.puzzles.filter(p => p.tags.includes(k)).length; if (n) sel.insertAdjacentHTML('beforeend', `<option value="${k}">${THEMES[k]}${k !== 'weak' ? ' (' + n + ')' : ''}</option>`); }
    $('#pzGo').onclick = () => { taskCtx = null; this.start(sel.value, 0); };
    $$('[data-rush]').forEach(b => b.onclick = () => { taskCtx = null; this.rush(+b.dataset.rush, 0); });
    $('#pzNext').onclick = () => this.next();
    $('#pzStop').onclick = () => this.stop();
    $('#pzHint').onclick = () => { if (!this.cur) return; this.failed = true; const u = this.cur.sol[this.step]; this.board.marks = { [u.slice(0, 2)]: 'hint' }; this.board.render(); };
    $('#pzShow').onclick = () => this.reveal();
    this.renderMenu();
  },
  renderMenu() { $('#rushBest').textContent = `Records: 3 min = ${S.rush[3] || 0} · 5 min = ${S.rush[5] || 0}`; $('#hdrRating').textContent = Math.round(S.pr); },
  pool(theme) {
    let pool;
    if (theme === 'weak') {
      const ts = Object.entries(S.theme).filter(([k, v]) => v.a >= 2 && THEMES[k]).sort((a, b) => a[1].s / a[1].a - b[1].s / b[1].a).slice(0, 3).map(x => x[0]);
      pool = ts.length ? DATA.puzzles.filter(p => p.tags.some(t => ts.includes(t))) : DATA.puzzles;
    } else pool = theme === 'any' ? DATA.puzzles : DATA.puzzles.filter(p => p.tags.includes(theme));
    if (!pool.length) pool = DATA.puzzles;
    // unsolved first, then closest to the player's rating
    return pool.slice().sort((a, b) => ((S.solved[a.fen] ? 1 : 0) - (S.solved[b.fen] ? 1 : 0)) || (Math.abs(a.r - S.pr) - Math.abs(b.r - S.pr) + (Math.random() - .5) * 300));
  },
  start(theme, n) {
    this.mode = 'set'; this.list = this.pool(theme); this.idx = -1; this.need = n || 0; this.solvedCount = 0;
    $('#pzMenu').style.display = 'none'; $('#pzPanel').style.display = '';
    $('#pzHint').style.display = ''; $('#pzShow').style.display = '';
    this.next();
  },
  rush(min, target) {
    this.mode = 'rush'; this.min = min; this.target = target || 0; this.score = 0; this.strikes = 0;
    this.list = DATA.puzzles.slice().sort((a, b) => a.r - b.r + (Math.random() - .5) * 250); this.idx = -1;
    this.rushEnd = Date.now() + min * 60000;
    $('#pzMenu').style.display = 'none'; $('#pzPanel').style.display = '';
    $('#pzHint').style.display = 'none'; $('#pzShow').style.display = 'none';
    this.next();
  },
  stop() { clearInterval(this.timer); this.cur = null; $('#pzMenu').style.display = ''; $('#pzPanel').style.display = 'none'; $('#pzClock').textContent = '0s'; $('#pzTurn').textContent = 'Tactics'; this.renderMenu(); this.board.set(new Chess('8/8/8/8/8/8/8/8 w - - 0 1'), null); },
  next() {
    clearInterval(this.timer);
    this.idx++;
    if (this.idx >= this.list.length) this.list = this.list.concat(this.list);
    this.cur = this.list[this.idx]; this.step = 0; this.failed = false; this.g = new Chess(this.cur.fen);
    const me = this.g.turn; this.me = me;
    this.board.flip = me === 'b'; this.board.last = null; this.board.clearMarks(); this.board.set(this.g, me);
    $('#pzTurn').textContent = side(me) + ' to move';
    $('#pzMsg').textContent = this.cur.tags.includes('defense') ? 'Critical position: find the only saving move.' : this.cur.tags.includes('mate') ? 'Find the mate!' : 'Find the best move.';
    $('#pzSub').textContent = this.mode === 'rush' ? '' : `Solution moves: ${(this.cur.sol.length + 1) / 2} · Themes: ${this.cur.tags.filter(t => THEMES[t]).map(t => THEMES[t]).join(', ') || 'tactics'}`;
    $('#pzExplain').innerHTML = ''; $('#pzNext').style.display = 'none';
    $('#pzMeta').textContent = this.mode === 'rush' ? '' : `Puzzle rating ~${this.cur.r}`;
    this.t0 = Date.now();
    this.timer = setInterval(() => this.tick(), 200); this.tick();
  },
  tick() {
    if (this.mode === 'rush') {
      const left = Math.max(0, this.rushEnd - Date.now());
      $('#pzClock').textContent = Math.floor(left / 60000) + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0');
      $('#pzScore').innerHTML = `Score <b>${this.score}</b> · ${'❤️'.repeat(3 - this.strikes)}${'🖤'.repeat(this.strikes)}`;
      if (!left) this.endRush('time is up');
    } else {
      $('#pzClock').textContent = Math.floor((Date.now() - this.t0) / 1000) + 's';
      $('#pzScore').textContent = this.need ? `Task: ${this.solvedCount}/${this.need}` : `Your rating: ${Math.round(S.pr)}`;
    }
  },
  userMove(f, t, promo) {
    if (!this.cur || this.g.turn !== this.me) return;
    const exp = this.cur.sol[this.step];
    const m = this.g.move({ from: f, to: t, promo });
    if (!m) return this.board.render();
    const mateOk = this.g.status() === 'checkmate'; // any mating move is accepted
    if (m.uci === exp || mateOk) {
      this.board.last = [m.fromSq, m.toSq]; this.board.clearMarks();
      this.step++;
      if (this.step >= this.cur.sol.length || mateOk) return this.solved();
      this.board.set(this.g, null);
      setTimeout(() => {
        const r = this.g.move(this.cur.sol[this.step]); this.step++;
        this.board.last = [r.fromSq, r.toSq]; this.board.set(this.g, this.me);
        $('#pzMsg').textContent = 'Correct! Keep going…';
      }, 380);
    } else {
      this.g.undo(); this.board.shake(); this.board.render();
      if (this.mode === 'rush') { this.strikes++; this.result(false); if (this.strikes >= 3) return this.endRush('3 mistakes'); return this.next(); }
      if (!this.failed) { this.failed = true; this.result(false); }
      $('#pzMsg').textContent = `✗ ${m.san} isn't the solution. Try again or show the solution.`;
    }
  },
  result(ok) {
    const c = this.cur, K = 20, exp = 1 / (1 + Math.pow(10, (c.r - S.pr) / 400));
    if (this.mode === 'set') S.pr = Math.max(400, S.pr + K * ((ok ? 1 : 0) - exp));
    for (const t of c.tags) { S.theme[t] = S.theme[t] || { a: 0, s: 0 }; S.theme[t].a++; if (ok) S.theme[t].s++; }
    if (ok) S.solved[c.fen] = 1;
    save(); $('#hdrRating').textContent = Math.round(S.pr);
  },
  solved() {
    clearInterval(this.timer);
    const sec = ((Date.now() - this.t0) / 1000).toFixed(1);
    this.board.set(this.g, null);
    if (this.mode === 'rush') { this.score++; this.result(true); return setTimeout(() => this.next(), 250); }
    if (!this.failed) { this.result(true); this.solvedCount++; }
    $('#pzMsg').innerHTML = this.failed ? '✓ Done (with help).' : `✅ Correct! Solved in <b>${sec} seconds</b>.`;
    this.explain();
    $('#pzNext').style.display = '';
    if (taskCtx && this.need && this.solvedCount >= this.need) completeTask('puzzle');
  },
  explain() {
    const c = new Chess(this.cur.fen), parts = [];
    const first = explainMove(c, this.cur.sol[0], this.cur.tags.includes('mate') ? MATE - this.cur.sol.length : 500);
    const line = pvText(this.cur.fen, this.cur.sol.map(u => { const s = sanFromUci(c.fen(), u); c.move(u); return s; }));
    parts.push(`<b>Solution:</b> ${esc(line)}`);
    parts.push(`<b>Idea:</b> the first move ${first}.`);
    if (this.cur.tags.includes('defense')) parts.push('In a difficult position a GM looks for the <i>only move</i>: every alternative loses material or gets mated.');
    $('#pzExplain').innerHTML = parts.join('<br>');
  },
  reveal() {
    if (!this.cur) return;
    if (!this.failed) { this.failed = true; this.result(false); }
    clearInterval(this.timer);
    this.g = new Chess(this.cur.fen); this.board.set(this.g, null);
    const u = this.cur.sol[0]; this.board.arrows = [{ from: u.slice(0, 2), to: u.slice(2, 4) }]; this.board.render();
    $('#pzMsg').textContent = 'Solution shown.'; this.explain(); $('#pzNext').style.display = '';
  },
  endRush(why) {
    clearInterval(this.timer); this.cur = null; this.board.set(this.g, null);
    const best = S.rush[this.min] || 0, rec = this.score > best;
    if (rec) S.rush[this.min] = this.score; save();
    $('#pzMsg').innerHTML = `⚡ Puzzle Rush over (${why}). Score: <b>${this.score}</b>${rec ? ' · 🏆 New record!' : ''}`;
    $('#pzSub').textContent = this.target ? (this.score >= this.target ? `Target of ${this.target} reached!` : `Target of ${this.target} not reached yet. Try again!`) : '';
    $('#pzNext').style.display = 'none';
    if (taskCtx && this.score >= this.target) completeTask('rush');
  }
};

// ---------- OPENINGS MODE ----------
const OP = {
  board: null, active: null, g: null, line: [], ply: 0, errors: 0,
  init() {
    this.board = new Board($('#opBoard'), (f, t, p) => this.userMove(f, t, p)); this.board.set(new Chess(), null);
    $('#opBack').onclick = () => { this.active = null; renderOpList(); };
    $('#opRestart').onclick = () => this.start(this.active.id);
    $('#opHint').onclick = () => { if (!this.active || this.ply >= this.line.length) return; this.errors++; const c = new Chess(this.g.fen()); const m = c.move(this.line[this.ply]); this.board.arrows = [{ from: m.fromSq, to: m.toSq }]; this.board.render(); };
    $('#opSim').onclick = () => { const id = this.active.id, s = this.active.side; show('play'); $('#setFrom').value = 'op:' + id; $('#setColor').value = s; $('#setFen').value = ''; $('#setTc').value = '0'; taskCtx = null; PLAY.start(); };
  },
  start(id) {
    const o = DATA.openings.find(x => x.id === id); this.active = o; this.line = o.moves.split(' '); this.ply = 0; this.errors = 0; this.g = new Chess();
    $('#opList').style.display = 'none'; $('#opPanel').style.display = ''; $('#opSim').style.display = 'none';
    $('#opTitle').textContent = o.name; this.board.flip = o.side === 'b'; this.board.last = null; this.board.clearMarks();
    $('#opMsg').textContent = `Play ${side(o.side)}'s moves from your repertoire.`;
    $('#opNote').innerHTML = '<b>Idea:</b> ' + esc(o.idea);
    this.step();
  },
  step() {
    this.renderMoves();
    $('#opProg').textContent = `${this.ply}/${this.line.length}`;
    if (this.ply >= this.line.length) return this.done();
    if (this.g.turn !== this.active.side) {
      this.board.set(this.g, null);
      setTimeout(() => { const m = this.g.move(this.line[this.ply]); this.board.last = [m.fromSq, m.toSq]; this.note(); this.ply++; this.step(); }, 450);
    } else this.board.set(this.g, this.active.side);
  },
  note() { const n = this.active.notes[this.ply]; if (n) $('#opNote').innerHTML = `<b>${esc(this.line[this.ply])}:</b> ${esc(n)}`; },
  userMove(f, t, p) {
    if (!this.active) return;
    const m = this.g.move({ from: f, to: t, promo: p }); if (!m) return;
    const want = this.line[this.ply].replace(/[+#]/g, '');
    if (m.san.replace(/[+#]/g, '') === want) {
      this.board.last = [m.fromSq, m.toSq]; this.board.clearMarks(); this.note(); this.ply++;
      $('#opMsg').textContent = '✓ Correct.'; this.step();
    } else {
      this.g.undo(); this.errors++; this.board.shake(); this.board.render();
      const c = new Chess(this.g.fen()); const ex = c.move(this.line[this.ply]);
      if (this.errors >= 2 && ex) { this.board.marks = { [ex.fromSq]: 'hint' }; this.board.render(); }
      $('#opMsg').textContent = `✗ ${m.san} isn't the repertoire move. ${this.errors >= 2 ? 'Hint: the highlighted piece.' : 'Remember the idea of the opening.'}`;
    }
  },
  renderMoves() { const c = new Chess(); let h = ''; this.line.slice(0, this.ply).forEach(s => { if (c.turn === 'w') h += `<span class="mn">${c.full}.</span> `; h += s + ' '; c.move(s); }); $('#opMoves').innerHTML = h || '<span class="muted">Moves will appear here.</span>'; },
  done() {
    this.board.set(this.g, null);
    const ok = this.errors <= 2;
    S.openings[this.active.id] = Math.max(S.openings[this.active.id] || 0, ok ? 2 : 1); save();
    $('#opMsg').innerHTML = ok ? `🏆 Line mastered (${this.errors} mistakes).` : `Line finished with ${this.errors} mistakes. Repeat it until you make 2 or fewer.`;
    $('#opSim').style.display = '';
    if (ok && taskCtx) completeTask('opening');
  }
};
function renderOpList() {
  $('#opList').style.display = ''; $('#opPanel').style.display = 'none'; $('#opTitle').textContent = 'Opening Repertoire'; $('#opProg').textContent = '';
  OP.board.set(new Chess(), null); OP.board.flip = false; OP.board.render(); $('#opMoves').innerHTML = '<span class="muted">Pick an opening to train. The coach plays your opponent\'s moves; you play your repertoire.</span>';
  $('#opList').innerHTML = DATA.openings.map(o => `<div class="it"><div><b>${esc(o.name)}</b> ${S.openings[o.id] === 2 ? '✅' : ''}<div class="small muted">${side(o.side)} · ${o.moves.split(' ').length} plies</div></div><button class="btn sm pri" data-op="${o.id}">Train</button></div>`).join('');
  $$('[data-op]').forEach(b => b.onclick = () => { taskCtx = null; OP.start(b.dataset.op); });
}

// ---------- ENDGAMES MODE ----------
const EG = {
  board: null, active: null, g: null, moves: 0, busy: false, token: 0, hist: [],
  init() {
    this.board = new Board($('#egBoard'), (f, t, p) => this.userMove(f, t, p)); this.board.set(new Chess(), null);
    $('#egBack').onclick = () => { this.active = null; this.token++; renderEgList(); };
    $('#egRestart').onclick = () => this.start(this.active.id);
    $('#egUndo').onclick = () => { if (this.busy || this.hist.length < 2 || this.ended) return; this.g.undo(); this.g.undo(); this.hist.splice(-2); this.moves--; this.board.last = null; this.board.set(this.g, this.active.side); };
    $('#egHint').onclick = async () => { if (this.busy || this.ended) return; this.busy = true; const r = await AI.search(this.active.fen, this.hist, { timeMs: 1200 }); this.busy = false; this.board.arrows = [{ from: r.uci.slice(0, 2), to: r.uci.slice(2, 4) }]; this.board.render(); $('#egMsg').textContent = `💡 Try ${r.san} (${fmtScore(r.top)}).`; };
  },
  start(id) {
    const e = DATA.endgames.find(x => x.id === id); this.active = e; this.g = new Chess(e.fen); this.moves = 0; this.hist = []; this.ended = false; this.token++; this.defTop = -1e9; this.lastPromo = false;
    $('#egList').style.display = 'none'; $('#egPanel').style.display = '';
    $('#egTitle').textContent = e.name; $('#egTip').innerHTML = '<b>Technique:</b> ' + esc(e.tip);
    $('#egMsg').textContent = e.goal === 'win' ? 'Goal: WIN (checkmate, or a promotion that wins).' : 'Goal: HOLD. Survive 30 moves or reach a draw.';
    this.board.flip = e.side === 'b'; this.board.last = null; this.board.clearMarks();
    this.loop();
  },
  async loop() {
    this.board.set(this.g, this.g.turn === this.active.side ? this.active.side : null);
    $('#egProg').textContent = `Move ${this.moves}`;
    if (this.check()) return;
    if (this.g.turn !== this.active.side) {
      this.busy = true; const tok = this.token;
      const r = await AI.search(this.active.fen, this.hist, { timeMs: 900 });
      if (tok !== this.token) return;
      this.busy = false;
      this.defTop = r.top; // score from the engine's (defender's) side
      const m = this.g.move(r.uci); this.hist.push(m.uci); this.board.last = [m.fromSq, m.toSq]; this.board.clearMarks();
      this.loop();
    }
  },
  userMove(f, t, p) {
    if (!this.active || this.busy || this.ended) return;
    const m = this.g.move({ from: f, to: t, promo: p }); if (!m) return;
    this.hist.push(m.uci); this.moves++; this.board.last = [m.fromSq, m.toSq]; this.board.clearMarks();
    this.lastPromo = !!m.promo; this.loop();
  },
  check() {
    const e = this.active, st = this.g.status(), me = e.side;
    const evMe = (me === 'w' ? 1 : -1) * this.g.evaluate();
    let ok = null, msg = '';
    if (e.goal === 'win') {
      if (st === 'checkmate' && this.g.turn !== me) { ok = true; msg = '🏆 Checkmate! Technique mastered.'; }
      else if (this.lastPromo && evMe > 700 && this.g.turn !== me) { ok = true; msg = '🏆 Promotion with a decisive advantage!'; }
      else if (st) { ok = false; msg = `✗ ${st === 'stalemate' ? 'Stalemate! The enemy king has no moves but is not in check.' : 'The position ended in a draw.'} Try again.`; }
      else if (this.defTop > 300) { ok = false; msg = '✗ The advantage is gone. Try again and follow the technique.'; }
      else if (this.moves >= 60) { ok = false; msg = '✗ Too slow (60 moves). Find a more efficient way.'; }
    } else {
      if (st && st !== 'checkmate') { ok = true; msg = '🤝 Draw reached! Perfect defence.'; }
      else if (st === 'checkmate') { ok = false; msg = '✗ Checkmated. Try again.'; }
      else if (evMe < -600) { ok = false; msg = '✗ Your opponent promoted. Try again and keep the opposition.'; }
      else if (this.moves >= 30) { ok = true; msg = '🤝 You held for 30 moves. Defence successful!'; }
    }
    if (ok === null) return false;
    this.ended = true; this.board.set(this.g, null); $('#egMsg').textContent = msg;
    if (ok) { S.endgames[e.id] = 1; save(); if (taskCtx) completeTask('endgame'); }
    return true;
  }
};
function renderEgList() {
  $('#egList').style.display = ''; $('#egPanel').style.display = 'none'; $('#egTitle').textContent = 'Endgame Drills'; $('#egProg').textContent = '';
  EG.board.flip = false; EG.board.last = null; EG.board.clearMarks(); EG.board.set(new Chess(DATA.endgames[0].fen), null);
  $('#egList').innerHTML = DATA.endgames.map(e => `<div class="it"><div><b>${esc(e.name)}</b> ${S.endgames[e.id] ? '✅' : ''}<div class="small muted">${e.goal === 'win' ? 'Win' : 'Hold'} · you play ${side(e.side)}</div></div><button class="btn sm pri" data-eg="${e.id}">Train</button></div>`).join('');
  $$('[data-eg]').forEach(b => b.onclick = () => { taskCtx = null; EG.start(b.dataset.eg); });
}

// ---------- STATS ----------
function renderStats() {
  const gs = S.games, wins = gs.filter(g => g.sc === 1).length, draws = gs.filter(g => g.sc === .5).length;
  const accs = gs.filter(g => g.acc != null).slice(0, 10).map(g => g.acc);
  const tiles = [
    ['Tactics rating', Math.round(S.pr)], ['Rating vs coach', Math.round(S.gr)], ['Puzzles solved', Object.keys(S.solved).length + '/' + DATA.puzzles.length],
    ['Days complete', CURRICULUM.filter(dayDone).length + '/30'], ['Games (W/D/L)', `${wins}/${draws}/${gs.length - wins - draws}`],
    ['Average accuracy (last 10)', accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) + '%' : '-'],
    ['Rush record 3/5 min', `${S.rush[3] || 0} / ${S.rush[5] || 0}`], ['Openings mastered', Object.values(S.openings).filter(v => v === 2).length + '/' + DATA.openings.length],
    ['Endgames mastered', Object.keys(S.endgames).length + '/' + DATA.endgames.length],
  ];
  $('#statTop').innerHTML = tiles.map(([k, v]) => `<div class="stat"><span class="small muted">${k}</span><b>${v}</b></div>`).join('');
  const th = Object.entries(S.theme).filter(([k]) => THEMES[k]).sort((a, b) => a[1].s / a[1].a - b[1].s / b[1].a);
  $('#statThemes').innerHTML = th.length ? '<table><tr><th>Theme</th><th>Solved/Tried</th><th>Accuracy</th></tr>' + th.map(([k, v]) => `<tr><td>${THEMES[k]}</td><td>${v.s}/${v.a}</td><td style="color:${v.s / v.a < .6 ? 'var(--bad)' : 'var(--good)'}">${Math.round(v.s / v.a * 100)}%</td></tr>`).join('') + '</table><p class="small muted">Your lowest-accuracy themes are at the top: aim "My weakest themes" practice there.</p>' : '<span class="muted">No data yet. Solve a few tactics puzzles.</span>';
  $('#statGames').innerHTML = gs.length ? '<table><tr><th>Date</th><th>Level</th><th>Colour</th><th>Result</th><th>Accuracy</th><th>Blunders</th></tr>' + gs.slice(0, 15).map(g => `<tr><td>${new Date(g.d).toLocaleDateString('en-GB')}</td><td>${g.lv}</td><td>${side(g.me)}</td><td>${g.sc === 1 ? 'Win' : g.sc === .5 ? 'Draw' : 'Loss'}</td><td>${g.acc != null ? g.acc + '%' : '-'}</td><td>${g.bl}</td></tr>`).join('') + '</table>' : '<span class="muted">No games yet.</span>';
}
$('#btnReset').onclick = () => ask('Delete all progress? This cannot be undone.', () => { S = blank(); save(); renderStats(); renderHome(); toast('Progress deleted'); });

// ---------- PWA ----------
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; $('#install').style.display = ''; });
$('#install').onclick = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#install').style.display = 'none'; };
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { /* preview frames block service workers */ }
}

PLAY.init(); PZ.init(); OP.init(); EG.init();
window.__gm = { PLAY, PZ, OP, EG, S: () => S }; // for automated tests
renderHome();
})();
