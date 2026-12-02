// 캐릭터·총 모델 (관절 애니메이션, 조준점/총구/탄창 정보 포함)
import * as THREE from 'three';

const GEO = {};
const box = (w, h, d) => GEO['b' + w + h + d] || (GEO['b' + w + h + d] = new THREE.BoxGeometry(w, h, d));
const cyl = (r1, r2, h, s = 10) => GEO['c' + r1 + r2 + h + s] || (GEO['c' + r1 + r2 + h + s] = new THREE.CylinderGeometry(r1, r2, h, s));
const cap = (r, l) => GEO['p' + r + l] || (GEO['p' + r + l] = new THREE.CapsuleGeometry(r, l, 3, 8));
const cone = (r, h, s = 6) => GEO['o' + r + h + s] || (GEO['o' + r + h + s] = new THREE.ConeGeometry(r, h, s));
const MAT = {};
const lam = c => MAT['l' + c] || (MAT['l' + c] = new THREE.MeshLambertMaterial({color: c}));
const glow = c => MAT['g' + c] || (MAT['g' + c] = new THREE.MeshBasicMaterial({color: c}));
function mesh(g, m, x = 0, y = 0, z = 0, parent) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (parent) parent.add(o); return o; }
const piv = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ======================= 요원 =======================
// el: 원소 키, col: 원소색, team: 팀색(바이저·띠)
export function makeAgent(el, col, team, opt = {}) {
  const root = new THREE.Group();
  const suit = lam('#262c3a'), suit2 = lam('#353d4f'), armor = lam(col), armorD = lam(new THREE.Color(col).multiplyScalar(.6).getStyle()), metal = lam('#8a94a6'), visor = glow(team), dark = lam('#14171f');
  const heavy = el === 'steel', light = el === 'wind' || el === 'volt';
  const hips = piv(root, 0, .95, 0);
  mesh(box(.34, .18, .22), suit2, 0, 0, 0, hips);
  mesh(box(.36, .06, .24), armorD, 0, .08, 0, hips);
  const leg = s => {
    const th = piv(hips, s * .11, -.04, 0);
    mesh(cap(.075, .3), suit, 0, -.21, 0, th); mesh(box(.15, .2, .17), armor, 0, -.16, -.02, th);
    const kn = piv(th, 0, -.44, 0);
    mesh(cap(.065, .3), suit, 0, -.2, 0, kn); mesh(box(.13, .1, .1), armorD, 0, 0, -.07, kn);
    mesh(box(.13, .1, .26), dark, 0, -.44, -.05, kn);
    return {th, kn};
  };
  const L = leg(-1), R = leg(1);
  const spine = piv(root, 0, .98, 0);
  mesh(box(.32, .24, .2), suit, 0, .12, 0, spine);
  const chest = mesh(box(heavy ? .5 : .42, heavy ? .34 : .3, heavy ? .3 : .26), armor, 0, .36, 0, spine);
  mesh(box(.3, .12, .04), armorD, 0, .34, -(heavy ? .16 : .14), spine);
  mesh(box(.44, .05, .27), visor, 0, .22, 0, spine);
  mesh(box(.26, .3, .14), suit2, 0, .34, .18, spine); // 배낭
  mesh(cyl(.06, .07, .08), suit, 0, .53, 0, spine);
  const head = piv(spine, 0, .66, 0);
  const helm = mesh(heavy ? box(.3, .3, .32) : box(.26, .28, .29), heavy ? metal : armor, 0, 0, 0, head);
  mesh(box(heavy ? .26 : .22, .07, .04), visor, 0, .01, -(heavy ? .17 : .15), head);
  mesh(box(heavy ? .3 : .26, .06, .3), armorD, 0, .15, 0, head);
  const arm = s => {
    const sh = piv(spine, s * (heavy ? .29 : .25), .45, 0);
    mesh(heavy ? box(.22, .14, .24) : box(.16, .1, .18), heavy ? metal : armorD, s * .03, .04, 0, sh);
    mesh(cap(.06, .2), suit, 0, -.15, 0, sh); mesh(box(.12, .14, .12), armor, 0, -.12, 0, sh);
    const el2 = piv(sh, 0, -.3, 0);
    mesh(cap(.052, .2), suit, 0, -.14, 0, el2); mesh(box(.1, .14, .11), armorD, 0, -.16, 0, el2);
    mesh(box(.09, .09, .1), dark, 0, -.31, 0, el2);
    return {sh, el: el2};
  };
  const AL = arm(-1), AR = arm(1);
  // 원소별 실루엣
  if (el === 'fire') { for (const [x, h] of [[0, .22], [-.07, .15], [.07, .15]]) mesh(cone(.04, h, 5), glow('#FFB347'), x, .2 + h / 2, .02, head); mesh(cyl(.06, .06, .03, 12), glow('#FFD16A'), 0, .38, -.15, spine).rotation.x = Math.PI / 2; }
  if (el === 'water') { const hood = mesh(new THREE.SphereGeometry(.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * .6), armorD, 0, .02, .02, head); hood.scale.set(1, 1.1, 1.15); const coat = mesh(box(.36, .5, .04), armorD, 0, .1, .15, hips); coat.rotation.x = .15; mesh(cone(.03, .18, 4), glow('#B5F4FF'), 0, .2, .08, head); }
  if (el === 'grass') { for (const s of [-1, 1]) { const b1 = mesh(cyl(.015, .02, .25, 5), lam('#6b4a2e'), s * .1, .26, .02, head); b1.rotation.z = -s * .5; const b2 = mesh(cyl(.01, .015, .12, 5), lam('#6b4a2e'), s * .18, .36, .02, head); b2.rotation.z = -s * 1.1; } for (const s of [-1, 1]) { const lf = mesh(cone(.12, .26, 4), lam('#3f8a3a'), s * .27, .52, .02, spine); lf.rotation.z = s * 1.9; } mesh(box(.4, .45, .03), lam('#2f6a30'), 0, .1, .17, hips).rotation.x = .2; }
  if (el === 'volt') { for (const s of [-1, 1]) { const f = mesh(box(.02, .16, .1), glow('#FFE14A'), s * .14, .12, .04, head); f.rotation.z = -s * .4; mesh(box(.015, .25, .015), glow('#FFE14A'), s * .07, -.2, -.07, L.th); } mesh(box(.02, .3, .02), glow('#FFE14A'), 0, .36, -.14, spine); mesh(box(.015, .2, .015), glow('#FFE14A'), .07, -.15, -.07, R.th); }
  if (el === 'steel') { mesh(box(.32, .1, .06), metal, 0, -.1, -.15, head); for (const s of [-1, 1]) mesh(box(.08, .2, .25), metal, s * .17, .02, 0, head); mesh(box(.5, .14, .06), metal, 0, .05, -.15, spine); }
  if (el === 'wind') { const sc = mesh(box(.3, .08, .3), lam('#e6fff8'), 0, .55, 0, spine); const tail = mesh(box(.12, .5, .02), lam('#9BF0D8'), .08, .35, .2, spine); tail.rotation.x = .5; root.userData.scarf = tail; mesh(box(.24, .06, .04), glow('#9BF0D8'), 0, .05, -.16, head); }
  // 총 장착점 (오른손 앞)
  const gunMount = piv(spine, .1, .42, -.28);
  // 기본 소총 파지 자세
  AR.sh.rotation.set(-1.15, 0, -.15); AR.el.rotation.set(-.9, 0, 0);
  AL.sh.rotation.set(-1.35, .55, .2); AL.el.rotation.set(-.5, 0, 0);
  root.userData = {hips, spine, head, L, R, AL, AR, gunMount, ph: 0, gunKey: -1, chest, helm, light};
  if (opt.scale) root.scale.setScalar(opt.scale);
  return root;
}
// 걷기·조준·앉기 애니메이션
export function animateAgent(a, st, dt) {
  const u = a.userData, spd = st.spd || 0, run = Math.min(1, spd / 6.5);
  u.ph += spd * dt * 1.9;
  const sw = Math.sin(u.ph) * .75 * run, crouch = st.crouch ? 1 : 0;
  u.hips.position.y += ((crouch ? .62 : .95) + Math.abs(Math.cos(u.ph)) * .03 * run - u.hips.position.y) * Math.min(1, dt * 12);
  u.spine.position.y = u.hips.position.y + .03;
  const tC = crouch ? -1.15 : 0, kC = crouch ? 1.75 : 0;
  u.L.th.rotation.x = tC + sw; u.R.th.rotation.x = tC - sw;
  u.L.kn.rotation.x = kC + Math.max(0, -Math.sin(u.ph)) * .9 * run; u.R.kn.rotation.x = kC + Math.max(0, Math.sin(u.ph)) * .9 * run;
  u.spine.rotation.x = clampN(st.pitch || 0, -1, 1) * .55 + (crouch ? -.15 : 0) - run * .06;
  u.head.rotation.x = clampN(st.pitch || 0, -1, 1) * .35;
  u.spine.rotation.y = Math.sin(u.ph) * .06 * run;
  if (u.light && a.userData.scarf) a.userData.scarf.rotation.x = .5 + run * .6 + Math.sin(u.ph * 2) * .1;
}
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

