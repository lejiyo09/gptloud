// ELEMENTAL CLASH — 기획: Claude × ChatGPT / 텍스처 픽셀아트·팔레트: ChatGPT / 코드: Claude
import * as THREE from 'three';
import {loadWorld, buildNav, setDyn, physStep, groundAt, solidAt, rayHit, mapRay, findPath, randomNode, nearestNode, markReachable, buildMeshes, makeTexture, canStand, R} from './js/world.js';
import {MAPS, TRAIN_MAP} from './js/maps.js';
import {makeAgent, animateAgent, makeGun, addArms, gunThumb, agentThumb} from './js/models.js';
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

// 맵·충돌·텍스처는 js/world.js, 맵 정의는 js/maps.js
// ================= DATA =================
const ELS = [
  {k:'fire',  n:'IGNIS',    el:'불',   g:'火', c:'#FF663D', s:[['화염벽','시야를 막고 지나가는 적을 태우는 불길',14],['버스트','순간 가속 + 속박·둔화·기절 해제',12]], u:['인페르노','지정 지점에 화염 운석 낙하']},
  {k:'water', n:'NEREUS',   el:'물',   g:'水', c:'#39B9E8', s:[['미스트','시야를 막는 물안개 구체',16],['치유 파도','나와 주변 아군을 60 회복',18]], u:['타이달','전방으로 밀려가는 거대한 물결']},
  {k:'grass', n:'VERDANT',  el:'풀',   g:'木', c:'#56C978', s:[['바인 트랩','밟으면 속박되고 위치가 드러나는 덫',12],['리프 센서','주변 적의 위치를 벽 너머로 탐지',16]], u:['루트 프리즌','주변 적 전부를 뿌리로 속박']},
  {k:'volt',  n:'VOLT',     el:'전기', g:'雷', c:'#FFE14A', s:[['섬광 대쉬','바라보는 방향으로 번개처럼 돌진',6],['스턴 볼트','터진 곳 주변 적을 기절(둔화·조준 흔들림)',15]], u:['오버드라이브','8초간 가속 + 반동 없음 + 무한 탄']},
  {k:'steel', n:'IRONCLAD', el:'강철', g:'鋼', c:'#A8BAC9', s:[['강철 방벽','총알과 이동을 막는 벽 설치',18],['강화 장갑','보호막 +50',16]], u:['철갑 요새','6초간 받는 피해 70% 감소 + 50 회복']},
  {k:'wind',  n:'ZEPHYR',   el:'바람', g:'風', c:'#9BF0D8', s:[['상승 기류','하늘로 높이 도약',8],['돌풍','앞의 적을 날려버리는 바람',13]], u:['태풍','지정 지점에 적을 갈아버리는 소용돌이']},
];
const WEP = [
  {n:'AR-7 돌격소총',     auto:1, rate:.1,   dmg:29,  hm:3.6, mag:30,  rl:2.3, hip:.022, ads:.002, mv:.03,  kick:.012, rh:.006, fov:58, pel:1, spd:.97,  snd:'ar',  fall:[30,.8]},
  {n:'MP-9 기관단총',     auto:1, rate:.065, dmg:19,  hm:2.4, mag:32,  rl:1.9, hip:.02,  ads:.009, mv:.008, kick:.007, rh:.006, fov:66, pel:1, spd:1.08, snd:'smg', fall:[16,.65]},
  {n:'L-96 저격소총',     auto:0, rate:1.5,  dmg:125, hm:2,   mag:5,   rl:3.2, hip:.1,   ads:0,    mv:.08,  kick:.06,  rh:.01,  fov:20, pel:1, spd:.88,  snd:'sn',  scope:1},
  {n:'M870 산탄총',       auto:0, rate:.85,  dmg:14,  hm:1.5, mag:7,   rl:2.8, hip:.065, ads:.05,  mv:.01,  kick:.05,  rh:.01,  fov:66, pel:8, spd:1,    snd:'sg',  fall:[9,.3]},
  {n:'P-1 권총',          auto:0, rate:.15,  dmg:26,  hm:3,   mag:12,  rl:1.4, hip:.012, ads:.004, mv:.008, kick:.02,  rh:.004, fov:64, pel:1, spd:1.1,  snd:'pi',  fall:[20,.75]},
  {n:'HV-60 경기관총',    auto:1, rate:.08,  dmg:27,  hm:3,   mag:100, rl:4.6, hip:.04,  ads:.01,  mv:.045, kick:.009, rh:.01,  fov:58, pel:1, spd:.82,  snd:'lmg', fall:[40,.85]},
  {n:'S-6 리볼버',        auto:0, rate:.45,  dmg:55,  hm:2.9, mag:6,   rl:2.4, hip:.014, ads:.004, mv:.02,  kick:.05,  rh:.01,  fov:62, pel:1, spd:1.05, snd:'rv',  fall:[30,.8]},
  {n:'DMR-14 지정사수',   auto:0, rate:.2,   dmg:42,  hm:3,   mag:20,  rl:2.5, hip:.02,  ads:.001, mv:.03,  kick:.025, rh:.006, fov:40, pel:1, spd:.95,  snd:'ar'},
  {n:'M4C 카빈',          auto:1, rate:.085, dmg:24,  hm:4,   mag:30,  rl:2.1, hip:.018, ads:.003, mv:.025, kick:.009, rh:.005, fov:60, pel:1, spd:1,    snd:'smg', fall:[20,.8]},
  {n:'MK-2 볼트액션',     auto:0, rate:1.1,  dmg:85,  hm:2.5, mag:5,   rl:2.6, hip:.09,  ads:0,    mv:.06,  kick:.05,  rh:.008, fov:30, pel:1, spd:.95,  snd:'sn',  scope:1},
  {n:'G-2 쌍열권총',      auto:0, rate:.4,   dmg:12,  hm:1.5, mag:2,   rl:1.8, hip:.06,  ads:.05,  mv:.01,  kick:.05,  rh:.01,  fov:65, pel:7, spd:1.1,  snd:'sg',  fall:[8,.35]},
  {n:'FR-9 기관권총',     auto:1, rate:.075, dmg:18,  hm:2.5, mag:15,  rl:1.6, hip:.022, ads:.016, mv:.012, kick:.012, rh:.01,  fov:64, pel:1, spd:1.1,  snd:'smg', fall:[15,.7]},
  {n:'GH-7 소음권총',     auto:0, rate:.17,  dmg:30,  hm:3.5, mag:15,  rl:1.5, hip:.009, ads:.003, mv:.008, kick:.015, rh:.004, fov:60, pel:1, spd:1.1,  snd:'sil', fall:[25,.8]},
];
const SHOP = [{w: 10, c: 300, sec: 1}, {armor: 25, c: 400, n: '경량 방어구', d: '보호막 +25'}, {w: 11, c: 450, sec: 1}, {w: 12, c: 500, sec: 1}, {w: 6, c: 800, sec: 1}, {w: 9, c: 950}, {armor: 50, c: 1000, n: '중량 방어구', d: '보호막 +50'}, {w: 1, c: 1600}, {w: 3, c: 1850}, {w: 7, c: 2050}, {w: 0, c: 2900}, {w: 8, c: 2900}, {w: 5, c: 3200}, {w: 2, c: 4700}];
const SECS = [4, 10, 11, 12, 6];
const shopIdx = q => SHOP.findIndex(it => q.armor ? it.armor === q.armor : it.w === q.w);
const PRIM = [0, 1, 2, 3, 5], PISTOL = 4;
const WINFO = {10: ['근접 2발 산탄', [4, 1, 1, 5]], 11: ['연사 권총', [2, 4, 2, 5]], 12: ['정확한 헤드 권총', [3, 3, 3, 5]], 4: ['기본 권총', [2, 3, 2, 5]], 6: ['헤드 한 방 권총', [4, 2, 3, 4]], 7: ['정확한 반자동', [3, 3, 4, 3]], 8: ['헤드샷 특화 연사', [3, 5, 3, 3]], 9: ['저렴한 저격', [4, 1, 5, 3]], 0: ['만능형', [3, 4, 4, 3]], 1: ['근거리 연사 · 빠른 이동', [2, 5, 2, 5]], 2: ['한 방 · 정조준 필수', [5, 1, 5, 2]], 3: ['근접 폭딜', [5, 2, 1, 3]], 5: ['60발 탄창 · 느린 이동', [3, 4, 4, 1]]};
const TEAMS = [{n:'A팀', c:'#55D9FF'}, {n:'B팀', c:'#FF65A8'}];
const ROLE = {fire: ['결투가', '불길로 시야를 끊고 폭발로 자리를 정리하는 진입 요원'], water: ['지원가', '연막으로 길을 열고 팀을 치유하는 버팀목'], grass: ['척후대', '덫과 탐지로 적의 위치를 드러내는 정보 요원'],
  volt: ['결투가', '번개 같은 돌진과 기절로 교전을 여는 기동 요원'], steel: ['수호자', '방벽과 장갑으로 자리를 지키는 방어 요원'], wind: ['척후대', '높은 도약과 돌풍으로 전장을 흔드는 기동 요원']};
const wstat = i => { const w = WEP[i]; return `몸 ${w.dmg * w.pel} · 머리 ${Math.round(w.dmg * w.hm)} · ${Math.round(60 / w.rate)}RPM · ${w.mag}발`; };
const thumb = i => { try { return gunThumb(i); } catch (e) { return ''; } };
const portrait = i => { try { return agentThumb(ELS[i].k, ELS[i].c); } catch (e) { return ''; } };
const MODES = {
  hyb: {n:'혼합', d:'공격팀이 거점을 점령하면 화물이 열려요. 끝까지 호위하면 공격 승리.', c:'#FFD16A'},
  spk: {n:'공수', d:'공격팀은 스파이크를 설치, 수비팀은 해체. 부활 없음, 5라운드 선승.', c:'#FF4D6A'},
  ctl: {n:'점령전', d:'중앙 거점을 잡고 있는 동안 점수가 올라요. 먼저 100%.', c:'#55D9FF'},
  dm:  {n:'데스매치', d:'모두가 적인 개인전. 먼저 25킬.', c:'#56C978'},
  train: {n:'훈련장', d:'', c:'#FFD16A'},
};

// ================= MAP (js/maps.js + js/world.js) =================
let M = null, DYN = [];
function loadMap(i) {
  const def = MAPS[i]; loadWorld(def.b.boxes, def.bounds); buildNav(def.bounds); DYN = []; setDyn(DYN);
  const B = def.bounds; markReachable((def.spawns && def.spawns[0] && def.spawns[0][0]) || def.seed || {x: (B.x0 + B.x1) / 2, y: 0, z: (B.z0 + B.z1) / 2 + 1});
  M = {i, def, mode: def.mode, point: def.point, path: def.path, sp: def.spawns, dummies: def.dummies || [], bounds: def.bounds, siteA: def.sites && def.sites.A, siteB: def.sites && def.sites.B};
  if (def.path) { M.seg = []; let L = 0; for (let k = 1; k < def.path.length; k++) { const a = def.path[k - 1], b = def.path[k], l = Math.hypot(b.x - a.x, b.z - a.z); M.seg.push({a, b, l, s: L}); L += l; } M.plen = L; }
}
function setDYN(list) { DYN = list; setDyn(DYN); }
const wallBox = e => ({x0: e.x - e.w / 2, x1: e.x + e.w / 2, z0: e.z - e.d / 2, z1: e.z + e.d / 2, y0: e.y, y1: e.y + e.h, m: 'dyn'});
function surfNormal(p, d) { const h = rayHit(p.x - d.x * .3, p.y - d.y * .3, p.z - d.z * .3, d.x, d.y, d.z, .7); return new THREE.Vector3(h.n[0], h.n[1], h.n[2]); }
function rayBox(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
  let tn = -Infinity, tf = Infinity;
  for (const [o, d, a, b] of [[ox, dx, x0, x1], [oy, dy, y0, y1], [oz, dz, z0, z1]]) {
    if (Math.abs(d) < 1e-9) { if (o < a || o > b) return Infinity; continue; }
    let t1 = (a - o) / d, t2 = (b - o) / d; if (t1 > t2) [t1, t2] = [t2, t1];
    tn = Math.max(tn, t1); tf = Math.min(tf, t2);
  }
  return tn <= tf && tf > 0 ? Math.max(0, tn) : Infinity;
}
function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) { const lx = cx - ox, ly = cy - oy, lz = cz - oz, t = lx * dx + ly * dy + lz * dz; if (t < 0) return Infinity; const d2 = lx * lx + ly * ly + lz * lz - t * t; return d2 > r * r ? Infinity : t - Math.sqrt(r * r - d2); }
function rayPlayers(o, d, maxT, list, isFoe) {
  let best = null;
  for (const p of list) {
    if (!p.alive || !isFoe(p)) continue;
    const c = p.crouch ? .62 : 1, th = raySphere(o.x, o.y, o.z, d.x, d.y, d.z, p.x, p.y + (p.crouch ? 1.05 : 1.6), p.z, .27);
    const tb = rayBox(o.x, o.y, o.z, d.x, d.y, d.z, p.x - .33, p.y, p.z - .33, p.x + .33, p.y + 1.38 * c, p.z + .33);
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
const EYE = 1.6, eyeOf = p => p.crouch ? 1.12 : EYE;
function moveMul(e) { return e[0] > 0 ? 0 : (e[1] > 0 ? .55 : 1) * (e[3] > 0 ? .6 : 1) * (e[2] > 0 ? 1.5 : 1) * (e[4] > 0 ? 1.3 : 1); }

// ================= AUDIO =================
let AC = null, NOISE = null, MASTER = null;
function ac() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); MASTER = AC.createGain(); MASTER.connect(AC.destination); NOISE = AC.createBuffer(1, AC.sampleRate * .6, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } MASTER.gain.value = S.vol; if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
function sfx(type, vol = 1) {
  const A = AC; if (!A || vol < .03) return;
  try {
    const t = A.currentTime, g = A.createGain(); g.connect(MASTER);
    const tone = (f1, f2, dur, w = 'square', v = .12) => { const o = A.createOscillator(); o.type = w; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); o.start(t); o.stop(t + dur); };
    const noise = (dur, f, v) => { const s = A.createBufferSource(); s.buffer = NOISE; const fl = A.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; s.connect(fl); fl.connect(g); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.start(t); s.stop(t + dur); };
    const shot = (f, dur, v, th, thd) => { noise(dur, f, v); const g2 = A.createGain(); g2.connect(MASTER); const o = A.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(th, t); o.frequency.exponentialRampToValueAtTime(th * .35, t + thd); g2.gain.setValueAtTime(v * .9 * vol, t); g2.gain.exponentialRampToValueAtTime(.001, t + thd); o.connect(g2); o.start(t); o.stop(t + thd); };
    ({ar: () => shot(2600, .12, .32, 140, .12), smg: () => shot(3400, .07, .24, 180, .08), sn: () => shot(1400, .55, .6, 90, .45), sg: () => shot(1000, .35, .6, 80, .3), pi: () => shot(3000, .09, .28, 220, .09), lmg: () => shot(2000, .13, .36, 110, .13), rv: () => shot(1700, .3, .5, 100, .25), sil: () => noise(.06, 5500, .14),
      hit: () => tone(900, 700, .06, 'square', .07), head: () => tone(1500, 1900, .14, 'triangle', .2), kill: () => tone(400, 1200, .25, 'sawtooth', .1), tick: () => noise(.03, 6000, .12),
      boom: () => noise(.8, 400, .8), ab: () => tone(300, 900, .25, 'sine', .15), hurt: () => tone(180, 90, .15, 'sawtooth', .12), cap: () => tone(500, 1000, .5, 'triangle', .15),
      reload: () => tone(220, 330, .1, 'square', .05), zap: () => tone(2000, 200, .3, 'sawtooth', .1), round: () => tone(500, 500, .4, 'triangle', .15), dash: () => noise(.2, 5000, .2),
      heal: () => tone(500, 1200, .5, 'sine', .15), ping: () => tone(1200, 1200, .6, 'sine', .12), wind: () => noise(.5, 1500, .3), metal: () => tone(300, 150, .3, 'square', .1)})[type]?.();
  } catch (e) {}
}

// ================= STATE =================
const S = {name: '', el: 0, sens: 1, vol: 1, myId: 'host', isHost: true, online: false, peer: null, conns: new Map(), conn: null, code: '',
  lobby: [], mapIdx: 0, diff: 1, inMatch: false, sim: null, snap: null, view: 'menu', tab: 'play'};
try { const v = JSON.parse(localStorage.getItem('eclash4') || '{}'); S.name = v.name || ''; S.el = v.el || 0; S.sens = v.sens || 1; S.mapIdx = v.map || 0; S.vol = v.vol ?? 1; } catch (e) {}
if (S.mapIdx >= TRAIN_MAP) S.mapIdx = 0;
const save = () => { try { localStorage.setItem('eclash4', JSON.stringify({name: S.name, el: S.el, sens: S.sens, map: S.mapIdx, vol: S.vol})); } catch (e) {} };

