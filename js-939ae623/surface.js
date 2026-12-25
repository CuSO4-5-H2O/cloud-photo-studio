/* 能站东西的表面：把布景里朝上的三角形按格子存好，拖动时只查手指经过的几格，不用每次翻遍整个布景 */
import * as T from 'three';
const C = .5, H = 10, N = Math.round(2 * H / C), cell = v => Math.floor((v + H) / C);
export class Surface {
  constructor(meshes) {
    const P = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), e = new T.Vector3(); this.grid = Array.from({ length: N * N }, () => []); this.top = -1e9; this.low = 1e9;
    for (const o of meshes) {
      if (o.userData.billboard || o.userData.nobox) continue; const g = o.geometry, p = g.attributes.position, ix = g.index, count = ix ? ix.count : p.count, side = o.material.side, M = o.matrixWorld;
      for (let i = 0; i + 2 < count; i += 3) {
        const [i0, i1, i2] = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2]; a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1); c.fromBufferAttribute(p, i2);
        n.subVectors(c, b).cross(e.subVectors(a, b)).normalize().transformDirection(M); if (Math.abs(n.y) < .72 || (side === T.FrontSide && n.y < 0) || (side === T.BackSide && n.y > 0)) continue;
        a.applyMatrix4(M); b.applyMatrix4(M); c.applyMatrix4(M); const x0 = cell(Math.min(a.x, b.x, c.x)), x1 = cell(Math.max(a.x, b.x, c.x)), z0 = cell(Math.min(a.z, b.z, c.z)), z1 = cell(Math.max(a.z, b.z, c.z)); if (x1 < 0 || z1 < 0 || x0 >= N || z0 >= N) continue;
        const k = P.length; P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); this.top = Math.max(this.top, a.y, b.y, c.y); this.low = Math.min(this.low, a.y, b.y, c.y);
        for (let z = Math.max(0, z0); z <= Math.min(N - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) this.grid[z * N + x].push(k);
      }
    }
    this.P = new Float32Array(P);
  }
  /* 射线碰到的第一块，返回距离；没碰到返回 Infinity */
  cast(ray, far = 16) {
    const { origin: o, direction: d } = ray; let t0 = 0, t1 = far;
    if (Math.abs(d.y) > 1e-6) { const u = (this.top + .01 - o.y) / d.y, v = (this.low - .01 - o.y) / d.y; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } else if (o.y > this.top + .01 || o.y < this.low - .01) return Infinity;
    for (const k of ['x', 'z']) { if (Math.abs(d[k]) < 1e-9) { if (Math.abs(o[k]) >= H) return Infinity; continue; } const u = (-H - o[k]) / d[k], v = (H - o[k]) / d[k]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    if (t0 > t1) return Infinity;
    const lim = v => Math.max(0, Math.min(N - 1, v)); let x = lim(cell(o.x + d.x * (t0 + 1e-6))), z = lim(cell(o.z + d.z * (t0 + 1e-6))), best = Infinity; const sx = Math.sign(d.x), sz = Math.sign(d.z), edge = (i, s) => -H + (i + (s > 0 ? 1 : 0)) * C;
    for (let g = 0; g < 4 * N; g++) {
      for (const k of this.grid[z * N + x]) { const t = this.hit(k, o, d); if (t < best) best = t; }
      const tx = sx ? (edge(x, sx) - o.x) / d.x : Infinity, tz = sz ? (edge(z, sz) - o.z) / d.z : Infinity, t = Math.min(tx, tz);
      if (best <= t || t > t1) break; if (tx < tz) x += sx; else z += sz; if (x < 0 || z < 0 || x >= N || z >= N) break;
    }
    return best <= far ? best : Infinity;
  }
  hit(k, o, d) {
    const P = this.P, ax = P[k], ay = P[k + 1], az = P[k + 2], e1x = P[k + 3] - ax, e1y = P[k + 4] - ay, e1z = P[k + 5] - az, e2x = P[k + 6] - ax, e2y = P[k + 7] - ay, e2z = P[k + 8] - az;
    const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) return Infinity;
    const f = 1 / det, sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = f * (sx * px + sy * py + sz * pz); if (u < -1e-6 || u > 1.000001) return Infinity;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d.x * qx + d.y * qy + d.z * qz); if (v < -1e-6 || u + v > 1.000001) return Infinity;
    const t = f * (e2x * qx + e2y * qy + e2z * qz); return t > 1e-4 ? t : Infinity;
  }
}
