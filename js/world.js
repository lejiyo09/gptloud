// 맵 엔진: 자유 배치 박스(브러시) 기반 충돌·레이캐스트·내비게이션·메시 생성
import * as THREE from 'three';

// ---------- 맵 빌더 DSL ----------
export function builder() {
  const boxes = [], decos = [], marks = {};
  let mir = null;
  const push = (list, x0, y0, z0, x1, y1, z1, m, o = {}) => {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
    if (x1 - x0 < .01 || z1 - z0 < .01 || y1 - y0 < .01) return;
    list.push({x0, y0, z0, x1, y1, z1, m, ...o});
    if (mir === 'point') list.push({x0: -x1, y0, z0: -z1, x1: -x0, y1, z1: -z0, m, ...o});
    if (mir === 'x') list.push({x0: -x1, y0, z0, x1: -x0, y1, z1, m, ...o});
  };
  const b = {
    boxes, decos, marks,
    mirror(mode) { mir = mode; return b; },
    box(x0, z0, x1, z1, h, y0 = 0, m = 'wall', o) { push(boxes, x0, y0, z0, x1, y0 + h, z1, m, o); return b; },
    deco(x0, z0, x1, z1, h, y0 = 0, m = 'wall') { push(decos, x0, y0, z0, x1, y0 + h, z1, m); return b; },
    // 벽: 축 방향으로 a~b, 개구부 [[s,e,y0,y1]] (y0 생략 시 문 0~2.7)
    wall(axis, at, a, bb, h, t = .5, ops = [], m = 'wall', y0 = 0) {
      const seg = (s, e, ya, yb) => axis === 'x' ? b.box(s, at - t / 2, e, at + t / 2, yb - ya, ya, m) : b.box(at - t / 2, s, at + t / 2, e, yb - ya, ya, m);
      const o = ops.map(q => ({s: Math.min(q[0], q[1]), e: Math.max(q[0], q[1]), y0: q[2] ?? y0, y1: q[3] ?? y0 + 2.7})).sort((p, q) => p.s - q.s);
      let cur = Math.min(a, bb); const end = Math.max(a, bb);
      for (const q of o) { if (q.s > cur) seg(cur, q.s, y0, y0 + h); if (q.y0 > y0) seg(q.s, q.e, y0, q.y0); if (q.y1 < y0 + h) seg(q.s, q.e, q.y1, y0 + h); cur = Math.max(cur, q.e); }
      if (cur < end) seg(cur, end, y0, y0 + h);
      return b;
    },
    // 건물: 벽 4면 + 지붕. o.n/s/e/w = 개구부 목록, o.roof=false면 지붕 없음
    bldg(x0, z0, x1, z1, h, o = {}) {
      const t = o.t ?? .5, m = o.m || 'wall';
      b.wall('x', z0 + t / 2, x0, x1, h, t, o.n || [], m);
      b.wall('x', z1 - t / 2, x0, x1, h, t, o.s || [], m);
      b.wall('z', x0 + t / 2, z0 + t, z1 - t, h, t, o.w || [], m);
      b.wall('z', x1 - t / 2, z0 + t, z1 - t, h, t, o.e || [], m);
      if (o.roof !== false) b.box(x0, z0, x1, z1, .4, h, o.roofM || 'roof');
      if (o.trim !== false) b.deco(x0 - .15, z0 - .15, x1 + .15, z1 + .15, .3, h + .4, o.trimM || 'trim');
      return b;
    },
    slab(x0, z0, x1, z1, y, t = .3, m = 'floor2') { return b.box(x0, z0, x1, z1, t, y - t, m); },
    // 계단: 시작 모서리(x0,z0)~(x1,z1) 영역에서 dir 방향으로 올라감 (n=-z, s=+z, e=+x, w=-x)
    stairs(x0, z0, x1, z1, dir, rise, y0 = 0, m = 'stair') {
      const n = Math.max(2, Math.round(rise / .3)), sh = rise / n;
      for (let i = 0; i < n; i++) {
        const f = i / n, g = (i + 1) / n;
        const top = y0 + sh * (i + 1);
        if (dir === 'n') b.box(x0, z1 - (z1 - z0) * g, x1, z1 - (z1 - z0) * f, top - y0, y0, m);
        if (dir === 's') b.box(x0, z0 + (z1 - z0) * f, x1, z0 + (z1 - z0) * g, top - y0, y0, m);
        if (dir === 'e') b.box(x0 + (x1 - x0) * f, z0, x0 + (x1 - x0) * g, z1, top - y0, y0, m);
        if (dir === 'w') b.box(x1 - (x1 - x0) * g, z0, x1 - (x1 - x0) * f, z1, top - y0, y0, m);
      }
      return b;
    },
    rail(x0, z0, x1, z1, y, h = 1.05, m = 'trim') { return b.box(x0, z0, x1, z1, h, y, m); },
    crate(x, z, s = 1.2, h = s, y = 0, m = 'crate') { return b.box(x - s / 2, z - s / 2, x + s / 2, z + s / 2, h, y, m); },
    mark(k, v) { (marks[k] = marks[k] || []).push(v); return b; },
  };
  return b;
}