// ================= SIMULATION (호스트) =================
const DIFF = [{react: .7, err: .06, turn: 3.5, burst: 3}, {react: .48, err: .035, turn: 5.5, burst: 4}, {react: .22, err: .015, turn: 10, burst: 6}];
const isFoe = (sim, a, b) => a.id !== b.id && (sim.mode === 'dm' || a.team !== b.team);
const entFoe = (sim, e, q) => sim.mode === 'dm' ? q.id !== e.by : q.team !== e.team;
function mkPlayer(r) {
  return {id: r.id, name: r.name, team: r.team | 0, el: r.el | 0, bot: !!r.bot, dummy: r.dummy || null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ground: true, dashT: 0,
    hp: 100, armor: 0, alive: false, kills: 0, deaths: 0, streak: 0, ult: 0, w: 0, load: r.bot ? pick([0, 1, 5, 3, 0]) : (r.load ?? 0), next: null, sec: PISTOL, cr: 800, keep: 0, armorSave: 0, tp: 0, rT: 1,
    eff: {root: 0, slow: 0, burst: 0, stun: 0, od: 0, fort: 0, reveal: 0}, act: 0, lastHurt: -9, cd: [0, 0], ai: null, fl: 0};
}
function newSim(roster, mapIdx, diff) {
  loadMap(mapIdx);
  const mode = M.def.mode;
  if (mode === 'train') M.dummies.forEach((d, i) => roster.push({id: 'dum' + i, name: d.kind === 'm' ? '이동 표적' : d.dist + 'm 표적', team: 1, el: i % ELS.length, bot: true, dummy: d}));
  const sim = {mode, mapIdx, diff, players: roster.map(mkPlayer), ents: [], eid: 1, time: 0, phase: 'pre', phaseT: 4, tl: 0, score: [0, 0], kf: [], ev: [], msg: '', win: -2, obj: {}, over: false, rnd: 0};
  if (mode === 'dm') sim.tl = 300;
  if (mode === 'ctl') { sim.tl = 360; sim.obj = {own: -1, pct: [0, 0], cap: [0, 0], cont: 0}; }
  if (mode === 'hyb') { sim.tl = 240; sim.obj = {stage: 0, cap: 0, prog: 0, cp: 0, idle: 0, cont: 0, len: M.plen}; }
  startRound(sim);
  if (mode === 'train') sim.phaseT = .3;
  return sim;
}
function emit(sim, e) { sim.ev.push(e); handleEvent(e); }
function spawnPlayer(sim, p) {
  let pos;
  if (p.dummy) pos = {x: p.dummy.x, z: p.dummy.z};
  else if (!M.sp || !M.sp[p.team] || !M.sp[p.team].length || sim.mode === 'dm') {
    let best = null, bd = -1;
    for (let i = 0; i < 24; i++) {
      const c = randomNode();
      const md = Math.min(99, ...sim.players.filter(q => q.alive && q !== p).map(q => Math.hypot(q.x - c.x, q.z - c.z)));
      if (md > bd) { bd = md; best = c; }
    }
    pos = best || {x: 0, z: 0};
  } else { const list = M.sp[p.team]; const c = list[Math.floor(Math.random() * list.length)]; pos = {x: c.x + rnd(-.4, .4), z: c.z + rnd(-.4, .4), y: c.y || 0}; }
  p.x = pos.x; p.z = pos.z; p.y = groundAt(p.x, p.z, (pos.y || 0) + .6, .3); p.crouch = false; p.vx = p.vy = p.vz = 0; p.dashT = 0;
  const tgt = sim.mode === 'hyb' || sim.mode === 'ctl' ? M.point : sim.mode === 'spk' ? {x: (M.siteA.x + M.siteB.x) / 2, z: (M.siteA.z + M.siteB.z) / 2} : sim.mode === 'train' ? {x: 0, z: p.dummy ? 99 : -99} : {x: 0, z: 0};
  p.yaw = yawTo(tgt.x - p.x, tgt.z - p.z); p.pitch = 0;
  if (p.next) { p.load = p.next.w; if (p.next.s != null) p.sec = p.next.s; if (p.next.el !== p.el) { p.el = p.next.el; p.ult = 0; } p.next = null; }
  if (p.bot && !p.dummy && sim.mode !== 'spk' && Math.random() < .3) p.load = pick([0, 1, 5, 3, 2]);
  p.w = p.load >= 0 ? p.load : p.sec;
  p.hp = 100; p.armor = sim.mode === 'spk' && p.keep ? p.armorSave : 0; p.alive = true; p.tp++; p.act = 0; for (const k in p.eff) p.eff[k] = 0; p.cd = [0, 0];
  p.ai = {path: [], pathT: 0, goal: null, goalT: 0, react: 0, seen: null, seenT: -9, aimErr: 0, fireT: 0, shots: 0, pause: 0, strafe: 1, strafeT: 0, ammo: WEP[p.w].mag, reload: 0, abT: rnd(2, 5), stuckT: 0, lx: p.x, lz: p.z, site: Math.random() < .5 ? 0 : 1};
}
function startRound(sim) {
  sim.rnd++; sim.ents = []; sim.phase = 'pre'; sim.phaseT = sim.mode === 'spk' ? 12 : 6; sim.msg = '';
  if (sim.mode === 'spk') for (const p of sim.players) if (!p.keep) { p.load = -1; p.sec = PISTOL; p.armorSave = 0; }
  for (const p of sim.players) spawnPlayer(sim, p);
  if (sim.mode === 'spk') for (const p of sim.players) { p.keep = 0; if (p.bot) botBuy(sim, p); }
  if (sim.mode === 'spk') {
    sim.tl = 100;
    const att = sim.players.filter(p => p.team === 0), c = att[Math.floor(Math.random() * att.length)];
    sim.obj = {carrier: c ? c.id : null, sx: c ? c.x : 0, sy: 0, sz: c ? c.z : 0, planted: 0, st: 0, plant: 0, defuse: 0, goal: Math.random() < .5 ? 0 : 1};
  }
  emit(sim, {k: 'round'});
}
function finish(sim, w, msg) { if (sim.phase === 'over') return; sim.phase = 'over'; sim.phaseT = 9; sim.win = w; sim.msg = msg; emit(sim, {k: 'round'}); }
function buy(sim, p, i) {
  const it = SHOP[i]; if (!it || p.cr < it.c) return false;
  if (it.armor) { if (p.armor >= it.armor) return false; p.armor = it.armor; }
  else if (it.sec) { if (p.sec === it.w) return false; p.sec = it.w; p.w = it.w; }
  else { if (p.load === it.w) return false; p.load = it.w; p.w = it.w; }
  p.cr -= it.c; return true;
}
function botBuy(sim, p) {
  const want = p.cr >= 3900 ? [{w: pick([0, 8])}, {armor: 50}] : p.cr >= 2900 ? [{w: pick([0, 8])}] : p.cr >= 2050 ? [{w: 7}] : p.cr >= 1600 ? [{w: 1}] : p.cr >= 800 ? [{w: pick([6, 12])}] : p.cr >= 450 ? [{w: pick([11, 12])}] : [];
  for (const q of want) buy(sim, p, shopIdx(q));
}
function roundEnd(sim, w, msg) {
  if (sim.phase !== 'live') return;
  sim.ls = sim.ls || [0, 0]; sim.ls[w] = 0; sim.ls[1 - w]++;
  for (const p of sim.players) { p.keep = p.alive ? 1 : 0; p.armorSave = p.armor; p.cr = Math.min(9000, p.cr + (p.team === w ? 3000 : 1900 + 500 * Math.min(2, sim.ls[1 - w] - 1))); }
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
  if (kind !== 'burn') emit(sim, {k: 'hit', v: v.id, by: byId, head: head ? 1 : 0, d: Math.round(amt), fx: r1(by ? by.x : v.x), fz: r1(by ? by.z : v.z)});
  if (v.hp <= 0) kill(sim, v, by, head, kind);
}
function kill(sim, v, by, head, kind) {
  v.alive = false; v.hp = 0; v.deaths++; v.streak = 0; v.rT = v.dummy ? 1.2 : sim.mode === 'dm' ? 3 : 6;
  if (by && by !== v) { by.kills++; by.streak++; by.ult = Math.min(100, by.ult + 20); if (sim.mode === 'spk' && by.team !== v.team) by.cr = Math.min(9000, by.cr + 200); }
  sim.kf.push({by: by ? by.name : '', bc: by ? colorOf(sim.mode, by) : '#fff', v: v.name, vc: colorOf(sim.mode, v), head: head ? 1 : 0, t: sim.time});
  if (sim.kf.length > 6) sim.kf.shift();
  emit(sim, {k: 'kill', by: by ? by.id : null, v: v.id, el: v.el, head: head ? 1 : 0, st: by ? by.streak : 0, x: r1(v.x), y: r1(v.y), z: r1(v.z)});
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
function impulse(sim, q, vx, vy, vz) { if (q.bot) { q.vx += vx; q.vy += vy; q.vz += vz; q.ground = false; q.dashT = .25; } else emit(sim, {k: 'imp', id: q.id, vx: r1(vx), vy: r1(vy), vz: r1(vz)}); }
// 스킬 목표 지점 (호스트 판정과 클라이언트 미리보기가 똑같이 쓰도록 공용)
const TARGETED = {fire: [1, 3], water: [1, 3], grass: [1], volt: [2], steel: [1], wind: [2, 3]};
function abTarget(kk, k, o, yw, pt, py) {
  const d = dirFrom(yw, pt), hl = Math.hypot(d.x, d.z) || 1, hx = d.x / hl, hz = d.z / hl;
  const aim = range => { const t = Math.max(.5, mapRay(o.x, o.y, o.z, d.x, d.y, d.z, range) - .5); return {x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t}; };
  const ground = q => ({x: q.x, y: groundAt(q.x, q.z, (q.y ?? py) + .6, .05), z: q.z});
  if (kk === 'fire' && k === 1) { const t = Math.max(.6, Math.min(4, mapRay(o.x, py + .5, o.z, hx, 0, hz, 4) - .3)), c = ground({x: o.x + hx * t, y: py, z: o.z + hz * t}); return {ty: 'fw', x: c.x - hz * 4, z: c.z + hx * 4, x2: c.x + hz * 4, z2: c.z - hx * 4, y: c.y}; }
  if (kk === 'fire' && k === 3) { const c = ground(aim(35)); return {ty: 'bl', x: c.x, y: c.y, z: c.z, r: 4.5}; }
  if (kk === 'water' && k === 1) { const c = aim(30); return {ty: 'sm', x: c.x, y: c.y, z: c.z, r: 3}; }
  if (kk === 'water' && k === 3) return {ty: 'wv', x: o.x, y: py, z: o.z, dx: hx, dz: hz, len: 24};
  if (kk === 'grass' && k === 1) { const c = ground({x: o.x + hx * 1.5, y: py, z: o.z + hz * 1.5}); return {ty: 'tr', x: c.x, y: c.y, z: c.z, r: .9}; }
  if (kk === 'volt' && k === 2) { let x = o.x + d.x, y = o.y + d.y, z = o.z + d.z, vx = d.x * 26, vy = d.y * 26 + 2, vz = d.z * 26; const pts = []; for (let t = 0; t < 1.3; t += .03) { vy -= 8 * .03; x += vx * .03; y += vy * .03; z += vz * .03; pts.push({x, y, z}); if (solidAt(x, y, z) || y < 0) break; } return {ty: 'bo', x, y, z, r: 3.8, pts, v: [d.x * 26, d.y * 26 + 2, d.z * 26], o: {x: o.x + d.x, y: o.y + d.y, z: o.z + d.z}}; }
  if (kk === 'steel' && k === 1) { const t = Math.max(.8, Math.min(3, mapRay(o.x, py + .5, o.z, hx, 0, hz, 3) - .4)), c = {x: o.x + hx * t, z: o.z + hz * t}, along = Math.abs(hx) > Math.abs(hz); return {ty: 'wl', x: c.x, y: groundAt(c.x, c.z, py + .6, .05), z: c.z, w: along ? .5 : 4.2, d: along ? 4.2 : .5, h: 2.6}; }
  if (kk === 'wind' && k === 2) return {ty: 'gu', x: o.x, y: py, z: o.z, yw, r: 9};
  if (kk === 'wind' && k === 3) { const c = ground(aim(30)); return {ty: 'ty', x: c.x, y: c.y, z: c.z, r: 4.2}; }
  if (kk === 'grass' && k === 3) return {ty: 'rp', x: o.x, y: py, z: o.z, r: 12};
  if (kk === 'water' && k === 2) return {ty: 'hl', x: o.x, y: py, z: o.z, r: 8};
  return null;
}
function note(sim, by, txt, v) { emit(sim, {k: 'note', by, t: txt, v: v || []}); }
function ability(sim, id, k, ex, ey, ez, yw, pt) {
  const p = sim.players.find(q => q.id === id); if (!p || !p.alive || sim.phase !== 'live') return;
  if (k === 3) { if (p.ult < 100) return; p.ult = 0; }
  if (p.bot && k < 3) { if (p.cd[k - 1] > 0) return; p.cd[k - 1] = ELS[p.el].s[k - 1][2]; }
  const d = dirFrom(yw, pt), hl = Math.hypot(d.x, d.z) || 1, hx = d.x / hl, hz = d.z / hl, o = {x: ex, y: ey, z: ez};
  const foes = sim.players.filter(q => q.alive && isFoe(sim, p, q));
  const friends = sim.players.filter(q => q.alive && (q === p || sim.mode !== 'dm' && q.team === p.team));
  const ent = e => sim.ents.push(Object.assign({id: sim.eid++, team: p.team, by: p.id, born: sim.time}, e));
  const near = (q, c, r) => Math.hypot(q.x - c.x, q.z - c.z) < r && Math.abs(q.y - c.y) < 3;
  const el = ELS[p.el], kk = el.k, T = abTarget(kk, k, o, yw, pt, p.y); let fx = T ? {x: T.x, y: T.y, z: T.z} : {x: p.x, y: p.y, z: p.z};
  const sk = k === 3 ? el.u[0] : el.s[k - 1][0];
  if (kk === 'fire') {
    if (k === 1) { ent({ty: 'fw', x: T.x, z: T.z, x2: T.x2, z2: T.z2, y: T.y, t: 6}); fx = {x: (T.x + T.x2) / 2, y: T.y, z: (T.z + T.z2) / 2}; }
    if (k === 2) { p.eff.burst = 3; p.eff.root = p.eff.slow = p.eff.stun = 0; }
    if (k === 3) ent({ty: 'bl', x: T.x, y: T.y, z: T.z, t: 1.4});
  } else if (kk === 'water') {
    if (k === 1) ent({ty: 'sm', x: T.x, y: T.y, z: T.z, r: 3, t: 10});
    if (k === 2) { let n = 0; for (const q of friends) if (near(q, p, 8)) { q.hp = Math.min(100, q.hp + 60); q.eff.slow = q.eff.stun = 0; if (q !== p) n++; } if (n) note(sim, p.id, `아군 ${n}명 회복`); }
    if (k === 3) ent({ty: 'wv', x: p.x, y: p.y, z: p.z, dx: hx, dz: hz, t: 1.7, hit: []});
  } else if (kk === 'grass') {
    if (k === 1) ent({ty: 'tr', x: T.x, y: T.y, z: T.z, t: 60, arm: 1});
    if (k === 2) { const v = foes.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 35); v.forEach(q => q.eff.reveal = 4); note(sim, p.id, v.length ? `적 ${v.length}명 탐지!` : '탐지된 적 없음', v.map(q => q.id)); }
    if (k === 3) { const v = foes.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 12); v.forEach(q => { q.eff.root = 3; q.eff.reveal = 3; }); note(sim, p.id, v.length ? `적 ${v.length}명 속박!` : '범위 안에 적 없음', v.map(q => q.id)); }
  } else if (kk === 'volt') {
    if (k === 1 && p.bot) { p.vx = hx * 26; p.vz = hz * 26; p.dashT = .22; }
    if (k === 2) ent({ty: 'bo', x: T.o.x, y: T.o.y, z: T.o.z, vx: T.v[0], vy: T.v[1], vz: T.v[2], t: 1.3});
    if (k === 3) p.eff.od = 8;
  } else if (kk === 'steel') {
    if (k === 1) ent({ty: 'wl', x: T.x, y: T.y, z: T.z, w: T.w, d: T.d, h: T.h, t: 9});
    if (k === 2) p.armor = 50;
    if (k === 3) { p.eff.fort = 6; p.hp = Math.min(100, p.hp + 50); }
  } else if (kk === 'wind') {
    if (k === 1 && p.bot) { p.vy = 13; p.vx += hx * 4; p.vz += hz * 4; p.ground = false; p.dashT = .3; }
    if (k === 2) { const v = []; for (const q of foes) { const dx = q.x - p.x, dz = q.z - p.z, dist = Math.hypot(dx, dz); if (dist < 9 && Math.abs(angDiff(yw, yawTo(dx, dz))) < .8 && Math.abs(q.y - p.y) < 3) { impulse(sim, q, dx / dist * 15, 6, dz / dist * 15); damage(sim, q, 15, p.id, 'wind'); v.push(q.id); } } if (v.length) note(sim, p.id, `적 ${v.length}명 날려버림!`, v); }
    if (k === 3) ent({ty: 'ty', x: T.x, y: T.y, z: T.z, t: 5});
  }
  emit(sim, {k: 'ab', id, el: p.el, ab: k, sk, x: r1(fx.x), y: r1(fx.y), z: r1(fx.z), px: r1(p.x), py: r1(p.y), pz: r1(p.z), yw: r2(yw), tm: p.team});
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
    if (sim.time - p.lastHurt > (p.dummy ? 2 : 5) && p.hp < 100) p.hp = Math.min(100, p.hp + (p.dummy ? 100 : 18) * dt);
    if (live) p.ult = Math.min(100, p.ult + dt * (sim.mode === 'train' ? 10 : sim.mode === 'dm' ? .6 : 1));
  }
  if (live) for (const e of sim.ents) {
    e.t -= dt;
    const foes = sim.players.filter(q => q.alive && entFoe(sim, e, q));
    if (e.ty === 'fw') for (const q of foes) { if (distSeg2(q.x, q.z, e.x, e.z, e.x2, e.z2) < .7 && Math.abs(q.y - e.y) < 2.2) damage(sim, q, 40 * dt, e.by, 'burn'); }
    if (e.ty === 'tr') { e.arm -= dt; if (e.arm <= 0) for (const q of foes) if (Math.hypot(q.x - e.x, q.z - e.z) < .9 && Math.abs(q.y - e.y) < 1) { q.eff.root = 2.5; q.eff.reveal = 3; e.t = 0; emit(sim, {k: 'ab', id: e.by, el: 2, ab: 9, x: r1(e.x), y: r1(e.y), z: r1(e.z)}); note(sim, e.by, '덫 발동! 적 속박', [q.id]); break; } }
    if (e.ty === 'wv') { e.x += e.dx * 14 * dt; e.z += e.dz * 14 * dt; if (solidAt(e.x, e.y + 1, e.z)) e.t = 0; else e.y = groundAt(e.x, e.z, e.y + .6);
      for (const q of foes) if (!e.hit.includes(q.id) && Math.hypot(q.x - e.x, q.z - e.z) < 2.1 && Math.abs(q.y - e.y) < 2) { e.hit.push(q.id); q.eff.slow = 2; damage(sim, q, 70, e.by, 'water'); note(sim, e.by, '타이달 적중!', [q.id]); } }
    if (e.ty === 'bl' && e.t <= 0) { emit(sim, {k: 'boom', x: r1(e.x), y: r1(e.y), z: r1(e.z), c: '#FF663D', big: 1}); { const v = foes.filter(q => Math.hypot(q.x - e.x, q.z - e.z, (q.y - e.y) * .6) < 4.5); v.forEach(q => damage(sim, q, 140, e.by, 'fire')); if (v.length) note(sim, e.by, `인페르노 ${v.length}명 적중!`, v.map(q => q.id)); } }
    if (e.ty === 'ty') for (const q of foes) if (Math.hypot(q.x - e.x, q.z - e.z) < 4.2 && Math.abs(q.y - e.y) < 4) { q.eff.slow = .3; damage(sim, q, 25 * dt, e.by, 'burn'); }
    if (e.ty === 'bo') { e.vy -= 8 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
      if (solidAt(e.x, e.y, e.z) || e.y < 0 || e.t <= 0) { e.t = 0; emit(sim, {k: 'boom', x: r1(e.x), y: r1(e.y), z: r1(e.z), c: '#FFE14A', zap: 1}); { const v = foes.filter(q => Math.hypot(q.x - e.x, q.y + 1 - e.y, q.z - e.z) < 3.8); v.forEach(q => { q.eff.stun = 2.5; damage(sim, q, 10, e.by, 'volt'); }); note(sim, e.by, v.length ? `적 ${v.length}명 기절!` : '스턴 볼트 빗나감', v.map(q => q.id)); } } }
  }
  else for (const e of sim.ents) if (e.ty === 'sm' || e.ty === 'wl') e.t -= dt;
  sim.ents = sim.ents.filter(e => e.t > 0);
  setDYN(sim.ents.filter(e => e.ty === 'wl').map(wallBox));
  for (const p of sim.players) if (p.bot) botThink(sim, p, dt);
}
function onPoint(sim, c, r) { const n = [0, 0], cy = c.y || 0; for (const p of sim.players) if (p.alive && Math.hypot(p.x - c.x, p.z - c.z) < r && p.y < cy + 3 && p.y > cy - 1.6) { n[p.team]++; p.ult = Math.min(100, p.ult + .02); } return n; }
function payPos(o) { const d = clamp(o.prog, 0, M.plen); for (const g of M.seg) if (d <= g.s + g.l + 1e-6) { const t = (d - g.s) / g.l; return {x: g.a.x + (g.b.x - g.a.x) * t, y: 0, z: g.a.z + (g.b.z - g.a.z) * t, dir: Math.atan2(g.b.x - g.a.x, g.b.z - g.a.z)}; } const g = M.seg[M.seg.length - 1]; return {x: g.b.x, y: 0, z: g.b.z, dir: 0}; }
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
      const pp = payPos(o), n = onPoint(sim, pp, 4.5); o.cont = n[0] && n[1] ? 1 : 0;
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
        if (site && c.act) { o.plant += dt; if (o.plant >= 3.5) { o.planted = 1; o.st = 40; o.site = site; o.carrier = null; o.plant = 0; for (const q of sim.players) if (q.team === 0) q.cr = Math.min(9000, q.cr + 300); emit(sim, {k: 'cap', msg: '스파이크 설치됨 — ' + site + ' 사이트'}); } } else o.plant = 0;
      }
      if (sim.tl <= 0) roundEnd(sim, 1, '시간 종료 — 수비 승리');
    } else {
      o.st -= dt;
      const df = sim.players.find(p => p.alive && p.team === 1 && p.act && Math.hypot(p.x - o.sx, p.z - o.sz) < 1.8 && Math.abs(p.y - o.sy) < 1.5);
      if (df) { o.defuse += dt; if (o.defuse >= 6) roundEnd(sim, 1, '해체 성공 — 수비 승리'); } else o.defuse = 0;
      if (o.st <= 0 && sim.phase === 'live') { emit(sim, {k: 'boom', x: r1(o.sx), y: r1(o.sy), z: r1(o.sz), c: '#FF4D6A', big: 2}); for (const q of sim.players) if (q.alive && Math.hypot(q.x - o.sx, q.z - o.sz) < 9) damage(sim, q, 200, null, 'spike'); roundEnd(sim, 0, '스파이크 폭발 — 공격 승리'); }
    }
  }
}

