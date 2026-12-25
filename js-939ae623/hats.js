/* 头饰：荷叶边发带、缎面大蝴蝶结、熊耳发箍、草帽、纸皇冠、波点缎带、紫色花结、白兔玩偶 */
import * as T from 'three';
import { kit, paint, mix, ball, tube, cyl, hoop, ribbon, rng } from './craft.js';
import { toon } from './assets.js';

const P2 = Math.PI * 2, out = k => ({ scene: k.done() }), WHITE = '#fffafa', INK = '#4a3b46', GOLD = '#f2c46d', PEARL = '#fff3ea';
const keep = new Map(), once = (k, f) => { let v = keep.get(k); if (!v) keep.set(k, v = f()); return v; };
/* 画出来的布：draw(画笔, 宽, 高) */
const cloth = (id, w, h, draw, o = {}) => once(id, () => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  const m = toon({ map: t, shade: '#e3c6d6', ...o }); m.userData.shared = true; return m;
});
const both = c => paint(c, { side: T.DoubleSide });
const dots = (bg, fg, n = 6) => cloth('dot' + bg + fg + n, 256, 256, (x, w) => { x.fillStyle = bg; x.fillRect(0, 0, w, w); x.fillStyle = fg; const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.beginPath(); x.arc((i + .5 + (j % 2) * .5) % n * s, (j + .5) * s, s * .19, 0, P2); x.fill(); } }, { side: T.DoubleSide });
const lace = c => cloth('lace' + c, 256, 64, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(150,120,160,.34)'; for (let i = 0; i < 8; i++) { const u = (i + .5) * w / 8; for (const [a, b, r] of [[0, .30, 5], [-9, .47, 3.4], [9, .47, 3.4], [0, .62, 3.4], [16, .74, 2.6]]) { x.beginPath(); x.arc(u + a, h * (1 - b), r, 0, P2); x.fill(); } } }, { side: T.DoubleSide });

/* 一张网格：f(u, v) 给出位置 */
function sheet(nu, nv, f, closed = false) {
  const p = [], uv = [], q = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; q.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(q); g.computeVertexNormals();
  if (closed) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j, b = nu * (nv + 1) + j, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, ...v); n.setXYZ(b, ...v); } }
  return g;
}
const uvs = (g, a, b) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; };
/* 沿发箍立起来的一圈荷叶边：w 高，n 个褶，lean 向后倒多少，两头渐收 */
const frill = (X, Y, a0, a1, w, n, amp, lean, sc = 0, rep = n / 4) => uvs(sheet(n * 14, 5, (u, v) => {
  const a = a0 + (a1 - a0) * u, t = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u * .96 + .02))), .45), r = w * t * v * (1 + sc * Math.abs(Math.sin(u * Math.PI * n * 2)) * v);
  return [Math.cos(a) * (X + r), Math.sin(a) * (Y + r), Math.sin(u * P2 * n) * amp * t * Math.pow(v, 1.2) + lean * v * t];
}), rep, 1);
/* 一圈花边：花结和蝴蝶结底下用 */
const ruff = (r0, r1, n, amp, z = 0, sc = .06) => uvs(sheet(n * 12, 4, (u, v) => { const a = u * P2, r = (r0 + (r1 - r0) * v) * (1 + sc * v * Math.cos(a * n * 2)); return [Math.cos(a) * r, Math.sin(a) * r, z + Math.sin(a * n) * amp * v]; }, true), n / 4, 1);