// ---------- 월드 상태 ----------
export const W = {boxes: [], dyn: [], hash: null, hcs: 4, bx0: 0, bz0: 0, nx: 0, nz: 0, nav: null, stamp: 1, marks: new Uint32Array(0)};
export function setDyn(list) { W.dyn = list; }
export function loadWorld(boxes, bounds) {
  W.boxes = boxes.slice();
  W.boxes.push({x0: bounds.x0 - 50, y0: -2, z0: bounds.z0 - 50, x1: bounds.x1 + 50, y1: 0, z1: bounds.z1 + 50, m: 'floor', floor: 1});
  W.bx0 = bounds.x0 - 4; W.bz0 = bounds.z0 - 4;
  W.nx = Math.ceil((bounds.x1 - bounds.x0 + 8) / W.hcs); W.nz = Math.ceil((bounds.z1 - bounds.z0 + 8) / W.hcs);
  W.hash = Array.from({length: W.nx * W.nz}, () => []);
  W.boxes.forEach((bx, i) => {
    if (bx.floor) return;
    const a = cellRange(bx.x0, bx.z0, bx.x1, bx.z1);
    for (let z = a[1]; z <= a[3]; z++) for (let x = a[0]; x <= a[2]; x++) W.hash[z * W.nx + x].push(i);
  });
  W.marks = new Uint32Array(W.boxes.length); W.stamp = 1;
}
function cellRange(x0, z0, x1, z1) {
  const c = v => Math.max(0, Math.min(W.nx - 1, Math.floor((v - W.bx0) / W.hcs))), d = v => Math.max(0, Math.min(W.nz - 1, Math.floor((v - W.bz0) / W.hcs)));
  return [c(x0), d(z0), c(x1), d(z1)];
}
// 영역과 겹치는 박스 순회 (바닥 포함)
function each(x0, z0, x1, z1, fn) {
  const st = ++W.stamp; if (st > 4e9) { W.marks.fill(0); W.stamp = 1; }
  const fl = W.boxes[W.boxes.length - 1]; if (fn(fl) === false) return;
  const a = cellRange(x0, z0, x1, z1);
  for (let z = a[1]; z <= a[3]; z++) for (let x = a[0]; x <= a[2]; x++) {
    for (const i of W.hash[z * W.nx + x]) { if (W.marks[i] === W.stamp) continue; W.marks[i] = W.stamp; if (fn(W.boxes[i]) === false) return; }
  }
  for (const d of W.dyn) if (fn(d) === false) return;
}
const ov = (b, x0, y0, z0, x1, y1, z1) => b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && b.y1 > y0 && b.y0 < y1;
export function boxHit(x0, y0, z0, x1, y1, z1) { let hit = null; each(x0, z0, x1, z1, b => { if (ov(b, x0, y0, z0, x1, y1, z1)) { hit = b; return false; } }); return hit; }
export function solidAt(x, y, z) { return !!boxHit(x - .02, y - .02, z - .02, x + .02, y + .02, z + .02); }
// (x,z) 아래에서 yMax 이하의 가장 높은 바닥
export function groundAt(x, z, yMax = 999, r = .05) { let g = -50; each(x - r, z - r, x + r, z + r, b => { if (b.x1 > x - r && b.x0 < x + r && b.z1 > z - r && b.z0 < z + r && b.y1 <= yMax + .01 && b.y1 > g) g = b.y1; }); return g; }
function ceilAt(x, z, yHead, r) { let c = 999; each(x - r, z - r, x + r, z + r, b => { if (b.x1 > x - r && b.x0 < x + r && b.z1 > z - r && b.z0 < z + r && b.y0 >= yHead - .05 && b.y0 < c) c = b.y0; }); return c; }