// ================= BOT AI =================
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
  const n = randomNode(); return {x: n.x, y: n.y, z: n.z};
}
function botThink(sim, p, dt) {
  if (!p.alive) return;
  const ai = p.ai;
  if (p.dummy) { // 훈련장 표적
    let wx = 0; if (p.dummy.kind === 'm') { if (Math.abs(p.x - p.dummy.x) > 5) ai.strafe = -Math.sign(p.x - p.dummy.x); wx = ai.strafe; }
    const e = p.eff; physStep(p, wx, 0, false, 4 * moveMul([e.root, e.slow, e.burst, e.stun, e.od]), dt); return;
  }
  const D = DIFF[sim.diff] || DIFF[1], Wp = WEP[p.w];
  p.cd[0] = Math.max(0, p.cd[0] - dt); p.cd[1] = Math.max(0, p.cd[1] - dt);
  if (sim.phase !== 'live') { physStep(p, 0, 0, false, 0, dt); return; }
  const eye = {x: p.x, y: p.y + eyeOf(p), z: p.z};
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
      const kk = ELS[p.el].k, ab = k => ability(sim, p.id, k, eye.x, eye.y, eye.z, p.yaw, p.pitch);
      if (p.ult >= 100 && td < 18) ab(3);
      else if (p.cd[0] <= 0 && Math.random() < .5 && kk !== 'grass') ab(1);
      else if (p.cd[1] <= 0 && (kk !== 'water' || p.hp < 70)) ab(2);
    }
    ai.fireT -= dt; ai.pause -= dt;
    if (ai.react <= 0 && Math.abs(da) < .07 && ai.reload <= 0 && ai.pause <= 0 && ai.fireT <= 0) {
      ai.fireT = Wp.rate * 1.15; ai.shots++; ai.ammo--; p.fl = .06;
      const spread = Wp.ads * 2 + .004 + Math.min(ai.shots, 6) * Wp.kick * .5 + (p.eff.stun > 0 ? .05 : 0);
      const dmg = new Map(); let head = false, end = null, hitAny = false;
      for (let i = 0; i < Wp.pel; i++) {
        const d = dirFrom(p.yaw + rnd(-1, 1) * spread, p.pitch + rnd(-1, 1) * spread), tm = mapRay(eye.x, eye.y, eye.z, d.x, d.y, d.z, 200);
        const h = rayPlayers(eye, d, tm, sim.players, q => isFoe(sim, p, q)), t = h ? h.t : tm;
        if (!end) end = {x: eye.x + d.x * t, y: eye.y + d.y * t, z: eye.z + d.z * t, h: h ? 1 : tm < 200 ? 2 : 0};
        if (h) { hitAny = true; let dm = Wp.dmg * (h.head ? Wp.hm : 1); if (Wp.fall && h.t > Wp.fall[0]) dm *= Wp.fall[1]; dmg.set(h.p, (dmg.get(h.p) || 0) + dm); head = head || h.head; }
      }
      emit(sim, {k: 'fire', id: p.id, w: p.w, o: [r1(eye.x), r1(eye.y - .25), r1(eye.z)], e: [r2(end.x), r2(end.y), r2(end.z)], h: end.h});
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
    if (!ai.goal || ai.goalT <= 0 || Math.hypot(ai.goal.x - p.x, ai.goal.z - p.z) < 1.2) { ai.goal = botGoal(sim, p); ai.goalT = sim.mode === 'dm' ? rnd(4, 8) : rnd(2, 4); ai.pathT = 0; }
    ai.pathT -= dt; if (ai.pathT <= 0) { ai.path = findPath(p, ai.goal); ai.pathT = 1.2; }
    let stop = false;
    if (sim.mode === 'spk') {
      if (o.carrier === p.id && (Math.hypot(p.x - M.siteA.x, p.z - M.siteA.z) < 3.5 || Math.hypot(p.x - M.siteB.x, p.z - M.siteB.z) < 3.5)) { p.act = 1; stop = true; }
      if (p.team === 1 && o.planted && Math.hypot(p.x - o.sx, p.z - o.sz) < 1.4) { p.act = 1; stop = true; }
    }
    const nx = ai.path[0];
    if (nx && !stop) {
      if (Math.hypot(nx.x - p.x, nx.z - p.z) < .6 && Math.abs(nx.y - p.y) < 1) ai.path.shift();
      const dx = nx.x - p.x, dz = nx.z - p.z, l = Math.hypot(dx, dz) || 1; wx = dx / l; wz = dz / l;
      const da = angDiff(p.yaw, yawTo(dx, dz)); p.yaw += Math.sign(da) * Math.min(Math.abs(da), 7 * dt); p.pitch *= .9;
      if (nx.y > p.y + .5 && l < 2.2) jump = true;
    }
    ai.stuckT += dt; if (ai.stuckT > 1.5) { if (Math.hypot(p.x - ai.lx, p.z - ai.lz) < .5 && !stop) { jump = true; ai.goal = null; } ai.stuckT = 0; ai.lx = p.x; ai.lz = p.z; }
  }
  const e = p.eff, spd = 6.6 * Wp.spd * moveMul([e.root, e.slow, e.burst, e.stun, e.od]);
  physStep(p, wx, wz, jump, spd, dt);
  if (p.y < -5) spawnPlayer(sim, p);
}

// ================= SNAPSHOT =================
function snapshot(sim) {
  return {m: sim.mode, mi: sim.mapIdx, ph: sim.phase, pt: r1(sim.phaseT), tl: r1(Math.max(0, sim.tl)), sc: sim.score, tm: r1(sim.time), msg: sim.msg, win: sim.win,
    ps: sim.players.map(p => ({id: p.id, n: p.name, t: p.team, el: p.el, b: p.bot ? 1 : 0, dm: p.dummy ? 1 : 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), yw: r2(p.yaw), pt: r2(p.pitch), hp: Math.ceil(p.hp), ar: Math.ceil(p.armor),
      al: p.alive ? 1 : 0, cu: p.crouch ? 1 : 0, ld: p.load, se: p.sec, cr: p.cr, nx: p.next ? p.next.w : -1, ns: p.next ? p.next.s : -1, ne: p.next ? p.next.el : -1, k: p.kills, d: p.deaths, u: Math.floor(p.ult), tp: p.tp, w: p.w, rT: r1(p.rT), fl: p.fl > 0 ? 1 : 0,
      e: [r1(p.eff.root), r1(p.eff.slow), r1(p.eff.burst), r1(p.eff.stun), r1(p.eff.od), r1(p.eff.fort), r1(p.eff.reveal)]})),
    en: sim.ents.map(e => ({i: e.id, ty: e.ty, x: r2(e.x), y: r2(e.y || 0), z: r2(e.z), x2: e.x2 && r2(e.x2), z2: e.z2 && r2(e.z2), dx: e.dx, dz: e.dz, r: e.r, w: e.w, d: e.d, h: e.h, t: r1(e.t), tm: e.team, by: e.by})),
    o: Object.assign({}, sim.obj), kf: sim.kf};
}

// ================= THREE SETUP =================
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(1, devicePixelRatio)); renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, .05, 400); camera.rotation.order = 'YXZ';
const hemi = new THREE.HemisphereLight('#e6f4ff', '#4b5266', 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 1.4); sun.position.set(30, 60, 20); scene.add(sun); scene.add(sun.target);
const gunScene = new THREE.Scene(), gunCam = new THREE.PerspectiveCamera(65, 1, .01, 10);
gunScene.add(new THREE.HemisphereLight('#ffffff', '#555566', 1.6)); const gl2 = new THREE.DirectionalLight('#fff', 1); gl2.position.set(1, 2, 1); gunScene.add(gl2);
const LIGHTS = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ffaa55', 0, 14, 1.5); scene.add(l); return l; }); let lightI = 0;
function flash(p, color, inten, dist) { const l = LIGHTS[lightI++ % LIGHTS.length]; l.position.set(p.x, p.y + .8, p.z); l.color.set(color); l.intensity = inten; l.distance = dist; }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); for (const c of [camera, gunCam, SHOW.cam]) { c.aspect = w / h; c.updateProjectionMatrix(); } }

function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / 2, uv.getY(i) * dims[f][1] / 2); }
  g.translate(0, h / 2, 0); return g;
}
function textSprite(text, color, size = 1.6, y = 2.25) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 48; const x = c.getContext('2d');
  x.font = '700 30px "Chakra Petch",sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = '#000a'; x.strokeText(text, 128, 34); x.fillStyle = color; x.fillText(text, 128, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), depthTest: false, transparent: true})); s.scale.set(size, size * .19, 1); s.position.y = y; return s;
}
let worldGroup = null;
const OBJ = {}, REG = {ent: new Map(), av: new Map()};
const MATC = {};
function mapMats(def) {
  if (MATC[def.name]) return MATC[def.name];
  const out = {};
  for (const k in def.mats) { const [kind, cols] = def.mats[k], t = makeTexture(kind, cols, k.length * 13 + 7); out[k] = new THREE.MeshLambertMaterial({map: t.map, emissiveMap: t.em || null, emissive: t.em ? '#ffffff' : '#000000', emissiveIntensity: t.em ? 1.2 : 0}); }
  out.dyn = new THREE.MeshLambertMaterial({color: '#A8BAC9', emissive: '#223'});
  return MATC[def.name] = out;
}
function buildWorld() {
  if (worldGroup) { scene.remove(worldGroup); worldGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  for (const k of ['ent', 'av']) { for (const m of REG[k].values()) scene.remove(m); REG[k].clear(); }
  clearFX();
  worldGroup = new THREE.Group(); scene.add(worldGroup);
  const def = M.def, B = def.bounds, mats = mapMats(def);
  scene.background = new THREE.Color(def.sky); scene.fog = new THREE.Fog(def.sky, def.fog[0], def.fog[1]);
  hemi.color.set(def.hemi[0]); hemi.groundColor.set(def.hemi[1]); hemi.intensity = def.hemi[2]; sun.color.set(def.sun[0]); sun.intensity = def.sun[1];
  // 바닥
  const fw = B.x1 - B.x0 + 200, fd = B.z1 - B.z0 + 200, ft = mats.floor.map.clone(); ft.needsUpdate = true; ft.repeat.set(fw / 2, fd / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), new THREE.MeshLambertMaterial({map: ft})); floor.rotation.x = -Math.PI / 2; floor.position.set((B.x0 + B.x1) / 2, 0, (B.z0 + B.z1) / 2); floor.receiveShadow = true; worldGroup.add(floor);
  worldGroup.add(buildMeshes(def.b.boxes, mats));
  worldGroup.add(buildMeshes(def.b.decos, mats, {noShadow: true}));
  // 그림자 (정적 맵은 한 번만 계산)
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, span = Math.max(B.x1 - B.x0, B.z1 - B.z0) / 2 + 6, sd = def.sunDir;
  sun.position.set(cx + sd[0], sd[1], cz + sd[2]); sun.target.position.set(cx, 0, cz); sun.target.updateMatrixWorld();
  sun.castShadow = true; const sc = sun.shadow.camera; sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  renderer.shadowMap.needsUpdate = true;
  // 목표 표시
  const ring = (c, r, col) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - .25, r, 48), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.set(c.x, (c.y || 0) + .04, c.z); worldGroup.add(m);
    const f = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: .1, depthWrite: false})); f.rotation.x = -Math.PI / 2; f.position.set(c.x, (c.y || 0) + .03, c.z); worldGroup.add(f); return m; };
  OBJ.ring = OBJ.cart = OBJ.spike = null;
  const mode = def.mode;
  if (mode === 'ctl' || mode === 'hyb') OBJ.ring = ring(M.point, M.point.r, '#ffffff');
  if (mode === 'spk') { ring(M.siteA, M.siteA.r, '#FF9A42'); ring(M.siteB, M.siteB.r, '#FF9A42'); for (const [s, n] of [[M.siteA, 'A'], [M.siteB, 'B']]) { const t = textSprite(n, '#FF9A42', 3, 4); t.position.set(s.x, 4.5, s.z); worldGroup.add(t); } }
  if (mode === 'hyb') {
    const cart = new THREE.Group(), L = c => new THREE.MeshLambertMaterial({color: c}), add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; cart.add(o); return o; };
    add(new THREE.BoxGeometry(2, .5, 3.2), L('#3a3f4a'), 0, .55, 0); add(new THREE.BoxGeometry(1.8, 1, 2.4), L('#c0603a'), 0, 1.3, -.2); add(new THREE.BoxGeometry(1.9, .15, 2.6), L('#6b4a2e'), 0, 1.85, -.2);
    const core = add(new THREE.OctahedronGeometry(.45), new THREE.MeshBasicMaterial({color: '#35D6CE'}), 0, 2.45, -.2);
    add(new THREE.BoxGeometry(1.6, .9, .6), L('#2a2f3a'), 0, 1.1, 1.3);
    for (const [x, z] of [[-1, -1.1], [1, -1.1], [-1, 1.1], [1, 1.1]]) { const w = add(new THREE.CylinderGeometry(.42, .42, .25, 14), L('#151820'), x, .42, z); w.rotation.z = Math.PI / 2; }
    worldGroup.add(cart); OBJ.cart = cart; OBJ.core = core;
    OBJ.cartRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.5, 48), new THREE.MeshBasicMaterial({color: '#55D9FF', transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false})); OBJ.cartRing.rotation.x = -Math.PI / 2; worldGroup.add(OBJ.cartRing);
    for (const g of M.seg) { const len = g.l, line = new THREE.Mesh(new THREE.PlaneGeometry(.35, len), new THREE.MeshBasicMaterial({color: '#FFD16A', transparent: true, opacity: .55, depthWrite: false})); line.rotation.x = -Math.PI / 2; line.rotation.z = -Math.atan2(g.b.x - g.a.x, g.b.z - g.a.z) + Math.PI; line.rotation.order = 'XYZ'; line.position.set((g.a.x + g.b.x) / 2, .03, (g.a.z + g.b.z) / 2); worldGroup.add(line); }
  }
  if (mode === 'spk') { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, .5, 8), new THREE.MeshLambertMaterial({color: '#FF4D6A', emissive: '#550011'})); worldGroup.add(sp); OBJ.spike = sp; }
  if (mode === 'train') { const seen = new Set(); for (const d of M.dummies) { const key = d.kind + d.dist; if (seen.has(key)) continue; seen.add(key); const t = textSprite(d.kind === 'm' ? '이동 표적' : d.dist + 'm', '#FFD16A', 2.4, 3.2); t.position.set(d.kind === 'm' ? d.x + 3.5 : B.x0 + 5, 3.2, d.z); worldGroup.add(t); } }
}

// 외곽선 (적은 빨간 윤곽으로 잘 보이게)
function addOutline(g, color, sc = 1.12) {
  const mat = new THREE.MeshBasicMaterial({color, side: THREE.BackSide}), list = [];
  g.traverse(o => { if (o.isMesh && !o.userData.noOutline && !(o.material && o.material.isMeshBasicMaterial)) list.push(o); });
  for (const o of list) { const c = new THREE.Mesh(o.geometry, mat); c.scale.setScalar(sc); c.userData.noOutline = 1; o.add(c); }
}
// 캐릭터 (js/models.js)
function makeAvatar(q, mode, myTeam, big) {
  const el = ELS[q.el], team = mode === 'dm' || mode === 'show' ? el.c : TEAMS[q.t].c;
  const g = makeAgent(el.k, el.c, q.dm ? '#FFD16A' : team);
  const enemy = mode !== 'show' && (mode === 'dm' || q.t !== myTeam);
  if (q.dm) { const u = g.userData, plate = new THREE.Mesh(new THREE.CircleGeometry(.2, 20), new THREE.MeshBasicMaterial({color: '#FF4D6A'})); plate.position.set(0, .36, -.18); plate.rotation.y = Math.PI; u.spine.add(plate); const in1 = new THREE.Mesh(new THREE.CircleGeometry(.11, 20), new THREE.MeshBasicMaterial({color: '#ffffff'})); in1.position.set(0, .36, -.185); in1.rotation.y = Math.PI; u.spine.add(in1); }
  setAvatarGun(g, q.w ?? 0);
  if (mode !== 'show') addOutline(g, enemy ? '#ff2a4a' : team, enemy ? 1.12 : 1.06);
  if (mode !== 'dm' && mode !== 'show' && q.t === myTeam) g.add(textSprite(q.n, team));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .05, 6, 24), new THREE.MeshBasicMaterial({color: '#56C978'})); ring.rotation.x = Math.PI / 2; ring.position.y = .15; ring.visible = false; ring.userData.noOutline = 1; g.add(ring);
  const bub = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), new THREE.MeshBasicMaterial({color: '#B5F4FF', transparent: true, opacity: .22, depthWrite: false})); bub.position.y = 1; bub.visible = false; bub.userData.noOutline = 1; g.add(bub);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(.55, 20), new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: .35, depthWrite: false})); blob.rotation.x = -Math.PI / 2; blob.position.y = .03; blob.userData.noOutline = 1; g.add(blob);
  Object.assign(g.userData, {ring, bub});
  g.traverse(o => { if (o.isMesh && !o.userData.noOutline) o.castShadow = false; });
  return g;
}
function setAvatarGun(a, w) {
  const u = a.userData; if (u.gunKey === w) return; u.gunKey = w;
  u.gunMount.clear(); const gun = makeGun(w); gun.scale.setScalar(.95); u.gunMount.add(gun);
}
// 1인칭 총 (js/models.js)
function buildGun(i) {
  const g = makeGun(i); g.userData.sleeve = addArms(g, '#FF663D');
  const fm = new THREE.MeshBasicMaterial({color: '#FFB347', transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false}), fl = new THREE.Group();
  fl.add(new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), fm)); for (let a = 0; a < 5; a++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.015, .015, .16), fm); s.rotation.set(rnd(-.7, .7), rnd(-.7, .7), 0); s.position.z = -.06; fl.add(s); }
  fl.position.copy(g.userData.muzzle.position); fl.visible = false; g.add(fl);
  g.userData.flash = fl; g.visible = false; gunScene.add(g); return g;
}
const GUNS = WEP.map((_, i) => buildGun(i));
const PISTOLS = new Set([4, 6, 10, 11, 12]);

