// ELEMENTAL CLASH — 기획: Claude × ChatGPT / 아트 데이터: ChatGPT / 코드: Claude
(() => {
'use strict';
const $ = s => document.querySelector(s);

// ================= ART (ChatGPT가 준 픽셀 격자와 팔레트) =================
const WALL_GRID = [
'aaaaaaaaaaaaaaaa','abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','abccbbbbbbbbccba',
'abccbbbbbbbbccba','abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','abbbeeeeeeeebbba',
'abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','abccbbbbbbbbccba','abccbbbbbbbbccba',
'abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','aaaaaaaaaaaaaaaa'];
const CRATE_GRID = [
'aaaaaaaaaaaaaaaa','abbbbbbbbbbbbbba','abccccccccccccba','abccccccccccccba',
'abccddddddddccba','abccbbbbbbbbccba','abccbbffffbbccba','abccbbffffbbccba',
'abccbbffffbbccba','abccbbffffbbccba','abccbbbbbbbbccba','abccddddddddccba',
'abccccccccccccba','abccccccccccccba','abbbbbbbbbbbbbba','aaaaaaaaaaaaaaaa'];
const TEX_PAL = {'.':'#171B29',a:'#252D40',b:'#46536A',c:'#71839A',d:'#A8BAC9',e:'#35D6CE',f:'#FF9A42'};
const AGENT_GRID = [
'......aaaa......','.....abccba.....','....abccccba....','....abddddba....',
'....abddddba....','....abccccba....','.....abccba.....','....aabbbbaa....',
'...aabbbbbbaa...','..aabbbbbbbbaa..','..abbbbbbbbbba..','..abbbbeebbbba..',
'..abbbbeebbbba..','...abbbbbbbba...','...abbbbbbbba...','....abbbbbba....',
'....abbbbbba....','....abbbbbba....','....aabbbbaa....','....aabbbbaa....',
'....aa....aa....','....aa....aa....','...aaa....aaa...','..aaa......aaa..'];
const CORE_GRID = ['...aa...','..abca..','.abccba.','abccccba','abccccba','.abccba.','..abca..','...aa...'];

const AGENTS = [
  {key:'ignis', name:'IGNIS', el:'불', color:'#FF663D', dark:'#C93632', hi:'#FFD16A',
   s:[{n:'플레임 월', d:'시야를 막는 화염 장벽', cd:16},{n:'버스트', d:'이속 증가 + 속박 해제', cd:12}], u:{n:'인페르노', d:'지정 지점 광역 폭발'}},
  {key:'nereus', name:'NEREUS', el:'물', color:'#39B9E8', dark:'#2363B5', hi:'#B5F4FF',
   s:[{n:'미스트', d:'시야를 막는 연막 구체', cd:16},{n:'리플렉트', d:'잠깐 총알·화염 무효', cd:14}], u:{n:'타이달', d:'전방 거대한 물결'}},
  {key:'verdant', name:'VERDANT', el:'풀', color:'#56C978', dark:'#26734D', hi:'#C1F58B',
   s:[{n:'바인 트랩', d:'밟으면 속박되는 덫', cd:14},{n:'리프 센서', d:'적 위치 탐지(연막 무시)', cd:16}], u:{n:'루트 프리즌', d:'주변 적 전부 속박'}},
];
const TEAMS = [{n:'A팀', c:'#55D9FF'}, {n:'B팀', c:'#FF65A8'}];

function gridCanvas(grid, pal) {
  const h = grid.length, w = grid[0].length, c = document.createElement('canvas');
  c.width = w; c.height = h; const x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = pal[grid[j][i]]; if (p) { x.fillStyle = p; x.fillRect(i, j, 1, 1); } }
  return c;
}
const TEX = { wall: gridCanvas(WALL_GRID, TEX_PAL), crate: gridCanvas(CRATE_GRID, TEX_PAL) };
const SPR = AGENTS.map(ag => TEAMS.map(t => gridCanvas(AGENT_GRID, {a:'#101522', b:ag.color, c:'#8295A9', d:t.c, e:'#293449'})));
const SPR_RED = gridCanvas(AGENT_GRID, {a:'#ff3b5c', b:'#ff3b5c', c:'#ff3b5c', d:'#ffd0d8', e:'#ff3b5c'});
const CORE = AGENTS.map(ag => gridCanvas(CORE_GRID, {a:'#100E19', b:ag.color, c:ag.hi}));
// 불꽃 프레임 (지피티 설명: 꼬리가 흔들리는 3프레임)
const FLAME = [0,1,2].map(f => { const c = document.createElement('canvas'); c.width = 8; c.height = 16; const x = c.getContext('2d');
  for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const cx = 3.5 + Math.sin(j * .7 + f * 2.1) * (16 - j) / 10, w = (j / 16) * 3.6 + .4;
    const dd = Math.abs(i - cx); if (dd < w) { x.fillStyle = dd < w * .35 && j > 5 ? '#FFD16A' : dd < w * .7 ? '#FF663D' : '#C93632'; x.fillRect(i, j, 1, 1); } }
  return c; });

// ================= MAP =================
const MAP_TOP = [
'########################',
'#..B.....#....#.....B..#',
'#........#....#........#',
'#..xx.......B......xx..#',
'#..x...##......##...x..#',
'#......#..x..x..#......#',
'###.#..#........#..#.###',
'#..........xx..........#',
'#..xx..#........#..xx..#',
'#......#..x..x..#......#',
'#.##..............##...#',
'#.......x......x.......#'];
const ROWS = MAP_TOP.concat(MAP_TOP.slice().reverse().map(r => [...r].reverse().join('').replace(/B/g, 'A')));
const MH = ROWS.length, MW = ROWS[0].length, MAP = [], SPAWN = [[], []];
ROWS.forEach((r, y) => MAP.push([...r].map((ch, x) => {
  if (ch === 'A') SPAWN[0].push({x: x + .5, y: y + .5}); if (ch === 'B') SPAWN[1].push({x: x + .5, y: y + .5});
  return ch === '#' ? 1 : ch === 'x' ? 2 : 0; })));
const CENTER = {x: 12, y: 12};

function solid(x, y) { const cx = Math.floor(x), cy = Math.floor(y); return cx < 0 || cy < 0 || cx >= MW || cy >= MH || MAP[cy][cx] > 0; }
function moveBody(p, dx, dy) {
  const r = .22;
  if (dx) { const nx = p.x + dx, ex = nx + Math.sign(dx) * r; if (!solid(ex, p.y - r) && !solid(ex, p.y + r)) p.x = nx; }
  if (dy) { const ny = p.y + dy, ey = ny + Math.sign(dy) * r; if (!solid(p.x - r, ey) && !solid(p.x + r, ey)) p.y = ny; }
}
function castRay(px, py, dx, dy, maxD) {
  let mx = Math.floor(px), my = Math.floor(py);
  const ddx = dx === 0 ? 1e30 : Math.abs(1 / dx), ddy = dy === 0 ? 1e30 : Math.abs(1 / dy);
  let sx, sy, sdx, sdy, side = 0, d = 0;
  if (dx < 0) { sx = -1; sdx = (px - mx) * ddx; } else { sx = 1; sdx = (mx + 1 - px) * ddx; }
  if (dy < 0) { sy = -1; sdy = (py - my) * ddy; } else { sy = 1; sdy = (my + 1 - py) * ddy; }
  for (let i = 0; i < 128; i++) {
    if (sdx < sdy) { d = sdx; sdx += ddx; mx += sx; side = 0; } else { d = sdy; sdy += ddy; my += sy; side = 1; }
    if (d > maxD) return {d: maxD, hit: 0};
    if (mx < 0 || my < 0 || mx >= MW || my >= MH) return {d, side, cell: 1, hit: 1};
    const c = MAP[my][mx]; if (c) return {d, side, cell: c, hit: 1};
  }
  return {d: maxD, hit: 0};
}
function rayDist(x, y, a, maxD) { return castRay(x, y, Math.cos(a), Math.sin(a), maxD).d; }
function distSeg(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1, vy = y2 - y1, l = vx * vx + vy * vy || 1;
  let t = ((px - x1) * vx + (py - y1) * vy) / l; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - x1 - vx * t, py - y1 - vy * t);
}
function segX(a, b, c, d) { // 두 선분 교차
  const r = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x); if (!r) return false;
  const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / r, u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / r;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