// ---------- 이동 물리 ----------
export const R = .35, GRAV = 24, STEP = .45;
export const heightOf = p => p.crouch ? 1.2 : 1.75;
function moveH(p, dx, dz, H) {
  const nx = p.x + dx, nz = p.z + dz;
  let blocked = false, top = -1;
  each(nx - R, nz - R, nx + R, nz + R, b => {
    if (!ov(b, nx - R, p.y + .02, nz - R, nx + R, p.y + H, nz + R)) return;
    if (b.y1 - p.y <= STEP && (p.ground || p.vy <= 0)) top = Math.max(top, b.y1); else { blocked = true; return false; }
  });
  if (!blocked && top > p.y && boxHit(nx - R, top + .02, nz - R, nx + R, top + H, nz + R)) blocked = true;
  if (blocked) { if (dx) p.vx = 0; if (dz) p.vz = 0; return; }
  p.x = nx; p.z = nz; if (top > p.y) { p.y = top; p.vy = Math.max(p.vy, 0); }
}
export function physStep(p, wx, wz, jump, spd, dt) {
  const H = heightOf(p);
  if (p.dashT > 0) p.dashT -= dt;
  else { const k = p.ground ? Math.min(1, dt * 14) : Math.min(1, dt * 2.5); p.vx += (wx * spd - p.vx) * k; p.vz += (wz * spd - p.vz) * k; }
  if (jump && p.ground) { p.vy = 8.2; p.ground = false; }
  const n = Math.ceil(Math.hypot(p.vx, p.vz) * dt / .2) || 1;
  for (let i = 0; i < n; i++) { moveH(p, p.vx * dt / n, 0, H); moveH(p, 0, p.vz * dt / n, H); }
  p.vy -= GRAV * dt; let ny = p.y + p.vy * dt;
  if (p.vy <= 0) { const g = groundAt(p.x, p.z, p.y + .02, R * .9); if (ny <= g) { ny = g; p.vy = 0; p.ground = true; } else p.ground = false; }
  else { const c = ceilAt(p.x, p.z, p.y + H, R * .9); if (ny + H > c) { ny = c - H; p.vy = 0; } p.ground = false; }
  p.y = ny;
}
export function canStand(p) { return !boxHit(p.x - R, p.y + .05, p.z - R, p.x + R, p.y + 1.75, p.z + R); }

