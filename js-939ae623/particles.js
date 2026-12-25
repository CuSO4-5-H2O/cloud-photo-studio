/* 空气里飘的东西：花瓣、雪、星星、金粉、泡泡、萤火虫 */
import * as T from 'three';
import { step } from './assets.js';
export const FALL = {
  petal: { zh: '花瓣', n: 200, size: .062, v: .34 }, snow: { zh: '飘雪', n: 420, size: .036, v: .30 }, star: { zh: '星星', n: 90, size: .060, v: .24 },
  spark: { zh: '金粉', n: 260, size: .075, v: .06, add: 1 }, bubble: { zh: '泡泡', n: 70, size: .15, v: -.16 }, fly: { zh: '萤火虫', n: 70, size: .10, v: -.02, add: 1 }
};
const loader = new T.TextureLoader();
const pic = n => { const t = loader.load(new URL('../tex/' + n + '.png', import.meta.url).href); t.colorSpace = T.SRGBColorSpace; return t; };
const draw = f => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); f(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const radial = (x, r, L) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const [a, c] of L) g.addColorStop(a, c); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
const tex = {
  petal: () => pic('petal'), star: () => pic('star'), spark: () => pic('spark'),
  snow: () => draw(x => radial(x, 62, [[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,255,255,.85)'], [1, 'rgba(240,246,255,0)']])),
  fly: () => draw(x => radial(x, 62, [[0, 'rgba(255,255,230,1)'], [.14, 'rgba(255,248,170,.95)'], [.4, 'rgba(210,255,150,.30)'], [1, 'rgba(180,255,150,0)']])),
  bubble: () => draw(x => { radial(x, 58, [[0, 'rgba(255,255,255,.02)'], [.72, 'rgba(230,240,255,.10)'], [.90, 'rgba(255,214,240,.42)'], [.97, 'rgba(205,232,255,.75)'], [1, 'rgba(255,255,255,0)']]); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, 42, 3.5, 4.4); x.stroke(); x.beginPath(); x.arc(0, 0, 42, .5, .75); x.stroke(); })
};
export function particles(kind) {
  const K = FALL[kind], add = K.add;
  const m = new T.MeshBasicMaterial({ map: tex[kind](), transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, ...(add ? { blending: T.AdditiveBlending, color: kind === 'spark' ? '#ffe7b0' : '#ffffff' } : { alphaTest: .02 }) });
  const o = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, K.n); o.frustumCulled = false; o.renderOrder = 45; o.count = 0;
  let s = 5 * 97 + kind.length * 31; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const R = Array.from({ length: K.n }, () => [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()]), d = new T.Object3D(), box = [8.5, 5.2, 5.6];
  return { mesh: o, update(t, camera, amount, center) {
    o.count = Math.round(K.n * amount); o.visible = o.count > 0; if (!o.visible) return;
    for (let i = 0; i < o.count; i++) {
      const r = R[i], sp = K.v * (.7 + .6 * r[3]); let y = (r[1] - t * sp / box[1]) % 1; if (y < 0) y += 1;
      const w = Math.sin(t * (.8 + r[4]) + r[5] * 6.3), wander = kind === 'fly' ? .5 : .18;
      d.position.set(center.x + (r[0] - .5) * box[0] + w * wander, center.y + .75 + (y - .5) * box[1] + (kind === 'fly' ? .25 * Math.sin(t * .7 + r[0] * 9) - .6 : 0), center.z + (r[2] - .5) * box[2]);
      const tw = add ? .3 + .7 * Math.max(0, Math.sin(t * (1.2 + 2 * r[3]) + r[5] * 9)) : 1;
      d.scale.setScalar(Math.max(1e-4, K.size * (.5 + r[4]) * step(0, .08, y) * (1 - step(.92, 1, y)) * tw));
      if (kind === 'petal') d.rotation.set(t * (1 + r[3]) + r[5] * 6, t * (.7 + r[4]) + r[0] * 6, w); else { d.quaternion.copy(camera.quaternion); d.rotateZ(kind === 'star' ? w * .5 + r[5] : 0); }
      d.updateMatrix(); o.setMatrixAt(i, d.matrix);
    }
    o.instanceMatrix.needsUpdate = true;
  } };
}