// 시야: 벽 + 연막 + 화염벽 (ignoreSmoke = 리프 센서 탐지)
function los(a, b, world, ignoreSmoke) {
  const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
  if (castRay(a.x, a.y, dx / dist, dy / dist, dist).hit) return false;
  if (ignoreSmoke) return true;
  for (const s of world.smokes) if (distSeg(s.x, s.y, a.x, a.y, b.x, b.y) < s.r) return false;
  for (const f of world.fws) if (segX(a, b, {x: f.x1, y: f.y1}, {x: f.x2, y: f.y2})) return false;
  return true;
}
// 총알 판정 (히트스캔): 머리 = 몸 중앙 좁은 폭
function shootRay(x, y, a, team, players, selfId) {
  const dx = Math.cos(a), dy = Math.sin(a), wall = castRay(x, y, dx, dy, 40).d;
  let best = null;
  for (const p of players) {
    if (!p.alive || p.id === selfId || p.team === team) continue;
    const rx = p.x - x, ry = p.y - y, t = rx * dx + ry * dy; if (t <= 0 || t > wall) continue;
    const perp = Math.abs(rx * dy - ry * dx);
    if (perp < .3 && (!best || t < best.t)) best = {id: p.id, head: perp < .095, t};
  }
  return {hit: best, wall};
}

// ================= AUDIO =================
let AC = null, NOISE = null;
function ac() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); NOISE = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (AC.state === 'suspended') AC.resume(); } catch (e) {} return AC; }
function sfx(type, vol = 1) {
  const A = AC; if (!A || vol < .03) return;
  try {
    const t = A.currentTime, g = A.createGain(); g.connect(A.destination);
    const tone = (f1, f2, dur, wave = 'square', v = .12) => { const o = A.createOscillator(); o.type = wave; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); o.start(t); o.stop(t + dur); };
    const noise = (dur, freq, v) => { const s = A.createBufferSource(); s.buffer = NOISE; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; s.connect(f); f.connect(g); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.start(t); s.stop(t + dur); };
    if (type === 'shot') noise(.09, 2600, .35);
    else if (type === 'hit') tone(900, 700, .06, 'square', .07);
    else if (type === 'head') tone(1500, 1900, .14, 'triangle', .2);
    else if (type === 'kill') tone(400, 1200, .25, 'sawtooth', .1);
    else if (type === 'boom') noise(.6, 500, .7);
    else if (type === 'ab') tone(300, 900, .25, 'sine', .15);
    else if (type === 'hurt') tone(180, 90, .15, 'sawtooth', .12);
    else if (type === 'core') tone(600, 1600, .3, 'sine', .18);
    else if (type === 'reload') tone(220, 330, .12, 'square', .05);
    else if (type === 'round') tone(500, 500, .4, 'triangle', .15);
  } catch (e) {}
}

// ================= STATE =================
const S = {
  name: '', agent: 0, sens: 1, myId: 'host', isHost: true, online: false,
  peer: null, conns: new Map(), conn: null, code: '', lobby: [], diff: 1,
  screen: 'menu', sim: null, W: null, inMatch: false,
};
try { const sv = JSON.parse(localStorage.getItem('eclash') || '{}'); S.name = sv.name || ''; S.agent = sv.agent || 0; S.sens = sv.sens || 1; } catch (e) {}
function save() { try { localStorage.setItem('eclash', JSON.stringify({name: S.name, agent: S.agent, sens: S.sens})); } catch (e) {} }

function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); $('#game').classList.toggle('on', id === 'game'); S.screen = id; }

// ================= SIMULATION (호스트 전용, 싱글에서도 사용) =================
const DIFF = [{react: .75, err: .07, turn: 3, burst: 3}, {react: .42, err: .035, turn: 5.5, burst: 4}, {react: .22, err: .018, turn: 9, burst: 5}];
function newSim(roster, diff) {
  const sim = {players: [], smokes: [], fws: [], traps: [], waves: [], blasts: [], core: null,
    phase: 'buy', phaseT: 3, round: 0, score: [0, 0], target: 4, time: 0, liveT: 0, coreSpawned: 0,
    kf: [], ev: [], win: -1, msg: '', diff, over: false};
  for (const r of roster) sim.players.push({id: r.id, name: r.name, team: r.team, agent: r.agent, bot: !!r.bot,
    x: 0, y: 0, a: 0, hp: 100, alive: true, ult: 0, tp: 0, eff: {root: 0, slow: 0, burst: 0, shield: 0, reveal: 0}, fl: 0, cd: [0, 0], ai: null, lastHurt: 0});
  startRound(sim);
  return sim;
}
function emit(sim, e) { sim.ev.push(e); handleEvent(e); }
function startRound(sim) {
  sim.round++; sim.phase = 'buy'; sim.phaseT = 3; sim.liveT = 0; sim.coreSpawned = 0; sim.core = null;
  sim.smokes = []; sim.fws = []; sim.traps = []; sim.waves = []; sim.blasts = []; sim.msg = '';
  const cnt = [0, 0];
  for (const p of sim.players) {
    const sp = SPAWN[p.team][cnt[p.team]++ % 3];
    p.x = sp.x + (cnt[p.team] > 3 ? .3 : 0); p.y = sp.y; p.a = p.team === 0 ? -Math.PI / 2 : Math.PI / 2;
    p.hp = 100; p.alive = true; p.tp++; p.cd = [0, 0]; for (const k in p.eff) p.eff[k] = 0;
    p.ai = {path: [], pathT: 0, react: 0, seen: null, seenT: -9, aimErr: 0, fireT: 0, shots: 0, pause: 0, strafe: 1, strafeT: 0, ammo: 25, reload: 0, goal: null, abT: 2 + Math.random() * 4};
  }
  emit(sim, {k: 'round'});
}
function teamAlive(sim, t) { return sim.players.filter(p => p.team === t && p.alive).length; }
function endRound(sim, w) {
  if (sim.phase !== 'live') return;
  sim.phase = 'end'; sim.phaseT = 3.5;
  if (w >= 0) { sim.score[w]++; sim.msg = TEAMS[w].n + ' 라운드 승리'; } else sim.msg = '무승부';
  for (const p of sim.players) p.ult = Math.min(100, p.ult + 15);
  if (w >= 0 && sim.score[w] >= sim.target) { sim.phase = 'over'; sim.phaseT = 8; sim.win = w; sim.msg = TEAMS[w].n + ' 최종 승리!'; }
}
function damage(sim, v, dmg, byId, kind, head) {
  if (!v.alive || sim.phase !== 'live') return;
  if (v.eff.shield > 0 && (kind === 'gun' || kind === 'fire')) { if (kind === 'gun') emit(sim, {k: 'block', v: v.id}); return; }
  v.hp -= dmg; v.lastHurt = sim.time;
  if (kind !== 'burn') emit(sim, {k: 'hit', v: v.id, by: byId, head: !!head});
  if (v.hp <= 0) {
    v.hp = 0; v.alive = false;
    const by = sim.players.find(p => p.id === byId);
    if (by && by.team !== v.team) by.ult = Math.min(100, by.ult + 25);
    sim.kf.push({by: by ? by.name : '?', bt: by ? by.team : 0, v: v.name, vt: v.team, head: !!head, kind, t: sim.time});
    if (sim.kf.length > 6) sim.kf.shift();
    emit(sim, {k: 'kill', by: byId, v: v.id, head: !!head});
    if (!teamAlive(sim, v.team)) endRound(sim, 1 - v.team);
  }
}
function applyHit(sim, byId, vId, head) {
  const by = sim.players.find(p => p.id === byId), v = sim.players.find(p => p.id === vId);
  if (!by || !v || !by.alive || by.team === v.team) return;
  damage(sim, v, head ? 150 : 35, byId, 'gun', head);
}
function ability(sim, id, k, x, y, a) {
  const p = sim.players.find(q => q.id === id); if (!p || !p.alive || sim.phase !== 'live') return;
  if (k === 3) { if (p.ult < 100) return; p.ult = 0; }
  if (typeof x === 'number' && Math.hypot(x - p.x, y - p.y) < 1.5) { p.x = x; p.y = y; }
  p.a = a;
  const dx = Math.cos(a), dy = Math.sin(a), ag = AGENTS[p.agent].key;
  const ahead = m => { const d = Math.max(.4, Math.min(m, rayDist(p.x, p.y, a, m + 1) - .4)); return {x: p.x + dx * d, y: p.y + dy * d}; };
  const enemies = sim.players.filter(q => q.alive && q.team !== p.team);
  if (ag === 'ignis') {
    if (k === 1) { const c = ahead(2.2), px = -dy * 2.2, py = dx * 2.2; sim.fws.push({x1: c.x + px, y1: c.y + py, x2: c.x - px, y2: c.y - py, t: 6, team: p.team, by: id}); }
    if (k === 2) { p.eff.burst = 3; p.eff.root = 0; p.eff.slow = 0; sim.traps = sim.traps.filter(t => t.team === p.team || Math.hypot(t.x - p.x, t.y - p.y) > 3); }
    if (k === 3) { const c = ahead(10); sim.blasts.push({x: c.x, y: c.y, t: 1.1, team: p.team, by: id}); }
  } else if (ag === 'nereus') {
    if (k === 1) { const c = ahead(7); sim.smokes.push({x: c.x, y: c.y, r: 1.4, t: 9}); }
    if (k === 2) p.eff.shield = 2.5;
    if (k === 3) sim.waves.push({x: p.x, y: p.y, dx, dy, t: 2, team: p.team, by: id, hit: []});
  } else {
    if (k === 1) { const c = ahead(1); sim.traps.push({x: c.x, y: c.y, team: p.team, by: id, arm: 1}); }
    if (k === 2) for (const q of enemies) if (Math.hypot(q.x - p.x, q.y - p.y) < 14) q.eff.reveal = 3.5;
    if (k === 3) for (const q of enemies) if (Math.hypot(q.x - p.x, q.y - p.y) < 7) { q.eff.root = 3; q.eff.reveal = 3; }
  }
  emit(sim, {k: 'ab', id, ab: k});
}
function stepSim(sim, dt) {
  sim.time += dt;
  sim.phaseT -= dt;
  if (sim.phase === 'buy' && sim.phaseT <= 0) { sim.phase = 'live'; sim.phaseT = 80; }
  else if (sim.phase === 'live') {
    sim.liveT += dt;
    if (sim.phaseT <= 0) { // 시간 종료: 생존 인원 → 체력 합
      const a = teamAlive(sim, 0), b = teamAlive(sim, 1);
      const ha = sim.players.filter(p => p.team === 0 && p.alive).reduce((s, p) => s + p.hp, 0), hb = sim.players.filter(p => p.team === 1 && p.alive).reduce((s, p) => s + p.hp, 0);
      endRound(sim, a !== b ? (a > b ? 0 : 1) : ha !== hb ? (ha > hb ? 0 : 1) : -1);
    }
  } else if (sim.phase === 'end' && sim.phaseT <= 0) startRound(sim);
  else if (sim.phase === 'over' && sim.phaseT <= 0 && !sim.over) { sim.over = true; matchOver(); return; }

  for (const p of sim.players) { for (const k in p.eff) p.eff[k] = Math.max(0, p.eff[k] - dt); p.fl = Math.max(0, p.fl - dt); }
  if (sim.phase === 'live') {
    for (const f of sim.fws) { f.t -= dt; for (const q of sim.players) if (q.alive && q.team !== f.team && distSeg(q.x, q.y, f.x1, f.y1, f.x2, f.y2) < .4) damage(sim, q, 35 * dt, f.by, q.eff.shield > 0 ? 'fire' : 'burn'); }
    for (const t of sim.traps) { t.arm -= dt; if (t.arm <= 0) for (const q of sim.players) if (q.alive && q.team !== t.team && Math.hypot(q.x - t.x, q.y - t.y) < .6) { q.eff.root = 2.5; q.eff.reveal = 3; t.dead = 1; emit(sim, {k: 'ab', id: t.by, ab: 9}); break; } }
    for (const w of sim.waves) {
      w.x += w.dx * 8 * dt; w.y += w.dy * 8 * dt; w.t -= dt; if (solid(w.x, w.y)) w.t = 0;
      for (const q of sim.players) if (q.alive && q.team !== w.team && !w.hit.includes(q.id) && Math.hypot(q.x - w.x, q.y - w.y) < .95) { w.hit.push(q.id); q.eff.slow = 2; damage(sim, q, 80, w.by, 'water'); }
    }
    for (const b of sim.blasts) { b.t -= dt; if (b.t <= 0) { emit(sim, {k: 'boom', x: b.x, y: b.y}); for (const q of sim.players) if (q.alive && q.team !== b.team && Math.hypot(q.x - b.x, q.y - b.y) < 2.6) damage(sim, q, 150, b.by, 'fire'); } }
    if ((sim.liveT > 12 && sim.coreSpawned === 0) || (sim.liveT > 45 && sim.coreSpawned === 1)) { if (!sim.core) sim.core = {x: CENTER.x, y: CENTER.y, el: Math.floor(Math.random() * 3)}; sim.coreSpawned++; }
    if (sim.core) for (const q of sim.players) if (q.alive && Math.hypot(q.x - sim.core.x, q.y - sim.core.y) < .7) { q.ult = Math.min(100, q.ult + 50); sim.core = null; emit(sim, {k: 'core', id: q.id}); break; }
  }
  for (const s of sim.smokes) s.t -= dt;
  sim.fws = sim.fws.filter(f => f.t > 0); sim.smokes = sim.smokes.filter(s => s.t > 0); sim.traps = sim.traps.filter(t => !t.dead);
  sim.waves = sim.waves.filter(w => w.t > 0); sim.blasts = sim.blasts.filter(b => b.t > 0);
  for (const p of sim.players) if (p.bot) botThink(sim, p, dt);
}