// ---------- 레이캐스트 ----------
function slab(b, ox, oy, oz, dx, dy, dz) {
  let tn = -Infinity, tf = Infinity, ax = 0;
  const T = [[ox, dx, b.x0, b.x1], [oy, dy, b.y0, b.y1], [oz, dz, b.z0, b.z1]];
  for (let k = 0; k < 3; k++) { const [o, d, a, c] = T[k];
    if (Math.abs(d) < 1e-9) { if (o < a || o > c) return null; continue; }
    let t1 = (a - o) / d, t2 = (c - o) / d; if (t1 > t2) [t1, t2] = [t2, t1];
    if (t1 > tn) { tn = t1; ax = k; } tf = Math.min(tf, t2); }
  if (tn > tf || tf <= 0 || tn < 0) return null; // 시작점이 박스 안이면 무시
  return {t: tn, ax};
}
const NRM = [[-1, 0, 0], [0, -1, 0], [0, 0, -1]];
export function rayHit(ox, oy, oz, dx, dy, dz, maxT, skipGlass) {
  let best = maxT, bax = -1, sgn = 1;
  const test = b => { if (b.see === 0 && skipGlass) return; const s = slab(b, ox, oy, oz, dx, dy, dz); if (s && s.t < best) { best = s.t; bax = s.ax; sgn = [dx, dy, dz][s.ax] > 0 ? 1 : -1; } };
  const st = ++W.stamp;
  test(W.boxes[W.boxes.length - 1]); for (const d of W.dyn) test(d);
  // xz 격자 DDA
  let cx = Math.floor((ox - W.bx0) / W.hcs), cz = Math.floor((oz - W.bz0) / W.hcs);
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, S = W.hcs;
  const tdx = dx ? Math.abs(S / dx) : Infinity, tdz = dz ? Math.abs(S / dz) : Infinity;
  let tmx = dx ? ((W.bx0 + (cx + (dx > 0 ? 1 : 0)) * S) - ox) / dx : Infinity, tmz = dz ? ((W.bz0 + (cz + (dz > 0 ? 1 : 0)) * S) - oz) / dz : Infinity;
  for (let i = 0; i < 400; i++) {
    if (cx >= 0 && cz >= 0 && cx < W.nx && cz < W.nz) for (const k of W.hash[cz * W.nx + cx]) { if (W.marks[k] === st) continue; W.marks[k] = st; test(W.boxes[k]); }
    const tExit = Math.min(tmx, tmz); if (best <= tExit || tExit > maxT) break;
    if (tmx < tmz) { cx += sx; tmx += tdx; } else { cz += sz; tmz += tdz; }
    if ((cx < -1 || cz < -1 || cx > W.nx || cz > W.nz)) break;
  }
  const n = bax >= 0 ? NRM[bax].map(v => -v * sgn * -1 * -1) : [0, 1, 0];
  if (bax >= 0) { n[0] = n[1] = n[2] = 0; n[bax] = -sgn; }
  return {t: best, n, hit: bax >= 0};
}
export const mapRay = (ox, oy, oz, dx, dy, dz, maxT) => rayHit(ox, oy, oz, dx, dy, dz, maxT).t;

