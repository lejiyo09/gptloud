// ELEMENTAL CLASH — 기획: Claude × ChatGPT / 텍스처 픽셀아트·팔레트: ChatGPT / 코드: Claude
import * as THREE from 'three';
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

// ================= ART (ChatGPT 픽셀 격자) =================
const WALL_GRID = ['aaaaaaaaaaaaaaaa','abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','abccbbbbbbbbccba','abccbbbbbbbbccba','abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','abbbeeeeeeeebbba','abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','abccbbbbbbbbccba','abccbbbbbbbbccba','abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','abbbbbbbbbbbbbba','aaaaaaaaaaaaaaaa'];
const CRATE_GRID = ['aaaaaaaaaaaaaaaa','abbbbbbbbbbbbbba','abccccccccccccba','abccccccccccccba','abccddddddddccba','abccbbbbbbbbccba','abccbbffffbbccba','abccbbffffbbccba','abccbbffffbbccba','abccbbffffbbccba','abccbbbbbbbbccba','abccddddddddccba','abccccccccccccba','abccccccccccccba','abbbbbbbbbbbbbba','aaaaaaaaaaaaaaaa'];
const FLOOR_GRID = ['aaaaaaaaaaaaaaaa','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','aaaaaaaaaaaaaaaa','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb','abbbbbbbabbbbbbb'];
function gridCanvas(grid, pal) { const c = document.createElement('canvas'); c.width = grid[0].length; c.height = grid.length; const x = c.getContext('2d'); grid.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } })); return c; }
function tex(grid, pal) { const t = new THREE.CanvasTexture(gridCanvas(grid, pal)); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
const TX = {
  wall: tex(WALL_GRID, {a:'#3a4560', b:'#6b7a96', c:'#93a5bf', d:'#c4d3e2', e:'#35D6CE'}),
  tower: tex(WALL_GRID, {a:'#2a5a63', b:'#3f8f97', c:'#6cc4c8', d:'#b5f4ff', e:'#FFD16A'}),
  crate: tex(CRATE_GRID, {a:'#3a3226', b:'#8a6a44', c:'#b58a58', d:'#e0b77a', f:'#FF9A42'}),
  edge: tex(WALL_GRID, {a:'#252D40', b:'#46536A', c:'#71839A', d:'#A8BAC9', e:'#35D6CE'}),
  floor: tex(FLOOR_GRID, {a:'#8a93a6', b:'#b7bfcd'}),
};

// ================= DATA =================
const ELS = [
  {k:'fire',  n:'IGNIS',    el:'불',   c:'#FF663D', s:[['화염벽','시야를 막고 태우는 불길',14],['버스트','가속 + 속박·둔화 해제',12]], u:['인페르노','지정 지점 대폭발']},
  {k:'water', n:'NEREUS',   el:'물',   c:'#39B9E8', s:[['미스트','시야를 막는 연막 구체',16],['치유 파도','나와 주변 아군 회복',18]], u:['타이달','전방으로 거대한 물결']},
  {k:'grass', n:'VERDANT',  el:'풀',   c:'#56C978', s:[['바인 트랩','밟으면 속박되는 덫',12],['리프 센서','주변 적 위치 탐지',16]], u:['루트 프리즌','주변 적 전부 속박']},
  {k:'volt',  n:'VOLT',     el:'전기', c:'#FFE14A', s:[['섬광 대쉬','바라보는 방향으로 순간 돌진',6],['스턴 볼트','터진 곳 주변 기절(둔화)',15]], u:['오버드라이브','가속 + 반동 없음 + 무한 탄']},
  {k:'steel', n:'IRONCLAD', el:'강철', c:'#A8BAC9', s:[['강철 방벽','총알을 막는 벽 설치',18],['강화 장갑','보호막 +50',16]], u:['철갑 요새','피해 70% 감소 + 회복']},
  {k:'wind',  n:'ZEPHYR',   el:'바람', c:'#9BF0D8', s:[['상승 기류','높이 도약',8],['돌풍','앞의 적을 날려버림',13]], u:['태풍','지정 지점에 소용돌이']},
];
const WEP = [
  {n:'돌격소총 AR-7',   auto:1, rate:.105, dmg:26, hm:2.7, mag:30, rl:1.9, hip:.02,  ads:.003, mv:.03,  kick:.011, fov:55, pel:1, spd:1,    snd:'ar',  fall:[35,.75]},
  {n:'기관단총 VX-9',   auto:1, rate:.066, dmg:18, hm:2.2, mag:35, rl:1.6, hip:.026, ads:.012, mv:.01,  kick:.006, fov:62, pel:1, spd:1.08, snd:'smg', fall:[18,.6]},
  {n:'저격소총 LONG-9', auto:0, rate:1.15, dmg:95, hm:2.2, mag:5,  rl:2.5, hip:.09,  ads:0,    mv:.07,  kick:.06,  fov:22, pel:1, spd:.9,  snd:'sn',  scope:1},
  {n:'산탄총 BRK-12',   auto:0, rate:.75,  dmg:13, hm:1.6, mag:6,  rl:2.3, hip:.07,  ads:.055, mv:.01,  kick:.05,  fov:65, pel:9, spd:1,    snd:'sg',  fall:[10,.35]},
  {n:'권총 P-1',        auto:0, rate:.17,  dmg:30, hm:2.5, mag:12, rl:1.2, hip:.012, ads:.004, mv:.01,  kick:.02,  fov:62, pel:1, spd:1.1,  snd:'pi'},
  {n:'경기관총 HV-60',  auto:1, rate:.085, dmg:24, hm:2.2, mag:60, rl:3.2, hip:.035, ads:.012, mv:.04,  kick:.008, fov:55, pel:1, spd:.85,  snd:'lmg', fall:[40,.8]},
];
const TEAMS = [{n:'A팀', c:'#55D9FF'}, {n:'B팀', c:'#FF65A8'}];
const MODE_NAME = {dm:'데스매치', ctl:'점령전', hyb:'혼합 (점령→화물)', spk:'공수 (스파이크)'};

// ================= MAPS =================
const mirror4 = q => { const t = q.map(r => r + [...r].reverse().join('')); return t.concat(t.slice().reverse()); };
const mirrorLR = h => h.map(r => r + [...r].reverse().join(''));
const Q_DM = ['###############','#..............','#.11..12.......','#.1....2...1...','#......2...1...','#..............','#....1...1222..','#.2..1....2....','#.2...........1','#.2..11.......1','#.......1......','#..1....12.....','#..1...........','#..........1233','#............33'];
const Q_CTL = ['###############','#..............','#..11.....2....','#..1......2....','#.......1......','#..2...........','#..2....##.....','#.......#....1.','#...1..........','##.........2...','#.....1....2...','###..........1.','#ss#...........','#ss...1........','#ss............'];
const H_HYB = ['###########','#bbb.......','#bbb.......','#bbb.......','#####......','#......1...','#..2.......','#..2...#...','#......#...','#.1........','#....11....','##.#.......','#..#...1...','#..#.......','#.....#....','#..2..#....','#..2.......','#........1.','###.#......','#...#......','#.1....##..','#.1........','#.....1....','#..#.......','#..#..2....','#..#..2..1.','#........1.','##.###.....','#.....#....','#..1..#....','#..........','#...1......','#.........p','#...1......','#..........','##.##..##..','#..........','#..1.......','#..........','#..###.....','#..........','#..aaaaaaaa','#..aaaaaaaa','###########'];
const H_SPK = ['################','#.......#...bbbb','#.......#...bbbb','#..11...#...bbbb','#..1....#.......','#.......##..#...','#..2.........#..','#..2..1......#..','#....x.......#..','#..1.....1......','#.......2.......','#..##########...','#..#.......#....','#..#..1....#..1.','#..#.......#....','#........#.#....','#..#.....#.#.11.','#..#.1...#......','#..#.....#......','#..#...######...','#..#.........#..','#..#..1......#..','#............1..','#..1....#.......','#..#....#.......','#..#....######..','#..#..........#.','#...............','#.......#...aaaa','#.......#...aaaa','#.......#...aaaa','################'];
const MAPS = [
  {name:'아레나', mode:'dm', rows:mirror4(Q_DM)},
  {name:'코어 플랜트', mode:'ctl', rows:mirror4(Q_CTL)},
  {name:'화물 기지', mode:'hyb', rows:mirrorLR(H_HYB)},
  {name:'스파이크 기지', mode:'spk', rows:mirrorLR(H_SPK)},
];
const CS = 2, HCH = {'.':0,'1':1.2,'2':2.4,'3':3.6,'#':7};
let M = null, DYN = [];
function loadMap(i) {
  const def = MAPS[i], rows = def.rows, D = rows.length, W = rows[0].length, offX = W * CS / 2, offZ = D * CS / 2;
  const h = [], sp = [[], []], mk = {p: [], x: [], y: []};
  rows.forEach((r, iz) => h.push([...r].map((ch, ix) => {
    const p = {x: (ix + .5) * CS - offX, z: (iz + .5) * CS - offZ};
    if (ch === 'a') sp[0].push(p); if (ch === 'b') sp[1].push(p); if (ch === 's') sp[ix < W / 2 ? 0 : 1].push(p);
    if (ch === 'p') mk.p.push(p); if (ch === 'x') mk[ix < W / 2 ? 'x' : 'y'].push(p);
    return HCH[ch] ?? 0; })));
  const avg = a => a.length ? {x: a.reduce((s, p) => s + p.x, 0) / a.length, z: a.reduce((s, p) => s + p.z, 0) / a.length} : {x: 0, z: 0};
  M = {i, def, W, D, h, offX, offZ, sp, point: avg(mk.p), siteA: avg(mk.x), siteB: avg(mk.y)};
  if (def.mode === 'hyb') M.path = [M.point, {x: M.point.x, z: 2.5 * CS - offZ}];
  DYN = [];
}
function cellH(ix, iz) { return ix < 0 || iz < 0 || ix >= M.W || iz >= M.D ? 99 : M.h[iz][ix]; }
const toIx = x => Math.floor((x + M.offX) / CS), toIz = z => Math.floor((z + M.offZ) / CS);
function colTop(x, z, r) {
  let m = 0;
  for (let iz = toIz(z - r); iz <= toIz(z + r); iz++) for (let ix = toIx(x - r); ix <= toIx(x + r); ix++) m = Math.max(m, cellH(ix, iz));
  for (const w of DYN) if (x + r > w.x0 && x - r < w.x1 && z + r > w.z0 && z - r < w.z1) m = Math.max(m, w.h);
  return m;
}
function gridRay(ox, oy, oz, dx, dy, dz, maxT) {
  let ix = toIx(ox), iz = toIz(oz);
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tdx = dx ? Math.abs(CS / dx) : Infinity, tdz = dz ? Math.abs(CS / dz) : Infinity;
  const bx = ix * CS - M.offX, bz = iz * CS - M.offZ;
  let tmx = dx > 0 ? (bx + CS - ox) / dx : dx < 0 ? (bx - ox) / dx : Infinity, tmz = dz > 0 ? (bz + CS - oz) / dz : dz < 0 ? (bz - oz) / dz : Infinity, t0 = 0;
  for (let i = 0; i < 300; i++) {
    const t1 = Math.min(tmx, tmz, maxT), h = cellH(ix, iz);
    if (oy + dy * t0 < h) return t0;
    if (oy + dy * t1 < h) return (h - oy) / dy;
    if (t1 >= maxT) return maxT;
    t0 = t1; if (tmx < tmz) { ix += sx; tmx += tdx; } else { iz += sz; tmz += tdz; }
  }
  return maxT;
}
function rayBox(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
  let tn = -Infinity, tf = Infinity;
  for (const [o, d, a, b] of [[ox, dx, x0, x1], [oy, dy, y0, y1], [oz, dz, z0, z1]]) {
    if (Math.abs(d) < 1e-9) { if (o < a || o > b) return Infinity; continue; }
    let t1 = (a - o) / d, t2 = (b - o) / d; if (t1 > t2) [t1, t2] = [t2, t1];
    tn = Math.max(tn, t1); tf = Math.min(tf, t2);
  }
  return tn <= tf && tf > 0 ? Math.max(0, tn) : Infinity;
}
function mapRay(ox, oy, oz, dx, dy, dz, maxT) { let t = gridRay(ox, oy, oz, dx, dy, dz, maxT); for (const w of DYN) t = Math.min(t, rayBox(ox, oy, oz, dx, dy, dz, w.x0, 0, w.z0, w.x1, w.h, w.z1)); return t; }
function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) { const lx = cx - ox, ly = cy - oy, lz = cz - oz, t = lx * dx + ly * dy + lz * dz; if (t < 0) return Infinity; const d2 = lx * lx + ly * ly + lz * lz - t * t; return d2 > r * r ? Infinity : t - Math.sqrt(r * r - d2); }
function rayPlayers(o, d, maxT, list, isFoe) {
  let best = null;
  for (const p of list) {
    if (!p.alive || !isFoe(p)) continue;
    const th = raySphere(o.x, o.y, o.z, d.x, d.y, d.z, p.x, p.y + 1.6, p.z, .27);
    const tb = rayBox(o.x, o.y, o.z, d.x, d.y, d.z, p.x - .33, p.y, p.z - .33, p.x + .33, p.y + 1.38, p.z + .33);
    const t = Math.min(th, tb);
    if (t < maxT && (!best || t < best.t)) best = {p, t, head: th <= tb};
  }
  return best;
}
const dirFrom = (yw, pt) => ({x: -Math.sin(yw) * Math.cos(pt), y: Math.sin(pt), z: -Math.cos(yw) * Math.cos(pt)});
const yawTo = (dx, dz) => Math.atan2(-dx, -dz);
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function distSeg2(px, pz, x1, z1, x2, z2) { const vx = x2 - x1, vz = z2 - z1, l = vx * vx + vz * vz || 1; const t = clamp(((px - x1) * vx + (pz - z1) * vz) / l, 0, 1); return Math.hypot(px - x1 - vx * t, pz - z1 - vz * t); }
function segX(ax, az, bx, bz, cx, cz, dx, dz) { const r = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (!r) return false; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / r, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / r; return t >= 0 && t <= 1 && u >= 0 && u <= 1; }