// ================= BOT AI =================
function bfs(sx, sy, gx, gy) {
  sx = Math.floor(sx); sy = Math.floor(sy); gx = Math.floor(gx); gy = Math.floor(gy);
  if (MAP[gy] === undefined || MAP[gy][gx]) return [];
  const prev = new Int16Array(MW * MH).fill(-1), q = [sy * MW + sx]; prev[q[0]] = q[0];
  while (q.length) { const c = q.shift(); if (c === gy * MW + gx) break; const cx = c % MW, cy = (c / MW) | 0;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + ox, ny = cy + oy, n = ny * MW + nx; if (!MAP[ny][nx] && prev[n] < 0) { prev[n] = c; q.push(n); } } }
  const path = []; let c = gy * MW + gx; if (prev[c] < 0) return [];
  while (c !== sy * MW + sx) { path.unshift({x: c % MW + .5, y: ((c / MW) | 0) + .5}); c = prev[c]; }
  return path;
}
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function botThink(sim, p, dt) {
  if (!p.alive) return;
  const ai = p.ai, D = DIFF[sim.diff] || DIFF[1];
  let target = null, td = 99;
  for (const q of sim.players) {
    if (!q.alive || q.team === p.team) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    const facing = Math.abs(angDiff(p.a, Math.atan2(q.y - p.y, q.x - p.x))) < 1.3 || d < 3 || sim.time - p.lastHurt < 1;
    if (d < 22 && (facing || q.eff.reveal > 0) && los(p, q, sim, q.eff.reveal > 0) && d < td) { target = q; td = d; }
  }
  if (sim.phase !== 'live') return;
  ai.abT -= dt;
  const ag = AGENTS[p.agent].key, cdOk = i => p.cd[i] <= 0, useAb = (k, a) => { if (k < 3) p.cd[k - 1] = AGENTS[p.agent].s[k - 1].cd; ability(sim, p.id, k, p.x, p.y, a); };
  p.cd[0] = Math.max(0, p.cd[0] - dt); p.cd[1] = Math.max(0, p.cd[1] - dt);
  if (ai.reload > 0) { ai.reload -= dt; if (ai.reload <= 0) ai.ammo = 25; }
  let spd = p.eff.root > 0 ? 0 : (p.eff.slow > 0 ? .5 : 1) * (p.eff.burst > 0 ? 1.6 : 1) * 2.9, mx = 0, my = 0;
  if (target) {
    if (ai.seen !== target.id) { ai.seen = target.id; ai.react = D.react * (.7 + Math.random() * .6); ai.aimErr = (Math.random() * 2 - 1) * D.err * 3; }
    ai.seenT = sim.time; ai.goal = {x: target.x, y: target.y};
    const want = Math.atan2(target.y - p.y, target.x - p.x) + ai.aimErr, da = angDiff(p.a, want);
    p.a += Math.sign(da) * Math.min(Math.abs(da), D.turn * dt);
    ai.aimErr *= Math.pow(.25, dt); ai.react -= dt;
    // 스킬 사용
    if (ai.abT <= 0) {
      ai.abT = 1.5 + Math.random() * 2;
      if (p.ult >= 100 && td < (ag === 'ignis' ? 10 : ag === 'nereus' ? 12 : 7)) useAb(3, want);
      else if (ag === 'ignis' && cdOk(0) && p.hp < 70) useAb(1, want);
      else if (ag === 'nereus' && cdOk(0) && p.hp < 60) useAb(1, want);
      else if (ag === 'nereus' && cdOk(1) && sim.time - p.lastHurt < .6) useAb(2, want);
    }
    if (ag === 'ignis' && p.eff.root > 0 && cdOk(1)) useAb(2, p.a);
    // 사격: 멈춰서 쏘기 (카운터 스트레이프)
    ai.fireT -= dt; ai.pause -= dt;
    if (ai.react <= 0 && Math.abs(da) < .08 && ai.reload <= 0) {
      if (ai.pause <= 0 && ai.fireT <= 0) {
        ai.fireT = .1; ai.shots++; ai.ammo--; p.fl = .06; emit(sim, {k: 'shot', id: p.id});
        const spread = .004 + Math.min(ai.shots, 6) * .012;
        const res = shootRay(p.x, p.y, p.a + (Math.random() * 2 - 1) * spread, p.team, sim.players, p.id);
        if (res.hit) applyHit(sim, p.id, res.hit.id, res.hit.head);
        if (ai.shots >= D.burst) { ai.shots = 0; ai.pause = .3 + Math.random() * .3; ai.aimErr = (Math.random() * 2 - 1) * D.err; }
        if (ai.ammo <= 0) { ai.reload = 2; }
      }
    } else if (ai.pause > 0 || Math.abs(da) > .3) {
      ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafeT = .4 + Math.random() * .6; ai.strafe *= -1; }
      mx = Math.cos(p.a + Math.PI / 2) * ai.strafe; my = Math.sin(p.a + Math.PI / 2) * ai.strafe; spd *= .7;
    }
  } else {
    ai.seen = null; ai.shots = 0;
    if (ai.ammo < 10 && ai.reload <= 0) ai.reload = 2;
    if (ai.abT <= 0) {
      ai.abT = 3 + Math.random() * 4;
      if (ag === 'verdant' && cdOk(1) && sim.time - ai.seenT > 5) useAb(2, p.a);
      else if (ag === 'verdant' && cdOk(0) && Math.random() < .5) useAb(1, p.a);
    }
    if (!ai.goal || Math.hypot(ai.goal.x - p.x, ai.goal.y - p.y) < .8 || sim.time - ai.seenT > 6 && ai.pathT <= 0) {
      const en = sim.players.filter(q => q.alive && q.team !== p.team);
      if (sim.core && Math.random() < .6) ai.goal = {x: sim.core.x - .5, y: sim.core.y - .5};
      else if (en.length && Math.random() < .5) { const e = en[Math.floor(Math.random() * en.length)]; ai.goal = {x: e.x, y: e.y}; }
      else { let gx, gy; do { gx = 1 + Math.random() * (MW - 2); gy = 1 + Math.random() * (MH - 2); } while (solid(gx, gy)); ai.goal = {x: gx, y: gy}; }
      ai.pathT = 0;
    }
    ai.pathT -= dt;
    if (ai.pathT <= 0) { ai.path = bfs(p.x, p.y, ai.goal.x, ai.goal.y); ai.pathT = .7; }
    const nxt = ai.path[0];
    if (nxt) {
      if (Math.hypot(nxt.x - p.x, nxt.y - p.y) < .3) ai.path.shift();
      const want = Math.atan2(nxt.y - p.y, nxt.x - p.x), da = angDiff(p.a, want);
      p.a += Math.sign(da) * Math.min(Math.abs(da), D.turn * 1.2 * dt);
      mx = Math.cos(want); my = Math.sin(want);
    }
  }
  if (spd && (mx || my)) moveBody(p, mx * spd * dt, my * spd * dt);
}