// ---------- 내비게이션 (봇 길찾기) ----------
export function buildNav(bounds) {
  const res = 1, x0 = bounds.x0 + .5, z0 = bounds.z0 + .5, nx = Math.floor(bounds.x1 - bounds.x0), nz = Math.floor(bounds.z1 - bounds.z0);
  const cells = new Array(nx * nz), nodes = [];
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const x = x0 + ix * res, z = z0 + iz * res, tops = new Set([0]);
    each(x - .05, z - .05, x + .05, z + .05, b => { if (!b.floor && b.x0 < x && b.x1 > x && b.z0 < z && b.z1 > z && b.y1 < 30) tops.add(+b.y1.toFixed(2)); });
    const list = [];
    for (const y of tops) {
      if (groundAt(x, z, y + .02, .3) !== y && Math.abs(groundAt(x, z, y + .02, .05) - y) > .02) continue;
      if (Math.abs(groundAt(x, z, y + .02, .05) - y) > .02) continue;
      if (boxHit(x - .32, y + .05, z - .32, x + .32, y + 1.7, z + .32)) continue;
      const nd = {i: nodes.length, x, y, z, ix, iz, e: []}; nodes.push(nd); list.push(nd);
    }
    cells[iz * nx + ix] = list;
  }
  const at = (ix, iz) => ix < 0 || iz < 0 || ix >= nx || iz >= nz ? [] : cells[iz * nx + ix];
  for (const n of nodes) for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    for (const m of at(n.ix + ox, n.iz + oz)) {
      const dy = m.y - n.y; if (dy > 1.3 || dy < -4.5) continue;
      if (ox && oz) { const a = at(n.ix + ox, n.iz).some(q => Math.abs(q.y - n.y) < .5), c = at(n.ix, n.iz + oz).some(q => Math.abs(q.y - n.y) < .5); if (!a || !c) continue; }
      if (dy > .5 && boxHit(n.x - .3, n.y + .05, n.z - .3, n.x + .3, m.y + 1.8, n.z + .3)) continue;
      n.e.push(m.i);
    }
  }
  W.nav = {nodes, cells, nx, nz, x0, z0};
  return W.nav;
}
export function nearestNode(x, y, z) {
  const N = W.nav; if (!N) return null;
  let best = null, bd = 1e9;
  for (let r = 0; r <= 3 && !best; r++) for (let oz = -r; oz <= r; oz++) for (let ox = -r; ox <= r; ox++) {
    const ix = Math.round(x - N.x0) + ox, iz = Math.round(z - N.z0) + oz; if (ix < 0 || iz < 0 || ix >= N.nx || iz >= N.nz) continue;
    for (const n of N.cells[iz * N.nx + ix]) { if (n.y > y + 1.4 || n.ok === false) continue; const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 2; if (d < bd) { bd = d; best = n; } }
  }
  return best;
}
export function findPath(a, b) {
  const N = W.nav, s = nearestNode(a.x, a.y, a.z), g = nearestNode(b.x, b.y ?? 0, b.z); if (!s || !g) return [];
  const open = [[0, s.i]], came = new Map([[s.i, -1]]), cost = new Map([[s.i, 0]]); let found = false, it = 0;
  const h = n => Math.hypot(n.x - g.x, n.z - g.z) + Math.abs(n.y - g.y);
  while (open.length && it++ < 6000) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, ci] = open.splice(bi, 1)[0]; if (ci === g.i) { found = true; break; }
    const c = N.nodes[ci];
    for (const ni of c.e) { const n = N.nodes[ni], nc = cost.get(ci) + Math.hypot(n.x - c.x, n.z - c.z) + Math.max(0, n.y - c.y) * 1.5;
      if (!cost.has(ni) || nc < cost.get(ni)) { cost.set(ni, nc); came.set(ni, ci); open.push([nc + h(n), ni]); } }
  }
  if (!found) return [];
  const path = []; let c = g.i; while (c !== -1 && c !== s.i) { const n = N.nodes[c]; path.unshift({x: n.x, y: n.y, z: n.z}); c = came.get(c); }
  // 단순화: 일직선 구간 생략
  const out = []; for (let i = 0; i < path.length; i++) { if (i % 2 === 1 && i < path.length - 1 && Math.abs(path[i].y - path[i - 1].y) < .1 && Math.abs(path[i + 1].y - path[i].y) < .1) continue; out.push(path[i]); }
  return out;
}
export function markReachable(seed) {
  const N = W.nav; if (!N) return; const s = nearestNode(seed.x, seed.y || 0, seed.z); if (!s) return;
  for (const n of N.nodes) n.ok = false; const st = [s.i]; s.ok = true;
  while (st.length) { const c = N.nodes[st.pop()]; for (const e of c.e) { const m = N.nodes[e]; if (!m.ok) { m.ok = true; st.push(e); } } }
  N.okList = N.nodes.filter(n => n.ok && n.e.length >= 6);
}
export function randomNode() { const N = W.nav; const L = N && (N.okList && N.okList.length ? N.okList : N.nodes); if (!L || !L.length) return {x: 0, y: 0, z: 0}; return L[Math.floor(Math.random() * L.length)]; }