// 이동 물리 (내 캐릭터와 봇 공통)
const R = .35, GRAV = 24, EYE = 1.6;
function physStep(p, wx, wz, jump, spd, dt) {
  if (p.dashT > 0) p.dashT -= dt;
  else { const k = p.ground ? Math.min(1, dt * 14) : Math.min(1, dt * 2.5); p.vx += (wx * spd - p.vx) * k; p.vz += (wz * spd - p.vz) * k; }
  if (jump && p.ground) { p.vy = 8.2; p.ground = false; }
  const n = Math.ceil(Math.hypot(p.vx, p.vz) * dt / .25) || 1;
  for (let i = 0; i < n; i++) {
    const nx = p.x + p.vx * dt / n; if (colTop(nx, p.z, R) <= p.y + .45) p.x = nx; else p.vx = 0;
    const nz = p.z + p.vz * dt / n; if (colTop(p.x, nz, R) <= p.y + .45) p.z = nz; else p.vz = 0;
  }
  p.vy -= GRAV * dt; p.y += p.vy * dt;
  const g = colTop(p.x, p.z, R);
  if (p.y <= g) { p.y = g; if (p.vy < 0) p.vy = 0; p.ground = true; } else p.ground = false;
}
function moveMul(e, w) { return e[0] > 0 ? 0 : (e[1] > 0 ? .55 : 1) * (e[3] > 0 ? .6 : 1) * (e[2] > 0 ? 1.5 : 1) * (e[4] > 0 ? 1.3 : 1) * w; }

// ================= AUDIO =================
let AC = null, NOISE = null;
function ac() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); NOISE = AC.createBuffer(1, AC.sampleRate * .6, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
function sfx(type, vol = 1) {
  const A = AC; if (!A || vol < .03) return;
  try {
    const t = A.currentTime, g = A.createGain(); g.connect(A.destination);
    const tone = (f1, f2, dur, w = 'square', v = .12) => { const o = A.createOscillator(); o.type = w; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); o.start(t); o.stop(t + dur); };
    const noise = (dur, f, v) => { const s = A.createBufferSource(); s.buffer = NOISE; const fl = A.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; s.connect(fl); fl.connect(g); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.start(t); s.stop(t + dur); };
    ({ar: () => noise(.1, 2400, .35), smg: () => noise(.06, 3200, .25), sn: () => noise(.45, 1200, .7), sg: () => noise(.3, 900, .7), pi: () => noise(.08, 2800, .3), lmg: () => noise(.12, 1800, .4),
      hit: () => tone(900, 700, .06, 'square', .07), head: () => tone(1500, 1900, .14, 'triangle', .2), kill: () => tone(400, 1200, .25, 'sawtooth', .1),
      boom: () => noise(.8, 400, .8), ab: () => tone(300, 900, .25, 'sine', .15), hurt: () => tone(180, 90, .15, 'sawtooth', .12), cap: () => tone(500, 1000, .5, 'triangle', .15),
      reload: () => tone(220, 330, .1, 'square', .05), zap: () => tone(2000, 200, .3, 'sawtooth', .1), round: () => tone(500, 500, .4, 'triangle', .15), dash: () => noise(.2, 5000, .2)})[type]?.();
  } catch (e) {}
}

// ================= STATE =================
const S = {name: '', el: 0, sens: 1, myId: 'host', isHost: true, online: false, peer: null, conns: new Map(), conn: null, code: '',
  lobby: [], mapIdx: 0, diff: 1, inMatch: false, sim: null, snap: null};
try { const v = JSON.parse(localStorage.getItem('eclash3') || '{}'); S.name = v.name || ''; S.el = v.el || 0; S.sens = v.sens || 1; S.mapIdx = v.map || 0; } catch (e) {}
const save = () => { try { localStorage.setItem('eclash3', JSON.stringify({name: S.name, el: S.el, sens: S.sens, map: S.mapIdx})); } catch (e) {} };