// ================= SNAPSHOT (네트워크 전송 형태) =================
const r2 = v => Math.round(v * 100) / 100;
function snapshot(sim) {
  return {ph: sim.phase, pt: r2(sim.phaseT), rn: sim.round, sc: sim.score, time: r2(sim.time), msg: sim.msg, win: sim.win,
    ps: sim.players.map(p => ({id: p.id, n: p.name, t: p.team, ag: p.agent, b: p.bot ? 1 : 0, x: r2(p.x), y: r2(p.y), a: r2(p.a), hp: Math.ceil(p.hp), al: p.alive ? 1 : 0, u: Math.floor(p.ult), tp: p.tp,
      e: [r2(p.eff.root), r2(p.eff.slow), r2(p.eff.burst), r2(p.eff.shield), r2(p.eff.reveal)], fl: p.fl > 0 ? 1 : 0})),
    sm: sim.smokes.map(s => [r2(s.x), r2(s.y), s.r, r2(s.t)]), fw: sim.fws.map(f => [r2(f.x1), r2(f.y1), r2(f.x2), r2(f.y2), f.team]),
    tr: sim.traps.map(t => [r2(t.x), r2(t.y), t.team]), wv: sim.waves.map(w => [r2(w.x), r2(w.y)]), bl: sim.blasts.map(b => [r2(b.x), r2(b.y), r2(b.t)]),
    core: sim.core ? [sim.core.x, sim.core.y, sim.core.el] : null, kf: sim.kf};
}
// 렌더용 월드 (호스트는 매 프레임 생성, 클라이언트는 받은 스냅샷)
function worldFrom(snap) {
  return {snap, smokes: snap.sm.map(s => ({x: s[0], y: s[1], r: s[2]})), fws: snap.fw.map(f => ({x1: f[0], y1: f[1], x2: f[2], y2: f[3], team: f[4]}))};
}

// ================= LOCAL PLAYER =================
const keys = new Set(); let mouseDown = false, mouseDX = 0;
const me = {x: 0, y: 0, a: 0, tp: -1, ammo: 25, reloadT: 0, fireT: 0, spray: 0, cd: [0, 0], speed: 0, kick: 0, bob: 0, hurtT: 0, hitT: 0, headT: 0, alive: true, sendT: 0};
const fx = []; // 클라이언트 이펙트 (폭발 등)
const rend = new Map(); // 다른 플레이어 보간 위치

function myP() { return S.W && S.W.snap.ps.find(p => p.id === S.myId); }
function handleEvent(e) {
  const mp = myP && S.W ? myP() : null;
  const pos = id => { const p = S.W && S.W.snap.ps.find(q => q.id === id); return p ? p : null; };
  const vol = (x, y) => Math.max(0, 1 - Math.hypot(x - me.x, y - me.y) / 22);
  if (e.k === 'shot') { if (e.id === S.myId) return; const p = pos(e.id); if (p) { const r = rend.get(e.id); if (r) r.fl = .06; sfx('shot', vol(p.x, p.y) * .8); } }
  else if (e.k === 'hit') { if (e.v === S.myId) { me.hurtT = .5; sfx('hurt'); } else if (e.by === S.myId && !S.isHost) {} }
  else if (e.k === 'kill') { if (e.by === S.myId || e.v === S.myId) sfx('kill'); }
  else if (e.k === 'boom') { fx.push({k: 'boom', x: e.x, y: e.y, t: .45}); sfx('boom', Math.max(.3, vol(e.x, e.y))); }
  else if (e.k === 'ab') { const p = pos(e.id); sfx('ab', p ? vol(p.x, p.y) : .5); }
  else if (e.k === 'core') sfx('core');
  else if (e.k === 'round') sfx('round');
  else if (e.k === 'block') { if (e.v !== S.myId) me.hitT = .1; }
}