// ---------- 텍스처 ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
export function makeTexture(kind, cols, seed = 7) {
  const N = 32, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = rng(seed);
  const em = document.createElement('canvas'); em.width = em.height = N; const ex = em.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, N, N); let hasEm = false;
  const [a, b, c, d] = cols, px = (X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
  const noise = (base, amt) => { for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) px(X, Y, shade(base, 1 + (r() - .5) * amt)); };
  if (kind === 'brick') { noise(c || a, .12); x.fillStyle = b; for (let Y = 0; Y < N; Y += 8) { x.fillRect(0, Y, N, 1); const off = (Y / 8) % 2 ? 8 : 0; for (let X = off; X < N; X += 16) x.fillRect(X, Y, 1, 8); } for (let i = 0; i < 40; i++) px(r() * N | 0, r() * N | 0, shade(a, .8 + r() * .4)); }
  else if (kind === 'plaster') { noise(a, .1); x.fillStyle = shade(a, .82); x.fillRect(0, N - 4, N, 4); for (let i = 0; i < 3; i++) { let X = r() * N | 0, Y = r() * N | 0; for (let k = 0; k < 6; k++) { px(X, Y, shade(a, .7)); X += (r() * 3 | 0) - 1; Y += 1; } } }
  else if (kind === 'stone') { noise(a, .14); x.fillStyle = b; for (let Y = 0; Y < N; Y += 16) { x.fillRect(0, Y, N, 1); const off = (Y / 16) % 2 ? 0 : 12; for (let X = off; X < N + 16; X += 20) x.fillRect(X % N, Y, 1, 16); } }
  else if (kind === 'wood') { noise(a, .1); for (let X = 0; X < N; X += 8) { x.fillStyle = b; x.fillRect(X, 0, 1, N); for (let Y = 0; Y < N; Y++) if (r() < .25) px(X + 2 + (r() * 4 | 0), Y, shade(a, .85)); } }
  else if (kind === 'metal') { noise(a, .06); for (let X = 0; X < N; X += 4) { x.fillStyle = shade(a, 1.15); x.fillRect(X, 0, 1, N); x.fillStyle = shade(a, .8); x.fillRect(X + 2, 0, 1, N); } x.fillStyle = b; x.fillRect(0, 0, N, 1); }
  else if (kind === 'panel') { noise(a, .06); x.fillStyle = b; x.fillRect(0, 0, N, 1); x.fillRect(0, 0, 1, N); x.fillRect(0, 16, N, 1); for (const [X, Y] of [[3, 3], [28, 3], [3, 19], [28, 19]]) px(X, Y, c); if (d) { ex.fillStyle = d; ex.fillRect(6, 10, 20, 2); x.fillStyle = d; x.fillRect(6, 10, 20, 2); hasEm = true; } }
  else if (kind === 'crate') { noise(a, .1); x.fillStyle = b; x.strokeStyle = b; x.fillRect(0, 0, N, 2); x.fillRect(0, N - 2, N, 2); x.fillRect(0, 0, 2, N); x.fillRect(N - 2, 0, 2, N); x.lineWidth = 2; x.beginPath(); x.moveTo(2, 2); x.lineTo(N - 2, N - 2); x.moveTo(N - 2, 2); x.lineTo(2, N - 2); x.stroke(); if (c) { x.fillStyle = c; x.fillRect(11, 13, 10, 6); } }
  else if (kind === 'tile') { noise(a, .06); x.fillStyle = b; for (let i = 0; i < N; i += 16) { x.fillRect(i, 0, 1, N); x.fillRect(0, i, N, 1); } }
  else if (kind === 'cobble') { x.fillStyle = b; x.fillRect(0, 0, N, N); for (let Y = 0; Y < N; Y += 6) for (let X = ((Y / 6) % 2) * 3; X < N; X += 7) { x.fillStyle = shade(a, .85 + r() * .3); x.fillRect(X, Y, 5 + (r() * 2 | 0), 4 + (r() * 2 | 0)); } }
  else if (kind === 'concrete') { noise(a, .12); for (let i = 0; i < 25; i++) px(r() * N | 0, r() * N | 0, shade(a, .7)); x.fillStyle = shade(a, .85); x.fillRect(0, 0, N, 1); }
  else if (kind === 'grass') { noise(a, .25); for (let i = 0; i < 60; i++) px(r() * N | 0, r() * N | 0, b); }
  else if (kind === 'hedge') { noise(a, .35); for (let i = 0; i < 80; i++) px(r() * N | 0, r() * N | 0, r() < .5 ? b : shade(a, 1.3)); }
  else if (kind === 'roof') { x.fillStyle = b; x.fillRect(0, 0, N, N); for (let Y = 0; Y < N; Y += 4) for (let X = (Y % 8 ? 2 : 0); X < N; X += 4) { x.fillStyle = shade(a, .9 + r() * .2); x.fillRect(X, Y, 3, 3); } }
  else if (kind === 'water') { noise(a, .08); for (let i = 0; i < 30; i++) { x.fillStyle = b; x.fillRect(r() * N | 0, r() * N | 0, 4, 1); } }
  else if (kind === 'neon') { noise(a, .05); x.fillStyle = b; x.fillRect(0, 0, N, 1); x.fillRect(0, 0, 1, N); ex.fillStyle = c; ex.fillRect(0, 14, N, 3); x.fillStyle = c; x.fillRect(0, 14, N, 3); hasEm = true; }
  else if (kind === 'stair') { noise(a, .08); x.fillStyle = b; x.fillRect(0, 0, N, 3); }
  else if (kind === 'target') { x.fillStyle = '#ffffff'; x.fillRect(0, 0, N, N); x.fillStyle = '#FF4D6A'; for (const [rr, col] of [[14, '#FF4D6A'], [10, '#ffffff'], [6, '#FF4D6A'], [2, '#ffffff']]) { x.fillStyle = col; x.beginPath(); x.arc(16, 16, rr, 0, 7); x.fill(); } }
  else noise(a, .1);
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  let et = null; if (hasEm) { et = new THREE.CanvasTexture(em); et.magFilter = THREE.NearestFilter; et.wrapS = et.wrapT = THREE.RepeatWrapping; et.colorSpace = THREE.SRGBColorSpace; }
  return {map: t, em: et};
}