/* 挺括的缎面蝴蝶结瓣：从结往 +x 展开，宽 1；上角高、下角低，靠近结的地方收出褶 */
const wing = once.bind(null, 'wing', () => {
  const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position;
  const U = g.attributes.uv; for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (x + 1) / 2, o = Math.pow(u, .8), up = .13 + o * .60, dn = .13 + o * .40; U.setXY(i, u, .5 + y * .5); const Y = y > 0 ? y * up : y * dn;
    const fold = (Math.cos(y * 11) * .5 + Math.cos(y * 5 + 1) * .5) * Math.pow(1 - u, 1.3) * .10, th = .06 + .17 * Math.sin(Math.PI * Math.min(1, .12 + u * .9));
    p.setXYZ(i, u * (1 - .10 * (1 - Math.abs(y)) * u) + .04 * o * (y > 0 ? y : 0), Y + .06 * u, z * th + fold * Math.sign(z || 1) * Math.min(1, Math.abs(z) * 2.5));
  }
  g.computeVertexNormals(); return g;
});
/* 缎面的褶：从结往外散开的深浅线条 */
const pleats = c => cloth('pleat' + c, 512, 512, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); const dk = mix(c, '#3d4a72', .42), lt = mix(c, '#ffffff', .6); for (const [v, l, t, k] of [[.16, .62, 20, dk], [.27, .50, 16, lt], [.36, .74, 22, dk], [.47, .46, 14, lt], [.55, .60, 20, dk], [.66, .66, 16, lt], [.74, .52, 22, dk], [.86, .58, 16, dk]]) { const g = x.createLinearGradient(0, 0, w * l, 0); g.addColorStop(0, k); g.addColorStop(.35, k + 'b0'); g.addColorStop(1, k + '00'); x.fillStyle = g; x.beginPath(); x.moveTo(0, h * v - t); x.quadraticCurveTo(w * l * .5, h * v - t * .6, w * l, h * v); x.quadraticCurveTo(w * l * .5, h * v + t * .6, 0, h * v + t); x.fill(); } }, { shade: '#c9b3cc' });
const tail = () => once('tail', () => uvs(sheet(4, 14, (u, v) => { const w = .10 + .13 * v, x = (u - .5) * 2 * w; return [x + Math.sin(v * 5) * .035, -v * (1 - .10 * (1 - Math.abs(u - .5) * 2) * (v > .95 ? 1 : 0)), Math.sin(v * 6 + 1) * .03 + Math.cos(u * 6) * .012]; }), .36, 1));
function satin(k, m, dark, w, { p = [0, 0, 0], r = [0, 0, 0], tilt = .06, tails = 0, spread = .30, wide = 1 } = {}) {
  const h = w / 2;
  k.at(p, r, 1);
  if (tails) { k.add(tail(), m, [h * .06, -h * .04, -h * .03], [0, 0, spread], h * tails); k.add(tail(), m, [-h * .06, -h * .04, -h * .03], [0, 0, -spread], [-h * tails, h * tails, h * tails]); }
  k.add(wing(), m, [0, 0, 0], [0, -.14, tilt], [h, h * wide, h]); k.add(wing(), m, [0, 0, 0], [0, .14, -tilt], [-h, h * wide, h]);
  k.add(ball(1, 18, 14), dark, [0, h * .02, h * .02], [0, 0, 0], [h * .12, h * .17, h * .15]); k.at(); return k;
}