// ================= EFFECTS =================
const PVS = `attribute float psize; attribute float palpha; attribute vec3 pcol; uniform float scale; varying vec3 vC; varying float vA;
void main(){ vC=pcol; vA=palpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=psize*scale/max(.1,-mv.z); gl_Position=projectionMatrix*mv; }`;
const PFS = `varying vec3 vC; varying float vA; uniform float soft; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; float a=soft>.5? smoothstep(.5,.0,d) : smoothstep(.5,.35,d); gl_FragColor=vec4(vC, vA*a); }`;
class PS {
  constructor(max, add, soft) {
    this.max = max; this.d = []; const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.sz = new Float32Array(max); this.al = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('pcol', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('psize', new THREE.BufferAttribute(this.sz, 1)); g.setAttribute('palpha', new THREE.BufferAttribute(this.al, 1));
    this.mat = new THREE.ShaderMaterial({uniforms: {scale: {value: 400}, soft: {value: soft ? 1 : 0}}, vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending});
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.g = g; scene.add(this.pts);
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, c, grav = 0, drag = 1.5, a0 = 1) { if (this.redirect && s0 >= .45) return this.redirect.add(x, y, z, vx, vy, vz, life, s0, s1, c, grav, drag, Math.min(1, a0) * .9); if (this.d.length >= this.max) this.d.splice(0, 50); this.d.push({x, y, z, vx, vy, vz, life, ml: life, s0, s1, r: c.r, g: c.g, b: c.b, grav, drag, a0}); }
  update(dt) {
    const d = this.d; let j = 0;
    for (let i = 0; i < d.length; i++) {
      const p = d[i]; p.life -= dt; if (p.life <= 0) continue;
      p.vy -= p.grav * dt; const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const t = 1 - p.life / p.ml, o = j * 3; d[j] = p;
      this.pos[o] = p.x; this.pos[o + 1] = p.y; this.pos[o + 2] = p.z; this.col[o] = p.r; this.col[o + 1] = p.g; this.col[o + 2] = p.b;
      this.sz[j] = p.s0 + (p.s1 - p.s0) * t; this.al[j] = p.a0 * (t < .12 ? t / .12 : 1 - (t - .12) / .88); j++;
    }
    d.length = j; this.g.setDrawRange(0, j);
    for (const k of ['position', 'pcol', 'psize', 'palpha']) this.g.attributes[k].needsUpdate = true;
    this.mat.uniforms.scale.value = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
}
const PA = new PS(5000, true, true), PN = new PS(5000, false, true), PB = new PS(1500, false, false); PA.redirect = PN;
const CC = {}; const C = h => CC[h] || (CC[h] = new THREE.Color(h));
function burst(ps, x, y, z, n, o) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, u = rnd(-1, 1), s = rnd(o.sp * .3, o.sp), rr = Math.sqrt(1 - u * u);
    ps.add(x + rnd(-(o.r || 0), o.r || 0), y + rnd(-(o.ry || 0), o.ry || 0), z + rnd(-(o.r || 0), o.r || 0), Math.cos(a) * rr * s + (o.vx || 0), u * s * (o.up ?? 1) + (o.vy || 0), Math.sin(a) * rr * s + (o.vz || 0),
      rnd(o.life * .6, o.life), o.s0, o.s1 ?? 0, C(pick(o.c)), o.g ?? 0, o.drag ?? 2, o.a ?? 1);
  }
}
const FX = [];
const addMat = (c, op = 1, add) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide});
const streakGeo = new THREE.BoxGeometry(1, 1, 1); streakGeo.translate(0, 0, -.5);
function bullet(a, b, kind, color = '#FFE9A8', mine) {
  const A = new THREE.Vector3(a.x, a.y, a.z), Bv = new THREE.Vector3(b.x, b.y, b.z), dir = Bv.clone().sub(A), len = dir.length(); if (len < .1) return; dir.normalize();
  const m = new THREE.Mesh(streakGeo, addMat(color, 1, true)); m.position.copy(A); m.lookAt(Bv); scene.add(m);
  FX.push({k: 'streak', o: m, A, dir, len, t: 0, kind, b, w: mine ? .045 : .07});
  const tr = new THREE.Mesh(streakGeo, addMat('#fff1c4', .45)); tr.position.copy(Bv); tr.lookAt(A); tr.scale.set(.012, .012, len); scene.add(tr); FX.push({k: 'trail', o: tr, t: .18, ml: .18});
}
const decalGeo = new THREE.PlaneGeometry(.22, .22), decals = [];
function decal(p, n) {
  const m = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({color: '#141418', transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4}));
  m.position.set(p.x + n.x * .01, p.y + n.y * .01, p.z + n.z * .01); m.lookAt(m.position.x + n.x, m.position.y + n.y, m.position.z + n.z); m.rotation.z = rnd(0, 6); scene.add(m);
  decals.push({o: m, t: 12}); if (decals.length > 90) { const d = decals.shift(); scene.remove(d.o); d.o.material.dispose(); }
}
function impact(b, dir, kind) {
  if (kind === 1) { burst(PA, b.x, b.y, b.z, 12, {sp: 5, life: .3, s0: .22, s1: 0, c: ['#ff3b5c', '#ffffff'], g: 6}); burst(PB, b.x, b.y, b.z, 6, {sp: 3, life: .4, s0: .1, s1: .05, c: ['#c4163a', '#ff4d6a'], g: 12}); }
  else if (kind === 2) {
    const n = surfNormal(b, dir);
    burst(PA, b.x, b.y, b.z, 12, {sp: 7, life: .3, s0: .16, s1: 0, c: ['#FFD16A', '#FF9A42', '#ffffff'], g: 14, vx: n.x * 4, vy: n.y * 4, vz: n.z * 4});
    burst(PB, b.x, b.y, b.z, 5, {sp: 3, life: .5, s0: .07, s1: .05, c: ['#5a5650', '#3a3834'], g: 12, vx: n.x * 3, vy: n.y * 3 + 1, vz: n.z * 3});
    burst(PN, b.x, b.y, b.z, 7, {sp: 1, life: .8, s0: .35, s1: 1, c: ['#c9c2b4', '#9d9890'], g: -.5, a: .75, vx: n.x * 1.5, vy: n.y * 1.5 + .3, vz: n.z * 1.5});
    decal(b, n);
  }
}
function ringFX(p, color, r0, r1, life, y = .08, op = .9) { const m = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 48), addMat(color, op)); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + y, p.z); scene.add(m); FX.push({k: 'ring', o: m, t: life, ml: life, r0, r1, op}); }
function sphereFX(p, color, r0, r1, life, wire, op = .5) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({color, transparent: true, opacity: op, wireframe: !!wire, blending: THREE.AdditiveBlending, depthWrite: false})); m.position.set(p.x, p.y, p.z); scene.add(m); FX.push({k: 'ring', o: m, t: life, ml: life, r0, r1, op, sph: 1}); }
function zap(a, b, color = '#FFE14A', segs = 8, life = .15) {
  const pts = []; for (let i = 0; i <= segs; i++) { const t = i / segs, j = i === 0 || i === segs ? 0 : .35; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * t + rnd(-j, j), a.y + (b.y - a.y) * t + rnd(-j, j), a.z + (b.z - a.z) * t + rnd(-j, j))); }
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color, transparent: true, blending: THREE.AdditiveBlending})); scene.add(l); FX.push({k: 'line', o: l, t: life, ml: life});
}
function boom(p, color, big) {
  const s = big === 2 ? 2.2 : big ? 1.4 : 1;
  burst(PA, p.x, p.y + .6, p.z, 50 * s, {sp: 9 * s, life: .55, s0: 1.4 * s, s1: .1, c: [color, '#FFD16A', '#ffffff'], g: -2, drag: 3});
  burst(PA, p.x, p.y + .3, p.z, 24 * s, {sp: 14 * s, life: .7, s0: .15, s1: 0, c: ['#FFD16A', '#ffffff'], g: 14, drag: 1});
  burst(PN, p.x, p.y + .8, p.z, 22 * s, {sp: 3 * s, r: 1.2 * s, life: 1.6, s0: 1.5 * s, s1: 3.5 * s, c: ['#3a3a42', '#55555c'], g: -1.2, drag: 1.5, a: .6});
  ringFX(p, color, .5, 6 * s, .45); flash(p, color, 8 * s, 18 * s);
  const d = Math.hypot(p.x - me.x, p.z - me.z); me.shake = Math.max(me.shake, clamp(1 - d / (20 * s), 0, 1) * .5);
}
function stepFX(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t -= dt; let dead = f.t <= 0;
    if (f.k === 'streak') { f.t += 2 * dt; const dist = Math.min(f.len, f.t * 170), tail = Math.min(6, dist); f.o.position.copy(f.A).addScaledVector(f.dir, dist); f.o.scale.set(f.w, f.w, tail); dead = false; if (dist >= f.len) { impact(f.b, f.dir, f.kind); dead = true; } }
    if (f.k === 'ring') { const k = 1 - f.t / f.ml, r = f.r0 + (f.r1 - f.r0) * (1 - (1 - k) * (1 - k)); f.o.scale.set(r, r, f.sph ? r : r); f.o.material.opacity = f.op * (1 - k); }
    if (f.k === 'line') f.o.material.opacity = f.t / f.ml;
    if (f.k === 'trail') f.o.material.opacity = .45 * f.t / f.ml;
    if (dead) { scene.remove(f.o); if (f.o.geometry !== streakGeo) f.o.geometry.dispose(); f.o.material.dispose(); FX.splice(i, 1); }
  }
  for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.t -= dt; if (d.t < 2) d.o.material.opacity = .85 * d.t / 2; if (d.t <= 0) { scene.remove(d.o); d.o.material.dispose(); decals.splice(i, 1); } }
  for (const l of LIGHTS) l.intensity = Math.max(0, l.intensity - dt * 30);
  PA.update(dt); PN.update(dt); PB.update(dt);
}
function clearFX() { for (const f of FX) scene.remove(f.o); FX.length = 0; for (const d of decals) scene.remove(d.o); decals.length = 0; PA.d.length = PN.d.length = PB.d.length = 0; }
// 스킬 시전 이펙트
function abilityFX(e) {
  const el = ELS[e.el], k = el.k, c = el.c, at = {x: e.x, y: e.y, z: e.z}, me_ = {x: e.px ?? e.x, y: e.py ?? e.y, z: e.pz ?? e.z};
  if (e.ab === 9) { burst(PB, at.x, at.y + .3, at.z, 26, {sp: 4, life: .8, s0: .14, s1: .06, c: ['#56C978', '#2f8f4e', '#C1F58B'], g: 6}); ringFX(at, '#56C978', .2, 2.2, .5); sfx('metal', .5); return; }
  if (k === 'fire') {
    if (e.ab === 1) { burst(PA, at.x, at.y + .5, at.z, 40, {sp: 5, r: 3, life: .6, s0: 1, s1: 0, c: ['#FF663D', '#FFD16A'], g: -4}); }
    if (e.ab === 2) { ringFX(me_, '#FF663D', .3, 3, .4); burst(PA, me_.x, me_.y + .5, me_.z, 30, {sp: 6, life: .5, s0: .5, s1: 0, c: ['#FF663D', '#FFD16A'], up: .3}); }
    if (e.ab === 3) { ringFX(at, '#FF663D', 4.5, 4.5, 1.1, .1, .8); for (let i = 0; i < 30; i++) PA.add(at.x + rnd(-1, 1), at.y + 25 + rnd(0, 6), at.z + rnd(-1, 1), 0, -24, 0, 1.1, rnd(.8, 1.8), .3, C(pick(['#FF663D', '#FFD16A'])), 0, 0); }
  } else if (k === 'water') {
    if (e.ab === 1) burst(PN, at.x, at.y, at.z, 30, {sp: 4, life: 1, s0: 1.5, s1: 3, c: ['#b5dcf2', '#ffffff'], a: .6});
    if (e.ab === 2) { ringFX(me_, '#39B9E8', .5, 8, .7, .1); ringFX(me_, '#56C978', .5, 7, .9, .3, .6); for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), r = rnd(0, 7); PA.add(me_.x + Math.cos(a) * r, me_.y + .2, me_.z + Math.sin(a) * r, 0, rnd(2, 5), 0, rnd(.6, 1.2), rnd(.2, .45), 0, C(pick(['#7dffb0', '#B5F4FF', '#ffffff'])), 0, .5); } sfx('heal'); }
    if (e.ab === 3) burst(PN, me_.x, me_.y + 1, me_.z, 40, {sp: 6, life: .8, s0: .5, s1: 1.2, c: ['#39B9E8', '#B5F4FF', '#ffffff'], g: 8, a: .8});
  } else if (k === 'grass') {
    if (e.ab === 1) burst(PB, at.x, at.y + .2, at.z, 16, {sp: 2.5, life: .6, s0: .12, s1: .05, c: ['#56C978', '#C1F58B'], g: 6});
    if (e.ab === 2) { sphereFX({x: me_.x, y: me_.y + 1, z: me_.z}, '#56C978', 1, 35, 1.3, true, .6); ringFX(me_, '#C1F58B', 1, 35, 1.3, .1); sfx('ping'); }
    if (e.ab === 3) { ringFX(me_, '#56C978', 1, 12, .8, .1); ringFX(me_, '#C1F58B', 1, 12, 1.1, .3, .6); for (let i = 0; i < 80; i++) { const a = rnd(0, 6.28), r = rnd(1, 12); PB.add(me_.x + Math.cos(a) * r, me_.y + .1, me_.z + Math.sin(a) * r, 0, rnd(3, 7), 0, rnd(.5, .9), rnd(.12, .22), .05, C(pick(['#56C978', '#2f8f4e', '#C1F58B'])), 9, .5); } }
  } else if (k === 'volt') {
    if (e.ab === 1) { const d = dirFrom(e.yw, 0), b = {x: me_.x + d.x * 6, y: me_.y + 1, z: me_.z + d.z * 6}, a = {x: me_.x, y: me_.y + 1, z: me_.z}; for (let i = 0; i < 3; i++) zap(a, b, i ? '#ffffff' : '#FFE14A', 10, .25); for (let i = 0; i < 40; i++) { const t = Math.random(); PA.add(a.x + (b.x - a.x) * t, a.y + rnd(-.8, .8), a.z + (b.z - a.z) * t, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(.2, .5), rnd(.15, .35), 0, C(pick(['#FFE14A', '#ffffff'])), 0, 1); } sfx('dash'); }
    if (e.ab === 2) burst(PA, me_.x, me_.y + 1.4, me_.z, 12, {sp: 3, life: .3, s0: .2, s1: 0, c: '#FFE14A'});
    if (e.ab === 3) { sphereFX({x: me_.x, y: me_.y + 1, z: me_.z}, '#FFE14A', .5, 4, .5, true, .8); for (let i = 0; i < 6; i++) { const a = rnd(0, 6.28); zap({x: me_.x, y: me_.y + 1, z: me_.z}, {x: me_.x + Math.cos(a) * 3, y: me_.y + rnd(0, 3), z: me_.z + Math.sin(a) * 3}, '#FFE14A', 6, .3); } sfx('zap'); }
  } else if (k === 'steel') {
    if (e.ab === 1) { burst(PA, at.x, at.y + .2, at.z, 30, {sp: 6, r: 1.5, life: .4, s0: .12, s1: 0, c: ['#FFD16A', '#ffffff'], g: 14}); burst(PN, at.x, at.y + .2, at.z, 14, {sp: 2, r: 2, life: .9, s0: .6, s1: 1.5, c: '#9a9aa0', a: .5}); sfx('metal'); }
    if (e.ab === 2) { sphereFX({x: me_.x, y: me_.y + 1, z: me_.z}, '#7fc8ff', 1.6, 1.1, .5, true, .9); sfx('metal', .6); }
    if (e.ab === 3) { sphereFX({x: me_.x, y: me_.y + 1, z: me_.z}, '#FFD16A', 3, 1.2, .6, true, .9); ringFX(me_, '#FFD16A', .5, 5, .6); sfx('metal'); }
  } else if (k === 'wind') {
    if (e.ab === 1) { ringFX(me_, '#9BF0D8', .3, 3, .4); for (let i = 0; i < 50; i++) { const a = rnd(0, 6.28), r = rnd(.3, 1.4); PN.add(me_.x + Math.cos(a) * r, me_.y + rnd(0, 1), me_.z + Math.sin(a) * r, -Math.sin(a) * 4, rnd(6, 14), Math.cos(a) * 4, rnd(.4, .8), rnd(.2, .5), 0, C(pick(['#E6FFF8', '#9BF0D8'])), 0, 1.5, .7); } sfx('wind'); }
    if (e.ab === 2) { const d = dirFrom(e.yw, 0); for (let i = 0; i < 70; i++) { const s = rnd(14, 26), a = e.yw + rnd(-.7, .7), dd = dirFrom(a, 0); PN.add(me_.x + d.x, me_.y + rnd(.3, 2), me_.z + d.z, dd.x * s, rnd(-1, 2), dd.z * s, rnd(.3, .5), rnd(.15, .35), .05, C(pick(['#E6FFF8', '#9BF0D8'])), 0, 2, .8); } sfx('wind'); }
    if (e.ab === 3) { ringFX(at, '#9BF0D8', 1, 4.5, .6); sfx('wind'); }
  }
}
// 지속 오브젝트 이펙트 (프레임마다)
function entFX(e, dt, mine) {
  const rate = (n) => Math.random() < n * dt;
  if (e.ty === 'fw') { for (let i = 0; i < 260 * dt; i++) { const t = Math.random(), x = e.x + (e.x2 - e.x) * t, z = e.z + (e.z2 - e.z) * t; PA.add(x + rnd(-.3, .3), e.y + rnd(0, .4), z + rnd(-.3, .3), rnd(-.3, .3), rnd(2, 5), rnd(-.3, .3), rnd(.4, .8), rnd(.7, 1.3), .1, C(pick(['#FF663D', '#FFD16A', '#C93632'])), 0, 1); } }
  if (e.ty === 'sm') { for (let i = 0; i < 25 * dt * 4; i++) { const a = rnd(0, 6.28), u = rnd(-1, 1), r = e.r * Math.cbrt(Math.random()), rr = Math.sqrt(1 - u * u); PN.add(e.x + Math.cos(a) * rr * r, e.y + u * r, e.z + Math.sin(a) * rr * r, rnd(-.3, .3), rnd(-.1, .3), rnd(-.3, .3), rnd(1.2, 2), rnd(2, 3.5), rnd(3, 4.5), C(pick(['#cfe4f2', '#a9c7dc', '#e8f2f8'])), 0, .3, .55); } }
  if (e.ty === 'tr' && mine && rate(4)) PB.add(e.x + rnd(-.4, .4), e.y + .1, e.z + rnd(-.4, .4), 0, rnd(.5, 1), 0, .8, .1, .05, C('#56C978'), 0, 1);
  if (e.ty === 'wv') { for (let i = 0; i < 15; i++) { const s = rnd(-2, 2); PN.add(e.x - e.dz * s, e.y + rnd(0, 2.2), e.z + e.dx * s, e.dx * rnd(8, 14) + rnd(-1, 1), rnd(1, 5), e.dz * rnd(8, 14) + rnd(-1, 1), rnd(.3, .6), rnd(.3, .7), .1, C(pick(['#39B9E8', '#B5F4FF', '#ffffff'])), 10, .5, .85); } }
  if (e.ty === 'bl') { for (let i = 0; i < 6; i++) { const a = rnd(0, 6.28), r = 4.5; PA.add(e.x + Math.cos(a) * r, e.y + .2, e.z + Math.sin(a) * r, -Math.cos(a) * 4, rnd(1, 3), -Math.sin(a) * 4, .9, .4, .1, C(pick(['#FF663D', '#FFD16A'])), 0, 0); } }
  if (e.ty === 'ty') { const t = performance.now() / 1000; for (let i = 0; i < 14; i++) { const a = t * 6 + rnd(0, 6.28), r = rnd(.5, 4.2), h = rnd(0, 5); PN.add(e.x + Math.cos(a) * r, e.y + h, e.z + Math.sin(a) * r, -Math.sin(a) * 9, rnd(1, 4), Math.cos(a) * 9, rnd(.3, .6), rnd(.2, .5), .1, C(pick(['#E6FFF8', '#9BF0D8', '#c9d6d2'])), 0, 1, .75); } }
  if (e.ty === 'bo') { for (let i = 0; i < 4; i++) PA.add(e.x + rnd(-.1, .1), e.y + rnd(-.1, .1), e.z + rnd(-.1, .1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), .3, .25, 0, C(pick(['#FFE14A', '#ffffff'])), 0, 1); }
}
// 상태 이상 이펙트 (캐릭터 주변)
function statusFX(x, y, z, e, ar, dt) {
  const rate = n => Math.random() < n * dt;
  if (e[0] > 0 && rate(30)) { const a = rnd(0, 6.28); PB.add(x + Math.cos(a) * .55, y + rnd(0, .4), z + Math.sin(a) * .55, -Math.sin(a), rnd(.5, 1.5), Math.cos(a), .6, .1, .04, C(pick(['#56C978', '#2f8f4e'])), 0, 1); }
  if (e[3] > 0 && rate(20)) PA.add(x + rnd(-.4, .4), y + rnd(1.3, 2), z + rnd(-.4, .4), rnd(-2, 2), rnd(-1, 2), rnd(-2, 2), .2, .2, 0, C(pick(['#FFE14A', '#ffffff'])), 0, 1);
  if (e[2] > 0 && rate(40)) PA.add(x + rnd(-.3, .3), y + rnd(0, .3), z + rnd(-.3, .3), 0, rnd(1, 2), 0, .4, .4, 0, C(pick(['#FF663D', '#FFD16A'])), 0, 1);
  if (e[4] > 0 && rate(40)) PA.add(x + rnd(-.5, .5), y + rnd(0, 1.8), z + rnd(-.5, .5), rnd(-1, 1), rnd(0, 2), rnd(-1, 1), .25, .18, 0, C(pick(['#FFE14A', '#ffffff'])), 0, 1);
  if (e[5] > 0 && rate(15)) PA.add(x + rnd(-.8, .8), y + rnd(0, 2), z + rnd(-.8, .8), 0, .5, 0, .6, .2, 0, C('#FFD16A'), 0, 1);
}