// ================= SIMULATION (호스트) =================
const DIFF = [{react: .7, err: .06, turn: 3.5, burst: 3}, {react: .48, err: .035, turn: 5.5, burst: 4}, {react: .22, err: .015, turn: 10, burst: 6}];
const isFoe = (sim, a, b) => a.id !== b.id && (sim.mode === 'dm' || a.team !== b.team);
const entFoe = (sim, e, q) => sim.mode === 'dm' ? q.id !== e.by : q.team !== e.team;
function mkPlayer(r) {
  return {id: r.id, name: r.name, team: r.team | 0, el: r.el | 0, bot: !!r.bot, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ground: true, dashT: 0,
    hp: 100, armor: 0, alive: false, kills: 0, deaths: 0, streak: 0, ult: 0, w: r.bot ? [0, 1, 5, 3][Math.floor(Math.random() * 4)] : 0, tp: 0, rT: 1,
    eff: {root: 0, slow: 0, burst: 0, stun: 0, od: 0, fort: 0, reveal: 0}, act: 0, lastHurt: -9, cd: [0, 0], ai: null, fl: 0};
}
function newSim(roster, mapIdx, diff) {
  loadMap(mapIdx);
  const mode = M.def.mode;
  const sim = {mode, mapIdx, diff, players: roster.map(mkPlayer), ents: [], eid: 1, time: 0, phase: 'pre', phaseT: 4, tl: 0, score: [0, 0], kf: [], ev: [], msg: '', win: -2, obj: {}, over: false, rnd: 0};
  if (mode === 'dm') sim.tl = 300;
  if (mode === 'ctl') { sim.tl = 360; sim.obj = {own: -1, pct: [0, 0], cap: [0, 0], cont: 0}; }
  if (mode === 'hyb') { sim.tl = 240; sim.obj = {stage: 0, cap: 0, prog: 0, cp: 0, idle: 0, cont: 0, len: Math.hypot(M.path[1].x - M.path[0].x, M.path[1].z - M.path[0].z)}; }
  startRound(sim);
  return sim;
}
function emit(sim, e) { sim.ev.push(e); handleEvent(e); }
function spawnPlayer(sim, p) {
  let pos;
  if (sim.mode === 'dm') {
    let best = null, bd = -1;
    for (let i = 0; i < 24; i++) {
      const ix = 1 + Math.floor(Math.random() * (M.W - 2)), iz = 1 + Math.floor(Math.random() * (M.D - 2)); if (cellH(ix, iz) > 4) continue;
      const c = {x: (ix + .5) * CS - M.offX, z: (iz + .5) * CS - M.offZ};
      const md = Math.min(99, ...sim.players.filter(q => q.alive && q !== p).map(q => Math.hypot(q.x - c.x, q.z - c.z)));
      if (md > bd) { bd = md; best = c; }
    }
    pos = best || {x: 0, z: 0};
  } else { const list = M.sp[p.team]; const c = list[Math.floor(Math.random() * list.length)]; pos = {x: c.x + rnd(-.4, .4), z: c.z + rnd(-.4, .4)}; }
  p.x = pos.x; p.z = pos.z; p.y = colTop(p.x, p.z, R); p.vx = p.vy = p.vz = 0; p.dashT = 0;
  const tgt = sim.mode === 'hyb' || sim.mode === 'ctl' ? M.point : {x: 0, z: 0};
  p.yaw = yawTo(tgt.x - p.x, tgt.z - p.z); p.pitch = 0;
  p.hp = 100; p.armor = 0; p.alive = true; p.tp++; p.act = 0; for (const k in p.eff) p.eff[k] = 0; p.cd = [0, 0];
  p.ai = {path: [], pathT: 0, goal: null, goalT: 0, react: 0, seen: null, seenT: -9, aimErr: 0, fireT: 0, shots: 0, pause: 0, strafe: 1, strafeT: 0, ammo: WEP[p.w].mag, reload: 0, abT: rnd(2, 5), stuckT: 0, lx: p.x, lz: p.z, site: Math.random() < .5 ? 0 : 1};
}
function startRound(sim) {
  sim.rnd++; sim.ents = []; sim.phase = 'pre'; sim.phaseT = sim.mode === 'spk' ? 5 : 4; sim.msg = '';
  for (const p of sim.players) spawnPlayer(sim, p);
  if (sim.mode === 'spk') {
    sim.tl = 100;
    const att = sim.players.filter(p => p.team === 0);
    const c = att[Math.floor(Math.random() * att.length)];
    sim.obj = {carrier: c ? c.id : null, sx: c ? c.x : 0, sy: 0, sz: c ? c.z : 0, planted: 0, st: 0, plant: 0, defuse: 0, goal: Math.random() < .5 ? 0 : 1};
  }
  emit(sim, {k: 'round'});
}
function finish(sim, w, msg) { if (sim.phase === 'over') return; sim.phase = 'over'; sim.phaseT = 8; sim.win = w; sim.msg = msg; emit(sim, {k: 'round'}); }
function roundEnd(sim, w, msg) {
  if (sim.phase !== 'live') return;
  sim.score[w]++;
  if (sim.score[w] >= 5) finish(sim, w, TEAMS[w].n + (w === 0 ? '(공격)' : '(수비)') + ' 최종 승리!');
  else { sim.phase = 'end'; sim.phaseT = 4; sim.msg = msg; sim.win = w; for (const p of sim.players) p.ult = Math.min(100, p.ult + 20); }
}
const alive = (sim, t) => sim.players.filter(p => p.alive && p.team === t).length;
function damage(sim, v, amt, byId, kind, head) {
  if (!v.alive || sim.phase !== 'live') return;
  if (v.eff.fort > 0) amt *= .3;
  if (v.armor > 0) { const a = Math.min(v.armor, amt); v.armor -= a; amt -= a; }
  v.hp -= amt; v.lastHurt = sim.time;
  const by = sim.players.find(p => p.id === byId);
  if (by && by !== v) by.ult = Math.min(100, by.ult + amt * .08);
  if (kind !== 'burn') emit(sim, {k: 'hit', v: v.id, by: byId, head: head ? 1 : 0, fx: r1(by ? by.x : v.x), fz: r1(by ? by.z : v.z)});
  if (v.hp <= 0) kill(sim, v, by, head, kind);
}
function kill(sim, v, by, head, kind) {
  v.alive = false; v.hp = 0; v.deaths++; v.streak = 0; v.rT = sim.mode === 'dm' ? 2.5 : 5;
  if (by && by !== v) { by.kills++; by.streak++; by.ult = Math.min(100, by.ult + 20); }
  sim.kf.push({by: by ? by.name : '', bc: by ? colorOf(sim.mode, by) : '#fff', v: v.name, vc: colorOf(sim.mode, v), head: head ? 1 : 0, w: kind === 'gun' && by ? by.w : -1, t: sim.time});
  if (sim.kf.length > 6) sim.kf.shift();
  emit(sim, {k: 'kill', by: by ? by.id : null, v: v.id, head: head ? 1 : 0, st: by ? by.streak : 0, x: r1(v.x), y: r1(v.y), z: r1(v.z)});
  if (sim.mode === 'spk') {
    const o = sim.obj; if (o.carrier === v.id) { o.carrier = null; o.sx = v.x; o.sy = v.y; o.sz = v.z; }
    if (!alive(sim, 1)) roundEnd(sim, 0, '수비 전멸 — 공격 승리');
    else if (!alive(sim, 0) && !o.planted) roundEnd(sim, 1, '공격 전멸 — 수비 승리');
  }
  if (sim.mode === 'dm' && by && by.kills >= 25) finish(sim, -1, by.name + ' 우승!');
}
function colorOf(mode, p) { return mode === 'dm' ? ELS[p.el].c : TEAMS[p.team].c; }
function applyHit(sim, byId, vId, dmg, head) {
  const by = sim.players.find(p => p.id === byId), v = sim.players.find(p => p.id === vId);
  if (!by || !v || !by.alive || !isFoe(sim, by, v)) return;
  damage(sim, v, clamp(dmg, 0, 230), byId, 'gun', head);
}
function impulse(sim, q, vx, vy, vz) { if (q.bot || q.id === S.myId && S.isHost && false) { q.vx += vx; q.vy += vy; q.vz += vz; q.ground = false; q.dashT = .25; } else emit(sim, {k: 'imp', id: q.id, vx: r1(vx), vy: r1(vy), vz: r1(vz)}); }
function ability(sim, id, k, ex, ey, ez, yw, pt) {
  const p = sim.players.find(q => q.id === id); if (!p || !p.alive || sim.phase !== 'live') return;
  if (k === 3) { if (p.ult < 100) return; p.ult = 0; }
  if (p.bot && k < 3) { if (p.cd[k - 1] > 0) return; p.cd[k - 1] = ELS[p.el].s[k - 1][2]; }
  const d = dirFrom(yw, pt), o = {x: ex, y: ey, z: ez}, hl = Math.hypot(d.x, d.z) || 1, hx = d.x / hl, hz = d.z / hl;
  const aim = range => { const t = Math.max(.5, mapRay(o.x, o.y, o.z, d.x, d.y, d.z, range) - .5); return {x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t}; };
  const ground = q => ({x: q.x, y: colTop(q.x, q.z, .05), z: q.z});
  const foes = sim.players.filter(q => q.alive && isFoe(sim, p, q));
  const friends = sim.players.filter(q => q.alive && (q === p || sim.mode !== 'dm' && q.team === p.team));
  const ent = e => sim.ents.push(Object.assign({id: sim.eid++, team: p.team, by: p.id}, e));
  const near = (q, c, r) => Math.hypot(q.x - c.x, q.z - c.z) < r && Math.abs(q.y - c.y) < 3;
  const kk = ELS[p.el].k;
  if (kk === 'fire') {
    if (k === 1) { const t = Math.min(4, mapRay(p.x, p.y + .5, p.z, hx, 0, hz, 4) - .3), c = ground({x: p.x + hx * t, z: p.z + hz * t}); ent({ty: 'fw', x: c.x - hz * 4, z: c.z + hx * 4, x2: c.x + hz * 4, z2: c.z - hx * 4, y: c.y, t: 6}); }
    if (k === 2) { p.eff.burst = 3; p.eff.root = p.eff.slow = p.eff.stun = 0; }
    if (k === 3) { const c = ground(aim(35)); ent({ty: 'bl', x: c.x, y: c.y, z: c.z, t: 1.1}); }
  } else if (kk === 'water') {
    if (k === 1) { const c = aim(30); ent({ty: 'sm', x: c.x, y: c.y, z: c.z, r: 3, t: 10}); }
    if (k === 2) for (const q of friends) if (near(q, p, 8)) { q.hp = Math.min(100, q.hp + 60); q.eff.slow = q.eff.stun = 0; }
    if (k === 3) ent({ty: 'wv', x: p.x, y: p.y, z: p.z, dx: hx, dz: hz, t: 1.7, hit: []});
  } else if (kk === 'grass') {
    if (k === 1) { const c = ground({x: p.x + hx * 1.5, z: p.z + hz * 1.5}); ent({ty: 'tr', x: c.x, y: c.y, z: c.z, t: 60, arm: 1}); }
    if (k === 2) for (const q of foes) if (Math.hypot(q.x - p.x, q.z - p.z) < 35) q.eff.reveal = 4;
    if (k === 3) for (const q of foes) if (Math.hypot(q.x - p.x, q.z - p.z) < 12) { q.eff.root = 3; q.eff.reveal = 3; }
  } else if (kk === 'volt') {
    if (k === 1 && p.bot) { p.vx = hx * 26; p.vz = hz * 26; p.dashT = .22; }
    if (k === 2) ent({ty: 'bo', x: o.x + d.x, y: o.y + d.y, z: o.z + d.z, vx: d.x * 26, vy: d.y * 26 + 2, vz: d.z * 26, t: 1.3});
    if (k === 3) p.eff.od = 8;
  } else if (kk === 'steel') {
    if (k === 1) { const t = Math.min(3, mapRay(p.x, p.y + .5, p.z, hx, 0, hz, 3) - .4), c = {x: p.x + hx * t, z: p.z + hz * t}; const along = Math.abs(hx) > Math.abs(hz);
      const w = along ? .5 : 4.2, dd = along ? 4.2 : .5; ent({ty: 'wl', x: c.x, z: c.z, w, d: dd, h: colTop(c.x, c.z, .05) + 2.6, t: 9}); }
    if (k === 2) p.armor = 50;
    if (k === 3) { p.eff.fort = 6; p.hp = Math.min(100, p.hp + 50); }
  } else if (kk === 'wind') {
    if (k === 1 && p.bot) { p.vy = 13; p.vx += hx * 4; p.vz += hz * 4; p.ground = false; p.dashT = .3; }
    if (k === 2) for (const q of foes) { const dx = q.x - p.x, dz = q.z - p.z, dist = Math.hypot(dx, dz); if (dist < 9 && Math.abs(angDiff(p.yaw, yawTo(dx, dz))) < .8 && Math.abs(q.y - p.y) < 3) { impulse(sim, q, dx / dist * 15, 6, dz / dist * 15); damage(sim, q, 15, p.id, 'wind'); } }
    if (k === 3) { const c = ground(aim(30)); ent({ty: 'ty', x: c.x, y: c.y, z: c.z, t: 5}); }
  }
  emit(sim, {k: 'ab', id, el: p.el, ab: k, x: r1(p.x), z: r1(p.z)});
}
function canSee(sim, eye, q, ignoreSmoke) {
  const tx = q.x, ty = q.y + 1.2, tz = q.z, dx = tx - eye.x, dy = ty - eye.y, dz = tz - eye.z, dist = Math.hypot(dx, dy, dz);
  if (mapRay(eye.x, eye.y, eye.z, dx / dist, dy / dist, dz / dist, dist) < dist - .2) return false;
  if (ignoreSmoke) return true;
  for (const e of sim.ents) {
    if (e.ty === 'sm') { const lx = e.x - eye.x, ly = e.y - eye.y, lz = e.z - eye.z, t = clamp((lx * dx + ly * dy + lz * dz) / (dist * dist), 0, 1); if (Math.hypot(lx - dx * t, ly - dy * t, lz - dz * t) < e.r) return false; }
    if (e.ty === 'fw' && segX(eye.x, eye.z, tx, tz, e.x, e.z, e.x2, e.z2) && Math.min(eye.y, ty) < e.y + 2.5) return false;
  }
  return true;
}
function stepSim(sim, dt) {
  sim.time += dt;
  if (sim.phase === 'pre') { sim.phaseT -= dt; if (sim.phaseT <= 0) sim.phase = 'live'; }
  else if (sim.phase === 'live') { sim.tl -= dt; modeStep(sim, dt); }
  else if (sim.phase === 'end') { sim.phaseT -= dt; if (sim.phaseT <= 0) startRound(sim); }
  else if (sim.phase === 'over') { sim.phaseT -= dt; if (sim.phaseT <= 0 && !sim.over) { sim.over = true; matchOver(); return; } }
  const live = sim.phase === 'live';
  for (const p of sim.players) {
    for (const k in p.eff) p.eff[k] = Math.max(0, p.eff[k] - dt); p.fl = Math.max(0, p.fl - dt);
    if (!p.alive) { if (live && sim.mode !== 'spk') { p.rT -= dt; if (p.rT <= 0) spawnPlayer(sim, p); } continue; }
    if (sim.time - p.lastHurt > 5 && p.hp < 100) p.hp = Math.min(100, p.hp + 18 * dt);
    if (live) p.ult = Math.min(100, p.ult + dt * (sim.mode === 'dm' ? .6 : 1));
  }
  if (live) for (const e of sim.ents) {
    e.t -= dt;
    const foes = sim.players.filter(q => q.alive && entFoe(sim, e, q));
    if (e.ty === 'fw') for (const q of foes) { if (distSeg2(q.x, q.z, e.x, e.z, e.x2, e.z2) < .7 && Math.abs(q.y - e.y) < 2.2) damage(sim, q, 40 * dt, e.by, 'burn'); }
    if (e.ty === 'tr') { e.arm -= dt; if (e.arm <= 0) for (const q of foes) if (Math.hypot(q.x - e.x, q.z - e.z) < .9 && Math.abs(q.y - e.y) < 1) { q.eff.root = 2.5; q.eff.reveal = 3; e.t = 0; emit(sim, {k: 'ab', id: e.by, el: 2, ab: 9, x: r1(e.x), z: r1(e.z)}); break; } }
    if (e.ty === 'wv') { e.x += e.dx * 14 * dt; e.z += e.dz * 14 * dt; if (colTop(e.x, e.z, .1) > e.y + 1) e.t = 0;
      for (const q of foes) if (!e.hit.includes(q.id) && Math.hypot(q.x - e.x, q.z - e.z) < 2.1 && Math.abs(q.y - e.y) < 2) { e.hit.push(q.id); q.eff.slow = 2; damage(sim, q, 70, e.by, 'water'); } }
    if (e.ty === 'bl' && e.t <= 0) { emit(sim, {k: 'boom', x: r1(e.x), y: r1(e.y), z: r1(e.z), c: '#FF663D'}); for (const q of foes) if (Math.hypot(q.x - e.x, q.z - e.z, (q.y - e.y) * .6) < 4.5) damage(sim, q, 140, e.by, 'fire'); }
    if (e.ty === 'ty') for (const q of foes) if (Math.hypot(q.x - e.x, q.z - e.z) < 4.2 && Math.abs(q.y - e.y) < 4) { q.eff.slow = .3; damage(sim, q, 25 * dt, e.by, 'burn'); }
    if (e.ty === 'bo') { e.vy -= 8 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
      if (colTop(e.x, e.z, .05) > e.y || e.t <= 0) { e.t = 0; emit(sim, {k: 'boom', x: r1(e.x), y: r1(e.y), z: r1(e.z), c: '#FFE14A', zap: 1}); for (const q of foes) if (Math.hypot(q.x - e.x, q.y + 1 - e.y, q.z - e.z) < 3.8) { q.eff.stun = 2.5; damage(sim, q, 10, e.by, 'volt'); } } }
  }
  else for (const e of sim.ents) if (e.ty === 'sm' || e.ty === 'wl') e.t -= dt;
  sim.ents = sim.ents.filter(e => e.t > 0);
  DYN = sim.ents.filter(e => e.ty === 'wl').map(e => ({x0: e.x - e.w / 2, x1: e.x + e.w / 2, z0: e.z - e.d / 2, z1: e.z + e.d / 2, h: e.h}));
  for (const p of sim.players) if (p.bot) botThink(sim, p, dt);
}
function onPoint(sim, c, r) { const n = [0, 0]; for (const p of sim.players) if (p.alive && Math.hypot(p.x - c.x, p.z - c.z) < r && p.y < 3) { n[p.team]++; p.ult = Math.min(100, p.ult + .02); } return n; }
function payPos(o) { const a = M.path[0], b = M.path[1], t = clamp(o.prog / o.len, 0, 1); return {x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t}; }
function modeStep(sim, dt) {
  const o = sim.obj;
  if (sim.mode === 'dm') { if (sim.tl <= 0) { const top = sim.players.slice().sort((a, b) => b.kills - a.kills)[0]; finish(sim, -1, (top ? top.name : '') + ' 우승!'); } }
  else if (sim.mode === 'ctl') {
    const n = onPoint(sim, M.point, 4.5); o.cont = n[0] && n[1] ? 1 : 0;
    if (!o.cont) for (const t of [0, 1]) if (n[t] && o.own !== t) { o.cap[t] += dt / 7 * (1 + .3 * (n[t] - 1)); o.cap[1 - t] = Math.max(0, o.cap[1 - t] - dt / 7);
      if (o.cap[t] >= 1) { o.own = t; o.cap = [0, 0]; emit(sim, {k: 'cap', msg: TEAMS[t].n + ' 거점 점령!'}); } }
    if (!n[0] && !n[1]) o.cap = o.cap.map(c => Math.max(0, c - dt / 14));
    if (o.own >= 0 && !o.cont) { o.pct[o.own] = Math.min(100, o.pct[o.own] + dt * 1.1); if (o.pct[o.own] >= 100) finish(sim, o.own, TEAMS[o.own].n + ' 승리!'); }
    if (sim.tl <= 0) finish(sim, o.pct[0] === o.pct[1] ? -1 : o.pct[0] > o.pct[1] ? 0 : 1, o.pct[0] === o.pct[1] ? '무승부' : TEAMS[o.pct[0] > o.pct[1] ? 0 : 1].n + ' 승리!');
  } else if (sim.mode === 'hyb') {
    if (o.stage === 0) {
      const n = onPoint(sim, M.point, 4.5); o.cont = n[0] && n[1] ? 1 : 0;
      if (n[0] && !n[1]) { o.cap = Math.min(100, o.cap + dt * 100 / 14 * (1 + .3 * (n[0] - 1))); if (o.cap >= 100) { o.stage = 1; sim.tl += 90; emit(sim, {k: 'cap', msg: '거점 점령! 화물을 호위하세요'}); } }
      if (sim.tl <= 0 && !n[0]) finish(sim, 1, '수비 승리! (B팀)');
    } else {
      const pp = payPos(o), n = onPoint(sim, pp, 4); o.cont = n[0] && n[1] ? 1 : 0;
      if (n[0] && !n[1]) { o.prog += dt * 1.5; o.idle = 0; } else if (!n[0]) { o.idle += dt; if (o.idle > 8) o.prog = Math.max(o.cp, o.prog - dt * .4); }
      if (!o.cp && o.prog >= o.len / 2) { o.cp = o.len / 2; sim.tl += 60; emit(sim, {k: 'cap', msg: '체크포인트 도달! +1:00'}); }
      if (o.prog >= o.len) finish(sim, 0, '화물 도착! 공격 승리 (A팀)');
      else if (sim.tl <= 0) { if (n[0]) sim.tl = 0; else finish(sim, 1, '수비 승리! (B팀)'); }
    }
  } else if (sim.mode === 'spk') {
    if (!o.planted) {
      if (!o.carrier) for (const p of sim.players) if (p.alive && p.team === 0 && Math.hypot(p.x - o.sx, p.z - o.sz) < 1.4) { o.carrier = p.id; break; }
      const c = sim.players.find(p => p.id === o.carrier);
      if (c) {
        o.sx = c.x; o.sy = c.y; o.sz = c.z;
        const site = Math.hypot(c.x - M.siteA.x, c.z - M.siteA.z) < 4.5 ? 'A' : Math.hypot(c.x - M.siteB.x, c.z - M.siteB.z) < 4.5 ? 'B' : null;
        if (site && c.act) { o.plant += dt; if (o.plant >= 3.5) { o.planted = 1; o.st = 40; o.site = site; o.carrier = null; o.plant = 0; emit(sim, {k: 'cap', msg: '스파이크 설치됨 — ' + site + ' 사이트'}); } } else o.plant = 0;
      }
      if (sim.tl <= 0) roundEnd(sim, 1, '시간 종료 — 수비 승리');
    } else {
      o.st -= dt;
      const df = sim.players.find(p => p.alive && p.team === 1 && p.act && Math.hypot(p.x - o.sx, p.z - o.sz) < 1.8 && Math.abs(p.y - o.sy) < 1.5);
      if (df) { o.defuse += dt; if (o.defuse >= 6) roundEnd(sim, 1, '해체 성공 — 수비 승리'); } else o.defuse = 0;
      if (o.st <= 0 && sim.phase === 'live') { emit(sim, {k: 'boom', x: r1(o.sx), y: r1(o.sy), z: r1(o.sz), c: '#FF4D6A', big: 1}); for (const q of sim.players) if (q.alive && Math.hypot(q.x - o.sx, q.z - o.sz) < 9) damage(sim, q, 200, null, 'spike'); roundEnd(sim, 0, '스파이크 폭발 — 공격 승리'); }
    }
  }
}