function localStep(dt) {
  const W = S.W; if (!W) return;
  const snap = W.snap, P = snap.ps.find(p => p.id === S.myId);
  if (!P) return;
  if (P.tp !== me.tp) { me.tp = P.tp; me.x = P.x; me.y = P.y; me.a = P.a; me.ammo = 25; me.reloadT = 0; me.cd = [0, 0]; me.spray = 0; }
  me.alive = !!P.al;
  me.a += mouseDX * .0022 * S.sens; mouseDX = 0;
  if (keys.has('ArrowLeft')) me.a -= 2.6 * dt; if (keys.has('ArrowRight')) me.a += 2.6 * dt;
  me.cd[0] = Math.max(0, me.cd[0] - dt); me.cd[1] = Math.max(0, me.cd[1] - dt);
  me.hurtT = Math.max(0, me.hurtT - dt); me.hitT = Math.max(0, me.hitT - dt); me.headT = Math.max(0, me.headT - dt);
  me.kick = Math.max(0, me.kick - dt * 6);
  const live = snap.ph === 'live';
  let mx = 0, my = 0;
  if (me.alive && live) {
    const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    const ca = Math.cos(me.a), sa = Math.sin(me.a); mx = ca * f - sa * s; my = sa * f + ca * s;
    const l = Math.hypot(mx, my); if (l) { mx /= l; my /= l; }
    const e = P.e, walk = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const spd = e[0] > 0 ? 0 : 3.3 * (walk ? .45 : 1) * (e[1] > 0 ? .5 : 1) * (e[2] > 0 ? 1.6 : 1);
    const ox = me.x, oy = me.y; moveBody(me, mx * spd * dt, my * spd * dt);
    me.speed = Math.hypot(me.x - ox, me.y - oy) / dt;
  } else me.speed = 0;
  me.bob += me.speed * dt * 3;
  // 총
  me.fireT -= dt; me.spray = Math.max(0, me.spray - dt * .25);
  if (me.reloadT > 0) { me.reloadT -= dt; if (me.reloadT <= 0) me.ammo = 25; }
  if (me.alive && live) {
    if (keys.has('KeyR') && me.ammo < 25 && me.reloadT <= 0) { me.reloadT = 2; sfx('reload'); }
    if ((mouseDown || keys.has('KeyF')) && me.fireT <= 0 && me.reloadT <= 0) {
      if (me.ammo <= 0) { me.reloadT = 2; sfx('reload'); }
      else {
        me.fireT = .1; me.ammo--; me.kick = 1;
        const spread = currentSpread(); me.spray = Math.min(.08, me.spray + .013);
        const res = shootRay(me.x, me.y, me.a + (Math.random() * 2 - 1) * spread, P.t, othersForHit(), S.myId);
        sfx('shot', .9);
        if (res.hit) { me.hitT = .15; if (res.hit.head) { me.headT = .3; sfx('head'); } else sfx('hit'); }
        send({t: 'fire', hit: res.hit ? res.hit.id : null, head: res.hit ? res.hit.head : false});
      }
    }
    const ag = AGENTS[P.ag];
    for (const [code, k] of [['KeyE', 1], ['KeyQ', 2], ['KeyX', 3]]) if (keys.has(code)) {
      keys.delete(code);
      if (k < 3 && me.cd[k - 1] <= 0) { me.cd[k - 1] = ag.s[k - 1].cd; send({t: 'ab', k, x: me.x, y: me.y, a: me.a}); }
      if (k === 3 && P.u >= 100) send({t: 'ab', k, x: me.x, y: me.y, a: me.a});
    }
  }
  // 위치 동기화
  me.sendT -= dt;
  if (S.isHost) { const sp = S.sim.players.find(p => p.id === S.myId); if (sp && sp.alive) { sp.x = me.x; sp.y = me.y; sp.a = me.a; } }
  else if (me.sendT <= 0) { me.sendT = 1 / 30; send({t: 'st', x: r2(me.x), y: r2(me.y), a: r2(me.a)}); }
  // 보간
  for (const p of snap.ps) {
    if (p.id === S.myId) continue;
    let r = rend.get(p.id); if (!r || r.tp !== p.tp) { r = {x: p.x, y: p.y, a: p.a, tp: p.tp, fl: 0}; rend.set(p.id, r); }
    const k = Math.min(1, dt * 14); r.x += (p.x - r.x) * k; r.y += (p.y - r.y) * k; r.a = p.a; r.fl = Math.max(0, r.fl - dt); if (p.fl && S.isHost) r.fl = Math.max(r.fl, .03);
  }
  for (const f of fx) f.t -= dt; for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t <= 0) fx.splice(i, 1);
}
function currentSpread() { const walk = keys.has('ShiftLeft') || keys.has('ShiftRight'); return .004 + Math.min(1, me.speed / 3.3) * (walk ? .02 : .07) + me.spray; }
function othersForHit() { return S.W.snap.ps.filter(p => p.id !== S.myId).map(p => { const r = rend.get(p.id) || p; return {id: p.id, team: p.t, alive: !!p.al, x: r.x, y: r.y}; }); }

// 행동 전송 (호스트면 바로 시뮬레이션에 적용)
function send(msg) {
  if (S.isHost) hostHandle(S.myId, msg);
  else if (S.conn && S.conn.open) S.conn.send(msg);
}
function hostHandle(id, m) {
  const sim = S.sim;
  if (m.t === 'hello') return;
  if (m.t === 'pref') { const l = S.lobby.find(p => p.id === id); if (l && !S.inMatch) { if (m.agent != null) l.agent = m.agent | 0; if (m.swap) { const nt = 1 - l.team; if (S.lobby.filter(p => p.team === nt).length < 3) l.team = nt; } broadcastLobby(); } return; }
  if (!sim) return;
  const p = sim.players.find(q => q.id === id); if (!p) return;
  if (m.t === 'st') { if (p.alive && Math.hypot(m.x - p.x, m.y - p.y) < 3) { p.x = m.x; p.y = m.y; } p.a = m.a; }
  else if (m.t === 'fire') { if (!p.alive || sim.phase !== 'live') return; p.fl = .06; emit(sim, {k: 'shot', id}); if (m.hit) applyHit(sim, id, m.hit, !!m.head); }
  else if (m.t === 'ab') ability(sim, id, m.k | 0, m.x, m.y, m.a);
}

// ================= RENDER =================
const cv = $('#cv'), ctx = cv.getContext('2d'), RW = 640, RH = 360, zbuf = new Float32Array(RW);
ctx.imageSmoothingEnabled = false;
const ceilG = ctx.createLinearGradient(0, 0, 0, RH / 2); ceilG.addColorStop(0, '#0b0c14'); ceilG.addColorStop(1, '#1c2234');
const floorG = ctx.createLinearGradient(0, RH / 2, 0, RH); floorG.addColorStop(0, '#191d2b'); floorG.addColorStop(1, '#34394F');