// 데미지 숫자
const DN = [];
function dmgNum(p, v, head) { const el = document.createElement('div'); el.className = 'dn' + (head ? ' h' : ''); el.textContent = v; $('#dmg').append(el); DN.push({el, x: p.x + rnd(-.3, .3), y: p.y, z: p.z + rnd(-.3, .3), t: .9}); }
const V3 = new THREE.Vector3();
function project(x, y, z) { V3.set(x, y, z).project(camera); return V3.z < 1 ? {x: (V3.x * .5 + .5) * innerWidth, y: (-V3.y * .5 + .5) * innerHeight} : null; }
function stepDN(dt) { for (let i = DN.length - 1; i >= 0; i--) { const d = DN[i]; d.t -= dt; d.y += dt * 1.2; const s = project(d.x, d.y, d.z); if (!s || d.t <= 0) { if (d.t <= 0) { d.el.remove(); DN.splice(i, 1); } else d.el.style.display = 'none'; continue; } d.el.style.display = 'block'; d.el.style.left = s.x + 'px'; d.el.style.top = s.y + 'px'; d.el.style.opacity = Math.min(1, d.t * 3); } }

// ================= LOCAL PLAYER =================
const keys = new Set(); let mouseL = false, mouseR = false, mdx = 0, mdy = 0;
const me = {x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, rec: 0, ground: true, dashT: 0, w: 0, ammo: WEP.map(w => w.mag), rl: 0, fireT: 0, drawT: 0, adsK: 0,
  spray: 0, kick: 0, bob: 0, crouch: false, aimK: 0, aimCancel: false, prevKey: {}, castT: 0, castK: 0, eyeH: 1.6, swX: 0, swY: 0, lookDX: 0, lookDY: 0, recY: 0, shotN: 0, lastShot: 0, hurtT: 0, hitT: 0, headT: 0, killT: 0, tp: -1, alive: true, sendT: 0, cd: [0, 0], shake: 0, dlog: []};
const rend = new Map();
function myP() { return S.snap && S.snap.ps.find(p => p.id === S.myId); }
const foeOf = (mode, a, b) => a.id !== b.id && (mode === 'dm' || a.t !== b.t);
function handleEvent(e) {
  const vol = (x, z) => Math.max(0, 1 - Math.hypot(x - me.x, z - me.z) / 45);
  if (e.k === 'fire') { if (e.id === S.myId) return; const o = {x: e.o[0], y: e.o[1], z: e.o[2]}; bullet(o, {x: e.e[0], y: e.e[1], z: e.e[2]}, e.h, '#FFC27A'); burst(PA, o.x, o.y, o.z, 4, {sp: 2, life: .08, s0: .4, s1: 0, c: '#FFD16A'}); flash(o, '#FFC27A', 2, 6); sfx(WEP[e.w].snd, vol(o.x, o.z) * .8); const r = rend.get(e.id); if (r) r.fl = .06; }
  else if (e.k === 'hit') {
    if (e.v === S.myId) { me.hurtT = .5; sfx('hurt'); me.shake = Math.max(me.shake, .08); }
    if (e.by === S.myId && e.v !== S.myId && !S.snap) {}
    if (e.by === S.myId && e.v !== S.myId && e.d && !e.mine) { const r = rend.get(e.v); if (r && e.k2 !== 'gun') {} }
  }
  else if (e.k === 'kill') {
    if (e.by === S.myId && e.v !== S.myId) { sfx('kill'); me.killT = .4; if (e.st >= 2) streakMsg(e.st); }
    const c = ELS[e.el]?.c || '#ffffff'; burst(PA, e.x, e.y + 1, e.z, 30, {sp: 5, r: .3, ry: .6, life: .7, s0: .35, s1: 0, c: [c, '#ffffff'], g: 4}); burst(PB, e.x, e.y + 1, e.z, 14, {sp: 4, life: 1, s0: .16, s1: .1, c: [c, '#2a3142'], g: 14});
  }
  else if (e.k === 'boom') { if (e.zap) { burst(PA, e.x, e.y, e.z, 40, {sp: 8, life: .4, s0: .3, s1: 0, c: ['#FFE14A', '#ffffff']}); for (let i = 0; i < 8; i++) { const a = rnd(0, 6.28); zap(e, {x: e.x + Math.cos(a) * 3.5, y: e.y + rnd(-1, 2), z: e.z + Math.sin(a) * 3.5}, '#FFE14A', 6, .25); } ringFX({x: e.x, y: e.y - .8, z: e.z}, '#FFE14A', .5, 3.8, .4); flash(e, '#FFE14A', 6, 12); sfx('zap', Math.max(.3, vol(e.x, e.z))); } else { boom(e, e.c, e.big); sfx('boom', Math.max(.25, vol(e.x, e.z))); } }
  else if (e.k === 'ab') { abilityFX(e); sfx('ab', Math.max(.2, vol(e.x, e.z)) * .6); if (e.id === S.myId && e.sk) toast(e.sk + '!', ELS[e.el].c); else if (e.ab === 3 && e.sk && S.snap) { const P = myP(), foe = P && (S.snap.m === 'dm' || e.tm !== P.t); if (foe && Math.hypot(e.px - me.x, e.pz - me.z) < 40) toast(`적 궁극기: ${e.sk}`, '#ff3b5c'); } }
  else if (e.k === 'note') { if (e.by === S.myId) toast(e.t, '#FFD16A'); else if (e.v && e.v.includes(S.myId)) { const by = S.snap && S.snap.ps.find(p => p.id === e.by); toast((by ? by.n + ' — ' : '') + e.t.replace('적 ', '').replace(/\d+명 /, ''), '#ff3b5c'); } }
  else if (e.k === 'cap') { sfx('cap'); banner(e.msg); }
  else if (e.k === 'round') sfx('round');
  else if (e.k === 'imp' && e.id === S.myId) { me.vx += e.vx; me.vy = Math.max(me.vy, e.vy); me.vz += e.vz; me.ground = false; me.dashT = .25; }
}
let bannerT = 0; function banner(m) { $('#streak').textContent = m; bannerT = 2.5; }
function streakMsg(n) { banner(n >= 5 ? `${n}연속 처치 — 막을 수 없음!` : `${n}연속 처치!`); }
function curSpread(P) {
  const W = WEP[me.w], e = P.e; if (e[4] > 0) return 0;
  const walk = keys.has('ShiftLeft'), sp = Math.min(1, Math.hypot(me.vx, me.vz) / 6.6);
  return (me.crouch && me.ground ? .7 : 1) * (me.adsK > .8 ? W.ads : W.hip) + sp * W.mv * (walk ? .4 : 1) + (me.ground ? 0 : W.mv * 1.2) + me.spray + (e[3] > 0 ? .05 : 0);
}
function othersList() { return S.snap.ps.filter(p => p.id !== S.myId).map(p => { const r = rend.get(p.id) || p; return {id: p.id, t: p.t, alive: !!p.al, crouch: !!p.cu, x: r.x, y: r.y, z: r.z}; }); }
function localStep(dt) {
  const snap = S.snap, P = myP(); if (!P) return;
  if (P.tp !== me.tp) { if (S.snap.m !== 'train') me.w = P.ld >= 0 ? P.ld : (P.se ?? PISTOL); me.tp = P.tp; Object.assign(me, {x: P.x, y: P.y, z: P.z, yaw: P.yw, pitch: 0, rec: 0, vx: 0, vy: 0, vz: 0, rl: 0, spray: 0, dashT: 0}); me.ammo = WEP.map(w => w.mag); if (snap.m === 'spk' || snap.ph === 'pre') me.cd = [0, 0]; }
  me.alive = !!P.al;
  const W = WEP[me.w], fovNow = 75 + (W.fov - 75) * me.adsK, sensK = fovNow / 75;
  me.lookDX = mdx; me.lookDY = mdy;
  me.yaw -= mdx * .0022 * S.sens * sensK; me.pitch = clamp(me.pitch - mdy * .0022 * S.sens * sensK, -1.5, 1.5); mdx = mdy = 0;
  const recT = performance.now() - me.lastShot > 160; if (recT) { me.rec = Math.max(0, me.rec - dt * Math.max(.06, me.rec * 6)); me.recY *= Math.max(0, 1 - dt * 6); } me.spray = Math.max(0, me.spray - dt * .2);
  me.cd[0] = Math.max(0, me.cd[0] - dt); me.cd[1] = Math.max(0, me.cd[1] - dt);
  for (const k of ['hurtT', 'hitT', 'headT', 'drawT', 'killT', 'castT']) me[k] = Math.max(0, me[k] - dt); me.kick = Math.max(0, me.kick - dt * 7); me.shake = Math.max(0, me.shake - dt * 1.5);
  const canAct = me.alive && snap.ph === 'live', canMove = me.alive && snap.ph !== 'pre';
  let wx = 0, wz = 0;
  if (canMove) {
    const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    wx = -Math.sin(me.yaw) * f + Math.cos(me.yaw) * s; wz = -Math.cos(me.yaw) * f - Math.sin(me.yaw) * s; const l = Math.hypot(wx, wz); if (l) { wx /= l; wz /= l; }
  }
  const wantC = me.alive && (keys.has('ControlLeft') || keys.has('KeyC')); if (wantC) me.crouch = true; else if (me.crouch && canStand(me)) me.crouch = false;
  me.eyeH += ((me.crouch ? 1.12 : EYE) - me.eyeH) * Math.min(1, dt * 12);
  const spd = 6.6 * W.spd * (keys.has('ShiftLeft') ? .5 : 1) * (me.crouch ? .5 : 1) * (1 - me.adsK * .45) * moveMul(P.e);
  if (me.alive) { const wasAir = !me.ground; physStep(me, wx, wz, canMove && keys.has('Space'), spd, dt); if (wasAir && me.ground) burst(PN, me.x, me.y + .05, me.z, 6, {sp: 1.5, life: .4, s0: .3, s1: .6, c: '#c9c3b6', up: .2, a: .5}); }
  if (me.y < -5) me.y = 5;
  if (me.dashT > 0 && me.alive) for (let i = 0; i < 3; i++) PA.add(me.x + rnd(-.3, .3), me.y + rnd(.2, 1.6), me.z + rnd(-.3, .3), 0, 0, 0, .3, .3, 0, C(ELS[P.el].c), 0, 0, .7);
  me.bob += Math.hypot(me.vx, me.vz) * dt * (me.ground ? 1.6 : 0);
  const picking = pickOpen(snap, P);
  const prim = P.ld, sec = P.se ?? PISTOL, DK = i => i === 9 ? 'Digit0' : 'Digit' + (i + 1);
  if (P.ld !== me.lastLd) { if (P.ld >= 0) { me.ammo[P.ld] = WEP[P.ld].mag; if (snap.ph === 'pre') { me.w = P.ld; me.drawT = .35; } } me.lastLd = P.ld; }
  if (P.se !== me.lastSe) { if (P.se != null) { me.ammo[P.se] = WEP[P.se].mag; if (snap.ph === 'pre' && P.ld < 0) me.w = P.se; } me.lastSe = P.se; }
  if (snap.m === 'spk' && me.lastCr != null && P.cr > me.lastCr) banner('+' + (P.cr - me.lastCr) + ' 크레딧'); me.lastCr = P.cr;
  if (snap.m === 'train') { for (let i = 0; i < 10; i++) if (keys.has(DK(i)) && me.w !== i) { me.w = i; me.rl = 0; me.drawT = .35; keys.delete(DK(i)); } }
  else if (shopOpen(snap, P)) { for (let i = 0; i < 10; i++) if (keys.has(DK(i))) { keys.delete(DK(i)); send({t: 'buy', i}); sfx('tick'); } }
  else if (picking) {
    for (let i = 0; i < 5; i++) if (keys.has('Digit' + (i + 1))) { keys.delete('Digit' + (i + 1)); chooseLoad(PRIM[i], null); }
    for (let i = 0; i < 5; i++) if (keys.has(DK(i + 5))) { keys.delete(DK(i + 5)); chooseLoad(null, null, SECS[i]); }
    if (keys.has('ArrowLeft')) { keys.delete('ArrowLeft'); chooseLoad(null, (pickSel(P).el + ELS.length - 1) % ELS.length); }
    if (keys.has('ArrowRight')) { keys.delete('ArrowRight'); chooseLoad(null, (pickSel(P).el + 1) % ELS.length); }
  } else {
    if (me.w !== prim && me.w !== sec) { me.w = prim >= 0 ? prim : sec; me.rl = 0; me.drawT = .35; }
    if (keys.has('Digit1') && prim >= 0 && me.w !== prim) { me.w = prim; me.rl = 0; me.drawT = .35; }
    if (keys.has('Digit2') && me.w !== sec) { me.w = sec; me.rl = 0; me.drawT = .3; }
    keys.delete('Digit1'); keys.delete('Digit2');
  }
  if (snap.ph === 'pre' && snap.m !== 'train' && me.w !== prim && me.w !== sec) me.w = prim >= 0 ? prim : sec;
  if (mouseR && canAct && !me.aimK) me.adsK = Math.min(1, me.adsK + dt * 8); else me.adsK = Math.max(0, me.adsK - dt * 8);
  me.fireT -= dt;
  if (me.rl > 0) { me.rl -= dt; if (me.rl <= 0) me.ammo[me.w] = WEP[me.w].mag; }
  if (canAct) {
    if (keys.has('KeyR') && me.ammo[me.w] < W.mag && me.rl <= 0) { me.rl = W.rl; sfx('reload'); }
    if (mouseL && me.aimK) { mouseL = false; }
    if (mouseL && me.fireT <= 0 && me.rl <= 0 && me.drawT <= 0) { if (me.ammo[me.w] <= 0 && P.e[4] <= 0) { me.rl = W.rl; sfx('reload'); } else { fire(P); if (!W.auto) mouseL = false; } }
    const el = ELS[P.el], cdMul = snap.m === 'train' ? .25 : 1;
    const cast = k => {
      const ok = k < 3 ? me.cd[k - 1] <= 0 : P.u >= 100; if (!ok) { sfx('tick', .4); toast(k < 3 ? `${el.s[k - 1][0]} 재사용 대기 중` : '궁극기 충전 중 ' + P.u + '%', '#9aa6bd'); return; }
      if (k < 3) me.cd[k - 1] = el.s[k - 1][2] * cdMul;
      const hy = me.yaw;
      if (el.k === 'volt' && k === 1) { me.vx = -Math.sin(hy) * 26; me.vz = -Math.cos(hy) * 26; me.dashT = .22; }
      if (el.k === 'wind' && k === 1) { me.vy = 13; me.vx += -Math.sin(hy) * 4; me.vz += -Math.cos(hy) * 4; me.ground = false; me.dashT = .3; }
      send({t: 'ab', k, x: r2(me.x), y: r2(me.y + me.eyeH), z: r2(me.z), yw: r2(me.yaw), pt: r2(me.pitch + me.rec)});
      me.castT = .35; me.castK = k;
    };
    for (const [code, k] of [['KeyE', 1], ['KeyQ', 2], ['KeyX', 3]]) {
      const held = keys.has(code), tgt = (TARGETED[el.k] || []).includes(k);
      if (held && !me.prevKey[code]) { if (tgt) me.aimK = k; else cast(k); }
      if (!held && me.prevKey[code] && me.aimK === k) { me.aimK = 0; if (!me.aimCancel) cast(k); me.aimCancel = false; }
      me.prevKey[code] = held;
    }
    if (me.aimK && mouseR) { me.aimK = 0; me.aimCancel = true; mouseR = false; toast('취소', '#9aa6bd'); }
  } else { me.aimK = 0; }
  const act = keys.has('KeyG') ? 1 : 0;
  me.sendT -= dt;
  if (S.isHost) { const sp = S.sim && S.sim.players.find(p => p.id === S.myId); if (sp && sp.alive) Object.assign(sp, {x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, w: me.w, act, crouch: me.crouch}); }
  else if (me.sendT <= 0) { me.sendT = 1 / 30; send({t: 'st', x: r2(me.x), y: r2(me.y), z: r2(me.z), yw: r2(me.yaw), pt: r2(me.pitch), w: me.w, act, cu: me.crouch ? 1 : 0}); }
  for (const p of snap.ps) { if (p.id === S.myId) continue;
    let r = rend.get(p.id); if (!r || r.tp !== p.tp) { r = {x: p.x, y: p.y, z: p.z, yw: p.yw, pt: p.pt, tp: p.tp, fl: 0, spd: 0}; rend.set(p.id, r); }
    const k = Math.min(1, dt * 14), ox = r.x, oz = r.z; r.x += (p.x - r.x) * k; r.y += (p.y - r.y) * k; r.z += (p.z - r.z) * k; r.yw += angDiff(r.yw, p.yw) * k; r.pt = p.pt; r.fl = Math.max(0, r.fl - dt); r.spd = Math.hypot(r.x - ox, r.z - oz) / dt; }
}
function fire(P) {
  const W = WEP[me.w], od = P.e[4] > 0;
  if (!od) me.ammo[me.w]--; me.fireT = W.rate * (od ? .85 : 1);
  const spread = curSpread(P), eye = {x: me.x, y: me.y + me.eyeH, z: me.z}, list = othersList(), mode = S.snap.m, mine = {id: S.myId, t: P.t};
  const dmg = new Map(); let head = false, end = null;
  GUNS[me.w].updateMatrixWorld(true); const mz = GUNS[me.w].userData.muzzle.getWorldPosition(new THREE.Vector3()).applyEuler(camera.rotation).add(camera.position);
  for (let i = 0; i < W.pel; i++) {
    const d = dirFrom(me.yaw + me.recY + rnd(-1, 1) * spread, me.pitch + me.rec + rnd(-1, 1) * spread), tm = mapRay(eye.x, eye.y, eye.z, d.x, d.y, d.z, 250);
    const h = rayPlayers(eye, d, tm, list, q => foeOf(mode, mine, q)), t = h ? h.t : tm, pt = {x: eye.x + d.x * t, y: eye.y + d.y * t, z: eye.z + d.z * t};
    const kind = h ? 1 : tm < 250 ? 2 : 0;
    if (!end) end = {...pt, h: kind};
    if (i < 5) bullet(mz, pt, kind, od ? '#FFF27A' : '#FFE9A8', true); else impact(pt, d, kind);
    if (h) { let dm = W.dmg * (h.head ? W.hm : 1); if (W.fall && h.t > W.fall[0]) dm *= W.fall[1]; const cur = dmg.get(h.p.id) || {d: 0, p: pt}; cur.d += dm; dmg.set(h.p.id, cur); head = head || h.head; }
  }
  send({t: 'fire', w: me.w, o: [r1(mz.x), r1(mz.y), r1(mz.z)], e: [r2(end.x), r2(end.y), r2(end.z)], h: end.h});
  for (const [v, x] of dmg) { send({t: 'hit', v, d: Math.round(x.d), h: head ? 1 : 0}); dmgNum({x: x.p.x, y: x.p.y + .3, z: x.p.z}, Math.round(x.d), head); me.dlog.push([performance.now(), x.d]); }
  if (dmg.size) { me.hitT = .18; if (head) { me.headT = .3; sfx('head'); } else sfx('hit'); }
  const now = performance.now(); me.shotN = now - me.lastShot < 350 ? me.shotN + 1 : 0; me.lastShot = now;
  if (!od) { const n = me.shotN, adsM = me.adsK > .5 ? .65 : 1, cM = me.crouch ? .8 : 1; me.spray = Math.min(.05, me.spray + W.kick * .35); me.rec += W.kick * (n < 7 ? 1 : .35) * adsM * cM; me.recY += ((W.rh || .004) * Math.sin(n * .8 + .5) * (n > 4 ? 1 : .3) + rnd(-1, 1) * (W.rh || .004) * .3) * adsM; }
  me.kick = 1; me.shake = Math.max(me.shake, W.kick * 1.5); sfx(W.snd, .9);
  const g = GUNS[me.w]; g.userData.flash.visible = true; g.userData.flash.rotation.z = rnd(0, 6); g.userData.flash.scale.setScalar(rnd(.8, 1.4)); setTimeout(() => g.userData.flash.visible = false, 45);
  flash({x: mz.x, y: mz.y - .8, z: mz.z}, '#FFC27A', 3, 8);
}
function send(m) { if (S.isHost) hostHandle(S.myId, m); else if (S.conn && S.conn.open) S.conn.send(m); }
function hostHandle(id, m) {
  if (m.t === 'pref') { const l = S.lobby.find(p => p.id === id); if (l && !S.inMatch) { if (m.el != null) l.el = clamp(m.el | 0, 0, ELS.length - 1); if (m.swap) { const nt = 1 - l.team; if (S.lobby.filter(p => p.team === nt).length < 5) l.team = nt; } broadcastLobby(); } return; }
  const sim = S.sim; if (!sim) return;
  const p = sim.players.find(q => q.id === id); if (!p) return;
  if (m.t === 'st') { if (p.alive && Math.hypot(m.x - p.x, m.z - p.z) < 8) { p.x = +m.x; p.y = +m.y; p.z = +m.z; } p.yaw = +m.yw; p.pitch = +m.pt; const w = m.w | 0; p.w = sim.mode === 'train' ? clamp(w, 0, 5) : (w === p.load || w === p.sec ? w : (p.load >= 0 ? p.load : p.sec)); p.act = m.act ? 1 : 0; p.crouch = !!m.cu; }
  else if (m.t === 'buy') { if (sim.mode === 'spk' && sim.phase === 'pre' && p.alive) buy(sim, p, m.i | 0); }
  else if (m.t === 'load') {
    if (sim.mode === 'spk') return;
    const w = PRIM.includes(m.w | 0) ? m.w | 0 : p.load, el = clamp(m.el | 0, 0, ELS.length - 1), sc = SECS.includes(m.s | 0) ? m.s | 0 : p.sec;
    if (sim.phase === 'pre' && p.alive) { p.load = w; p.w = w; p.sec = sc; if (el !== p.el) { p.el = el; p.ult = 0; } p.next = null; }
    else if (!p.alive) p.next = {w, el, s: sc};
  }
  else if (m.t === 'fire') { if (!p.alive || sim.phase !== 'live') return; p.fl = .06; emit(sim, {k: 'fire', id, w: clamp(m.w | 0, 0, 5), o: m.o, e: m.e, h: m.h | 0}); }
  else if (m.t === 'hit') { if (sim.phase === 'live') applyHit(sim, id, m.v, +m.d || 0, !!m.h); }
  else if (m.t === 'ab') ability(sim, id, m.k | 0, +m.x, +m.y, +m.z, +m.yw, +m.pt);
}