// ================= BOT AI =================
function bfs(sx, sz, gx, gz) {
  const W = M.W, D = M.D, a = toIx(sx), b = toIz(sz), c = clamp(toIx(gx), 0, W - 1), d = clamp(toIz(gz), 0, D - 1);
  if (cellH(c, d) > 4) return [];
  const prev = new Int32Array(W * D).fill(-1), q = [b * W + a]; prev[q[0]] = q[0]; let head = 0;
  while (head < q.length) { const cur = q[head++]; if (cur === d * W + c) break; const cx = cur % W, cz = (cur / W) | 0, ch = cellH(cx, cz);
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + ox, nz = cz + oz, nh = cellH(nx, nz), n = nz * W + nx; if (nh < 5 && nh - ch < 1.3 && prev[n] < 0) { prev[n] = cur; q.push(n); } } }
  let cur = d * W + c; if (prev[cur] < 0) return [];
  const path = []; while (cur !== b * W + a) { path.unshift({x: (cur % W + .5) * CS - M.offX, z: (((cur / W) | 0) + .5) * CS - M.offZ}); cur = prev[cur]; }
  return path;
}
function botGoal(sim, p) {
  const o = sim.obj, off = r => ({x: rnd(-r, r), z: rnd(-r, r)}), add = (a, b) => ({x: a.x + b.x, z: a.z + b.z});
  if (sim.mode === 'ctl') return add(M.point, off(3));
  if (sim.mode === 'hyb') return o.stage === 0 ? add(M.point, off(3)) : add(payPos(o), off(2));
  if (sim.mode === 'spk') {
    const site = s => s ? M.siteB : M.siteA;
    if (p.team === 0) { if (o.planted) return add({x: o.sx, z: o.sz}, off(5)); if (o.carrier === p.id) return site(o.goal); if (!o.carrier) return {x: o.sx, z: o.sz}; return add(site(o.goal), off(4)); }
    if (o.planted) return {x: o.sx, z: o.sz}; return add(site(p.ai.site), off(4));
  }
  const en = sim.players.filter(q => q.alive && isFoe(sim, p, q));
  if (en.length && Math.random() < .6) { const e = en[Math.floor(Math.random() * en.length)]; return {x: e.x, z: e.z}; }
  return {x: rnd(-M.offX + 3, M.offX - 3), z: rnd(-M.offZ + 3, M.offZ - 3)};
}
function botThink(sim, p, dt) {
  if (!p.alive) return;
  const ai = p.ai, D = DIFF[sim.diff] || DIFF[1], Wp = WEP[p.w];
  p.cd[0] = Math.max(0, p.cd[0] - dt); p.cd[1] = Math.max(0, p.cd[1] - dt);
  if (sim.phase !== 'live') { physStep(p, 0, 0, false, 0, dt); return; }
  const eye = {x: p.x, y: p.y + EYE, z: p.z};
  let tgt = null, td = 1e9;
  for (const q of sim.players) {
    if (!q.alive || !isFoe(sim, p, q)) continue;
    const dx = q.x - p.x, dz = q.z - p.z, dist = Math.hypot(dx, dz, q.y - p.y); if (dist > 55) continue;
    const aware = Math.abs(angDiff(p.yaw, yawTo(dx, dz))) < 1.3 || dist < 4 || sim.time - p.lastHurt < 1 || q.eff.reveal > 0;
    if (aware && dist < td && canSee(sim, eye, q, q.eff.reveal > 0)) { tgt = q; td = dist; }
  }
  if (ai.reload > 0) { ai.reload -= dt; if (ai.reload <= 0) ai.ammo = Wp.mag; }
  let wx = 0, wz = 0, jump = false; p.act = 0;
  const o = sim.obj;
  if (tgt) {
    if (ai.seen !== tgt.id) { ai.seen = tgt.id; ai.react = D.react * rnd(.7, 1.3); ai.aimErr = rnd(-1, 1) * D.err * 3; }
    ai.seenT = sim.time; ai.goal = {x: tgt.x, z: tgt.z};
    const aimY = tgt.y + (Math.random() < .25 ? 1.6 : 1.0), dx = tgt.x - p.x, dz = tgt.z - p.z, hd = Math.hypot(dx, dz);
    const wy = yawTo(dx, dz) + ai.aimErr, wp = Math.atan2(aimY - eye.y, hd) + ai.aimErr * .5, da = angDiff(p.yaw, wy);
    p.yaw += Math.sign(da) * Math.min(Math.abs(da), D.turn * dt); p.pitch += clamp(wp - p.pitch, -D.turn * dt, D.turn * dt);
    ai.aimErr *= Math.pow(.3, dt); ai.react -= dt; ai.abT -= dt;
    if (ai.abT <= 0) { ai.abT = rnd(2, 5);
      const kk = ELS[p.el].k, ab = (k) => ability(sim, p.id, k, eye.x, eye.y, eye.z, p.yaw, p.pitch);
      if (p.ult >= 100 && td < 18) ab(3);
      else if (p.cd[0] <= 0 && Math.random() < .5 && !(kk === 'grass')) ab(1);
      else if (p.cd[1] <= 0 && (kk !== 'water' || p.hp < 70)) ab(2);
    }
    ai.fireT -= dt; ai.pause -= dt;
    if (ai.react <= 0 && Math.abs(da) < .07 && ai.reload <= 0 && ai.pause <= 0 && ai.fireT <= 0) {
      ai.fireT = Wp.rate * 1.15; ai.shots++; ai.ammo--; p.fl = .06;
      const spread = Wp.ads * 2 + .004 + Math.min(ai.shots, 6) * Wp.kick * .5 + (p.eff.stun > 0 ? .05 : 0);
      const dmg = new Map(); let head = false, end = null;
      for (let i = 0; i < Wp.pel; i++) {
        const d = dirFrom(p.yaw + rnd(-1, 1) * spread, p.pitch + rnd(-1, 1) * spread), tm = mapRay(eye.x, eye.y, eye.z, d.x, d.y, d.z, 200);
        const h = rayPlayers(eye, d, tm, sim.players, q => isFoe(sim, p, q)), t = h ? h.t : tm;
        if (!end) end = {x: eye.x + d.x * t, y: eye.y + d.y * t, z: eye.z + d.z * t};
        if (h) { let dm = Wp.dmg * (h.head ? Wp.hm : 1); if (Wp.fall && h.t > Wp.fall[0]) dm *= Wp.fall[1]; dmg.set(h.p, (dmg.get(h.p) || 0) + dm); head = head || h.head; }
      }
      emit(sim, {k: 'fire', id: p.id, w: p.w, o: [r1(eye.x), r1(eye.y - .2), r1(eye.z)], e: [r1(end.x), r1(end.y), r1(end.z)]});
      for (const [q, dm] of dmg) damage(sim, q, dm, p.id, 'gun', head);
      if (ai.shots >= (Wp.auto ? D.burst : 1)) { ai.shots = 0; ai.pause = Wp.auto ? rnd(.25, .5) : Wp.rate; ai.aimErr = rnd(-1, 1) * D.err; }
      if (ai.ammo <= 0) ai.reload = Wp.rl;
    } else if (ai.pause > 0 || Math.abs(da) > .3) {
      ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafeT = rnd(.4, 1); ai.strafe *= -1; if (Math.random() < .15) jump = true; }
      wx = Math.cos(p.yaw) * ai.strafe; wz = -Math.sin(p.yaw) * ai.strafe;
    }
  } else {
    ai.seen = null; ai.shots = 0;
    if (ai.ammo < Wp.mag * .4 && ai.reload <= 0) ai.reload = Wp.rl;
    ai.goalT -= dt;
    if (!ai.goal || ai.goalT <= 0 || Math.hypot(ai.goal.x - p.x, ai.goal.z - p.z) < 1) { ai.goal = botGoal(sim, p); ai.goalT = sim.mode === 'dm' ? rnd(4, 8) : rnd(2, 4); ai.pathT = 0; }
    ai.pathT -= dt; if (ai.pathT <= 0) { ai.path = bfs(p.x, p.z, ai.goal.x, ai.goal.z); ai.pathT = .8; }
    let stop = false;
    if (sim.mode === 'spk') {
      if (o.carrier === p.id && (Math.hypot(p.x - M.siteA.x, p.z - M.siteA.z) < 3.5 || Math.hypot(p.x - M.siteB.x, p.z - M.siteB.z) < 3.5)) { p.act = 1; stop = true; }
      if (p.team === 1 && o.planted && Math.hypot(p.x - o.sx, p.z - o.sz) < 1.4) { p.act = 1; stop = true; }
    }
    const nx = ai.path[0];
    if (nx && !stop) {
      if (Math.hypot(nx.x - p.x, nx.z - p.z) < .45) ai.path.shift();
      const dx = nx.x - p.x, dz = nx.z - p.z, l = Math.hypot(dx, dz) || 1; wx = dx / l; wz = dz / l;
      const da = angDiff(p.yaw, yawTo(dx, dz)); p.yaw += Math.sign(da) * Math.min(Math.abs(da), 7 * dt); p.pitch *= .9;
      if (colTop(nx.x, nx.z, .1) > p.y + .3 && l < 2.2) jump = true;
    }
    ai.stuckT += dt; if (ai.stuckT > 1.5) { if (Math.hypot(p.x - ai.lx, p.z - ai.lz) < .5 && !stop) { jump = true; ai.goal = null; } ai.stuckT = 0; ai.lx = p.x; ai.lz = p.z; }
  }
  const e = p.eff, spd = 6.6 * Wp.spd * moveMul([e.root, e.slow, e.burst, e.stun, e.od], 1);
  physStep(p, wx, wz, jump, spd, dt);
  if (p.y < -5) spawnPlayer(sim, p);
}

// ================= SNAPSHOT =================
function snapshot(sim) {
  return {m: sim.mode, mi: sim.mapIdx, ph: sim.phase, pt: r1(sim.phaseT), tl: r1(Math.max(0, sim.tl)), sc: sim.score, tm: r1(sim.time), msg: sim.msg, win: sim.win,
    ps: sim.players.map(p => ({id: p.id, n: p.name, t: p.team, el: p.el, b: p.bot ? 1 : 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), yw: r2(p.yaw), pt: r2(p.pitch), hp: Math.ceil(p.hp), ar: Math.ceil(p.armor),
      al: p.alive ? 1 : 0, k: p.kills, d: p.deaths, u: Math.floor(p.ult), tp: p.tp, w: p.w, rT: r1(p.rT), fl: p.fl > 0 ? 1 : 0,
      e: [r1(p.eff.root), r1(p.eff.slow), r1(p.eff.burst), r1(p.eff.stun), r1(p.eff.od), r1(p.eff.fort), r1(p.eff.reveal)]})),
    en: sim.ents.map(e => ({i: e.id, ty: e.ty, x: r2(e.x), y: r2(e.y || 0), z: r2(e.z), x2: e.x2 && r2(e.x2), z2: e.z2 && r2(e.z2), dx: e.dx, dz: e.dz, r: e.r, w: e.w, d: e.d, h: e.h, t: r1(e.t), tm: e.team, by: e.by})),
    o: Object.assign({}, sim.obj, {hit: undefined}), kf: sim.kf};
}