function render() {
  const W = S.W; if (!W) return;
  const snap = W.snap, P = snap.ps.find(p => p.id === S.myId); if (!P) return;
  const cx = me.x, cy = me.y, dirX = Math.cos(me.a), dirY = Math.sin(me.a), plX = -dirY * .66, plY = dirX * .66;
  ctx.fillStyle = ceilG; ctx.fillRect(0, 0, RW, RH / 2); ctx.fillStyle = floorG; ctx.fillRect(0, RH / 2, RW, RH / 2);
  // 벽
  for (let x = 0; x < RW; x++) {
    const c = 2 * x / RW - 1, rdx = dirX + plX * c, rdy = dirY + plY * c, r = castRay(cx, cy, rdx, rdy, 32), d = Math.max(r.d, .05);
    zbuf[x] = d; if (!r.hit) continue;
    const lh = RH / d, top = (RH - lh) / 2;
    let wx = r.side === 0 ? cy + r.d * rdy : cx + r.d * rdx; wx -= Math.floor(wx);
    ctx.drawImage(r.cell === 2 ? TEX.crate : TEX.wall, Math.min(15, (wx * 16) | 0), 0, 1, 16, x, top, 1, lh);
    const sh = (r.side ? .25 : 0) + Math.min(.72, d / 15);
    if (sh > .02) { ctx.fillStyle = `rgba(8,9,16,${sh})`; ctx.fillRect(x, top, 1, lh); }
  }
  // 스프라이트
  const invDet = 1 / (plX * dirY - dirX * plY);
  const proj = (wx, wy) => { const rx = wx - cx, ry = wy - cy; return {tx: invDet * (dirY * rx - dirX * ry), ty: invDet * (-plY * rx + plX * ry)}; };
  const list = [];
  const add = (x, y, draw) => { const p = proj(x, y); if (p.ty > .15) list.push({p, draw}); };
  const bill = (p, wH, wW, elev, col) => {
    const sx = RW / 2 * (1 + p.tx / p.ty), hp = RH / p.ty * wH, wp = RH / p.ty * wW, floorY = RH / 2 + RH / 2 / p.ty, top = floorY - hp - RH / p.ty * elev;
    const x0 = sx - wp / 2, xs = Math.max(0, Math.floor(x0)), xe = Math.min(RW, Math.ceil(sx + wp / 2));
    for (let x = xs; x < xe; x++) if (p.ty < zbuf[x]) col(x, top, hp, (x - x0) / wp);
    return {sx, top, hp};
  };
  const fog = d => Math.min(.7, d / 15);
  const t = performance.now() / 1000;
  for (const q of snap.ps) {
    if (q.id === S.myId || !q.al) continue;
    const r = rend.get(q.id) || q, img = SPR[q.ag][q.t], ally = q.t === P.t;
    add(r.x, r.y, p => {
      const b = bill(p, .95, .63, 0, (x, top, h, u) => { ctx.drawImage(img, Math.min(15, (u * 16) | 0), 0, 1, 24, x, top, 1, h); const f = fog(p.ty); if (f > .05) { ctx.fillStyle = `rgba(8,9,16,${f})`; ctx.fillRect(x, top, 1, h); } });
      if (q.e[3] > 0) { ctx.strokeStyle = 'rgba(181,244,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(b.sx, b.top + b.hp / 2, b.hp * .4, b.hp * .55, 0, 0, 7); ctx.stroke(); }
      if (q.e[0] > 0) { ctx.fillStyle = 'rgba(86,201,120,.55)'; ctx.fillRect(b.sx - b.hp * .3, b.top + b.hp * .8, b.hp * .6, b.hp * .2); }
      if (r.fl > 0) { ctx.fillStyle = '#FFD16A'; ctx.fillRect(b.sx + b.hp * .15, b.top + b.hp * .45, Math.max(2, b.hp * .1), Math.max(2, b.hp * .1)); }
      const ci = Math.max(0, Math.min(RW - 1, Math.round(b.sx)));
      if (ally && p.ty < zbuf[ci] + .5) { ctx.fillStyle = TEAMS[q.t].c; ctx.font = '700 10px "Chakra Petch",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(q.n, b.sx, b.top - 4); }
    });
  }
  if (snap.core) { const [x, y, el] = snap.core; add(x, y, p => { bill(p, .32, .32, .3 + Math.sin(t * 3) * .06, (X, top, h, u) => ctx.drawImage(CORE[el], Math.min(7, (u * 8) | 0), 0, 1, 8, X, top, 1, h)); }); }
  for (const s of W.smokes) add(s.x, s.y, p => bill(p, s.r * 2, s.r * 2, -s.r + .5, (x, top, h, u) => { const k = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)); ctx.fillStyle = 'rgba(120,170,205,.95)'; ctx.fillRect(x, top + h / 2 * (1 - k), 1, h * k); }));
  for (const f of W.fws) for (let i = 0; i <= 10; i++) { const x = f.x1 + (f.x2 - f.x1) * i / 10, y = f.y1 + (f.y2 - f.y1) * i / 10, fr = FLAME[((t * 8 + i) | 0) % 3];
    add(x, y, p => bill(p, 1.05, .55, 0, (X, top, h, u) => ctx.drawImage(fr, Math.min(7, (u * 8) | 0), 0, 1, 16, X, top, 1, h))); }
  for (const tr of snap.tr) { const mine = tr[2] === P.t; if (!mine && Math.hypot(tr[0] - cx, tr[1] - cy) > 1.6) continue;
    add(tr[0], tr[1], p => bill(p, .1, .5, 0, (x, top, h) => { ctx.fillStyle = mine ? '#56C978' : 'rgba(86,201,120,.35)'; ctx.fillRect(x, top, 1, h); })); }
  for (const w of snap.wv) add(w[0], w[1], p => bill(p, 1.1, 1.7, 0, (x, top, h, u) => { const k = Math.sin(u * Math.PI); ctx.fillStyle = 'rgba(57,185,232,.85)'; ctx.fillRect(x, top + h * (1 - k), 1, h * k); ctx.fillStyle = '#B5F4FF'; ctx.fillRect(x, top + h * (1 - k), 1, 2); }));
  for (const b of snap.bl) add(b[0], b[1], p => bill(p, 2.2, .5 + (1.1 - b[2]) * 4, 0, (x, top, h) => { ctx.fillStyle = `rgba(255,102,61,${.25 + .2 * Math.sin(t * 20)})`; ctx.fillRect(x, top, 1, h); }));
  for (const f of fx) if (f.k === 'boom') add(f.x, f.y, p => bill(p, 2.4, 5, 0, (x, top, h, u) => { const k = Math.sin(u * Math.PI); ctx.fillStyle = `rgba(255,${150 + 100 * k | 0},80,${f.t * 1.8})`; ctx.fillRect(x, top + h * (1 - k), 1, h * k); }));
  list.sort((a, b) => b.p.ty - a.p.ty); for (const s of list) s.draw(s.p);
  // 리프 센서 탐지: 벽 너머로 실루엣
  for (const q of snap.ps) { if (!q.al || q.t === P.t || q.e[4] <= 0) continue; const r = rend.get(q.id) || q, p = proj(r.x, r.y); if (p.ty < .2) continue;
    const sx = RW / 2 * (1 + p.tx / p.ty), hp = RH / p.ty * .95; ctx.globalAlpha = .5 + .2 * Math.sin(t * 10); ctx.drawImage(SPR_RED, sx - hp * .33, RH / 2 + RH / 2 / p.ty - hp, hp * .66, hp); ctx.globalAlpha = 1; }
  // 연막 안
  for (const s of W.smokes) if (Math.hypot(s.x - cx, s.y - cy) < s.r) { ctx.fillStyle = 'rgba(120,170,205,.9)'; ctx.fillRect(0, 0, RW, RH); }
  drawGun(P); drawHUD(snap, P);
}
function drawGun(P) {
  if (!me.alive) return;
  const ag = AGENTS[P.ag], bx = Math.sin(me.bob) * 6, by = Math.abs(Math.cos(me.bob)) * 5 + me.kick * 10 + (me.reloadT > 0 ? 60 * Math.sin(Math.min(1, (2 - me.reloadT) / 2) * Math.PI) : 0);
  const X = 335 + bx, Y = 236 + by;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, w, h); };
  R(30, 40, 150, 70, '#100E19'); R(34, 44, 142, 62, '#46536A'); R(34, 44, 142, 10, '#71839A');
  R(0, 52, 40, 24, '#100E19'); R(4, 56, 34, 16, '#252D40');
  R(60, 60, 100, 6, ag.color); R(60, 60, 100, 2, ag.hi);
  R(120, 100, 40, 60, '#100E19'); R(124, 100, 32, 60, '#252D40');
  R(80, 30, 50, 14, '#100E19'); R(84, 33, 42, 8, '#35D6CE');
  if (me.fireT > .04) { ctx.fillStyle = '#FFD16A'; ctx.beginPath(); ctx.arc(X + 2, Y + 64, 14 + Math.random() * 6, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X + 2, Y + 64, 6, 0, 7); ctx.fill(); }
}
function txt(s, x, y, size, color, align = 'left') { ctx.font = `700 ${size}px "Chakra Petch",sans-serif`; ctx.textAlign = align; ctx.fillStyle = '#000a'; ctx.fillText(s, x + 1, y + 1); ctx.fillStyle = color; ctx.fillText(s, x, y); }
function drawHUD(snap, P) {
  const ag = AGENTS[P.ag];
  // 크로스헤어 (지피티 HUD 스타일)
  const aim = shootRay(me.x, me.y, me.a, P.t, othersForHit(), S.myId).hit;
  const gap = 3 + currentSpread() * 160, cxh = RW / 2, cyh = RH / 2;
  ctx.fillStyle = aim ? '#FF6262' : '#E7F5F5';
  ctx.fillRect(cxh - gap - 6, cyh, 6, 1); ctx.fillRect(cxh + gap + 1, cyh, 6, 1); ctx.fillRect(cxh, cyh - gap - 6, 1, 6); ctx.fillRect(cxh, cyh + gap + 1, 1, 6);
  if (me.hitT > 0) { ctx.strokeStyle = me.headT > 0 ? '#FFD16A' : '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.moveTo(cxh + sx * 4, cyh + sy * 4); ctx.lineTo(cxh + sx * 9, cyh + sy * 9); } ctx.stroke(); }
  if (me.headT > 0) { ctx.fillStyle = '#FFD16A'; ctx.beginPath(); ctx.moveTo(cxh, cyh - 4); ctx.lineTo(cxh + 4, cyh); ctx.lineTo(cxh, cyh + 4); ctx.lineTo(cxh - 4, cyh); ctx.fill(); }
  // 피격
  if (me.hurtT > 0) { const g = ctx.createRadialGradient(cxh, cyh, 80, cxh, cyh, 380); g.addColorStop(0, 'rgba(255,40,60,0)'); g.addColorStop(1, `rgba(255,40,60,${me.hurtT})`); ctx.fillStyle = g; ctx.fillRect(0, 0, RW, RH); }
  if (P.e[3] > 0) { ctx.fillStyle = 'rgba(181,244,255,.12)'; ctx.fillRect(0, 0, RW, RH); }
  if (P.e[0] > 0) txt('속박됨', cxh, cyh + 40, 13, '#56C978', 'center');
  // 상단: 점수/시간
  const tl = Math.max(0, Math.ceil(snap.pt)), mm = Math.floor(tl / 60), ss = String(tl % 60).padStart(2, '0');
  ctx.fillStyle = '#0d0f18cc'; ctx.fillRect(cxh - 80, 6, 160, 34);
  txt(String(snap.sc[0]), cxh - 58, 31, 22, TEAMS[0].c, 'center'); txt(String(snap.sc[1]), cxh + 58, 31, 22, TEAMS[1].c, 'center');
  txt(snap.ph === 'live' ? `${mm}:${ss}` : snap.ph === 'buy' ? '준비' : '—', cxh, 24, 14, '#E7F5F5', 'center'); txt('ROUND ' + snap.rn, cxh, 36, 9, '#8b95ad', 'center');
  // 생존 표시
  for (let tm = 0; tm < 2; tm++) { const ps = snap.ps.filter(p => p.t === tm); ps.forEach((p, i) => { ctx.fillStyle = p.al ? TEAMS[tm].c : '#34394F'; ctx.fillRect(tm ? cxh + 88 + i * 12 : cxh - 96 - i * 12, 14, 8, 18); }); }
  // 하단 좌: HP
  ctx.fillStyle = '#0d0f18cc'; ctx.fillRect(10, RH - 46, 150, 36);
  txt(String(P.hp), 18, RH - 18, 24, P.hp > 30 ? '#E7F5F5' : '#FF6262'); ctx.fillStyle = '#34394F'; ctx.fillRect(70, RH - 28, 80, 6); ctx.fillStyle = P.hp > 30 ? '#55D9FF' : '#FF6262'; ctx.fillRect(70, RH - 28, 80 * P.hp / 100, 6);
  txt(ag.name, 70, RH - 34, 10, ag.color);
  // 하단 우: 탄약
  ctx.fillStyle = '#0d0f18cc'; ctx.fillRect(RW - 120, RH - 46, 110, 36);
  txt(me.reloadT > 0 ? '장전중' : String(me.ammo), RW - 70, RH - 18, me.reloadT > 0 ? 16 : 24, me.ammo > 5 ? '#E7F5F5' : '#FF9A42', 'right'); txt('/ 25', RW - 18, RH - 18, 12, '#8b95ad', 'right');
  // 스킬
  const sk = [['E', ag.s[0].n, me.cd[0] / ag.s[0].cd], ['Q', ag.s[1].n, me.cd[1] / ag.s[1].cd], ['X', ag.u.n, 1 - P.u / 100]];
  sk.forEach(([k, n, c], i) => { const x = cxh - 105 + i * 72, y = RH - 46; ctx.fillStyle = '#0d0f18cc'; ctx.fillRect(x, y, 66, 36);
    ctx.fillStyle = c <= 0 ? ag.color : '#34394F'; ctx.fillRect(x, y + 32, 66 * (1 - Math.max(0, c)), 4);
    txt(k, x + 6, y + 15, 12, c <= 0 ? ag.hi : '#8b95ad'); txt(n, x + 6, y + 28, 9, c <= 0 ? '#E7F5F5' : '#8b95ad');
    if (i === 2) txt(P.u + '%', x + 60, y + 15, 10, P.u >= 100 ? ag.hi : '#8b95ad', 'right'); });
  // 킬피드
  snap.kf.filter(k => snap.time - k.t < 5).slice(-4).forEach((k, i) => { const y = 20 + i * 15; ctx.fillStyle = '#0d0f18aa'; ctx.fillRect(RW - 200, y - 11, 192, 14);
    txt(k.by, RW - 110, y, 10, TEAMS[k.bt].c, 'right'); txt(k.head ? '◆' : k.kind === 'gun' ? '→' : '✦', RW - 102, y, 10, k.head ? '#FFD16A' : '#E7F5F5', 'center'); txt(k.v, RW - 94, y, 10, TEAMS[k.vt].c); });
  // 미니맵
  const ms = 4, ox = 8, oy = 8; ctx.fillStyle = '#0d0f18bb'; ctx.fillRect(ox - 2, oy - 2, MW * ms + 4, MH * ms + 4);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (MAP[y][x]) { ctx.fillStyle = MAP[y][x] === 2 ? '#71839A' : '#34394F'; ctx.fillRect(ox + x * ms, oy + y * ms, ms, ms); }
  if (snap.core) { ctx.fillStyle = AGENTS[snap.core[2]].color; ctx.fillRect(ox + snap.core[0] * ms - 2, oy + snap.core[1] * ms - 2, 4, 4); }
  for (const q of snap.ps) { if (!q.al || q.id === S.myId) continue; if (q.t !== P.t && q.e[4] <= 0) continue; const r = rend.get(q.id) || q; ctx.fillStyle = q.t === P.t ? TEAMS[q.t].c : '#ff3b5c'; ctx.fillRect(ox + r.x * ms - 1.5, oy + r.y * ms - 1.5, 3, 3); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); const mx = ox + me.x * ms, my = oy + me.y * ms; ctx.moveTo(mx + Math.cos(me.a) * 5, my + Math.sin(me.a) * 5); ctx.lineTo(mx + Math.cos(me.a + 2.4) * 3, my + Math.sin(me.a + 2.4) * 3); ctx.lineTo(mx + Math.cos(me.a - 2.4) * 3, my + Math.sin(me.a - 2.4) * 3); ctx.fill();
  // 중앙 메시지
  if (snap.ph === 'buy') { txt('라운드 ' + snap.rn, cxh, 120, 26, '#E7F5F5', 'center'); txt(String(Math.ceil(snap.pt)), cxh, 150, 20, '#35D6CE', 'center'); txt(`${ag.s[0].n}(E) · ${ag.s[1].n}(Q) · ${ag.u.n}(X)`, cxh, 172, 11, ag.hi, 'center'); }
  if (snap.ph === 'end' || snap.ph === 'over') { ctx.fillStyle = '#0d0f18cc'; ctx.fillRect(0, 110, RW, 56); txt(snap.msg, cxh, 146, 24, snap.win >= 0 ? TEAMS[snap.win].c : snap.msg.startsWith('A') ? TEAMS[0].c : snap.msg.startsWith('B') ? TEAMS[1].c : '#E7F5F5', 'center'); if (snap.ph === 'over') txt('곧 대기실로 돌아갑니다', cxh, 162, 10, '#8b95ad', 'center'); }
  if (!me.alive && snap.ph === 'live') { ctx.fillStyle = 'rgba(20,20,30,.45)'; ctx.fillRect(0, 0, RW, RH); txt('사망 — 다음 라운드를 기다리는 중', cxh, RH / 2 - 30, 16, '#FF6262', 'center'); }
}

// ================= LOOP =================
let last = performance.now(), bcastT = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S.inMatch) {
    if (S.isHost && S.sim) {
      stepSim(S.sim, dt);
      if (S.sim) {
        S.W = worldFrom(snapshot(S.sim));
        bcastT -= dt; if (bcastT <= 0 && S.online) { bcastT = .05; const snap = S.W.snap; snap.ev = S.sim.ev; for (const c of S.conns.values()) if (c.open) c.send({t: 'snap', s: snap}); S.sim.ev = []; }
        else if (!S.online) S.sim.ev = [];
      }
    }
    if (S.inMatch && S.W) { localStep(dt); render(); }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ================= INPUT =================
addEventListener('keydown', e => { if (!S.inMatch) return; keys.add(e.code); if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); mouseDown = false; });
cv.addEventListener('mousedown', e => { ac(); if (document.pointerLockElement !== cv) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (err) {} } else if (e.button === 0) mouseDown = true; });
addEventListener('mouseup', () => mouseDown = false);
addEventListener('mousemove', e => { if (document.pointerLockElement === cv) mouseDX += e.movementX; });
document.addEventListener('pointerlockchange', () => { $('#lockhint').style.display = document.pointerLockElement === cv ? 'none' : 'block'; if (document.pointerLockElement !== cv) mouseDown = false; });