// ======================= 총 =======================
// 반환: group (userData: sight=조준점, muzzle=총구, mag=탄창, len)
export const GUN_KIND = ['rifle', 'smg', 'sniper', 'shotgun', 'pistol', 'lmg', 'revolver', 'dmr', 'carbine', 'bolt', 'shorty', 'mpistol', 'silenced'];
export function makeGun(i, accent = '#35D6CE') {
  const k = GUN_KIND[i], g = new THREE.Group();
  const blk = lam('#1c2029'), gm = lam('#2e3442'), gl = lam('#4a5366'), tan = lam('#8a7356'), wood = lam('#7a4e2a'), acc = lam(accent), red = glow('#ff3344'), lens = glow('#7fd8ff');
  const add = (geo, m, x, y, z, rx = 0) => { const o = mesh(geo, m, x, y, z, g); o.rotation.x = rx; return o; };
  const barrel = (r, len, z0, y = 0) => { const b = add(cyl(r, r, len, 8), blk, 0, y, z0 - len / 2); b.rotation.x = Math.PI / 2; return b; };
  let sightY = .08, sightZ = .05, muzZ = -.6, mag = null, sight = 'iron';
  const ironSights = (zf, zr, y) => { add(box(.012, .035, .012), blk, 0, y + .02, zf); add(box(.04, .025, .015), blk, 0, y + .015, zr); sightY = y + .035; sightZ = zr; };
  const redDot = (z, y) => { add(box(.04, .012, .08), blk, 0, y, z); add(box(.006, .03, .01), blk, -.024, y + .02, z - .02); add(box(.006, .03, .01), blk, .024, y + .02, z - .02); const t = add(new THREE.TorusGeometry(.025, .004, 6, 20), blk, 0, y + .042, z - .02); add(new THREE.CircleGeometry(.0035, 8), red, 0, y + .042, z - .03).rotation.y = Math.PI; sightY = y + .04; sightZ = z + .03; sight = 'dot'; };
  const scope = (z, y, len = .3, r = .032) => { const t = add(cyl(r, r * .85, len, 12), blk, 0, y + .06, z); t.rotation.x = Math.PI / 2; const e = add(cyl(r * 1.25, r, .06, 12), blk, 0, y + .06, z - len / 2); e.rotation.x = Math.PI / 2; add(box(.02, .05, .02), blk, 0, y + .025, z - .05); add(box(.02, .05, .02), blk, 0, y + .025, z + .08); const l = add(cyl(r * .9, r * .9, .005, 12), lens, 0, y + .06, z - len / 2 - .03); l.rotation.x = Math.PI / 2; sightY = y + .06; sightZ = z + len / 2; sight = 'scope'; };
  if (k === 'rifle' || k === 'carbine' || k === 'dmr') {
    const L = k === 'carbine' ? .9 : 1;
    add(box(.06, .09, .34), gm, 0, 0, -.05); add(box(.055, .07, .26 * L), gl, 0, .005, -.33 * L); add(box(.06, .015, .3 * L), blk, 0, .045, -.26 * L);
    barrel(.012, .26 * L, -.46 * L); add(cyl(.02, .02, .05, 8), blk, 0, 0, -.73 * L, Math.PI / 2);
    add(box(.045, .12, .055), blk, 0, -.09, .07, -.3);
    mag = add(box(.045, .15, .07), k === 'dmr' ? blk : gm, 0, -.1, -.12, .25);
    add(box(.05, .07, .22), k === 'dmr' ? wood : blk, 0, -.01, .22); add(box(.05, .12, .04), k === 'dmr' ? wood : blk, 0, -.04, .33);
    add(box(.01, .03, .2), acc, .032, .01, -.08);
    if (k === 'dmr') scope(-.05, .05, .26); else redDot(-.04, .055);
    muzZ = -.76 * L;
  } else if (k === 'smg') {
    add(box(.055, .085, .3), gl, 0, 0, -.04); barrel(.011, .12, -.2); add(box(.04, .1, .05), blk, 0, -.08, .05, -.25);
    mag = add(box(.035, .17, .045), blk, 0, -.12, -.09, .1); add(box(.04, .03, .2), blk, 0, .01, .2); add(box(.04, .08, .03), blk, 0, -.02, .3);
    add(box(.01, .025, .14), acc, .03, .01, -.05); ironSights(-.17, .08, .045); muzZ = -.32;
  } else if (k === 'sniper' || k === 'bolt') {
    add(box(.06, .08, .42), k === 'bolt' ? wood : gm, 0, 0, -.02); barrel(.014, .55, -.2); add(cyl(.024, .024, .07, 8), blk, 0, 0, -.78, Math.PI / 2);
    add(box(.045, .11, .05), blk, 0, -.08, .1, -.3); mag = add(box(.045, .07, .09), blk, 0, -.07, -.06);
    add(box(.06, .1, .3), k === 'bolt' ? wood : gm, 0, -.03, .3); add(box(.02, .02, .07), gl, .045, .02, .04);
    add(box(.006, .1, .006), blk, -.04, -.08, -.6, .5); add(box(.006, .1, .006), blk, .04, -.08, -.6, .5);
    scope(-.04, .045, .36, .036); muzZ = -.82;
  } else if (k === 'shotgun') {
    add(box(.065, .085, .3), gm, 0, 0, -.02); barrel(.019, .5, -.17, .015); const tube = add(cyl(.016, .016, .38, 8), blk, 0, -.03, -.33); tube.rotation.x = Math.PI / 2;
    mag = add(box(.06, .05, .16), wood, 0, -.035, -.32); add(box(.045, .11, .05), blk, 0, -.08, .08, -.3); add(box(.055, .1, .26), wood, 0, -.03, .27);
    add(box(.012, .012, .012), acc, 0, .045, -.65); sightY = .045; sightZ = .05; muzZ = -.67;
  } else if (k === 'lmg') {
    add(box(.08, .11, .42), gm, 0, 0, -.04); add(box(.07, .08, .3), gl, 0, 0, -.4); barrel(.016, .3, -.55); add(cyl(.025, .025, .08, 8), blk, 0, 0, -.88, Math.PI / 2);
    mag = add(box(.12, .12, .14), lam('#4a5a3a'), -.09, -.04, -.05); add(box(.05, .12, .055), blk, 0, -.1, .1, -.3); add(box(.06, .09, .26), blk, 0, -.01, .3);
    add(box(.006, .14, .006), blk, -.04, -.1, -.6, .4); add(box(.006, .14, .006), blk, .04, -.1, -.6, .4); add(box(.08, .015, .3), blk, 0, .06, -.15);
    add(box(.012, .03, .3), acc, .045, .02, -.05); ironSights(-.5, .1, .065); muzZ = -.92;
  } else {
    // 권총류
    const slide = k === 'revolver' ? gl : k === 'shorty' ? wood : gm;
    add(box(.035, .045, .18), slide, 0, 0, -.05); add(box(.032, .1, .045), blk, 0, -.07, .015, -.2);
    mag = add(box(.026, .08, .035), blk, 0, -.09, .02, -.2);
    if (k === 'revolver') { const cy = add(cyl(.028, .028, .05, 8), gl, 0, -.005, -.02); cy.rotation.x = Math.PI / 2; mag = cy; barrel(.01, .14, -.12); muzZ = -.27; }
    else if (k === 'shorty') { barrel(.013, .17, -.1, .006); barrel(.013, .17, -.1, -.02); muzZ = -.28; }
    else if (k === 'silenced') { barrel(.008, .03, -.14); const s = add(cyl(.018, .018, .16, 10), blk, 0, 0, -.23); s.rotation.x = Math.PI / 2; muzZ = -.32; }
    else { barrel(.008, .03, -.14); muzZ = -.16; }
    if (k === 'mpistol') { mag = add(box(.026, .15, .035), blk, 0, -.12, .02, -.2); add(box(.04, .03, .05), blk, 0, -.035, -.12); }
    add(box(.006, .012, .008), acc, 0, .03, -.13); ironSights(-.13, .02, .025);
  }
  const sightO = new THREE.Object3D(); sightO.position.set(0, sightY, sightZ); g.add(sightO);
  const muz = new THREE.Object3D(); muz.position.set(0, 0, muzZ); g.add(muz);
  g.userData = {sight: sightO, muzzle: muz, mag, magBase: mag ? mag.position.clone() : null, kind: k, sightType: sight};
  return g;
}
// 1인칭 팔 (총 그룹에 붙임)
export function addArms(gun, col) {
  const sleeve = new THREE.MeshLambertMaterial({color: col}), glove = lam('#1a1d24');
  const k = gun.userData.kind, pistol = ['pistol', 'revolver', 'shorty', 'mpistol', 'silenced'].includes(k);
  const mk = (x, y, z, rx, ry, len) => { const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.set(rx, ry, 0); mesh(box(.055, .055, len), sleeve, 0, 0, len / 2, a); mesh(box(.06, .05, .08), glove, 0, 0, -.02, a); gun.add(a); return a; };
  mk(.0, -.08, .06, .85, .3, .5);
  if (pistol) mk(-.03, -.09, .03, .85, -.35, .5); else mk(-.02, -.05, k === 'smg' ? -.16 : -.3, .55, -.45, .6);
  return sleeve;
}
// 총 썸네일 (상점/장비 창용)
let thumbR = null; const thumbC = {};
export function gunThumb(i) {
  if (thumbC[i]) return thumbC[i];
  if (!thumbR) thumbR = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
  thumbR.setSize(220, 90); thumbR.setClearColor(0, 0);
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#8890a8', 3.6)); const d = new THREE.DirectionalLight('#fff', 2.6); d.position.set(2, 3, 4); sc.add(d); const r2 = new THREE.DirectionalLight('#7fe0ff', 2); r2.position.set(-3, 1, -2); sc.add(r2);
  const g = makeGun(i); sc.add(g); g.rotation.y = Math.PI / 2;
  const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
  const cam = new THREE.OrthographicCamera(-1, 1, .41, -.41, .1, 10), s = Math.max(sz.x, sz.y * 2.44) * .52;
  cam.left = -s; cam.right = s; cam.top = s * .41; cam.bottom = -s * .41; cam.updateProjectionMatrix(); cam.position.set(c.x, c.y, c.z + 3); cam.lookAt(c);
  thumbR.render(sc, cam);
  return thumbC[i] = thumbR.domElement.toDataURL();
}
// 요원 초상화 (선택 화면·대기실용)
const portC = {};
export function agentThumb(el, col) {
  if (portC[el]) return portC[el];
  if (!thumbR) thumbR = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
  thumbR.setSize(160, 200); thumbR.setClearColor(0, 0);
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#334', 1.6)); const d = new THREE.DirectionalLight('#fff', 1.8); d.position.set(1.5, 2, 3); sc.add(d); const rim = new THREE.DirectionalLight(col, 2.5); rim.position.set(-2, 1, -2); sc.add(rim);
  const a = makeAgent(el, col, col); a.rotation.y = Math.PI + .35; sc.add(a); a.userData.spine.rotation.x = .05;
  const g = makeGun(0); g.scale.setScalar(.95); a.userData.gunMount.add(g);
  const cam = new THREE.PerspectiveCamera(30, 160 / 200, .1, 20); cam.position.set(.35, 1.55, -2.4); cam.lookAt(0, 1.35, 0);
  thumbR.render(sc, cam);
  return portC[el] = thumbR.domElement.toDataURL();
}