// ================= THREE SETUP =================
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(1, devicePixelRatio)); renderer.autoClear = false;
const scene = new THREE.Scene(), SKY = new THREE.Color('#8fcfff');
scene.background = SKY; scene.fog = new THREE.Fog(SKY, 40, 150);
const camera = new THREE.PerspectiveCamera(75, 1, .05, 400); camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight('#e6f4ff', '#4b5266', 1.5));
const sun = new THREE.DirectionalLight('#fff4e0', 1.4); sun.position.set(30, 60, 20); scene.add(sun);
const gunScene = new THREE.Scene(), gunCam = new THREE.PerspectiveCamera(65, 1, .01, 10);
gunScene.add(new THREE.HemisphereLight('#ffffff', '#555566', 1.6)); const gl2 = new THREE.DirectionalLight('#fff', 1); gl2.position.set(1, 2, 1); gunScene.add(gl2);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = gunCam.aspect = w / h; camera.updateProjectionMatrix(); gunCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / 2, uv.getY(i) * dims[f][1] / 2); }
  g.translate(0, h / 2, 0); return g;
}
let worldGroup = null;
function buildWorld() {
  if (worldGroup) { scene.remove(worldGroup); worldGroup.traverse(o => o.geometry && o.geometry.dispose()); }
  worldGroup = new THREE.Group(); scene.add(worldGroup);
  const fw = M.W * CS, fd = M.D * CS, ftex = TX.floor.clone(); ftex.needsUpdate = true; ftex.repeat.set(fw / 2, fd / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), new THREE.MeshLambertMaterial({map: ftex})); floor.rotation.x = -Math.PI / 2; worldGroup.add(floor);
  const groups = {}, mats = {1.2: TX.crate, 2.4: TX.wall, 3.6: TX.tower, 7: TX.edge};
  for (let iz = 0; iz < M.D; iz++) for (let ix = 0; ix < M.W; ix++) { const h = M.h[iz][ix]; if (h) (groups[h] = groups[h] || []).push([ix, iz]); }
  for (const h in groups) {
    const list = groups[h], im = new THREE.InstancedMesh(boxGeo(CS, +h, CS), new THREE.MeshLambertMaterial({map: mats[h]}), list.length), m = new THREE.Matrix4();
    list.forEach(([ix, iz], i) => { m.makeTranslation((ix + .5) * CS - M.offX, 0, (iz + .5) * CS - M.offZ); im.setMatrixAt(i, m); });
    worldGroup.add(im);
  }
  // 목표 표시
  const ring = (c, r, col) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - .25, r, 48), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: .8, side: THREE.DoubleSide})); m.rotation.x = -Math.PI / 2; m.position.set(c.x, .03, c.z); worldGroup.add(m); return m; };
  OBJ.ring = null; OBJ.siteA = OBJ.siteB = null; OBJ.cart = null; OBJ.spike = null;
  const mode = M.def.mode;
  if (mode === 'ctl' || mode === 'hyb') OBJ.ring = ring(M.point, 4.5, '#ffffff');
  if (mode === 'spk') { OBJ.siteA = ring(M.siteA, 4.5, '#FF9A42'); OBJ.siteB = ring(M.siteB, 4.5, '#FF9A42'); }
  if (mode === 'hyb') {
    const cart = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 2.6), new THREE.MeshLambertMaterial({color: '#46536A'})); body.position.y = .9;
    const core = new THREE.Mesh(new THREE.BoxGeometry(.9, .9, .9), new THREE.MeshBasicMaterial({color: '#35D6CE'})); core.position.y = 1.9;
    cart.add(body, core); for (const [x, z] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .2, 10), new THREE.MeshLambertMaterial({color: '#100E19'})); wh.rotation.z = Math.PI / 2; wh.position.set(x, .35, z); cart.add(wh); }
    worldGroup.add(cart); OBJ.cart = cart; OBJ.cartRing = new THREE.Mesh(new THREE.RingGeometry(3.7, 4, 40), new THREE.MeshBasicMaterial({color: '#55D9FF', transparent: true, opacity: .6, side: THREE.DoubleSide})); OBJ.cartRing.rotation.x = -Math.PI / 2; worldGroup.add(OBJ.cartRing);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(.3, OBJ.len = Math.hypot(M.path[1].z - M.path[0].z)), new THREE.MeshBasicMaterial({color: '#FFD16A', transparent: true, opacity: .5})); line.rotation.x = -Math.PI / 2; line.position.set(M.point.x, .02, (M.path[0].z + M.path[1].z) / 2); worldGroup.add(line);
  }
  if (mode === 'spk') { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, .5, 8), new THREE.MeshLambertMaterial({color: '#FF4D6A', emissive: '#550011'})); worldGroup.add(sp); OBJ.spike = sp; }
  for (const k of ['ent', 'av']) { for (const m of REG[k].values()) scene.remove(m); REG[k].clear(); }
}
const OBJ = {}, REG = {ent: new Map(), av: new Map()};

// 캐릭터 모델 (지피티 요원 스프라이트를 3D 블록으로)
function nameSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 48; const x = c.getContext('2d');
  x.font = '700 30px "Chakra Petch",sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#000a'; x.strokeText(text, 128, 34); x.fillStyle = color; x.fillText(text, 128, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), depthTest: false, transparent: true})); s.scale.set(1.6, .3, 1); s.position.y = 2.25; return s;
}
function makeAvatar(q, mode, myTeam) {
  const g = new THREE.Group(), el = ELS[q.el], team = mode === 'dm' ? el.c : TEAMS[q.t].c;
  const L = c => new THREE.MeshLambertMaterial({color: c}), B = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const mBody = L(el.c), mDark = L('#2a3142'), mHelm = L('#8295A9'), mVis = new THREE.MeshBasicMaterial({color: team});
  const leg = x => { const p = new THREE.Group(); p.position.set(x, .72, 0); p.add(B(.26, .72, .3, mDark, 0, -.36, 0)); return p; };
  const legL = leg(-.15), legR = leg(.15);
  const arms = new THREE.Group(); arms.position.set(0, 1.32, 0);
  arms.add(B(.16, .16, .55, mBody, -.3, -.05, -.22), B(.16, .16, .55, mBody, .3, -.05, -.22), B(.12, .16, .8, mDark, .12, -.02, -.55));
  g.add(legL, legR, B(.64, .66, .38, mBody, 0, 1.05, 0), B(.66, .1, .4, mVis, 0, .78, 0), B(.44, .44, .44, mHelm, 0, 1.62, 0), B(.38, .13, .06, mVis, 0, 1.65, -.23), arms);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .05, 6, 24), new THREE.MeshBasicMaterial({color: '#56C978'})); ring.rotation.x = Math.PI / 2; ring.position.y = .15; ring.visible = false; g.add(ring);
  const bub = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12), new THREE.MeshBasicMaterial({color: '#B5F4FF', transparent: true, opacity: .25, depthWrite: false})); bub.position.y = 1; bub.visible = false; g.add(bub);
  const ally = mode !== 'dm' && q.t === myTeam;
  if (ally) g.add(nameSprite(q.n, team));
  g.userData = {legL, legR, arms, ring, bub, ph: 0};
  return g;
}

// 1인칭 총 모델 (6종)
function buildGun(i) {
  const g = new THREE.Group(), L = c => new THREE.MeshLambertMaterial({color: c}), dk = L('#232a3a'), md = L('#46536A'), lt = L('#71839A'), ac = L('#35D6CE'), or = L('#FF9A42');
  const B = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); };
  if (i === 0) { B(.08, .1, .55, md, 0, 0, -.1); B(.05, .05, .3, dk, 0, .01, -.5); B(.06, .14, .07, dk, 0, -.1, .02); B(.06, .16, .08, or, 0, -.11, -.16); B(.07, .08, .2, dk, 0, -.02, .25); B(.03, .04, .14, ac, 0, .07, -.05); }
  if (i === 1) { B(.08, .11, .36, lt, 0, 0, -.05); B(.04, .04, .18, dk, 0, .01, -.32); B(.05, .22, .06, dk, 0, -.15, -.12); B(.06, .12, .07, dk, 0, -.09, .07); B(.03, .03, .2, ac, 0, .07, -.05); }
  if (i === 2) { B(.07, .09, .75, dk, 0, 0, -.15); B(.035, .035, .45, md, 0, .01, -.7); B(.06, .06, .3, md, 0, .09, -.1); B(.075, .075, .04, ac, 0, .09, -.26); B(.06, .14, .07, dk, 0, -.1, .05); B(.07, .1, .25, md, 0, -.02, .3); }
  if (i === 3) { B(.1, .1, .6, md, 0, 0, -.15); B(.06, .06, .5, dk, 0, -.03, -.35); B(.09, .07, .2, or, 0, -.08, -.35); B(.07, .14, .08, dk, 0, -.1, .05); B(.08, .1, .22, md, 0, -.02, .25); }
  if (i === 4) { B(.06, .09, .26, lt, 0, 0, -.08); B(.055, .16, .07, dk, 0, -.1, .02); B(.02, .03, .06, ac, 0, .06, -.16); }
  if (i === 5) { B(.11, .13, .65, dk, 0, 0, -.12); B(.06, .06, .35, md, 0, .01, -.6); B(.12, .14, .16, or, 0, -.12, -.1); B(.06, .14, .07, dk, 0, -.1, .1); B(.08, .1, .22, md, 0, -.02, .3); B(.04, .03, .3, ac, 0, .08, -.1); }
  const flash = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({color: '#FFD16A'})); flash.position.set(0, .01, i === 2 ? -.95 : i === 4 ? -.25 : i === 1 ? -.45 : -.7); flash.visible = false; g.add(flash);
  g.userData.flash = flash; g.visible = false; g.scale.setScalar(.72); gunScene.add(g); return g;
}
const GUNS = WEP.map((_, i) => buildGun(i));
const arm = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .4), new THREE.MeshLambertMaterial({color: '#FF663D'})); gunScene.add(arm);

// 이펙트
const FX = [];
const lineMat = new THREE.LineBasicMaterial({color: '#FFE9A8', transparent: true, opacity: .9});
function tracer(a, b) { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x, a.y, a.z), new THREE.Vector3(b.x, b.y, b.z)]); const l = new THREE.Line(g, lineMat.clone()); scene.add(l); FX.push({o: l, t: .07, k: 'line'}); }
const sparkGeo = new THREE.BoxGeometry(.08, .08, .08);
function sparks(p, color, n = 6, sp = 4) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({color})); m.position.set(p.x, p.y, p.z); scene.add(m); FX.push({o: m, t: rnd(.2, .45), k: 'spark', v: new THREE.Vector3(rnd(-sp, sp), rnd(0, sp * 1.2), rnd(-sp, sp))}); } }
function boom(p, color, big) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({color, transparent: true, opacity: .8})); m.position.set(p.x, p.y + .5, p.z); scene.add(m); FX.push({o: m, t: .5, k: 'boom', s: big ? 9 : 4.5}); sparks({x: p.x, y: p.y + .5, z: p.z}, color, 14, 9); }
function stepFX(dt) {
  for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.t -= dt;
    if (f.k === 'spark') { f.v.y -= 15 * dt; f.o.position.addScaledVector(f.v, dt); }
    if (f.k === 'boom') { const s = f.s * (1 - f.t / .5) + .5; f.o.scale.set(s, s, s); f.o.material.opacity = f.t * 1.6; }
    if (f.t <= 0) { scene.remove(f.o); f.o.geometry !== sparkGeo && f.o.geometry.dispose(); f.o.material.dispose(); FX.splice(i, 1); } }
}

// ================= LOCAL PLAYER =================
const keys = new Set(); let mouseL = false, mouseR = false, mdx = 0, mdy = 0;
const me = {x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, rec: 0, ground: true, dashT: 0, w: 0, ammo: WEP.map(w => w.mag), rl: 0, fireT: 0, drawT: 0, adsK: 0,
  spray: 0, kick: 0, bob: 0, hurtT: 0, hitT: 0, headT: 0, tp: -1, alive: true, sendT: 0, cd: [0, 0], lastW: 0};