// ================= 장비 선택 (부활 대기) =================
let pickLocal = null;
function pickOpen(snap, P) { if (!snap || !P || snap.m === 'train' || snap.m === 'spk') return false; if (snap.ph === 'pre') return true; return snap.ph === 'live' && !P.al && snap.m !== 'spk'; }
function pickSel(P) { if (pickLocal && pickLocal.tp === P.tp && pickLocal.al === P.al) return pickLocal; return {w: P.nx >= 0 ? P.nx : P.ld, el: P.ne >= 0 ? P.ne : P.el, s: P.ns >= 0 ? P.ns : P.se, tp: P.tp, al: P.al}; }
function chooseLoad(w, el, sc) { const P = myP(); if (!P) return; const cur = pickSel(P); pickLocal = {w: w ?? cur.w, el: el ?? cur.el, s: sc ?? cur.s, tp: P.tp, al: P.al}; send({t: 'load', w: pickLocal.w, el: pickLocal.el, s: pickLocal.s}); if (S.snap.ph === 'pre') { me.w = pickLocal.w; me.ammo = WEP.map(x => x.mag); } sfx('tick', .8); }
function renderPick(snap, P) {
  const box = $('#pick'), open = pickOpen(snap, P); box.style.display = open ? 'block' : 'none'; if (!open) { hud.cache.pick = ''; return; }
  const sel = pickSel(P), wait = snap.ph === 'pre' ? Math.ceil(snap.pt) : Math.ceil(P.rT);
  const key = wait + ':' + sel.w + ':' + sel.el + ':' + sel.s + ':' + P.el;
  if (hud.cache.pick === key) return; hud.cache.pick = key;
  const card = (i, kb, on, data) => `<button type="button" class="gc${on ? ' on' : ''}" ${data}><kbd>${kb}</kbd><img src="${thumb(i)}" alt=""><b>${esc(WEP[i].n)}</b><small>${wstat(i)}</small></button>`;
  box.innerHTML = `<div class="ph"><span>${snap.ph === 'pre' ? '라운드 준비' : '부활 대기'}</span><big>${wait}</big></div>
  <div class="pg"><div><h4>주무기</h4><div class="gg">${PRIM.map((i, n) => card(i, n + 1, sel.w === i, `data-w="${i}"`)).join('')}</div></div>
  <div><h4>보조무기</h4><div class="gg sm">${SECS.map((i, n) => card(i, (n + 6) % 10, sel.s === i, `data-s="${i}"`)).join('')}</div>
  <h4>요원 ${sel.el !== P.el ? '<em>바꾸면 궁극기 0%</em>' : ''}</h4><div class="pr">${ELS.map((e, i) => `<button type="button" class="po${sel.el === i ? ' on' : ''}" data-el="${i}" style="--c:${e.c}"><img src="${portrait(i)}" alt=""><span>${e.n}</span></button>`).join('')}</div></div></div>
  <div class="pf">부활하면 이 장비로 고정 · 숫자키 1~5 주무기 · 6~0 보조무기 · ← → 요원 · Esc 누르면 마우스로 클릭</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('#pick button'); if (!b) return; if (b.dataset.w) chooseLoad(+b.dataset.w, null); if (b.dataset.el) chooseLoad(null, +b.dataset.el); if (b.dataset.s) chooseLoad(null, null, +b.dataset.s); });

// ================= 상점 (공수 모드) =================
function shopOpen(snap, P) { return snap && P && snap.m === 'spk' && snap.ph === 'pre' && !!P.al; }
function renderShop(snap, P) {
  const box = $('#shop'), open = shopOpen(snap, P); box.style.display = open ? 'block' : 'none'; if (!open) { hud.cache.shop = ''; return; }
  const key = Math.ceil(snap.pt) + ':' + P.cr + ':' + P.ld + ':' + P.se + ':' + P.ar; if (hud.cache.shop === key) return; hud.cache.shop = key;
  const cat = [['권총', it => it.sec], ['기관단총 · 산탄총', it => [1, 3].includes(it.w)], ['소총', it => [7, 0, 8].includes(it.w)], ['저격 · 기관총', it => [9, 2, 5].includes(it.w)], ['방어구', it => it.armor]];
  const item = (it, i) => { const owned = it.armor ? P.ar >= it.armor : it.sec ? P.se === it.w : P.ld === it.w, poor = P.cr < it.c && !owned;
    return `<button type="button" class="gc${owned ? ' on' : ''}${poor ? ' poor' : ''}" data-i="${i}">${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}${it.armor ? `<div class="arm">${it.armor === 50 ? '◆◆' : '◆'}</div>` : `<img src="${thumb(it.w)}" alt="">`}<b>${esc(it.armor ? it.n : WEP[it.w].n)}</b><small>${it.armor ? esc(it.d) : wstat(it.w)}</small><i class="pz">${owned ? '보유' : '¤ ' + it.c}</i></button>`; };
  box.innerHTML = `<div class="ph"><span>구매 단계</span><big>${Math.ceil(snap.pt)}</big><span class="cr">¤ ${P.cr}</span></div>
  <div class="sc5">${cat.map(([n, f]) => `<div><h4>${n}</h4>${SHOP.map((it, i) => f(it) ? item(it, i) : '').join('')}</div>`).join('')}</div>
  <div class="pf">살아남으면 장비가 다음 라운드로 · 승리 +3000 / 패배 +1900~2900 / 킬 +200 / 설치 +300 · 숫자키 또는 Esc 누르고 클릭</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('#shop button'); if (b) { send({t: 'buy', i: +b.dataset.i}); sfx('tick'); } });

// ================= 스킬 미리보기 / 아이콘 / 알림 =================
const PV = {g: null, kind: ''};
function pvMat(c, op = .45) { return new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide}); }
function updatePreview(P) {
  const el = ELS[P.el], show = me.aimK && me.alive;
  if (!show) { if (PV.g) PV.g.visible = false; return; }
  const T = abTarget(el.k, me.aimK, {x: me.x, y: me.y + me.eyeH, z: me.z}, me.yaw, me.pitch + me.rec, me.y); if (!T) return;
  const kind = T.ty + el.c;
  if (PV.kind !== kind) {
    if (PV.g) { scene.remove(PV.g); PV.g.traverse(o => o.geometry && o.geometry.dispose()); }
    const g = new THREE.Group(), c = el.c;
    const ring = (r, y = .06) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - .12, r, 56), pvMat(c, .9)); m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m); const f = new THREE.Mesh(new THREE.CircleGeometry(r, 56), pvMat(c, .14)); f.rotation.x = -Math.PI / 2; f.position.y = y - .01; g.add(f); };
    if (T.ty === 'fw') { const m = new THREE.Mesh(new THREE.BoxGeometry(8, 2.6, .3), pvMat(c, .14)); m.position.y = 1.3; g.add(m); const b = new THREE.Mesh(new THREE.BoxGeometry(8, .06, .6), pvMat(c, .85)); b.position.y = .04; g.add(b); }
    else if (T.ty === 'sm') { g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), new THREE.MeshBasicMaterial({color: c, wireframe: true, transparent: true, opacity: .6}))); g.add(new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), pvMat(c, .12))); }
    else if (T.ty === 'wl') { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), pvMat('#7fc8ff', .35)); m.position.y = .5; g.add(m); g.userData.box = m; }
    else if (T.ty === 'wv') { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 24), pvMat(c, .25)); m.rotation.x = -Math.PI / 2; m.position.set(0, .06, -12); g.add(m); for (const s of [-2.1, 2.1]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(.12, 24), pvMat(c, .9)); e.rotation.x = -Math.PI / 2; e.position.set(s, .07, -12); g.add(e); } }
    else if (T.ty === 'gu') { const m = new THREE.Mesh(new THREE.CircleGeometry(9, 32, Math.PI / 2 - .8, 1.6), pvMat(c, .25)); m.rotation.x = -Math.PI / 2; m.position.y = .06; g.add(m); }
    else if (T.ty === 'bo') { ring(3.8); const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({color: c, dashSize: .3, gapSize: .2})); g.userData.arc = l; scene.add(l); g.userData.arcLine = l; }
    else { ring(T.r); if (T.ty === 'bl') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 20, 6), pvMat(c, .5)); b.position.y = 10; g.add(b); } }
    scene.add(g); if (PV.g && PV.g.userData.arcLine) scene.remove(PV.g.userData.arcLine); PV.g = g; PV.kind = kind;
  }
  const g = PV.g; g.visible = true;
  if (T.ty === 'fw') { g.position.set((T.x + T.x2) / 2, T.y, (T.z + T.z2) / 2); g.rotation.y = -Math.atan2(T.z2 - T.z, T.x2 - T.x); }
  else if (T.ty === 'wl') { g.position.set(T.x, T.y, T.z); g.rotation.y = 0; g.userData.box.scale.set(T.w, T.h, T.d); g.userData.box.position.y = T.h / 2; }
  else if (T.ty === 'wv' || T.ty === 'gu') { g.position.set(T.x, T.y, T.z); g.rotation.y = me.yaw; }
  else if (T.ty === 'bo') { g.position.set(T.x, groundAt(T.x, T.z, T.y + .5), T.z); const l = g.userData.arcLine; l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(T.pts.map(p => new THREE.Vector3(p.x, p.y, p.z))); l.computeLineDistances(); l.visible = true; }
  else g.position.set(T.x, T.y, T.z);
}
const ICON = {
  fire1: 'M3 21h18M6 21c0-5 3-6 2-10 3 2 3 5 3 5s1-4 4-7c0 4 3 6 3 12', fire2: 'M4 12h6l-2-5 10 6h-6l2 5z', fire3: 'M14 10a4 4 0 1 0 .01 0M4 4l7 7M8 3l5 5M3 8l5 5',
  water1: 'M6 17a4 4 0 0 1 0-8 5 5 0 0 1 10-1 4 4 0 0 1 2 9z', water2: 'M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11zM12 11v6M9 14h6', water3: 'M2 15c3-3 5-3 8 0s5 3 8 0 3-3 4-2M2 20c3-3 5-3 8 0s5 3 8 0',
  grass1: 'M4 18h16M6 18l2-6 2 6 2-6 2 6 2-6 2 6', grass2: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 .01 0', grass3: 'M12 3v8M12 11c-3 2-6 2-8 6M12 11c3 2 6 2 8 6M12 11v10M8 21c1-3 2-5 4-6M16 21c-1-3-2-5-4-6',
  volt1: 'M3 12h10M9 8l4 4-4 4M15 5l4 7-4 7', volt2: 'M13 2 5 14h6l-2 8 9-12h-6z', volt3: 'M7 4h10v17H7zM10 2h4M13 8l-3 5h4l-3 5',
  steel1: 'M3 6h18v12H3zM3 12h18M9 6v6M15 12v6', steel2: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', steel3: 'M4 21V9l4-3v3l4-4 4 4V6l4 3v12zM10 21v-5h4v5',
  wind1: 'M12 21V5M7 10l5-5 5 5M5 18c2-2 4-2 7 0s5 2 7 0', wind2: 'M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8', wind3: 'M4 5h16M6 9h12M8 13h8M10 17h4M11 21h2',
};
const icon = (el, k, c) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[el + k]}"/></svg>`;
function renderAbilBar(P) {
  const el = ELS[P.el], cdMul = S.snap.m === 'train' ? .25 : 1;
  const items = [[1, 'E', el.s[0][0], me.cd[0] / (el.s[0][2] * cdMul)], [2, 'Q', el.s[1][0], me.cd[1] / (el.s[1][2] * cdMul)], [3, 'X', el.u[0], 1 - P.u / 100]];
  const key = items.map(i => i[0] + ':' + Math.ceil(i[3] * 40)).join() + P.el + me.aimK;
  if (hud.cache.abil === key) return; hud.cache.abil = key;
  $('#abil').innerHTML = items.map(([k, kk, n, cd]) => { const ready = cd <= 0, c = ready ? el.c : '#6b7385';
    return `<div class="at${ready ? ' rdy' : ''}${me.aimK === k ? ' aim' : ''}${k === 3 ? ' ult' : ''}" style="--c:${el.c};--p:${Math.max(0, cd) * 100}%"><div class="ai">${icon(el.k, k, c)}</div><b>${kk}</b><span>${esc(n)}</span>${k === 3 ? `<em>${ready ? 'READY' : P.u + '%'}</em>` : (!ready ? `<em>${Math.ceil(cd * el.s[k - 1][2] * cdMul)}</em>` : '')}</div>`; }).join('');
}
const ST = [[0, '속박', '#56C978'], [1, '둔화', '#39B9E8'], [3, '기절', '#FFE14A'], [6, '위치 노출', '#ff3b5c'], [2, '가속', '#FF663D'], [4, '오버드라이브', '#FFE14A'], [5, '철갑 요새', '#FFD16A']];
function renderStatus(P) {
  const list = ST.filter(([i]) => P.e[i] > 0).map(([i, n, c]) => `<span style="--c:${c}">${n} ${P.e[i].toFixed(1)}s</span>`);
  if (P.ar > 0) list.push(`<span style="--c:#7fc8ff">보호막 ${P.ar}</span>`);
  const danger = S.snap.en.find(e => (e.ty === 'bl' || e.ty === 'ty') && (S.snap.m === 'dm' ? e.by !== S.myId : e.tm !== P.t) && Math.hypot(e.x - me.x, e.z - me.z) < (e.ty === 'bl' ? 4.8 : 4.4));
  if (danger) list.unshift(`<span class="dg">${danger.ty === 'bl' ? '인페르노 범위! 피하세요' : '태풍 범위! 빠져나가세요'}</span>`);
  setH('#status', list.join(''));
}
const TOASTS = [];
function toast(t, c = '#ffffff') { TOASTS.push({t, c, life: 2.2}); if (TOASTS.length > 4) TOASTS.shift(); hud.cache.toast = ''; }
function renderToasts(dt) { for (const x of TOASTS) x.life -= dt; while (TOASTS.length && TOASTS[0].life <= 0) TOASTS.shift(); const key = TOASTS.map(x => x.t + (x.life > .4 ? 1 : 0)).join('|'); if (hud.cache.toast === key) return; hud.cache.toast = key; $('#toast').innerHTML = TOASTS.map(x => `<div style="color:${x.c};opacity:${x.life > .4 ? 1 : .3}">${esc(x.t)}</div>`).join(''); }