// ================= MENU / LOBBY UI =================
function agentCards(el, onPick) {
  el.innerHTML = '';
  AGENTS.forEach((ag, i) => {
    const b = document.createElement('button'); b.className = 'agent' + (S.agent === i ? ' sel' : ''); b.style.setProperty('--c', ag.color); b.type = 'button';
    const c = document.createElement('canvas'); c.width = 16; c.height = 24; c.getContext('2d').drawImage(SPR[i][0], 0, 0);
    const info = document.createElement('div');
    const nm = document.createElement('b'); nm.textContent = `${ag.name} · ${ag.el}`;
    const sm = document.createElement('small'); sm.textContent = `E ${ag.s[0].n}: ${ag.s[0].d} / Q ${ag.s[1].n}: ${ag.s[1].d} / X ${ag.u.n}: ${ag.u.d}`;
    info.append(nm, sm); b.append(c, info);
    b.onclick = () => { S.agent = i; save(); for (const x of el.children) x.classList.remove('sel'); b.classList.add('sel'); onPick && onPick(i); };
    el.append(b);
  });
}
agentCards($('#agentPick'));
$('#name').value = S.name; $('#sens').value = S.sens;
$('#name').oninput = e => { S.name = e.target.value.trim(); save(); };
$('#sens').oninput = e => { S.sens = +e.target.value; save(); };
const myName = () => (S.name || '요원' + Math.floor(Math.random() * 90 + 10)).slice(0, 10);
const botName = ag => AGENTS[ag].name + '-봇';