const rend = new Map();
function myP() { return S.snap && S.snap.ps.find(p => p.id === S.myId); }
const foeOf = (mode, a, b) => a.id !== b.id && (mode === 'dm' || a.t !== b.t);
function handleEvent(e) {
  const P = myP(), vol = (x, z) => Math.max(0, 1 - Math.hypot(x - me.x, z - me.z) / 45);
  if (e.k === 'fire') { if (e.id === S.myId) return; tracer({x: e.o[0], y: e.o[1], z: e.o[2]}, {x: e.e[0], y: e.e[1], z: e.e[2]}); sfx(WEP[e.w].snd, vol(e.o[0], e.o[2]) * .8); const r = rend.get(e.id); if (r) r.fl = .06; }
  else if (e.k === 'hit') { if (e.v === S.myId) { me.hurtT = .5; me.hurtDir = Math.atan2(e.fx - me.x, e.fz - me.z); sfx('hurt'); } else { const r = rend.get(e.v); if (r) sparks({x: r.x, y: r.y + 1.2, z: r.z}, '#ff4d6a', 4, 3); } }
  else if (e.k === 'kill') { if (e.by === S.myId && e.v !== S.myId) { sfx('kill'); if (e.st >= 2) streakMsg(e.st); } sparks({x: e.x, y: e.y + 1, z: e.z}, '#ffffff', 10, 5); }
  else if (e.k === 'boom') { boom({x: e.x, y: e.y, z: e.z}, e.c, e.big); sfx(e.zap ? 'zap' : 'boom', Math.max(.25, vol(e.x, e.z))); }
  else if (e.k === 'ab') sfx('ab', Math.max(.2, vol(e.x, e.z)));
  else if (e.k === 'cap') { sfx('cap'); banner(e.msg); }
  else if (e.k === 'round') sfx('round');
  else if (e.k === 'imp' && e.id === S.myId) { me.vx += e.vx; me.vy = Math.max(me.vy, e.vy); me.vz += e.vz; me.ground = false; me.dashT = .25; }
}
let bannerT = 0; function banner(m) { $('#streak').textContent = m; bannerT = 2.5; }
function streakMsg(n) { banner(n >= 5 ? `${n}연속 처치 — 막을 수 없음!` : `${n}연속 처치!`); }

function curSpread(P) {
  const W = WEP[me.w], e = P.e; if (e[4] > 0) return 0;
  const walk = keys.has('ShiftLeft'), sp = Math.min(1, Math.hypot(me.vx, me.vz) / 6.6);
  return (me.adsK > .8 ? W.ads : W.hip) + sp * W.mv * (walk ? .4 : 1) + (me.ground ? 0 : W.mv * 1.2) + me.spray + (e[3] > 0 ? .05 : 0);
}
function othersList() { return S.snap.ps.filter(p => p.id !== S.myId).map(p => { const r = rend.get(p.id) || p; return {id: p.id, t: p.t, alive: !!p.al, x: r.x, y: r.y, z: r.z}; }); }
function localStep(dt) {
  const snap = S.snap, P = myP(); if (!P) return;
  if (P.tp !== me.tp) { me.tp = P.tp; Object.assign(me, {x: P.x, y: P.y, z: P.z, yaw: P.yw, pitch: 0, rec: 0, vx: 0, vy: 0, vz: 0, rl: 0, spray: 0, dashT: 0}); me.ammo = WEP.map(w => w.mag); if (snap.m === 'spk' || snap.ph === 'pre') me.cd = [0, 0]; }
  me.alive = !!P.al;
  const W = WEP[me.w], fovNow = 75 + (W.fov - 75) * me.adsK, sensK = fovNow / 75;
  me.yaw -= mdx * .0022 * S.sens * sensK; me.pitch = clamp(me.pitch - mdy * .0022 * S.sens * sensK, -1.5, 1.5); mdx = mdy = 0;
  me.rec = Math.max(0, me.rec - dt * 3 * Math.max(.05, me.rec * 10)); me.spray = Math.max(0, me.spray - dt * .2);
  me.cd[0] = Math.max(0, me.cd[0] - dt); me.cd[1] = Math.max(0, me.cd[1] - dt);
  for (const k of ['hurtT', 'hitT', 'headT', 'drawT']) me[k] = Math.max(0, me[k] - dt); me.kick = Math.max(0, me.kick - dt * 7);
  const canAct = me.alive && snap.ph === 'live', canMove = me.alive && (snap.ph === 'live' || snap.ph === 'end' || snap.ph === 'over');
  let wx = 0, wz = 0;
  if (canMove) {
    const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    wx = -Math.sin(me.yaw) * f + Math.cos(me.yaw) * s; wz = -Math.cos(me.yaw) * f - Math.sin(me.yaw) * s; const l = Math.hypot(wx, wz); if (l) { wx /= l; wz /= l; }
  }
  const spd = 6.6 * W.spd * (keys.has('ShiftLeft') ? .5 : 1) * (1 - me.adsK * .45) * moveMul(P.e, 1);
  if (me.alive) physStep(me, wx, wz, canMove && keys.has('Space'), spd, dt);
  if (me.y < -5) { me.y = 5; }
  me.bob += Math.hypot(me.vx, me.vz) * dt * (me.ground ? 1.6 : 0);
  // 무기 교체
  for (let i = 0; i < 6; i++) if (keys.has('Digit' + (i + 1)) && me.w !== i) { me.w = i; me.rl = 0; me.drawT = .35; keys.delete('Digit' + (i + 1)); }
  if (mouseR && canAct) me.adsK = Math.min(1, me.adsK + dt * 8); else me.adsK = Math.max(0, me.adsK - dt * 8);
  me.fireT -= dt;
  if (me.rl > 0) { me.rl -= dt; if (me.rl <= 0) me.ammo[me.w] = WEP[me.w].mag; }
  if (canAct) {
    if (keys.has('KeyR') && me.ammo[me.w] < W.mag && me.rl <= 0) { me.rl = W.rl; sfx('reload'); }
    if (mouseL && me.fireT <= 0 && me.rl <= 0 && me.drawT <= 0) { if (me.ammo[me.w] <= 0 && P.e[4] <= 0) { me.rl = W.rl; sfx('reload'); } else { fire(P); if (!W.auto) mouseL = false; } }
    const el = ELS[P.el];
    for (const [code, k] of [['KeyE', 1], ['KeyQ', 2], ['KeyX', 3]]) if (keys.has(code)) {
      keys.delete(code);
      const ok = k < 3 ? me.cd[k - 1] <= 0 : P.u >= 100; if (!ok) continue;
      if (k < 3) me.cd[k - 1] = el.s[k - 1][2];
      const hy = me.yaw;
      if (el.k === 'volt' && k === 1) { me.vx = -Math.sin(hy) * 26; me.vz = -Math.cos(hy) * 26; me.dashT = .22; sfx('dash'); }
      if (el.k === 'wind' && k === 1) { me.vy = 13; me.vx += -Math.sin(hy) * 4; me.vz += -Math.cos(hy) * 4; me.ground = false; me.dashT = .3; sfx('dash'); }
      send({t: 'ab', k, x: r2(me.x), y: r2(me.y + EYE), z: r2(me.z), yw: r2(me.yaw), pt: r2(me.pitch + me.rec)});
    }
  }
  const act = keys.has('KeyG') ? 1 : 0;
  // 동기화
  me.sendT -= dt;
  if (S.isHost) { const sp = S.sim && S.sim.players.find(p => p.id === S.myId); if (sp && sp.alive) Object.assign(sp, {x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, w: me.w, act}); }
  else if (me.sendT <= 0) { me.sendT = 1 / 30; send({t: 'st', x: r2(me.x), y: r2(me.y), z: r2(me.z), yw: r2(me.yaw), pt: r2(me.pitch), w: me.w, act}); }
  for (const p of snap.ps) { if (p.id === S.myId) continue;
    let r = rend.get(p.id); if (!r || r.tp !== p.tp) { r = {x: p.x, y: p.y, z: p.z, yw: p.yw, pt: p.pt, tp: p.tp, fl: 0, spd: 0}; rend.set(p.id, r); }
    const k = Math.min(1, dt * 14), ox = r.x, oz = r.z; r.x += (p.x - r.x) * k; r.y += (p.y - r.y) * k; r.z += (p.z - r.z) * k; r.yw += angDiff(r.yw, p.yw) * k; r.pt = p.pt; r.fl = Math.max(0, r.fl - dt); if (p.fl && S.isHost) r.fl = .03; r.spd = Math.hypot(r.x - ox, r.z - oz) / dt; }
}
function fire(P) {
  const W = WEP[me.w], od = P.e[4] > 0;
  if (!od) me.ammo[me.w]--; me.fireT = W.rate * (od ? .85 : 1);
  const spread = curSpread(P), eye = {x: me.x, y: me.y + EYE, z: me.z}, list = othersList(), mode = S.snap.m, mine = {id: S.myId, t: P.t};
  const dmg = new Map(); let head = false, end = null;
  const mz = new THREE.Vector3(.25, -.2, -.8).applyEuler(camera.rotation).add(camera.position);
  for (let i = 0; i < W.pel; i++) {
    const d = dirFrom(me.yaw + rnd(-1, 1) * spread, me.pitch + me.rec + rnd(-1, 1) * spread), tm = mapRay(eye.x, eye.y, eye.z, d.x, d.y, d.z, 250);
    const h = rayPlayers(eye, d, tm, list, q => foeOf(mode, mine, q)), t = h ? h.t : tm, pt = {x: eye.x + d.x * t, y: eye.y + d.y * t, z: eye.z + d.z * t};
    if (!end) end = pt; if (i < 4) tracer(mz, pt); if (!h && tm < 250 && i < 3) sparks(pt, '#FFD16A', 3, 2);
    if (h) { let dm = W.dmg * (h.head ? W.hm : 1); if (W.fall && h.t > W.fall[0]) dm *= W.fall[1]; dmg.set(h.p.id, (dmg.get(h.p.id) || 0) + dm); head = head || h.head; }
  }
  send({t: 'fire', w: me.w, o: [r1(mz.x), r1(mz.y), r1(mz.z)], e: [r1(end.x), r1(end.y), r1(end.z)]});
  for (const [v, dm] of dmg) send({t: 'hit', v, d: Math.round(dm), h: head ? 1 : 0});
  if (dmg.size) { me.hitT = .15; if (head) { me.headT = .3; sfx('head'); } else sfx('hit'); }
  if (!od) { me.spray = Math.min(.05, me.spray + W.kick * .5); me.rec += W.kick * (me.adsK > .5 ? .6 : 1); }
  me.kick = 1; sfx(W.snd, .9); GUNS[me.w].userData.flash.visible = true; setTimeout(() => GUNS[me.w].userData.flash.visible = false, 40);
}
function send(m) { if (S.isHost) hostHandle(S.myId, m); else if (S.conn && S.conn.open) S.conn.send(m); }
function hostHandle(id, m) {
  if (m.t === 'pref') { const l = S.lobby.find(p => p.id === id); if (l && !S.inMatch) { if (m.el != null) l.el = clamp(m.el | 0, 0, ELS.length - 1); if (m.swap) { const nt = 1 - l.team; if (S.lobby.filter(p => p.team === nt).length < 5) l.team = nt; } broadcastLobby(); } return; }
  const sim = S.sim; if (!sim) return;
  const p = sim.players.find(q => q.id === id); if (!p) return;
  if (m.t === 'st') { if (p.alive && Math.hypot(m.x - p.x, m.z - p.z) < 8) { p.x = +m.x; p.y = +m.y; p.z = +m.z; } p.yaw = +m.yw; p.pitch = +m.pt; p.w = clamp(m.w | 0, 0, 5); p.act = m.act ? 1 : 0; }
  else if (m.t === 'fire') { if (!p.alive || sim.phase !== 'live') return; p.fl = .06; emit(sim, {k: 'fire', id, w: clamp(m.w | 0, 0, 5), o: m.o, e: m.e}); }
  else if (m.t === 'hit') { if (sim.phase === 'live') applyHit(sim, id, m.v, +m.d || 0, !!m.h); }
  else if (m.t === 'ab') ability(sim, id, m.k | 0, +m.x, +m.y, +m.z, +m.yw, +m.pt);
}

