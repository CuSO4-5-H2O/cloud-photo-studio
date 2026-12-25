/* 小手工台：把简单形状拼成卡通小物件。配饰和摆件都用它做 */
import * as T from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon } from './assets.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const mats = new Map();
const cached = (key, make) => { let m = mats.get(key); if (!m) { m = make(); m.userData.shared = true; mats.set(key, m); } return m; };
/* 卡通材质、发光材质、半透明材质，同色只建一个 */
export const paint = (color, o = {}) => cached('t' + color + JSON.stringify(o), () => toon({ color, ...o }));
export const lit = color => cached('l' + color, () => { const m = new T.MeshBasicMaterial({ color, toneMapped: false }); m.userData.self = 1; m.userData.base = m.color.clone(); return m; });
export const flat = (color, o = {}) => cached('f' + color + JSON.stringify(o), () => { const m = new T.MeshBasicMaterial({ color, toneMapped: false, ...o }); m.userData.base = m.color.clone(); return m; });
export const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
const ink = cached('ink', () => { const m = toon({ color: '#7a4a5c', side: T.BackSide }); m.isOutline = true; m.outlineWidthMode = 'worldCoordinates'; m.outlineWidthFactor = .0011; m.outlineColorFactor.set('#8a5468'); m.outlineLightingMixFactor = .6; m.userData = {}; m.update(0); return m; });

const loader = new T.TextureLoader();
const pic = cached('glowpic', () => { const m = new T.SpriteMaterial({ map: loader.load(new URL('../tex/glow.png', import.meta.url).href), blending: T.AdditiveBlending, depthWrite: false, transparent: true }); m.userData.self = 1; return m; });
/* 灯周围的一圈光晕 */
export function halo(color, size, p = [0, 0, 0], a = .8) {
  const m = cached('halo' + color + a, () => { const q = pic.clone(); q.color.set(color).multiplyScalar(a); q.userData = { self: 1 }; return q; });
  const s = new T.Sprite(m); s.scale.setScalar(size); s.position.set(...p); s.userData.nobox = 1; s.renderOrder = 40; return s;
}