function startMatch(roster, diff) {
  ac();
  S.sim = newSim(roster, diff); S.inMatch = true; me.tp = -1; rend.clear(); fx.length = 0;
  S.W = worldFrom(snapshot(S.sim)); show('game');
}
function matchOver() {
  S.inMatch = false; S.sim = null; S.W = null; try { document.exitPointerLock(); } catch (e) {}
  if (S.online) { for (const c of S.conns.values()) if (c.open) c.send({t: 'tolobby'}); show('lobby'); renderLobby(); }
  else show('menu');
}

$('#bSingle').onclick = () => {
  S.isHost = true; S.online = false; S.myId = 'host';
  const n = +$('#sTeam').value, roster = [{id: 'host', name: myName(), team: 0, agent: S.agent}];
  for (let i = 1; i < n; i++) roster.push({id: 'botA' + i, name: botName((S.agent + i) % 3), team: 0, agent: (S.agent + i) % 3, bot: true});
  for (let i = 0; i < n; i++) { const ag = Math.floor(Math.random() * 3); roster.push({id: 'botB' + i, name: botName(ag) + (i + 1), team: 1, agent: ag, bot: true}); }
  startMatch(roster, +$('#sDiff').value);
};

// ---------- 온라인 (PeerJS) ----------
const PREFIX = 'eclash-gptloud-';
function status(id, s) { $(id).textContent = s; }
function newCode() { const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += ch[Math.floor(Math.random() * ch.length)]; return s; }
function hasPeer() { if (typeof Peer === 'undefined') { status('#menuStatus', '멀티 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인하세요.'); return false; } return true; }

$('#bHost').onclick = () => {
  if (!hasPeer()) return; leaveNet();
  S.isHost = true; S.online = true; S.myId = 'host'; S.code = newCode(); S.diff = +$('#sDiff').value;
  status('#menuStatus', '방 만드는 중…');
  const peer = new Peer(PREFIX + S.code); S.peer = peer;
  peer.on('open', () => {
    S.lobby = [{id: 'host', name: myName(), team: 0, agent: S.agent}];
    show('lobby'); renderLobby(); status('#menuStatus', '');
  });
  peer.on('error', e => { if (e.type === 'unavailable-id') { leaveNet(); $('#bHost').onclick(); } else status(S.screen === 'lobby' ? '#lobbyStatus' : '#menuStatus', '연결 오류: ' + e.type); });
  peer.on('connection', conn => {
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello') {
        if (S.lobby.length >= 6) { conn.send({t: 'full'}); return; }
        const id = conn.peer; S.conns.set(id, conn);
        const ta = S.lobby.filter(p => p.team === 0).length, tb = S.lobby.filter(p => p.team === 1).length;
        S.lobby.push({id, name: String(m.name || '요원').slice(0, 10), team: ta <= tb ? (ta < 3 ? 0 : 1) : (tb < 3 ? 1 : 0), agent: (m.agent | 0) % 3});
        conn.send({t: 'welcome', id}); broadcastLobby();
        if (S.inMatch) conn.send({t: 'start'});
        if (S.inMatch && S.sim) { const l = S.lobby[S.lobby.length - 1]; S.sim.players.push({id, name: l.name, team: l.team, agent: l.agent, bot: false, x: SPAWN[l.team][0].x, y: SPAWN[l.team][0].y, a: 0, hp: 0, alive: false, ult: 0, tp: 1, eff: {root: 0, slow: 0, burst: 0, shield: 0, reveal: 0}, fl: 0, cd: [0, 0], ai: null, lastHurt: 0}); }
      } else hostHandle(conn.peer, m);
    });
    conn.on('close', () => { S.conns.delete(conn.peer); S.lobby = S.lobby.filter(p => p.id !== conn.peer);
      if (S.sim) { const p = S.sim.players.find(q => q.id === conn.peer); if (p) { S.sim.players = S.sim.players.filter(q => q !== p); if (S.sim.phase === 'live' && !teamAlive(S.sim, p.team)) endRound(S.sim, 1 - p.team); } }
      broadcastLobby(); });
  });
};
function broadcastLobby() { const m = {t: 'lobby', l: S.lobby, code: S.code}; for (const c of S.conns.values()) if (c.open) c.send(m); renderLobby(); }

$('#bJoin').onclick = () => {
  if (!hasPeer()) return;
  const code = $('#joinCode').value.trim().toUpperCase(); if (code.length !== 4) { status('#menuStatus', '4글자 방 코드를 입력하세요.'); return; }
  leaveNet(); S.isHost = false; S.online = true; S.code = code;
  status('#menuStatus', '접속 중…');
  const peer = new Peer(); S.peer = peer;
  peer.on('open', () => {
    const conn = peer.connect(PREFIX + code, {reliable: true}); S.conn = conn;
    conn.on('open', () => conn.send({t: 'hello', name: myName(), agent: S.agent}));
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'welcome') { S.myId = m.id; show('lobby'); status('#menuStatus', ''); }
      else if (m.t === 'full') status('#menuStatus', '방이 꽉 찼어요 (최대 6명).');
      else if (m.t === 'lobby') { S.lobby = m.l; renderLobby(); }
      else if (m.t === 'start') { ac(); S.inMatch = true; me.tp = -1; rend.clear(); show('game'); }
      else if (m.t === 'snap') { S.W = worldFrom(m.s); if (m.s.ev) for (const e of m.s.ev) handleEvent(e); }
      else if (m.t === 'tolobby') { S.inMatch = false; S.W = null; try { document.exitPointerLock(); } catch (e) {} show('lobby'); renderLobby(); }
    });
    conn.on('close', () => { S.inMatch = false; S.W = null; show('menu'); status('#menuStatus', '호스트와 연결이 끊겼어요.'); });
  });
  peer.on('error', e => status('#menuStatus', e.type === 'peer-unavailable' ? '그 코드의 방을 찾을 수 없어요.' : '연결 오류: ' + e.type));
};
function leaveNet() { try { if (S.conn) S.conn.close(); } catch (e) {} try { if (S.peer) S.peer.destroy(); } catch (e) {} S.conn = null; S.peer = null; S.conns.clear(); }

function renderLobby() {
  $('#lCode').textContent = S.code;
  $('#hostCtl').style.display = S.isHost ? 'flex' : 'none'; $('#bStart').style.display = S.isHost ? '' : 'none';
  for (const [tm, el] of [[0, '#tA'], [1, '#tB']]) {
    const box = $(el); box.innerHTML = '';
    for (const p of S.lobby.filter(q => q.team === tm)) {
      const row = document.createElement('div'); row.className = 'pl';
      const n = document.createElement('span'); n.textContent = p.name + (p.id === S.myId ? ' (나)' : '') + (p.id === 'host' ? ' ★' : '');
      const a = document.createElement('i'); a.textContent = AGENTS[p.agent].name; a.style.color = AGENTS[p.agent].color;
      row.append(n, a); box.append(row);
    }
  }
  const mine = S.lobby.find(p => p.id === S.myId); if (mine) S.agent = mine.agent;
  agentCards($('#agentPick2'), i => send({t: 'pref', agent: i}));
  status('#lobbyStatus', S.isHost ? (S.lobby.some(p => p.team === 0) && S.lobby.some(p => p.team === 1) ? '준비되면 시작을 누르세요.' : '양 팀에 한 명 이상 있어야 해요 (봇 추가 가능).') : '호스트가 시작하길 기다리는 중…');
}
$('#bSwap').onclick = () => send({t: 'pref', swap: 1});
$('#bBotA').onclick = () => addBot(0); $('#bBotB').onclick = () => addBot(1);
function addBot(tm) { if (S.lobby.filter(p => p.team === tm).length >= 3 || S.lobby.length >= 6) return; const ag = Math.floor(Math.random() * 3); S.lobby.push({id: 'bot' + Math.random().toString(36).slice(2, 7), name: botName(ag), team: tm, agent: ag, bot: true}); broadcastLobby(); }
$('#bBotX').onclick = () => { const i = S.lobby.map(p => !!p.bot).lastIndexOf(true); if (i >= 0) { S.lobby.splice(i, 1); broadcastLobby(); } };
$('#lDiff').onchange = e => S.diff = +e.target.value;
$('#bStart').onclick = () => {
  if (!(S.lobby.some(p => p.team === 0) && S.lobby.some(p => p.team === 1))) return;
  for (const c of S.conns.values()) if (c.open) c.send({t: 'start'});
  startMatch(S.lobby.map(p => ({...p})), S.diff);
};
$('#bLeave').onclick = () => { leaveNet(); S.inMatch = false; S.online = false; show('menu'); };
})();