// ================= RENDER =================
function syncWorld(dt) {
  const snap = S.snap, P = myP(); if (!P) return;
  const mode = snap.m, t = performance.now() / 1000;
  // 캐릭터
  const seen = new Set();
  for (const q of snap.ps) {
    if (q.id === S.myId) continue; seen.add(q.id);
    let a = REG.av.get(q.id); if (!a || a.userData.key !== q.el + ':' + q.t + ':' + P.t) { if (a) scene.remove(a); a = makeAvatar(q, mode, P.t); a.userData.key = q.el + ':' + q.t + ':' + P.t; REG.av.set(q.id, a); scene.add(a); }
    const r = rend.get(q.id) || q; a.visible = !!q.al; if (!q.al) continue;
    a.position.set(r.x, r.y, r.z); a.rotation.y = r.yw; const u = a.userData;
    u.ph += (r.spd || 0) * dt * 1.8; const sw = Math.sin(u.ph) * Math.min(.7, (r.spd || 0) / 8); u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.arms.rotation.x = r.pt || 0;
    u.ring.visible = q.e[0] > 0 || q.e[3] > 0; u.ring.material.color.set(q.e[3] > 0 ? '#FFE14A' : '#56C978');
    u.bub.visible = q.e[5] > 0 || q.ar > 0; u.bub.material.color.set(q.e[5] > 0 ? '#A8BAC9' : '#B5F4FF');
  }
  for (const [id, a] of REG.av) if (!seen.has(id)) { scene.remove(a); REG.av.delete(id); }
  // 스킬 오브젝트
  const ids = new Set();
  for (const e of snap.en) {
    ids.add(e.i); let m = REG.ent.get(e.i);
    if (!m) { m = makeEnt(e); REG.ent.set(e.i, m); scene.add(m); }
    if (e.ty === 'wv' || e.ty === 'bo') m.position.set(e.x, e.y + (e.ty === 'wv' ? 0 : 0), e.z);
    if (e.ty === 'fw') m.children.forEach((c, i) => c.scale.y = .8 + .3 * Math.sin(t * 12 + i));
    if (e.ty === 'ty') m.rotation.y = t * 5;
    if (e.ty === 'bl') { const s = 1 + (1.1 - e.t) * 3.5; m.scale.set(s, 1, s); }
    if (e.ty === 'tr') m.visible = (mode === 'dm' ? e.by === S.myId : e.tm === P.t) || Math.hypot(e.x - me.x, e.z - me.z) < 3;
  }
  for (const [id, m] of REG.ent) if (!ids.has(id)) { scene.remove(m); REG.ent.delete(id); }
  // 목표
  const o = snap.o;
  if (OBJ.ring && mode === 'ctl') OBJ.ring.material.color.set(o.own >= 0 ? TEAMS[o.own].c : o.cont ? '#FF9A42' : '#ffffff');
  if (OBJ.ring && mode === 'hyb') OBJ.ring.visible = o.stage === 0;
  if (OBJ.cart) { const pp = o.stage === 1 ? payPos(o) : M.path[0]; OBJ.cart.position.set(pp.x, 0, pp.z); OBJ.cartRing.position.set(pp.x, .04, pp.z); OBJ.cartRing.visible = o.stage === 1; OBJ.cart.children[1].rotation.y = t; }
  if (OBJ.spike) { const c = o.carrier && snap.ps.find(p => p.id === o.carrier); OBJ.spike.visible = !c; OBJ.spike.position.set(o.sx, (o.sy || 0) + .25, o.sz); OBJ.spike.material.emissive.set(o.planted && Math.sin(t * (o.st < 10 ? 20 : 8)) > 0 ? '#ff0022' : '#330008'); }
}
function makeEnt(e) {
  const g = new THREE.Group(), basic = (c, op) => new THREE.MeshBasicMaterial({color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1});
  if (e.ty === 'fw') { const n = 10; for (let i = 0; i <= n; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.8, 2.4, .8), basic(i % 2 ? '#FF663D' : '#FFD16A', .85)); f.geometry.translate(0, 1.2, 0); f.position.set(e.x + (e.x2 - e.x) * i / n, e.y, e.z + (e.z2 - e.z) * i / n); g.add(f); } }
  if (e.ty === 'sm') { const s = new THREE.Mesh(new THREE.SphereGeometry(e.r, 20, 14), new THREE.MeshLambertMaterial({color: '#9cc6e4', transparent: true, opacity: .97, side: THREE.DoubleSide})); s.position.set(e.x, e.y, e.z); g.add(s); }
  if (e.ty === 'tr') { const s = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .08, 12), basic('#56C978', 1)); s.position.set(e.x, e.y + .04, e.z); g.add(s); }
  if (e.ty === 'wv') { const s = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 1), basic('#39B9E8', .75)); s.position.y = 1; s.rotation.y = Math.atan2(e.dx, e.dz); g.add(s); }
  if (e.ty === 'bl') { const s = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .1, 32, 1, true), basic('#FF663D', .55)); s.material.side = THREE.DoubleSide; s.position.set(e.x, e.y + .1, e.z); g.add(s); const c = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 30, 6), basic('#FF663D', .5)); c.position.set(e.x, e.y + 15, e.z); g.add(c); }
  if (e.ty === 'ty') { const s = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 1, 6, 16, 3, true), basic('#9BF0D8', .35)); s.material.side = THREE.DoubleSide; s.geometry.translate(0, 3, 0); g.position.set(e.x, e.y, e.z); g.add(s); }
  if (e.ty === 'bo') { g.add(new THREE.Mesh(new THREE.SphereGeometry(.25, 8, 6), basic('#FFE14A', 1))); }
  if (e.ty === 'wl') { const s = new THREE.Mesh(new THREE.BoxGeometry(e.w, e.h, e.d), new THREE.MeshLambertMaterial({color: '#A8BAC9', emissive: '#223'})); s.position.set(e.x, e.h / 2, e.z); g.add(s); }
  return g;
}
const hud = {cross: [...document.querySelectorAll('#cross i')], cache: {}};
function setT(id, v) { if (hud.cache[id] !== v) { hud.cache[id] = v; $(id).textContent = v; } }
function setH(id, v) { if (hud.cache[id] !== v) { hud.cache[id] = v; $(id).innerHTML = v; } }
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function render(dt) {
  const snap = S.snap, P = myP(); if (!P) return;
  syncWorld(dt); stepFX(dt);
  const W = WEP[me.w];
  camera.position.set(me.x, me.y + EYE, me.z); camera.rotation.set(me.pitch + me.rec, me.yaw, 0);
  camera.fov = 75 + (W.fov - 75) * me.adsK; camera.updateProjectionMatrix();
  const scoped = W.scope && me.adsK > .9;
  GUNS.forEach((g, i) => g.visible = i === me.w && me.alive && !scoped);
  const g = GUNS[me.w], bx = Math.sin(me.bob) * .012 * (1 - me.adsK), by = Math.abs(Math.cos(me.bob)) * .012 * (1 - me.adsK), rlK = me.rl > 0 ? Math.sin(clamp(1 - me.rl / W.rl, 0, 1) * Math.PI) : 0;
  g.position.set(.22 * (1 - me.adsK) + bx, -.2 + .07 * me.adsK - by - rlK * .25 - me.drawT * .6, -.45 + me.kick * .05 + .08 * me.adsK);
  g.rotation.set(me.kick * .08 + rlK * .6, 0, 0);
  arm.visible = g.visible; arm.material.color.set(ELS[P.el].c); arm.position.set(g.position.x + .03, g.position.y - .12, g.position.z + .3);
  renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(gunScene, gunCam);
  // HUD
  $('#scope').style.display = scoped ? 'block' : 'none';
  const gap = 4 + curSpread(P) * 500 * (scoped ? 0 : 1), c = hud.cross, show = !scoped || true;
  [[-gap - 8, -1, 8, 2], [gap, -1, 8, 2], [-1, -gap - 8, 2, 8], [-1, gap, 2, 8]].forEach(([x, y, w, h], i) => { c[i].style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:${show && !(W.scope && me.adsK > .5 && !scoped) ? 'block' : 'none'}`; });
  const hm = $('#hm'); hm.style.opacity = me.hitT > 0 ? 1 : 0; hm.className = me.headT > 0 ? 'head' : '';
  $('#vig').style.opacity = Math.min(1, me.hurtT * 1.6 + (P.hp < 30 ? .35 : 0));
  setT('#hpn', String(P.hp) + (P.ar ? ` +${P.ar}` : '')); $('#hpb i').style.width = P.hp + '%';
  setH('#an', me.rl > 0 ? '장전 중' : P.e[4] > 0 ? '∞' : `${me.ammo[me.w]} <small>/ ${W.mag}</small>`);
  const el = ELS[P.el];
  setT('#wn', W.n);
  setH('#slots', WEP.map((w, i) => `<span class="${i === me.w ? 'on' : ''}">${i + 1}</span>`).join('') + ` &nbsp;` + [['E', el.s[0][0], me.cd[0]], ['Q', el.s[1][0], me.cd[1]], ['X', el.u[0], P.u >= 100 ? 0 : -P.u]].map(([k, n, cd]) =>
    `<span class="${cd === 0 ? 'on' : ''}" style="${cd === 0 ? 'border-color:' + el.c : ''}">${k} ${esc(n)} ${cd > 0 ? Math.ceil(cd) + 's' : cd < 0 ? -cd + '%' : ''}</span>`).join(''));
  // 상단 목표
  const o = snap.o, mode = snap.m;
  let top = '', lead = '';
  if (mode === 'dm') { const tp = snap.ps.slice().sort((a, b) => b.k - a.k)[0]; top = fmt(snap.tl); lead = `1위 ${esc(tp.n)} ${tp.k} · 나 ${P.k} / 25킬`; }
  if (mode === 'ctl') { top = fmt(snap.tl); lead = `<span style="color:${TEAMS[0].c}">A ${Math.floor(o.pct[0])}%</span> · ${o.cont ? '<span style="color:#FF9A42">경합 중</span>' : o.own >= 0 ? `<span style="color:${TEAMS[o.own].c}">${TEAMS[o.own].n} 점령</span>` : '중립'}${o.cap[0] + o.cap[1] > 0 ? ` (${Math.floor(Math.max(...o.cap) * 100)}%)` : ''} · <span style="color:${TEAMS[1].c}">B ${Math.floor(o.pct[1])}%</span>`; }
  if (mode === 'hyb') { top = fmt(snap.tl); lead = `${P.t === 0 ? '공격' : '수비'} · ` + (o.stage === 0 ? `거점 ${Math.floor(o.cap)}%` : `화물 ${Math.floor(o.prog / o.len * 100)}%`) + (o.cont ? ' · <span style="color:#FF9A42">경합</span>' : ''); }
  if (mode === 'spk') { top = o.planted ? `<span style="color:#FF4D6A">💣 ${Math.ceil(o.st)}</span>` : fmt(snap.tl); lead = `<span style="color:${TEAMS[0].c}">A ${snap.sc[0]}</span> : <span style="color:${TEAMS[1].c}">${snap.sc[1]} B</span> · ${P.t === 0 ? '공격' : '수비'}`; }
  setH('#time', top); setH('#lead', lead);
  // 중앙 메시지
  let big = '', small = '';
  if (snap.ph === 'pre') { big = mode === 'spk' ? `라운드 ${snap.sc[0] + snap.sc[1] + 1}` : MODE_NAME[mode]; small = `${Math.ceil(snap.pt)}초 후 시작 · ${el.n}(${el.el}) — E ${el.s[0][0]} · Q ${el.s[1][0]} · X ${el.u[0]}`; }
  else if (snap.ph === 'end' || snap.ph === 'over') { big = snap.msg; small = snap.ph === 'over' ? '곧 대기실로 돌아갑니다' : ''; }
  else if (!P.al) { const k = snap.kf.slice().reverse().find(f => f.v === P.n); big = '처치당함'; small = (k && k.by ? k.by + '에게 · ' : '') + (mode === 'spk' ? '다음 라운드까지 대기' : Math.ceil(P.rT) + '초 후 부활'); }
  else if (mode === 'spk') {
    if (o.carrier === S.myId) small = '스파이크 소지 중 — 사이트(주황 원) 안에서 G를 길게 눌러 설치';
    if (o.plant > 0 && o.carrier === S.myId) small = `설치 중 ${Math.floor(o.plant / 3.5 * 100)}%`;
    if (o.planted && P.t === 1) small = o.defuse > 0 ? `해체 중 ${Math.floor(o.defuse / 6 * 100)}%` : '스파이크에 다가가 G를 길게 눌러 해체';
    if (!o.planted && !o.carrier && P.t === 0) small = '바닥에 떨어진 스파이크를 주우세요';
  }
  else if (mode === 'hyb' && o.stage === 0) small = P.t === 0 ? '거점(흰 원)을 점령하세요' : '거점을 지키세요';
  else if (mode === 'ctl' && o.own !== P.t && snap.tm < 25) small = '중앙 거점을 점령하세요';
  setH('#big', esc(big)); setT('#small', small);
  bannerT -= dt; if (bannerT <= 0) setT('#streak', '');
  setH('#kf', snap.kf.filter(k => snap.tm - k.t < 6).slice(-5).map(k => `<div><span style="color:${k.bc}">${esc(k.by)}</span> ${k.head ? '◆' : '›'} <span style="color:${k.vc}">${esc(k.v)}</span></div>`).join(''));
  const board = $('#board'); board.style.display = keys.has('Tab') ? 'block' : 'none';
  if (keys.has('Tab')) { setT('#bcode', S.online ? '방 코드: ' + S.code : '싱글 플레이 · ' + MAPS[snap.mi].name); setH('#bt', snap.ps.slice().sort((a, b) => b.k - a.k).map(p => `<tr><td style="color:${mode === 'dm' ? ELS[p.el].c : TEAMS[p.t].c}">${esc(p.n)}${p.id === S.myId ? ' (나)' : ''}</td><td>${p.k}</td><td>${p.d}</td></tr>`).join('')); }
  $('#room').style.display = S.online && S.isHost ? 'block' : 'none'; setT('#room', '방 코드 ' + S.code);
  $('#click').style.display = document.pointerLockElement === canvas ? 'none' : 'block';
}

// ================= LOOP =================
let last = performance.now(), bT = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S.inMatch) {
    if (S.isHost && S.sim) {
      stepSim(S.sim, dt);
      if (S.sim) { S.snap = snapshot(S.sim);
        bT -= dt; if (S.online && bT <= 0) { bT = .05; S.snap.ev = S.sim.ev; const msg = {t: 'snap', s: S.snap}; for (const c of S.conns.values()) if (c.open) c.send(msg); S.sim.ev = []; } else if (!S.online) S.sim.ev = []; }
    }
    if (S.inMatch && S.snap && M) { localStep(dt); render(dt); }
  } else if (M && worldGroup) { const t = now / 4000; camera.position.set(Math.sin(t) * 20, 14, Math.cos(t) * 20); camera.lookAt(0, 0, 0); renderer.clear(); renderer.render(scene, camera); }
  requestAnimationFrame(frame);
}

// ================= INPUT =================
addEventListener('keydown', e => { if (!S.inMatch) return; keys.add(e.code); if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); mouseL = mouseR = false; });
canvas.addEventListener('mousedown', e => { ac(); if (!S.inMatch) return; if (document.pointerLockElement !== canvas) { try { const r = canvas.requestPointerLock(); r && r.catch && r.catch(() => {}); } catch (err) {} return; } if (e.button === 0) mouseL = true; if (e.button === 2) mouseR = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouseL = false; if (e.button === 2) mouseR = false; });
addEventListener('contextmenu', e => { if (S.inMatch) e.preventDefault(); });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { mdx += e.movementX; mdy += e.movementY; } });
addEventListener('wheel', e => { if (!S.inMatch || document.pointerLockElement !== canvas) return; me.w = (me.w + (e.deltaY > 0 ? 1 : 5)) % 6; me.rl = 0; me.drawT = .35; });

// ================= MENU / LOBBY =================
function show(id) { $('#menu').classList.toggle('off', id !== 'menu'); $('#lobby').classList.toggle('off', id !== 'lobby'); $('#hud').classList.toggle('on', id === 'game'); }
function elCards(box, onPick) {
  box.innerHTML = '';
  ELS.forEach((e, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'el' + (S.el === i ? ' sel' : ''); b.style.setProperty('--c', e.c);
    const nm = document.createElement('b'); nm.textContent = `${e.n} · ${e.el}`; const d = document.createElement('small'); d.textContent = `E ${e.s[0][0]} · Q ${e.s[1][0]} · X ${e.u[0]}`;
    b.title = `E ${e.s[0][0]}: ${e.s[0][1]}\nQ ${e.s[1][0]}: ${e.s[1][1]}\nX ${e.u[0]}: ${e.u[1]}`;
    b.append(nm, d); b.onclick = () => { S.el = i; save(); [...box.children].forEach(x => x.classList.remove('sel')); b.classList.add('sel'); setElInfo(); onPick && onPick(i); }; box.append(b); });
}
function setElInfo() { const e = ELS[S.el]; for (const id of ['#elInfo', '#elInfo2']) { const el = $(id); if (el) el.textContent = `E ${e.s[0][0]}: ${e.s[0][1]} / Q ${e.s[1][0]}: ${e.s[1][1]} / X ${e.u[0]}: ${e.u[1]}`; } }
function mapOptions(sel) { sel.innerHTML = MAPS.map((m, i) => `<option value="${i}">${esc(m.name)} — ${MODE_NAME[m.mode]}</option>`).join(''); sel.value = S.mapIdx; }
elCards($('#elPick')); setElInfo(); mapOptions($('#map')); mapOptions($('#lMap'));
$('#name').value = S.name; $('#sens').value = String(S.sens);
$('#name').oninput = e => { S.name = e.target.value.trim(); save(); };
$('#sens').onchange = e => { S.sens = +e.target.value; save(); };
$('#map').onchange = e => { S.mapIdx = +e.target.value; save(); preview(); };
const myName = () => (S.name || '요원' + Math.floor(rnd(10, 99))).slice(0, 12);
const botName = (el, n) => ELS[el].n + '-봇' + (n || '');
function preview() { loadMap(S.mapIdx); buildWorld(); }

function startMatch(roster, mapIdx, diff) {
  ac(); S.sim = newSim(roster, mapIdx, diff); buildWorld(); S.inMatch = true; me.tp = -1; me.w = 0; rend.clear(); S.snap = snapshot(S.sim); show('game');
  try { const r = canvas.requestPointerLock(); r && r.catch && r.catch(() => {}); } catch (e) {}
}
function matchOver() {
  S.inMatch = false; S.sim = null; S.snap = null; try { document.exitPointerLock(); } catch (e) {}
  if (S.online) { for (const c of S.conns.values()) if (c.open) c.send({t: 'tolobby'}); show('lobby'); renderLobby(); } else show('menu');
}
function makeRoster(list, mode) {
  return list.map(p => ({...p, team: mode === 'dm' ? 0 : p.team}));
}
$('#bPlay').onclick = () => {
  S.isHost = true; S.online = false; S.myId = 'host';
  const nb = +$('#bots').value, mode = MAPS[S.mapIdx].mode, roster = [{id: 'host', name: myName(), team: 0, el: S.el}];
  for (let i = 0; i < nb; i++) { const el = Math.floor(Math.random() * ELS.length); roster.push({id: 'bot' + i, name: botName(el, i + 1), team: mode === 'dm' ? 0 : (i % 2 === 0 ? 1 : 0), el, bot: true}); }
  if (mode !== 'dm' && !roster.some(r => r.team === 1)) { const el = 1; roster.push({id: 'botX', name: botName(el, 9), team: 1, el, bot: true}); }
  S.diff = +$('#diff').value; startMatch(makeRoster(roster, mode), S.mapIdx, S.diff);
};

// ---------- 온라인 (PeerJS) ----------
const PREFIX = 'eclash3-gptloud-';
const st = (id, s) => { const e = $(id); if (e) e.textContent = s; };
const newCode = () => { const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += ch[Math.floor(Math.random() * ch.length)]; return s; };
function hasPeer() { if (typeof Peer === 'undefined') { st('#st', '멀티 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인하세요.'); return false; } return true; }
function leaveNet() { try { S.conn && S.conn.close(); } catch (e) {} try { S.peer && S.peer.destroy(); } catch (e) {} S.conn = null; S.peer = null; S.conns.clear(); }
$('#bHost').onclick = () => {
  if (!hasPeer()) return; leaveNet();
  S.isHost = true; S.online = true; S.myId = 'host'; S.code = newCode(); S.diff = +$('#diff').value;
  st('#st', '방 만드는 중…');
  const peer = new Peer(PREFIX + S.code); S.peer = peer;
  peer.on('open', () => { S.lobby = [{id: 'host', name: myName(), team: 0, el: S.el}]; st('#st', ''); show('lobby'); renderLobby(); });
  peer.on('error', e => { if (e.type === 'unavailable-id') { leaveNet(); $('#bHost').onclick(); } else st(S.inMatch ? '#st' : '#lst', '연결 오류: ' + e.type); });
  peer.on('connection', conn => {
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello') {
        if (S.lobby.length >= 10) { conn.send({t: 'full'}); return; }
        const id = conn.peer; S.conns.set(id, conn);
        const ta = S.lobby.filter(p => p.team === 0).length, tb = S.lobby.filter(p => p.team === 1).length;
        const l = {id, name: String(m.name || '요원').slice(0, 12), team: ta <= tb ? 0 : 1, el: clamp(m.el | 0, 0, ELS.length - 1)};
        S.lobby.push(l); conn.send({t: 'welcome', id, code: S.code}); broadcastLobby();
        if (S.inMatch && S.sim) { const p = mkPlayer({...l, team: S.sim.mode === 'dm' ? 0 : l.team}); p.rT = 1; S.sim.players.push(p); conn.send({t: 'start', mi: S.sim.mapIdx}); }
      } else hostHandle(conn.peer, m);
    });
    conn.on('close', () => { S.conns.delete(conn.peer); S.lobby = S.lobby.filter(p => p.id !== conn.peer); if (S.sim) S.sim.players = S.sim.players.filter(q => q.id !== conn.peer); broadcastLobby(); });
  });
};
function broadcastLobby() { const m = {t: 'lobby', l: S.lobby, mi: S.mapIdx, code: S.code}; for (const c of S.conns.values()) if (c.open) c.send(m); renderLobby(); }
$('#bJoin').onclick = () => {
  if (!hasPeer()) return;
  const code = $('#code').value.trim().toUpperCase(); if (code.length !== 4) { st('#st', '4글자 방 코드를 입력하세요.'); return; }
  leaveNet(); S.isHost = false; S.online = true; S.code = code; st('#st', '접속 중…');
  const peer = new Peer(); S.peer = peer;
  peer.on('open', () => {
    const conn = peer.connect(PREFIX + code, {reliable: true}); S.conn = conn;
    conn.on('open', () => conn.send({t: 'hello', name: myName(), el: S.el}));
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'welcome') { S.myId = m.id; st('#st', ''); show('lobby'); }
      else if (m.t === 'full') st('#st', '방이 꽉 찼어요.');
      else if (m.t === 'lobby') { S.lobby = m.l; S.mapIdx = m.mi; renderLobby(); }
      else if (m.t === 'start') { ac(); loadMap(m.mi); buildWorld(); S.inMatch = true; me.tp = -1; me.w = 0; rend.clear(); S.snap = null; show('game'); }
      else if (m.t === 'snap') { if (!S.inMatch) return; if (!M || M.i !== m.s.mi) { loadMap(m.s.mi); buildWorld(); } S.snap = m.s; DYN = m.s.en.filter(e => e.ty === 'wl').map(e => ({x0: e.x - e.w / 2, x1: e.x + e.w / 2, z0: e.z - e.d / 2, z1: e.z + e.d / 2, h: e.h})); if (m.s.ev) for (const e of m.s.ev) handleEvent(e); }
      else if (m.t === 'tolobby') { S.inMatch = false; S.snap = null; try { document.exitPointerLock(); } catch (e) {} show('lobby'); renderLobby(); }
    });
    conn.on('close', () => { S.inMatch = false; S.snap = null; show('menu'); st('#st', '호스트와 연결이 끊겼어요.'); });
  });
  peer.on('error', e => st('#st', e.type === 'peer-unavailable' ? '그 코드의 방을 찾을 수 없어요.' : '연결 오류: ' + e.type));
};
function renderLobby() {
  st('#lCode', S.code); const mode = MAPS[S.mapIdx].mode;
  $('#lMap').value = S.mapIdx; $('#lMap').disabled = !S.isHost; $('#hostCtl').style.display = S.isHost ? 'flex' : 'none'; $('#bStart').style.display = S.isHost ? '' : 'none';
  st('#lMode', MODE_NAME[mode] + (mode === 'hyb' || mode === 'spk' ? ' · A팀 공격 / B팀 수비' : mode === 'dm' ? ' · 개인전 (팀 무시)' : ''));
  for (const [tm, sel] of [[0, '#tA'], [1, '#tB']]) {
    const box = $(sel); box.innerHTML = '';
    for (const p of S.lobby.filter(q => q.team === tm)) { const row = document.createElement('div'); row.className = 'pl'; const n = document.createElement('span'); n.textContent = p.name + (p.id === S.myId ? ' (나)' : '') + (p.id === 'host' ? ' ★' : ''); const a = document.createElement('i'); a.textContent = ELS[p.el].n; a.style.color = ELS[p.el].c; row.append(n, a); box.append(row); }
  }
  const mine = S.lobby.find(p => p.id === S.myId); if (mine) S.el = mine.el;
  elCards($('#elPick2'), i => send({t: 'pref', el: i})); setElInfo();
  st('#lst', S.isHost ? (mode === 'dm' || (S.lobby.some(p => p.team === 0) && S.lobby.some(p => p.team === 1)) ? '준비되면 시작을 누르세요. 게임 중에도 친구가 코드로 들어올 수 있어요.' : '양 팀에 한 명 이상 필요해요 (봇 추가 가능).') : '호스트가 시작하길 기다리는 중…');
}
$('#lMap').onchange = e => { S.mapIdx = +e.target.value; save(); broadcastLobby(); };
$('#bSwap').onclick = () => send({t: 'pref', swap: 1});
$('#bBotA').onclick = () => addBot(0); $('#bBotB').onclick = () => addBot(1);
function addBot(tm) { if (S.lobby.length >= 10) return; const el = Math.floor(Math.random() * ELS.length); S.lobby.push({id: 'bot' + Math.random().toString(36).slice(2, 7), name: botName(el), team: tm, el, bot: true}); broadcastLobby(); }
$('#bBotX').onclick = () => { const i = S.lobby.map(p => !!p.bot).lastIndexOf(true); if (i >= 0) { S.lobby.splice(i, 1); broadcastLobby(); } };
$('#lDiff').onchange = e => S.diff = +e.target.value;
$('#bStart').onclick = () => {
  const mode = MAPS[S.mapIdx].mode; if (mode !== 'dm' && !(S.lobby.some(p => p.team === 0) && S.lobby.some(p => p.team === 1))) return;
  for (const c of S.conns.values()) if (c.open) c.send({t: 'start', mi: S.mapIdx});
  startMatch(makeRoster(S.lobby, mode), S.mapIdx, S.diff);
};
$('#bLeave').onclick = () => { leaveNet(); S.inMatch = false; S.online = false; show('menu'); };

window.__ec = {me, S, keys};
preview(); show('menu'); requestAnimationFrame(frame);