/* ---------- 形状 ---------- */
export const ball = (r = 1, w = 22, h = 16) => new T.SphereGeometry(r, w, h);
export const lathe = (pts, seg = 36) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg);
export const tube = (pts, r, seg = 40, rad = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), closed), seg, r, rad, closed);
export const cyl = (a, b, h, seg = 28) => new T.CylinderGeometry(a, b, h, seg);
export const box = (x, y, z, r = .12) => { // 圆角方块
  const k = Math.min(x, y, z) * r, s = new T.Shape(), w = x / 2 - k, h = y / 2 - k;
  s.moveTo(-w, -h - k); s.lineTo(w, -h - k); s.absarc(w, -h, k, -Math.PI / 2, 0); s.lineTo(w + k, h); s.absarc(w, h, k, 0, Math.PI / 2); s.lineTo(-w, h + k); s.absarc(-w, h, k, Math.PI / 2, Math.PI); s.lineTo(-w - k, -h); s.absarc(-w, -h, k, Math.PI, Math.PI * 1.5);
  return solid(s, z - 2 * k, k, k * .999, 3, 5);
};
function solid(shape, depth, bevel, size = bevel, seg = 4, curve = 10) {
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: size, bevelOffset: -size, bevelSegments: seg, curveSegments: curve });
  g.translate(0, 0, -depth / 2); return toCreasedNormals(g, .95);
}
export const starG = (R = 1, d = .2, k = .5, n = 5) => { const s = new T.Shape(); for (let i = 0; i <= n * 2; i++) { const r = i % 2 ? R * k : R, a = i / n * Math.PI + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return solid(s, R * d * .2, R * d, R * .12, 3); };
export const heartG = (R = 1, d = .3) => { const s = new T.Shape(); s.moveTo(0, -R * .95); s.bezierCurveTo(-R * .35, -R * .55, -R * 1.08, -R * .15, -R, R * .38); s.bezierCurveTo(-R * .94, R * .92, -R * .25, R * 1.02, 0, R * .48); s.bezierCurveTo(R * .25, R * 1.02, R * .94, R * .92, R, R * .38); s.bezierCurveTo(R * 1.08, -R * .15, R * .35, -R * .55, 0, -R * .95); return solid(s, R * d * .25, R * d, R * .26, 5, 14); };
/* 弯月：沿圆弧走，两端渐细 */
export const moonG = (R = 1, d = .22) => { const N = 48, M = 18, pos = [], idx = [], a0 = Math.PI * .30; for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + u * (Math.PI * 2 - a0 * 2), w = Math.pow(Math.sin(Math.PI * u), .72) * R * .27 + R * .004, c = R * (.98 - .27 * Math.pow(Math.sin(Math.PI * u), .72)); for (let j = 0; j < M; j++) { const q = j / M * Math.PI * 2, r = c + Math.cos(q) * w; pos.push(Math.cos(a) * r, Math.sin(a) * r, Math.sin(q) * w * d * 3.4); } } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const A = i * M + j, B = i * M + (j + 1) % M, C = A + M, D = B + M; idx.push(A, C, B, B, C, D); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
/* 鼓鼓的蝴蝶结的一瓣，从结往 +x 方向展开，宽 1 */
const loopG = (() => { let g; return () => { if (g) return g; g = new T.SphereGeometry(1, 26, 18); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (x + 1) / 2, h = .20 + .80 * Math.pow(u, .75); p.setXYZ(i, u * (1 - .10 * (1 - y * y) * u), y * h * .52 + u * .05, z * (.16 + .30 * Math.sin(Math.PI * Math.min(1, u * 1.05))) - .06 * Math.cos(y * 5) * (1 - u)); } g.computeVertexNormals(); return g; }; })();
const tailG = (() => { let g; return () => { if (g) return g; const s = new T.Shape(); s.moveTo(-.10, 0); s.lineTo(.10, 0); s.quadraticCurveTo(.16, -.5, .24, -1); s.lineTo(.02, -.86); s.lineTo(-.20, -1); s.quadraticCurveTo(-.13, -.5, -.10, 0); g = solid(s, .03, .015, .015, 2, 8); return g; }; })();