/* 女仆发带：白荷叶边 + 深色缎带，两边打小结 */
export function maid(c) {
  const k = kit(), d = mix(c, '#7d3b58', .1); hoop(k, WHITE, .0052);
  k.add(frill(.110, .127, .30, Math.PI - .30, .040, 13, .0062, -.006, .10), lace('#fffcfa'), [0, 0, -.004]);
  k.add(frill(.111, .128, .42, Math.PI - .42, .022, 13, .0050, .010, .08), lace('#ffffff'), [0, 0, .005]);
  const L = []; for (let i = 0; i <= 24; i++) { const a = .22 + (Math.PI - .44) * i / 24; L.push([Math.cos(a) * .1155, Math.sin(a) * .1325, .010]); } k.add(tube(L, .0034, 48, 8), paint(c), [0, 0, 0], [0, 0, 0], [1, 1, 1.5]);
  for (const s of [-1, 1]) satin(k, both(c), paint(d), .074, { p: [s * .1185, .026, .004], r: [0, s * 1.30, 0], tails: 1.9, spread: .22 });
  return out(k);
}
/* 双层荷叶边发带，侧边一个大蝴蝶结 */
export function ruffled(c) {
  const k = kit(), dk = c === INK, a = dk ? '#f6b6cc' : mix(c, '#ffffff', .55), b = dk ? '#33272f' : c; hoop(k, b, .0056);
  k.add(frill(.110, .127, .16, Math.PI - .16, .036, 11, .0066, -.010, .14), lace(b), [0, 0, -.006]);
  k.add(frill(.110, .127, .20, Math.PI - .20, .026, 11, .0058, .002, .10), both(a), [0, 0, 0]);
  k.add(frill(.111, .128, .26, Math.PI - .26, .013, 15, .0040, .010, .10), lace('#ffffff'), [0, 0, .005]);
  satin(k, both(b), paint(mix(b, '#7d3b58', .12)), .112, { p: [.094, .104, .016], r: [-.10, .55, -.80], tails: 1.3, spread: .34 });
  k.add(ball(.0085, 14, 10), paint(dk ? PEARL : GOLD, { rim: '#fff' }), [.0995, .1075, .030]);
  return out(k);
}
/* 超大缎面蝴蝶结 */
export const bigbow = c => { const k = kit(), m = pleats(c), d = paint(mix(c, '#5d6d8a', .14)); hoop(k, c, .0066); satin(k, m, d, .385, { p: [0, .140, .010], r: [-.14, 0, 0], tilt: .06 }); return out(k); };
/* 两瓣立起来的蝴蝶结 */
export const upbow = c => { const k = kit(), m = pleats(c), d = paint(mix(c, '#5a5a8a', .16)); hoop(k, c, .0062); satin(k, m, d, .215, { p: [0, .136, .004], r: [-.12, 0, 0], tilt: .74, wide: .82 }); return out(k); };
/* 毛绒熊耳 + 荷叶边蝴蝶结 */
export function bear(c) {
  const k = kit(), m = paint(c), b = mix(c, '#ffffff', .22), t = both(b), L = [];
  for (let i = 0; i <= 26; i++) { const a = -.16 + (Math.PI + .32) * i / 26; const q = Math.max(0, .55 - Math.sin(a)) / .77; L.push([Math.cos(a) * .113 * (1 - .15 * q * q), Math.sin(a) * .130, 0]); } k.add(tube(L, .0112, 60, 12), m, [0, 0, 0], [0, 0, 0], [1, 1, 1.35]);
  for (const s of [-1, 1]) { k.add(ball(1, 26, 20), m, [s * .106, .106, -.004], [0, 0, -s * .72], [.043, .043, .017]); k.add(ball(1, 22, 16), paint(mix(c, '#fff0ea', .45)), [s * .106, .106, .0045], [0, 0, -s * .72], [.029, .029, .012]); }
  k.at([0, .160, .008], [-.14, 0, 0], 1);
  for (let i = 0; i < 2; i++) k.add(ruff(.010, .058 - i * .012, 9, .0065, -.004 + i * .006, .10), t, [0, .004, 0], [0, 0, i * .3], [1.28, .74, 1]);
  k.at(); satin(k, paint(c), paint(mix(c, '#7d3b58', .14)), .150, { p: [0, .152, .022], r: [-.14, 0, 0], tilt: .16 });
  satin(k, paint(b), paint(mix(c, '#7d3b58', .10)), .056, { p: [.082, .102, .021], r: [0, .30, -.72], tails: 1.5 }); return out(k);
}
/* 毛边大草帽 */
export function straw(c) {
  const k = kit(), R = rng(17), N = 96;
  const w1 = cloth('straw' + c, 1024, 512, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); const r = rng(3); for (let j = 0; j < 26; j++) { const y = j * h / 26; x.fillStyle = `rgba(150,112,60,${.10 + .08 * (j % 2)})`; x.fillRect(0, y, w, h / 60); for (let i = 0; i < 150; i++) { const X = r() * w, l = 5 + r() * 9; x.strokeStyle = r() < .5 ? 'rgba(255,250,232,.55)' : 'rgba(165,125,72,.34)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X, y + 3); x.lineTo(X + l, y + h / 26 - 2); x.stroke(); } } }, { side: T.DoubleSide, shade: '#dcb9a0' });
  const wave = a => .030 * Math.sin(a * 2 + .9) + .016 * Math.sin(a * 3 + 2.2), brim = (a, v, d = 0) => { const r = .128 + (.292 - .128) * v, z = Math.cos(a); return [Math.sin(a) * r, .012 - .030 * v * v + wave(a) * v * v + .026 * v * v * Math.max(0, z) + d, Math.cos(a) * r * 1.02 - .004]; };
  k.add(uvs(sheet(N, 10, (u, v) => brim(u * P2, v), true), 3, .55), w1);
  // 帽檐里面绣的字
  const L = []; for (let i = 0; i <= 150; i++) { const t = i / 150, a = .62 - t * 1.24, q = t * P2 * 7, loop = Math.sin(q), v = .62 + .13 * loop + .05 * Math.sin(q * .5), p = brim(a + .030 * Math.cos(q), v, -.0022); L.push(p); } k.add(tube(L, .0019, 420, 5), paint(INK));
  k.add(sheet(N, 14, (u, v) => { const a = u * P2, t = v * Math.PI / 2, r = Math.pow(Math.cos(t), .62); return [Math.sin(a) * .1285 * r, .010 + Math.pow(Math.sin(t), .85) * .122, Math.cos(a) * .1315 * r - .004]; }, true), w1);
  const B = []; for (let i = 0; i < 48; i++) { const a = i / 48 * P2; B.push([Math.sin(a) * .1305, .030 + .003 * Math.sin(a * 2), Math.cos(a) * .1335 - .004]); } k.add(tube(B, .0040, 120, 8, true), paint(INK)); k.bow(INK, .050, { p: [.1310, .030, .020], r: [0, 1.4, 0], tails: 1.1 });
  const f = [], q = []; for (let i = 0; i < 460; i++) { const a = R() * P2, v = .955 + R() * .05, b = brim(a, v), l = .018 + R() * .030, s = (R() - .5) * .9, w = .0021, o = f.length / 3, ex = Math.sin(a + s), ez = Math.cos(a + s), dy = (R() - .5) * .016; f.push(b[0] - Math.cos(a) * w, b[1], b[2] + Math.sin(a) * w, b[0] + Math.cos(a) * w, b[1], b[2] - Math.sin(a) * w, b[0] + ex * l, b[1] + dy, b[2] + ez * l); q.push(o, o + 1, o + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.setIndex(q); g.computeVertexNormals(); k.add(g, both(mix(c, '#fff6dc', .3)));
  return out(k);
}
/* 过生日的纸皇冠 */
export function paper(c) {
  const k = kit(), n = 9, m = paint(c, { side: T.DoubleSide, rim: '#fff0c0' }), X = .1135, Z = .1280;
  k.add(sheet(n * 24, 8, (u, v) => { const a = u * P2, t = (u * n + .5) % 1, s = Math.abs(t - .5) * 2, peak = .040 + .050 * Math.pow(1 - s, .55) * (1 - .15 * s), y = v * peak, o = 1 + .10 * y / .07; return [Math.sin(a) * X * o, y, Math.cos(a) * Z * o]; }, true), m);
  const ring = (y, r, cc) => { const L = []; for (let i = 0; i < 48; i++) { const a = i / 48 * P2; L.push([Math.sin(a) * (X * (1 + .10 * y / .07) + .0006), y, Math.cos(a) * (Z * (1 + .10 * y / .07) + .0006)]); } k.add(tube(L, r, 120, 6, true), paint(cc)); };
  ring(.0035, .0018, mix(c, '#ffffff', .55)); ring(.0270, .0012, mix(c, '#ffffff', .55));
  for (let i = 0; i < n; i++) { const a = i / n * P2, y = .0920, o = 1 + .10 * y / .07; k.add(ball(.0082, 14, 10), m, [Math.sin(a) * X * o, y, Math.cos(a) * Z * o], [0, a, 0], [1, 1, .55]); const b = a + Math.PI / n, y2 = .0152; k.add(ball(.0042, 10, 8), paint(i % 2 ? '#ffffff' : '#ff9fb8'), [Math.sin(a) * X * 1.022, y2, Math.cos(a) * Z * 1.022], [0, a, 0], [1, 1, .5]); k.add(ball(.0030, 8, 6), paint('#ffffff'), [Math.sin(b) * X * 1.022, y2, Math.cos(b) * Z * 1.022], [0, b, 0], [1, 1, .5]); }
  return out(k);
}
/* 白花边红波点缎带，夹在头侧 */
export function polka(c) {
  const k = kit(), m = dots(c, '#fffafa', 7); k.add(ruff(.012, .055, 10, .0060, -.010, .08), lace('#ffffff'), [0, .004, 0]);
  satin(k, m, paint(mix(c, '#7d3b58', .12)), .132, { p: [0, 0, 0], tilt: .30, tails: 1.75, spread: .20 }); return out(k);
}
/* 褶边花结，垂两条缎带 */
export function rosette(c) {
  const k = kit(), d = mix(c, '#3b2440', .18), s = both(c);
  for (const x of [-1, 1]) k.add(ribbon([[x * .008, -.020, -.002], [x * .012, -.055, .001], [x * .009, -.090, -.003], [x * .015, -.128, .001], [x * .012, -.160, -.002]], .0135, .0016), paint(d));
  k.add(ruff(.010, .043, 12, .0050, -.004, .05), s); k.add(ruff(.008, .034, 11, .0045, .002, .05), lace('#fff6ea')); k.add(ruff(.006, .024, 9, .0040, .008, .05), s);
  k.add(ball(.0088, 16, 12), paint(PEARL, { rim: '#fff' }), [0, 0, .013], [0, 0, 0], [1, 1, .7]); for (let i = 0; i < 6; i++) { const a = i / 6 * P2; k.add(ball(.0034, 10, 8), paint(GOLD), [Math.cos(a) * .0125, Math.sin(a) * .0125, .012]); } return out(k);
}
/* 白兔玩偶，拎着一只耳朵 */
export function bunny(c, lean = 0) {
  const k = kit(), m = paint(c, { rim: '#fff' }), g = paint(mix(c, '#8d7a86', .55)), y0 = -.150; k.at([Math.sign(lean) * .026, 0, .026], [0, 0, lean], .92);
  for (const s of [-1, 1]) k.add(ball(1, 20, 16), m, [s * .026, y0 + .092, -.004], [0, 0, -s * .12], [.0155, .066, .0105]);
  k.add(ball(1, 26, 20), m, [0, y0, 0], [0, 0, 0], [.054, .048, .042]); k.add(ball(1, 26, 20), m, [0, y0 - .092, 0], [0, 0, 0], [.044, .058, .034]);
  for (const s of [-1, 1]) { k.add(ball(1, 16, 12), m, [s * .058, y0 - .082, .004], [0, 0, s * .62], [.0150, .046, .0150]); k.add(ball(1, 16, 12), m, [s * .024, y0 - .182, .006], [0, 0, s * .10], [.0175, .060, .0165]); k.add(ball(.0052, 12, 9), g, [s * .020, y0 + .006, .0385], [0, 0, 0], [1, 1, .5]); }
  k.add(ball(1, 12, 9), g, [0, y0 - .010, .0410], [0, 0, 0], [.0075, .0055, .0040]); for (const r of [-.75, .75]) k.add(cyl(.0012, .0012, .022, 6), g, [0, y0 - .098, .0345], [0, 0, r]);
  return out(k);
}