// ---------- 메시 생성 (재질별로 병합) ----------
export function buildMeshes(boxes, mats, opt = {}) {
  const groups = {};
  for (const bx of boxes) { if (bx.floor) continue; (groups[bx.m] = groups[bx.m] || []).push(bx); }
  const out = new THREE.Group(), S = opt.texScale || 1.25;
  for (const m in groups) {
    const P = [], N = [], U = [], I = [];
    for (const b of groups[m]) {
      const w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0;
      const faces = [
        [[b.x1, b.y0, b.z1], [b.x1, b.y0, b.z0], [b.x1, b.y1, b.z0], [b.x1, b.y1, b.z1], [1, 0, 0], d, h, b.z1, b.y0, -1],
        [[b.x0, b.y0, b.z0], [b.x0, b.y0, b.z1], [b.x0, b.y1, b.z1], [b.x0, b.y1, b.z0], [-1, 0, 0], d, h, b.z0, b.y0, 1],
        [[b.x0, b.y1, b.z1], [b.x1, b.y1, b.z1], [b.x1, b.y1, b.z0], [b.x0, b.y1, b.z0], [0, 1, 0], w, d, b.x0, b.z1, 1],
        [[b.x0, b.y0, b.z0], [b.x1, b.y0, b.z0], [b.x1, b.y0, b.z1], [b.x0, b.y0, b.z1], [0, -1, 0], w, d, b.x0, b.z0, 1],
        [[b.x0, b.y0, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z1], [0, 0, 1], w, h, b.x0, b.y0, 1],
        [[b.x1, b.y0, b.z0], [b.x0, b.y0, b.z0], [b.x0, b.y1, b.z0], [b.x1, b.y1, b.z0], [0, 0, -1], w, h, b.x1, b.y0, -1],
      ];
      faces.forEach(([p0, p1, p2, p3, n, fw, fh, u0, v0], fi) => {
        if (fi === 3 && b.y0 <= .01) return; // 바닥에 붙은 아랫면 생략
        const base = P.length / 3; P.push(...p0, ...p1, ...p2, ...p3); for (let k = 0; k < 4; k++) N.push(...n);
        // 월드 좌표 기반 UV (텍스처가 박스마다 이어지게)
        const uv = fi === 0 || fi === 1 ? [[p0[2], p0[1]], [p1[2], p1[1]], [p2[2], p2[1]], [p3[2], p3[1]]].map(([a, c]) => [(fi === 0 ? -a : a) / S, c / S])
          : fi === 2 || fi === 3 ? [p0, p1, p2, p3].map(p => [p[0] / S, -p[2] / S])
          : [p0, p1, p2, p3].map(p => [(fi === 4 ? p[0] : -p[0]) / S, p[1] / S]);
        for (const q of uv) U.push(q[0], q[1]);
        I.push(base, base + 1, base + 2, base, base + 2, base + 3);
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    g.computeBoundingSphere();
    const mt = mats[m] || mats.wall, mesh = new THREE.Mesh(g, mt); mesh.castShadow = !opt.noShadow; mesh.receiveShadow = true; out.add(mesh);
  }
  return out;
}