/* 沿路径铺开的布条：宽 w（沿 x），厚 t */
export function ribbon(pts, w, t) {
  const N = pts.length, M = 14, pos = [], idx = [], T0 = V(), n = V();
  for (let i = 0; i < N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)]; T0.set(0, b[1] - a[1], b[2] - a[2]).normalize(); n.set(0, -T0.z, T0.y); if (n.z < 0) n.negate();
    for (let j = 0; j < M; j++) { const q = j / M * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), x = Math.sign(c) * Math.pow(Math.abs(c), .45) * w / 2, y = Math.sign(s) * Math.pow(Math.abs(s), .8) * t / 2; pos.push(pts[i][0] + x, pts[i][1] + n.y * y, pts[i][2] + n.z * y); }
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  for (const [o, f] of [[0, 0], [(N - 1) * M, 1]]) for (let j = 1; j < M - 1; j++) f ? idx.push(o, o + j, o + j + 1) : idx.push(o, o + j + 1, o + j);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* ---------- 拼装：同一种材质并成一个网格 ---------- */
export function kit() {
  const parts = new Map(), m4 = new T.Matrix4(), e = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion(); let base = new T.Matrix4();
  const K = {
    /* 之后加的零件都放进这个位置 */
    at(p = [0, 0, 0], r = [0, 0, 0], s = 1) { base = new T.Matrix4().compose(V(...p), q.setFromEuler(e.set(...r)).clone(), Array.isArray(s) ? V(...s) : V(s, s, s)); return K; },
    add(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
      m4.compose(V(...p), q.setFromEuler(e.set(...r)), Array.isArray(s) ? V(...s) : V(s, s, s)).premultiply(base);
      const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m4);
      for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (m4.determinant() < 0) for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const t = a.array[(i + 1) * n + j]; a.array[(i + 1) * n + j] = a.array[(i + 2) * n + j]; a.array[(i + 2) * n + j] = t; } }
      if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); return K;
    },
    /* 蝴蝶结 w 是总宽 */
    bow(color, w, { p = [0, 0, 0], r = [0, 0, 0], tails = 1, knot = null } = {}) {
      const old = base, L = new T.Matrix4().compose(V(...p), q.setFromEuler(e.set(...r)).clone(), V(1, 1, 1)); base = old.clone().multiply(L);
      const m = paint(color), dark = paint(mix(color, '#7d3b58', .12)), h = w / 2;
      if (tails) { K.add(tailG(), dark, [h * .05, -h * .05, -h * .06], [-.10, 0, .42], h * .95 * tails); K.add(tailG(), dark, [-h * .05, -h * .05, -h * .06], [-.10, 0, -.42], [-h * .95 * tails, h * .95 * tails, h * .95 * tails]); }
      K.add(loopG(), m, [0, 0, 0], [0, -.12, .06], h); K.add(loopG(), m, [0, 0, 0], [0, .12, -.06], [-h, h, h]);
      K.add(ball(1, 16, 12), knot ? paint(knot) : dark, [0, 0, h * .05], [0, 0, 0], [h * .16, h * .20, h * .17]); base = old; return K;
    },
    /* 五瓣小花 */
    flower(color, r, { p = [0, 0, 0], r: rot = [0, 0, 0], mid = '#ffd77a', n = 5 } = {}) {
      const old = base, L = new T.Matrix4().compose(V(...p), q.setFromEuler(e.set(...rot)).clone(), V(1, 1, 1)); base = old.clone().multiply(L); const m = paint(color);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .3; K.add(ball(1, 12, 8), m, [Math.cos(a) * r * .58, Math.sin(a) * r * .58, 0], [0, 0, a], [r * .50, r * .40, r * .16]); }
      K.add(ball(1, 12, 8), paint(mid), [0, 0, r * .10], [0, 0, 0], [r * .26, r * .26, r * .18]); base = old; return K;
    },
    done({ line = true, cast = true } = {}) {
      const G = new T.Group();
      for (const [mat, L] of parts) {
        if (L.some(g => !g.attributes.uv)) for (const g of L) g.deleteAttribute('uv');
        const o = new T.Mesh(L.length > 1 ? mergeGeometries(L) : L[0], mat), t = !!mat.isMToonMaterial;
        o.castShadow = cast && t && !mat.transparent; if (mat.transparent) o.renderOrder = 20; G.add(o);
        if (line && t && !mat.transparent) { const l = new T.Mesh(o.geometry, ink); l.name = 'deco__line'; l.userData.nobox = 1; G.add(l); }
      }
      return G;
    }
  };
  return K;
}
export const model = (scene, o = {}) => ({ scene, ...o, dispose() { scene.traverse(q => { if (q.isMesh && !q.userData.keep) q.geometry.dispose(); }); } });
/* 固定的随机数，每次打开都长一样 */
export const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/* 发箍：贴着头发绕过头顶 */
export const hoop = (k, c, r = .0048, X = .112, Y = .1285) => { const L = []; for (let i = 0; i <= 26; i++) { const a = -.22 + (Math.PI + .44) * i / 26; const q = Math.max(0, .55 - Math.sin(a)) / .77; L.push([Math.cos(a) * X * (1 - .13 * q * q), Math.sin(a) * Y, 0]); } return k.add(tube(L, r, 52, 8), paint(c), [0, 0, 0], [0, 0, 0], [1, 1, 1.9]); };
