/* 天空：和影片一样的渐变画法，多画了几种（晚霞、月夜、星河、极光） */
import * as T from 'three';
export const SKIES = {
  gold:   { zh: '金色清晨', p: ['#a4c3f0', '#c6cff2', '#f7d2de', '#ffd9b8', '#ffe8bd'], sun: [.785, .405], tint: '#ffffff' },
  day:    { zh: '晴朗白天', p: ['#7fb4f0', '#9ccaf7', '#c3dffb', '#ecdff5', '#ffe6e4'], sun: [.80, .33], stars: 30, tint: '#ffffff' },
  pink:   { zh: '粉紫黄昏', p: ['#96b0f0', '#bdb8f1', '#e9c0e6', '#ffcbd6', '#ffe6d2'], sun: [.70, .36], stars: 60, tint: '#ffffff' },
  dawn:   { zh: '2027 黎明', p: ['#7f9ae4', '#b3a4e8', '#f0a9ce', '#ffbea6', '#ffe5b0'], sun: [.735, .455], stars: 90, tint: '#ffffff' },
  sunset: { zh: '火烧云', p: ['#6a6cc4', '#b678c4', '#f5839c', '#ff9f77', '#ffd48a'], sun: [.735, .462], stars: 30, tint: '#ffcdb4', glow: 1.5 },
  eve:    { zh: '蓝调时刻', p: ['#4c62bd', '#7a78cd', '#c18cc9', '#f3a9b4', '#ffd3a8'], stars: 160, tint: '#c3bdee' },
  night:  { zh: '月夜', p: ['#141c4e', '#22307a', '#3a4b9c', '#6675bd', '#a9a6d8'], moon: [.71, .378], stars: 520, tint: '#7285cc' },
  galaxy: { zh: '星河', p: ['#120f3a', '#2a2066', '#4d3a94', '#8a5bb4', '#dd93c4'], stars: 1100, river: 1, tint: '#8d7cc8' },
  aurora: { zh: '极光', p: ['#0f1a45', '#173264', '#1f5a80', '#3b8d9d', '#93c9c4'], stars: 480, aurora: 1, tint: '#7fa6c4' }
};
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const soft = (x, X, Y, a, b, c, o) => { x.save(); x.translate(X, Y); x.scale(1, b / a); const g = x.createRadialGradient(0, 0, 0, 0, 0, a); g.addColorStop(0, `rgba(${c},${o})`); g.addColorStop(.5, `rgba(${c},${o * .36})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(-a, -a, 2 * a, 2 * a); x.restore(); };
const cache = {};
export function skyTexture(k) {
  if (cache[k]) return cache[k];
  const S = SKIES[k], c = document.createElement('canvas'), W = 2048, H = 1024; c.width = W; c.height = H;
  const x = c.getContext('2d'), rnd = rng(9), hz = .5, g = x.createLinearGradient(0, H * (hz - .20), 0, H * (hz + .03));
  S.p.forEach((q, i) => g.addColorStop(i / (S.p.length - 1), q)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (S.river) for (let i = 0; i < 150; i++) { const u = rnd(), X = W * (.50 + .42 * u), Y = H * (.28 + .20 * u + (rnd() - .5) * .07); soft(x, X, Y, 40 + 80 * rnd(), 22 + 40 * rnd(), ['255,190,230', '170,190,255', '255,230,240'][i % 3], .10 + .10 * rnd()); }
  if (S.aurora) for (let j = 0; j < 3; j++) for (let i = 0; i < 260; i++) { const u = i / 260, X = W * (.48 + .50 * u), b = H * (.44 - .035 * j) + 26 * Math.sin(u * 9 + j * 2) + 12 * Math.sin(u * 23 + j), h = 70 + 55 * Math.sin(u * 14 + j * 3) ** 2; const q = x.createLinearGradient(0, b - h, 0, b); q.addColorStop(0, 'rgba(150,170,255,0)'); q.addColorStop(.7, `rgba(${['140,255,214', '170,230,255', '214,170,255'][j]},.16)`); q.addColorStop(1, 'rgba(160,255,220,0)'); x.fillStyle = q; x.fillRect(X - 5, b - h, 10, h); }
  for (let i = 0; i < 26; i++) soft(x, rnd() * W, H * (hz - .17 + .17 * rnd()), 200 + 260 * rnd(), 4 + 9 * rnd(), '255,255,255', (S.stars > 200 ? .04 : .14) + .12 * rnd());
  for (let i = 0; i < (S.stars || 0); i++) { const X = rnd() * W, Y = H * (hz - .32 + .30 * rnd() ** 1.15), r = .5 + 1.2 * rnd() ** 3; x.fillStyle = `rgba(255,${250 - 20 * rnd() | 0},${225 + 30 * rnd() | 0},${.35 + .6 * rnd()})`; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); if (r > 1.35) soft(x, X, Y, 9, 9, '255,245,255', .45); }
  const at = S.sun || S.moon;
  if (S.sun) { const G = S.glow || 1; soft(x, at[0] * W, at[1] * H, 300 * G, 170 * G, '255,238,200', .6); soft(x, at[0] * W, at[1] * H, 90 * G, 72 * G, '255,250,232', .9); x.fillStyle = 'rgba(255,253,244,.95)'; x.beginPath(); x.arc(at[0] * W, at[1] * H, 17 * G, 0, 7); x.fill(); }
  if (S.moon) { const X = at[0] * W, Y = at[1] * H; soft(x, X, Y, 210, 180, '214,222,255', .50); soft(x, X, Y, 70, 66, '255,250,235', .75); const q = x.createRadialGradient(X - 8, Y - 8, 2, X, Y, 27); q.addColorStop(0, '#fffdf2'); q.addColorStop(1, '#ffe9c4'); x.fillStyle = q; x.beginPath(); x.arc(X, Y, 26, 0, 7); x.fill(); x.fillStyle = 'rgba(240,205,170,.35)'; for (const [a, b, r] of [[-8, 4, 5], [7, -6, 4], [5, 10, 3]]) { x.beginPath(); x.arc(X + a, Y + b, r, 0, 7); x.fill(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return cache[k] = t;
}