// ================= RENDER =================
function syncWorld(dt) {
  const snap = S.snap, P = myP(); if (!P) return;
  const mode = snap.m, t = performance.now() / 1000, seen = new Set();
  for (const q of snap.ps) {
    if (q.id === S.myId) { if (q.al) statusFX(me.x, me.y, me.z, q.e, q.ar, dt * .3); continue; }
    seen.add(q.id);
    const key = q.el + ':' + q.t + ':' + P.t;
    let a = REG.av.get(q.id); if (!a || a.userData.key !== key) { if (a) scene.remove(a); a = makeAvatar(q, mode, P.t); a.userData.key = key; REG.av.set(q.id, a); scene.add(a); }
    const r = rend.get(q.id) || q; a.visible = !!q.al; if (!q.al) continue;
    a.position.set(r.x, r.y, r.z); a.rotation.y = r.yw; const u = a.userData;
    setAvatarGun(a, q.w); animateAgent(a, {spd: r.spd, pitch: r.pt, crouch: q.cu}, dt);
    u.ring.visible = q.e[0] > 0 || q.e[3] > 0; u.ring.material.color.set(q.e[3] > 0 ? '#FFE14A' : '#56C978'); u.ring.rotation.z = t * 3;
    u.bub.visible = q.e[5] > 0 || q.ar > 0; u.bub.material.color.set(q.e[5] > 0 ? '#FFD16A' : '#7fc8ff'); u.bub.material.opacity = .15 + .08 * Math.sin(t * 6); u.bub.rotation.y = t;
    statusFX(r.x, r.y, r.z, q.e, q.ar, dt);
    if (r.fl > 0) burst(PA, r.x - Math.sin(r.yw) * .95 + Math.cos(r.yw) * .1, r.y + (q.cu ? 1.0 : 1.38), r.z - Math.cos(r.yw) * .95 - Math.sin(r.yw) * .1, 2, {sp: 1, life: .06, s0: .35, s1: 0, c: '#FFD16A'});
  }
  for (const [id, a] of REG.av) if (!seen.has(id)) { scene.remove(a); REG.av.delete(id); }
  const ids = new Set();
  for (const e of snap.en) {
    ids.add(e.i); let m = REG.ent.get(e.i);
    if (!m) { m = makeEnt(e); m.userData.born = t; const foe = mode === 'dm' ? e.by !== S.myId : e.tm !== P.t, rr = {sm: 3, ty: 4.2, bl: 4.5, tr: .9}[e.ty]; if (rr && e.ty !== 'bl') { const rg = new THREE.Mesh(new THREE.RingGeometry(rr - .1, rr, 40), new THREE.MeshBasicMaterial({color: foe ? '#ff3b5c' : '#55D9FF', transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false})); rg.rotation.x = -Math.PI / 2; rg.position.set(e.x, groundAt(e.x, e.z, e.y + .5) + .05, e.z); m.add(rg); } if (e.ty === 'fw') { const st = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(e.x2 - e.x, e.z2 - e.z), .02, 1.3), new THREE.MeshBasicMaterial({color: foe ? '#ff3b5c' : '#55D9FF', transparent: true, opacity: .4, depthWrite: false})); st.rotation.y = -Math.atan2(e.z2 - e.z, e.x2 - e.x); st.position.set((e.x + e.x2) / 2, e.y + .04, (e.z + e.z2) / 2); m.add(st); } REG.ent.set(e.i, m); scene.add(m); }
    const mine = mode === 'dm' ? e.by === S.myId : e.tm === P.t, age = t - m.userData.born;
    if (e.ty === 'wv' || e.ty === 'bo') m.position.set(e.x, e.y, e.z);
    if (e.ty === 'ty') m.rotation.y = t * 5;
    if (e.ty === 'bl') { const s = 1 + Math.sin(t * 20) * .05; m.children[0].scale.set(s, 1, s); }
    if (e.ty === 'wl') { const k = Math.min(1, age / .25); m.scale.y = k; }
    if (e.ty === 'fw') m.children[0].material.opacity = .18 + .07 * Math.sin(t * 9);
    if (e.ty === 'tr') m.visible = mine || Math.hypot(e.x - me.x, e.z - me.z) < 3;
    if (e.ty !== 'tr' || mine) entFX(e, dt, mine);
  }
  for (const [id, m] of REG.ent) if (!ids.has(id)) { scene.remove(m); REG.ent.delete(id); }
  const o = snap.o;
  if (OBJ.ring && mode === 'ctl') { OBJ.ring.material.color.set(o.own >= 0 ? TEAMS[o.own].c : o.cont ? '#FF9A42' : '#ffffff'); if (Math.random() < dt * 20) { const a = rnd(0, 6.28); PA.add(M.point.x + Math.cos(a) * 4.4, OBJ.ring.position.y, M.point.z + Math.sin(a) * 4.4, 0, rnd(1, 2.5), 0, 1, .25, 0, C(o.own >= 0 ? TEAMS[o.own].c : '#ffffff'), 0, 0, .7); } }
  if (OBJ.ring && mode === 'hyb') OBJ.ring.visible = o.stage === 0;
  if (OBJ.cart) { const pp = o.stage === 1 ? payPos(o) : payPos({prog: 0}); OBJ.cart.position.set(pp.x, 0, pp.z); OBJ.cart.rotation.y = pp.dir; OBJ.cartRing.position.set(pp.x, .04, pp.z); OBJ.cartRing.visible = o.stage === 1; OBJ.core.rotation.y = t; if (o.stage === 1 && Math.random() < dt * 15) PA.add(pp.x + rnd(-.3, .3), 2.9, pp.z + rnd(-.3, .3), 0, 1.5, 0, .8, .3, 0, C('#35D6CE'), 0, 0); }
  if (OBJ.spike) { const c = o.carrier && snap.ps.find(p => p.id === o.carrier); OBJ.spike.visible = !c; OBJ.spike.position.set(o.sx, (o.sy || 0) + .25, o.sz); const on = o.planted && Math.sin(t * (o.st < 10 ? 20 : 8)) > 0; OBJ.spike.material.emissive.set(on ? '#ff0022' : '#330008'); if (on && Math.random() < .3) { flash({x: o.sx, y: o.sy, z: o.sz}, '#ff2244', 3, 6); sfx('tick', .4); } }
}
function makeEnt(e) {
  const g = new THREE.Group();
  if (e.ty === 'fw') { const len = Math.hypot(e.x2 - e.x, e.z2 - e.z); const s = new THREE.Mesh(new THREE.BoxGeometry(len, 2.6, .5), addMat('#FF7A3D', .22)); s.position.set((e.x + e.x2) / 2, e.y + 1.3, (e.z + e.z2) / 2); s.rotation.y = -Math.atan2(e.z2 - e.z, e.x2 - e.x); g.add(s); const b = new THREE.Mesh(new THREE.BoxGeometry(len, .1, .7), addMat('#FF9A42', .95)); b.position.set(s.position.x, e.y + .05, s.position.z); b.rotation.y = s.rotation.y; g.add(b); }
  if (e.ty === 'sm') { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(e.r, 2), new THREE.MeshLambertMaterial({color: '#b9d5e8', transparent: true, opacity: .93, side: THREE.DoubleSide, depthWrite: false})); s.position.set(e.x, e.y, e.z); g.add(s); }
  if (e.ty === 'tr') { const s = new THREE.Mesh(new THREE.TorusGeometry(.45, .07, 6, 16), new THREE.MeshBasicMaterial({color: '#56C978'})); s.rotation.x = Math.PI / 2; s.position.set(e.x, e.y + .05, e.z); g.add(s); }
  if (e.ty === 'wv') { const s = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 4.2, 16, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({color: '#39B9E8', transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false})); s.rotation.set(0, Math.atan2(e.dx, e.dz) + Math.PI, Math.PI / 2); s.position.y = 1.1; g.add(s); }
  if (e.ty === 'bl') { const s = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, .4, 40, 1, true), addMat('#FF4D2E', .7)); s.position.set(e.x, e.y + .1, e.z); g.add(s); const c = new THREE.Mesh(new THREE.CylinderGeometry(.12, .4, 40, 8), addMat('#FF4D2E', .55)); c.position.set(e.x, e.y + 20, e.z); g.add(c); }
  if (e.ty === 'ty') { const s = new THREE.Mesh(new THREE.CylinderGeometry(4.2, .8, 6, 20, 4, true), new THREE.MeshBasicMaterial({color: '#E6FFF8', transparent: true, opacity: .15, side: THREE.DoubleSide, depthWrite: false, wireframe: true})); s.geometry.translate(0, 3, 0); g.position.set(e.x, e.y, e.z); g.add(s); }
  if (e.ty === 'bo') g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.25, 1), addMat('#FFE14A', 1, true)));
  if (e.ty === 'wl') { const s = new THREE.Mesh(new THREE.BoxGeometry(e.w, e.h, e.d), new THREE.MeshLambertMaterial({color: '#A8BAC9', emissive: '#223'})); s.position.set(e.x, e.h / 2, e.z); s.geometry.translate(0, 0, 0); g.add(s); const edge = new THREE.Mesh(new THREE.BoxGeometry(e.w + .05, .12, e.d + .05), addMat('#7fc8ff', .9)); edge.position.set(e.x, e.h - .06, e.z); g.add(edge); }
  return g;
}
const hud = {cross: [...document.querySelectorAll('#cross i')], cache: {}};
function setT(id, v) { if (hud.cache[id] !== v) { hud.cache[id] = v; $(id).textContent = v; } }
function setH(id, v) { if (hud.cache[id] !== v) { hud.cache[id] = v; $(id).innerHTML = v; } }
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function markers(snap, P) {
  const list = [], o = snap.o, mode = snap.m;
  if (mode === 'ctl' || (mode === 'hyb' && o.stage === 0)) list.push({x: M.point.x, y: (M.point.y || 0) + 3, z: M.point.z, l: mode === 'ctl' ? '거점' : '거점', c: mode === 'ctl' && o.own >= 0 ? TEAMS[o.own].c : '#fff', g: '◎'});
  if (mode === 'hyb' && o.stage === 1) { const pp = payPos(o); list.push({x: pp.x, y: 3.5, z: pp.z, l: '화물', c: '#35D6CE', g: '▲'}); }
  if (mode === 'spk') { list.push({x: M.siteA.x, y: 3, z: M.siteA.z, l: 'A', c: '#FF9A42', g: 'A'}, {x: M.siteB.x, y: 3, z: M.siteB.z, l: 'B', c: '#FF9A42', g: 'B'}); if (o.planted || (!o.carrier && P.t === 0)) list.push({x: o.sx, y: (o.sy || 0) + 1.5, z: o.sz, l: o.planted ? '스파이크' : '스파이크 줍기', c: '#FF4D6A', g: '!'}); }
  for (const q of snap.ps) if (q.al && q.e[6] > 0 && foeOf(mode, {id: S.myId, t: P.t}, q)) { const r = rend.get(q.id) || q; list.push({x: r.x, y: r.y + 2.3, z: r.z, l: '', c: '#ff3b5c', g: '', rv: 1}); }
  const html = list.map(m => { const s = project(m.x, m.y, m.z); if (!s) return ''; const d = Math.round(Math.hypot(m.x - me.x, m.z - me.z)); return `<div class="mk${m.rv ? ' rv' : ''}" style="left:${s.x | 0}px;top:${s.y | 0}px;color:${m.c}"><i>${esc(m.g)}</i>${m.rv ? '' : esc(m.l) + ' ' + d + 'm'}</div>`; }).join('');
  $('#marks').innerHTML = html;
}
function render(dt) {
  const snap = S.snap, P = myP(); if (!P) return;
  syncWorld(dt); stepFX(dt);
  const W = WEP[me.w], sh = me.shake * me.shake;
  camera.position.set(me.x, me.y + me.eyeH, me.z); camera.rotation.set(me.pitch + me.rec + rnd(-1, 1) * sh * .08, me.yaw + me.recY + rnd(-1, 1) * sh * .08, 0);
  camera.fov = 75 + (W.fov - 75) * me.adsK; camera.updateProjectionMatrix();
  const scoped = W.scope && me.adsK > .9;
  GUNS.forEach((g, i) => g.visible = i === me.w && me.alive && !scoped);
  const g = GUNS[me.w], ud = g.userData, sp = ud.sight.position, pis = PISTOLS.has(me.w);
  if (ud.armEl !== P.el) { ud.armEl = P.el; ud.sleeve.color.set(ELS[P.el].c).multiplyScalar(.55); }
  const FS = .72; g.scale.setScalar(FS);
  const bobA = 1 - me.adsK * .9, bx = Math.sin(me.bob) * .012 * bobA, by = Math.abs(Math.cos(me.bob)) * .01 * bobA, rlT = me.rl > 0 ? clamp(1 - me.rl / W.rl, 0, 1) : 0, rlK = me.rl > 0 ? Math.sin(rlT * Math.PI) : 0;
  me.swX += (clamp(-me.lookDX * .0006, -.05, .05) - me.swX) * Math.min(1, dt * 10); me.swY += (clamp(me.lookDY * .0006, -.05, .05) - me.swY) * Math.min(1, dt * 10);
  const hip = pis ? [.13, -.13, -.34] : [.13, -.14, -.36], ad = [-sp.x * FS, -sp.y * FS, -(ud.sightType === 'scope' ? .14 : ud.sightType === 'dot' ? .3 : .3) - sp.z * FS], k = me.adsK * me.adsK * (3 - 2 * me.adsK);
  g.position.set(hip[0] + (ad[0] - hip[0]) * k + bx + me.swX * (1 - k * .8), hip[1] + (ad[1] - hip[1]) * k - by - rlK * .12 - me.drawT * .5 + me.swY * (1 - k * .8) - (me.crouch ? .01 : 0), hip[2] + (ad[2] - hip[2]) * k + me.kick * (pis ? .05 : .035));
  g.rotation.set(me.kick * (pis ? .14 : .05) + rlK * .45 - me.drawT * .8, me.swX * 2, rlK * (pis ? .2 : .5) + me.swX * 1.5);
  if (ud.mag) { const mb = ud.magBase; let off = 0; if (me.rl > 0) off = rlT < .35 ? rlT / .35 * .3 : rlT < .75 ? .3 * (1 - (rlT - .35) / .4) : 0; ud.mag.position.set(mb.x, mb.y - off, mb.z + off * .2); ud.mag.visible = !(rlT > .3 && rlT < .45); }
  renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(gunScene, gunCam);
  updatePreview(P); renderAbilBar(P); renderStatus(P); renderToasts(dt);
  stepDN(dt); markers(snap, P); renderPick(snap, P); renderShop(snap, P);
  $('#scope').style.display = scoped ? 'block' : 'none';
  const gap = 4 + curSpread(P) * 500, c = hud.cross, showC = !(W.scope && me.adsK > .5);
  [[-gap - 8, -1, 8, 2], [gap, -1, 8, 2], [-1, -gap - 8, 2, 8], [-1, gap, 2, 8]].forEach(([x, y, w, h], i) => { c[i].style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:${showC ? 'block' : 'none'}`; });
  const hm = $('#hm'); hm.style.opacity = me.hitT > 0 || me.killT > 0 ? 1 : 0; hm.className = (me.headT > 0 ? 'head ' : '') + (me.killT > 0 ? 'kill' : '');
  $('#vig').style.opacity = Math.min(1, me.hurtT * 1.6 + (P.hp < 30 ? .35 : 0));
  const e = P.e, fxc = e[3] > 0 ? 'rgba(255,225,74,.25)' : e[0] > 0 ? 'rgba(86,201,120,.25)' : e[5] > 0 ? 'rgba(255,209,106,.18)' : e[4] > 0 ? 'rgba(255,225,74,.12)' : e[2] > 0 ? 'rgba(255,102,61,.12)' : '';
  const fxEl = $('#fx'); if (fxc) { fxEl.style.background = `radial-gradient(ellipse at center,transparent 50%,${fxc})`; fxEl.style.opacity = e[3] > 0 ? .6 + .4 * Math.sin(performance.now() / 40) : 1; } else fxEl.style.opacity = 0;
  setT('#hpn', String(P.hp) + (P.ar ? ` +${P.ar}` : '')); $('#hpb i').style.width = P.hp + '%';
  setH('#an', me.rl > 0 ? '장전 중' : P.e[4] > 0 ? '∞' : `${me.ammo[me.w]} <small>/ ${W.mag}</small>`);
  const el = ELS[P.el];
  setT('#wn', W.n);
  setH('#slots', (snap.m === 'train' ? WEP.map((w, i) => `<span class="${i === me.w ? 'on' : ''}">${i + 1}</span>`) : [[1, P.ld], [2, P.se]].filter(([k, i]) => i >= 0).map(([k, i]) => `<span class="${i === me.w ? 'on' : ''}">${k} ${esc(WEP[i].n.split(' ')[0])}</span>`)).join(''));
  const o = snap.o, mode = snap.m;
  let top = '', lead = '', lead0 = '';
  if (mode === 'dm') { const tp = snap.ps.slice().sort((a, b) => b.k - a.k)[0]; top = fmt(snap.tl); lead = `1위 ${esc(tp.n)} ${tp.k} · 나 ${P.k} / 25킬`; }
  if (mode === 'ctl') { top = fmt(snap.tl); lead = `<span style="color:${TEAMS[0].c}">A ${Math.floor(o.pct[0])}%</span> · ${o.cont ? '<span style="color:#FF9A42">경합 중</span>' : o.own >= 0 ? `<span style="color:${TEAMS[o.own].c}">${TEAMS[o.own].n} 점령</span>` : '중립'}${o.cap[0] + o.cap[1] > 0 ? ` (${Math.floor(Math.max(...o.cap) * 100)}%)` : ''} · <span style="color:${TEAMS[1].c}">B ${Math.floor(o.pct[1])}%</span>`; }
  if (mode === 'hyb') { top = fmt(snap.tl); lead = `${P.t === 0 ? '공격' : '수비'} · ` + (o.stage === 0 ? `거점 ${Math.floor(o.cap)}%` : `화물 ${Math.floor(o.prog / o.len * 100)}%`) + (o.cont ? ' · <span style="color:#FF9A42">경합</span>' : ''); }
  if (mode === 'spk') { lead0 = ` · <span style="color:#FFD16A">¤ ${P.cr}</span>`; top = o.planted ? `<span style="color:#FF4D6A">스파이크 ${Math.ceil(o.st)}</span>` : fmt(snap.tl); lead = `<span style="color:${TEAMS[0].c}">A ${snap.sc[0]}</span> : <span style="color:${TEAMS[1].c}">${snap.sc[1]} B</span> · ${P.t === 0 ? '공격' : '수비'}`; }
  if (mode === 'train') { const now = performance.now(); me.dlog = me.dlog.filter(d => now - d[0] < 3000); top = '훈련장'; lead = `최근 3초 피해량 ${Math.round(me.dlog.reduce((s, d) => s + d[1], 0))} · M 나가기`; }
  setH('#time', top); setH('#lead', lead + lead0);
  let big = '', small = '';
  if (snap.ph === 'pre' && mode !== 'train' && mode !== 'spk') { big = mode === 'spk' ? `라운드 ${snap.sc[0] + snap.sc[1] + 1}` : MODES[mode].n; small = `${Math.ceil(snap.pt)}초 후 시작 · ${el.n}(${el.el}) — E ${el.s[0][0]} · Q ${el.s[1][0]} · X ${el.u[0]}`; }
  else if (snap.ph === 'end' || snap.ph === 'over') { big = snap.msg; small = snap.ph === 'over' ? '곧 대기실로 돌아갑니다' : ''; }
  else if (!P.al) { const k = snap.kf.slice().reverse().find(f => f.v === P.n); big = mode === 'spk' ? '처치당함' : ''; small = (k && k.by ? k.by + '에게 · ' : '') + (mode === 'spk' ? '다음 라운드까지 대기' : Math.ceil(P.rT) + '초 후 부활'); }
  else if (mode === 'spk') {
    if (o.carrier === S.myId) small = '스파이크 소지 중 — 사이트(주황 원) 안에서 G를 길게 눌러 설치';
    if (o.plant > 0 && o.carrier === S.myId) small = `설치 중 ${Math.floor(o.plant / 3.5 * 100)}%`;
    if (o.planted && P.t === 1) small = o.defuse > 0 ? `해체 중 ${Math.floor(o.defuse / 6 * 100)}%` : '스파이크에 다가가 G를 길게 눌러 해체';
    if (!o.planted && !o.carrier && P.t === 0) small = '바닥에 떨어진 스파이크를 주우세요';
  }
  else if (mode === 'hyb' && o.stage === 0) small = P.t === 0 ? '거점(흰 원)을 점령하세요' : '거점을 지키세요';
  if (pickOpen(snap, P) || shopOpen(snap, P)) { big = ''; small = ''; }
  setH('#big', esc(big)); setT('#small', small);
  bannerT -= dt; if (bannerT <= 0) setT('#streak', '');
  setH('#kf', snap.kf.filter(k => snap.tm - k.t < 6).slice(-5).map(k => `<div><span style="color:${k.bc}">${esc(k.by)}</span> ${k.head ? '◆' : '›'} <span style="color:${k.vc}">${esc(k.v)}</span></div>`).join(''));
  const showB = keys.has('Tab') || snap.ph === 'over', board = $('#board'); board.style.display = showB ? 'block' : 'none';
  if (showB) { setT('#bcode', S.online ? '방 코드: ' + S.code + ' · ' + MAPS[snap.mi].name : (mode === 'train' ? '훈련장' : '싱글 플레이 · ' + MAPS[snap.mi].name)); setH('#bt', snap.ps.filter(p => !p.dm).sort((a, b) => b.k - a.k).map(p => `<tr><td style="color:${mode === 'dm' ? ELS[p.el].c : TEAMS[p.t].c}">${esc(p.n)}${p.id === S.myId ? ' (나)' : ''}</td><td>${p.k}</td><td>${p.d}</td></tr>`).join('')); }
  $('#room').style.display = S.online && S.isHost ? 'block' : 'none'; setT('#room', '방 코드 ' + S.code);
  $('#click').style.display = document.pointerLockElement === canvas ? 'none' : 'block';
}

// ================= 메뉴 쇼케이스 (요원 3D) =================
const SHOW = {scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(32, 1, .1, 100), av: null, el: -1, grp: new THREE.Group()};
{
  const s = SHOW.scene, bg = document.createElement('canvas'); bg.width = 4; bg.height = 256; const x = bg.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#1b2140'); gr.addColorStop(.6, '#0d1020'); gr.addColorStop(1, '#06070e'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
  const bt = new THREE.CanvasTexture(bg); bt.colorSpace = THREE.SRGBColorSpace; s.background = bt;
  s.add(new THREE.HemisphereLight('#c8d4ff', '#202030', 1.2)); const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(3, 5, 4); s.add(key);
  SHOW.rim = new THREE.PointLight('#35D6CE', 30, 12, 1.5); SHOW.rim.position.set(-2, 2.5, -2); s.add(SHOW.rim);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, .3, 48), new THREE.MeshLambertMaterial({color: '#1a1f33'})); ped.position.y = -.15; s.add(ped);
  SHOW.ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, .04, 8, 64), new THREE.MeshBasicMaterial({color: '#35D6CE'})); SHOW.ring.rotation.x = Math.PI / 2; s.add(SHOW.ring);
  const grid = new THREE.GridHelper(40, 40, '#2b3358', '#1a1f38'); grid.position.y = -.3; s.add(grid);
  const n = 160, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-6, 6); pos[i * 3 + 1] = rnd(0, 6); pos[i * 3 + 2] = rnd(-6, 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); SHOW.motes = new THREE.Points(g, new THREE.PointsMaterial({color: '#35D6CE', size: .05, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false})); s.add(SHOW.motes);
  s.add(SHOW.grp);
}
function renderShow(dt, now) {
  const t = now / 1000, el = ELS[S.el];
  if (SHOW.el !== S.el) { SHOW.grp.clear(); SHOW.av = makeAvatar({el: S.el, t: 0, n: '', w: 0}, 'show', -1, true); SHOW.av.scale.setScalar(1.3); SHOW.grp.add(SHOW.av); SHOW.el = S.el; SHOW.rim.color.set(el.c); SHOW.ring.material.color.set(el.c); SHOW.motes.material.color.set(el.c); }
  SHOW.av.rotation.y = Math.PI + Math.sin(t * .5) * .6; SHOW.av.position.y = Math.sin(t * 1.5) * .03;
  animateAgent(SHOW.av, {spd: 0, pitch: Math.sin(t * .8) * .05}, dt);
  const p = SHOW.motes.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * .3; if (y > 6) y = 0; p.setY(i, y); } p.needsUpdate = true;
  const narrow = innerWidth < 700, ox = narrow ? 0 : -1.5;
  SHOW.cam.position.set(ox, 1.6, 6.2); SHOW.cam.lookAt(ox, 1.15, 0);
  renderer.clear(); renderer.render(SHOW.scene, SHOW.cam);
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
  } else if (S.view === 'lobby' && M && worldGroup) { const t = now / 6000; camera.fov = 60; camera.updateProjectionMatrix(); const B = M.bounds, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2; camera.position.set(cx + Math.sin(t) * (B.x1 - B.x0) * .45, 28, cz + Math.cos(t) * (B.z1 - B.z0) * .45); camera.lookAt(cx, 0, cz); stepFX(dt); renderer.clear(); renderer.render(scene, camera); }
  else renderShow(dt, now);
  requestAnimationFrame(frame);
}

// ================= INPUT =================
addEventListener('keydown', e => { if (!S.inMatch) return; keys.add(e.code); if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.code === 'KeyM') leaveMatch(); });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); mouseL = mouseR = false; });
canvas.addEventListener('mousedown', e => { ac(); if (!S.inMatch) return; if (document.pointerLockElement !== canvas) { try { const r = canvas.requestPointerLock(); r && r.catch && r.catch(() => {}); } catch (err) {} return; } if (e.button === 0) mouseL = true; if (e.button === 2) mouseR = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouseL = false; if (e.button === 2) mouseR = false; });
addEventListener('contextmenu', e => { if (S.inMatch) e.preventDefault(); });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { mdx += e.movementX; mdy += e.movementY; } });
addEventListener('wheel', e => { if (!S.inMatch || document.pointerLockElement !== canvas) return; const P = myP(); if (!P) return; me.w = S.snap.m === 'train' ? (me.w + (e.deltaY > 0 ? 1 : WEP.length - 1)) % WEP.length : (me.w === P.se && P.ld >= 0 ? P.ld : P.se); me.rl = 0; me.drawT = .35; });

// ================= MENU / LOBBY UI =================
function show(id) { S.view = id; $('#menu').classList.toggle('on', id === 'menu'); $('#lobby').classList.toggle('on', id === 'lobby'); $('#hud').classList.toggle('on', id === 'game'); if (id !== 'game') { $('#dmg').innerHTML = ''; DN.length = 0; $('#marks').innerHTML = ''; } }
function setTab(t) { S.tab = t; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); document.querySelectorAll('#menu .tab').forEach(s => s.classList.toggle('on', s.id === 't-' + t)); $('#bPlay').textContent = t === 'range' ? '훈련장 입장' : '플레이'; $('#bHost').style.display = $('#bJoin').style.display = $('#code').style.display = t === 'range' ? 'none' : ''; }
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => setTab(b.dataset.t));
function roster(box, onPick) {
  box.innerHTML = '';
  ELS.forEach((e, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'po' + (S.el === i ? ' on' : ''); b.style.setProperty('--c', e.c); b.title = e.n + ' · ' + e.el;
    const im = document.createElement('img'); im.src = portrait(i); im.alt = ''; const n = document.createElement('span'); n.textContent = e.n; b.append(im, n);
    b.onclick = () => { S.el = i; save(); renderAgent(); onPick && onPick(i); }; box.append(b); });
}
function renderAgent() {
  const e = ELS[S.el], role = ROLE[e.k]; document.documentElement.style.setProperty('--el', e.c);
  $('#aEl').textContent = `${role[0]} · ${e.el} 원소`; $('#aName').textContent = e.n; $('#aName').style.color = e.c; $('#aBio').textContent = role[1];
  $('#aAbil').innerHTML = [[1, 'E', e.s[0][0], e.s[0][1], e.s[0][2] + '초'], [2, 'Q', e.s[1][0], e.s[1][1], e.s[1][2] + '초'], [3, 'X', e.u[0], e.u[1], '궁극기']].map(([k, kk, n, d, c]) => `<div class="ab"><div class="abi">${icon(e.k, k, e.c)}<kbd>${kk}</kbd></div><div><b>${esc(n)} <small>${c}</small></b><span>${esc(d)}${(TARGETED[e.k] || []).includes(k) ? ' · 누르고 있으면 위치 미리보기' : ''}</span></div></div>`).join('');
  roster($('#roster')); if (S.view === 'lobby') roster($('#roster2'), i => send({t: 'pref', el: i}));
  $('#meChip').textContent = `${S.name || '요원'} · ${e.n}`;
}
function renderModes() {
  const box = $('#modes'); box.innerHTML = '';
  for (const k of ['hyb', 'spk', 'ctl', 'dm']) {
    const md = MODES[k], maps = MAPS.map((m, i) => [m, i]).filter(([m]) => m.mode === k), on = MAPS[S.mapIdx].mode === k;
    const d = document.createElement('div'); d.className = 'mode' + (on ? ' on' : ''); d.style.setProperty('--mc', md.c); d.tabIndex = 0;
    d.innerHTML = `<b>${md.n}</b><small>${md.d}</small><div class="maps">${maps.map(([m, i]) => `<button type="button" data-i="${i}" class="${i === S.mapIdx ? 'on' : ''}">${esc(m.name)}</button>`).join('')}</div>${on ? `<small class="md">${esc(MAPS[S.mapIdx].desc || '')}</small>` : ''}`;
    d.onclick = ev => { const b = ev.target.closest('button'); S.mapIdx = b ? +b.dataset.i : (on ? S.mapIdx : maps[0][1]); save(); renderModes(); };
    box.append(d);
  }
}
function mapOptions(sel) { sel.innerHTML = MAPS.slice(0, TRAIN_MAP).map((m, i) => `<option value="${i}">${esc(m.name)} — ${MODES[m.mode].n}</option>`).join(''); sel.value = S.mapIdx; }
$('#name').value = S.name; $('#sens').value = String(S.sens); $('#vol').value = String(S.vol);
$('#name').oninput = e => { S.name = e.target.value.trim(); save(); renderAgent(); };
$('#sens').onchange = e => { S.sens = +e.target.value; save(); };
$('#vol').onchange = e => { S.vol = +e.target.value; save(); ac(); };
const myName = () => (S.name || '요원' + Math.floor(rnd(10, 99))).slice(0, 12);
const botName = (el, n) => ELS[el].n + '-봇' + (n || '');

function startMatch(roster, mapIdx, diff) {
  ac(); S.sim = newSim(roster, mapIdx, diff); buildWorld(); S.inMatch = true; me.tp = -1; me.w = 0; me.dlog = []; rend.clear(); S.snap = snapshot(S.sim); show('game');
  try { const r = canvas.requestPointerLock(); r && r.catch && r.catch(() => {}); } catch (e) {}
}
function matchOver() {
  S.inMatch = false; S.sim = null; S.snap = null; try { document.exitPointerLock(); } catch (e) {}
  if (S.online) { for (const c of S.conns.values()) if (c.open) c.send({t: 'tolobby'}); toLobby(); } else show('menu');
}
function leaveMatch() {
  if (S.online && S.isHost) { matchOver(); return; }
  if (S.online) { leaveNet(); S.online = false; }
  S.inMatch = false; S.sim = null; S.snap = null; try { document.exitPointerLock(); } catch (e) {} show('menu');
}
function toLobby() { show('lobby'); loadMap(S.mapIdx); buildWorld(); renderLobby(); }
$('#bPlay').onclick = () => {
  S.isHost = true; S.online = false; S.myId = 'host';
  if (S.tab === 'range') { startMatch([{id: 'host', name: myName(), team: 0, el: S.el}], TRAIN_MAP, 1); return; }
  const nb = +$('#bots').value, mode = MAPS[S.mapIdx].mode, roster = [{id: 'host', name: myName(), team: 0, el: S.el}];
  for (let i = 0; i < nb; i++) { const el = Math.floor(Math.random() * ELS.length); roster.push({id: 'bot' + i, name: botName(el, i + 1), team: mode === 'dm' ? 0 : (i % 2 === 0 ? 1 : 0), el, bot: true}); }
  if (mode !== 'dm' && !roster.some(r => r.team === 1)) roster.push({id: 'botX', name: botName(1, 9), team: 1, el: 1, bot: true});
  S.diff = +$('#diff').value; startMatch(roster.map(p => ({...p, team: mode === 'dm' ? 0 : p.team})), S.mapIdx, S.diff);
};

// ---------- 온라인 (PeerJS) ----------
const PREFIX = 'eclash4-gptloud-';
const st = (id, s) => { const e = $(id); if (e) e.textContent = s; };
const newCode = () => { const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += ch[Math.floor(Math.random() * ch.length)]; return s; };
function hasPeer() { if (typeof Peer === 'undefined') { st('#st', '멀티 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인하세요.'); return false; } return true; }
function leaveNet() { try { S.conn && S.conn.close(); } catch (e) {} try { S.peer && S.peer.destroy(); } catch (e) {} S.conn = null; S.peer = null; S.conns.clear(); }
$('#bHost').onclick = () => {
  if (!hasPeer()) return; leaveNet();
  S.isHost = true; S.online = true; S.myId = 'host'; S.code = newCode(); S.diff = +$('#diff').value;
  st('#st', '방 만드는 중…');
  const peer = new Peer(PREFIX + S.code); S.peer = peer;
  peer.on('open', () => { S.lobby = [{id: 'host', name: myName(), team: 0, el: S.el}]; st('#st', ''); toLobby(); });
  peer.on('error', e => { if (e.type === 'unavailable-id') { leaveNet(); $('#bHost').onclick(); } else st(S.view === 'lobby' ? '#lst' : '#st', '연결 오류: ' + e.type); });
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
function broadcastLobby() { const m = {t: 'lobby', l: S.lobby, mi: S.mapIdx, code: S.code}; for (const c of S.conns.values()) if (c.open) c.send(m); if (S.view === 'lobby') renderLobby(); }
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
      if (m.t === 'welcome') { S.myId = m.id; st('#st', ''); toLobby(); }
      else if (m.t === 'full') st('#st', '방이 꽉 찼어요.');
      else if (m.t === 'lobby') { const ch = S.mapIdx !== m.mi; S.lobby = m.l; S.mapIdx = clamp(m.mi | 0, 0, TRAIN_MAP - 1); if (S.view === 'lobby') { if (ch) { loadMap(S.mapIdx); buildWorld(); } renderLobby(); } }
      else if (m.t === 'start') { ac(); loadMap(m.mi); buildWorld(); S.inMatch = true; me.tp = -1; me.w = 0; rend.clear(); S.snap = null; show('game'); }
      else if (m.t === 'snap') { if (!S.inMatch) return; if (!M || M.i !== m.s.mi) { loadMap(m.s.mi); buildWorld(); } S.snap = m.s; setDYN(m.s.en.filter(e => e.ty === 'wl').map(wallBox)); if (m.s.ev) for (const e of m.s.ev) handleEvent(e); }
      else if (m.t === 'tolobby') { S.inMatch = false; S.snap = null; try { document.exitPointerLock(); } catch (e) {} toLobby(); }
    });
    conn.on('close', () => { S.inMatch = false; S.snap = null; S.online = false; show('menu'); st('#st', '호스트와 연결이 끊겼어요.'); });
  });
  peer.on('error', e => st('#st', e.type === 'peer-unavailable' ? '그 코드의 방을 찾을 수 없어요.' : '연결 오류: ' + e.type));
};
function renderLobby() {
  st('#lCode', S.code); const map = MAPS[S.mapIdx], mode = map.mode;
  mapOptions($('#lMap')); $('#lMap').disabled = !S.isHost; $('#hostCtl').style.display = S.isHost ? 'flex' : 'none'; $('#bStart').style.display = S.isHost ? '' : 'none';
  st('#lMode', `${MODES[mode].n} · ${map.name}` + (mode === 'hyb' || mode === 'spk' ? ' · A팀 공격 / B팀 수비' : ''));
  const card = p => { const e = ELS[p.el], tc = mode === 'dm' ? e.c : TEAMS[p.team].c; return `<div class="pc${p.id === S.myId ? ' me' : ''}" style="--c:${e.c};--tc:${tc}"><div class="tb"></div><img class="gl" src="${portrait(p.el)}" alt=""><b>${esc(p.name)}${p.id === 'host' ? ' ★' : ''}</b><small>${e.n} · ${e.el}${p.bot ? ' · 봇' : ''}</small></div>`; };
  const rows = mode === 'dm' ? [['개인전', '#56C978', S.lobby, 10]] : [[TEAMS[0].n + (mode === 'hyb' || mode === 'spk' ? ' · 공격' : ''), TEAMS[0].c, S.lobby.filter(p => p.team === 0), 5], [TEAMS[1].n + (mode === 'hyb' || mode === 'spk' ? ' · 수비' : ''), TEAMS[1].c, S.lobby.filter(p => p.team === 1), 5]];
  $('#lrows').innerHTML = rows.map(([n, c, list, max]) => `<div class="trow" style="--tc:${c}"><h3>${esc(n)} (${list.length}/${max})</h3><div class="cards">${list.map(card).join('')}${list.length < max ? '<div class="pc empty">빈 자리</div>' : ''}</div></div>`).join('');
  const mine = S.lobby.find(p => p.id === S.myId); if (mine) S.el = mine.el;
  roster($('#roster2'), i => send({t: 'pref', el: i}));
  $('#bSwap').style.display = mode === 'dm' ? 'none' : '';
  st('#lst', S.isHost ? (mode === 'dm' || (S.lobby.some(p => p.team === 0) && S.lobby.some(p => p.team === 1)) ? '준비되면 게임 시작을 누르세요. 게임 중에도 친구가 코드로 들어올 수 있어요.' : '양 팀에 한 명 이상 필요해요 (봇 추가 가능).') : '호스트가 시작하길 기다리는 중…');
}
$('#lMap').onchange = e => { S.mapIdx = +e.target.value; save(); loadMap(S.mapIdx); buildWorld(); broadcastLobby(); };
$('#bSwap').onclick = () => send({t: 'pref', swap: 1});
$('#bBotA').onclick = () => addBot(0); $('#bBotB').onclick = () => addBot(1);
function addBot(tm) { if (S.lobby.length >= 10) return; const el = Math.floor(Math.random() * ELS.length); S.lobby.push({id: 'bot' + Math.random().toString(36).slice(2, 7), name: botName(el), team: tm, el, bot: true}); broadcastLobby(); }
$('#bBotX').onclick = () => { const i = S.lobby.map(p => !!p.bot).lastIndexOf(true); if (i >= 0) { S.lobby.splice(i, 1); broadcastLobby(); } };
$('#lDiff').onchange = e => S.diff = +e.target.value;
$('#bStart').onclick = () => {
  const mode = MAPS[S.mapIdx].mode; if (mode !== 'dm' && !(S.lobby.some(p => p.team === 0) && S.lobby.some(p => p.team === 1))) return;
  for (const c of S.conns.values()) if (c.open) c.send({t: 'start', mi: S.mapIdx});
  startMatch(S.lobby.map(p => ({...p, team: mode === 'dm' ? 0 : p.team})), S.mapIdx, S.diff);
};
$('#bLeave').onclick = () => { leaveNet(); S.inMatch = false; S.online = false; show('menu'); };

window.__ec = {me, S, keys, shoot: v => { mouseL = v; }, ads: v => { mouseR = v; }};
addEventListener('resize', resize); resize();
renderAgent(); renderModes(); setTab('play'); show('menu'); requestAnimationFrame(frame);
