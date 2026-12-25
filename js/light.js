/* 光影：每个预设是一整套参数，选了之后每一项都能再调 */
const base = () => ({
  key: { c: '#fff4ee', i: 1, az: 16, el: 28 }, amb: { c: '#ffe9ea', i: 1 }, rim: { c: '#ffe2c4', i: .15 }, sideL: { c: '#ff8ac0', i: 0 }, sideR: { c: '#7cc8ff', i: 0 },
  sky: null, tint: '#ffffff', shadow: .35,
  pat: { k: 'none', c: '#ffe2ae', i: .8, size: 1, soft: .3, ang: 0, x: 0, y: 0, d: '#a994cf' },
  shaft: { i: 0, c: '#fff0cf' }, bokeh: { i: 0, c: '#ffe0b0', size: 1 }, cone: { i: 0, c: '#fff2d8', c2: '#ffb3d1' }, halo: { i: 0, c: '#ffe9d2', r: 1 },
  glow: .22, dof: 0, haze: { i: 0, c: '#ffe9e6' }, vig: .12, warm: 0, sat: 1, con: 1, bri: 1, grain: 0,
  fall: { petal: 0, snow: 0, star: 0, spark: 0, bubble: 0, fly: 0 }
});
const merge = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object') merge(a[k] ??= {}, b[k]); else a[k] = b[k]; return a; };
const P = (zh, o) => ({ zh, o });
export const LIGHTS = {
  film:   P('影片原光', { glow: .16, fall: { petal: .25 } }),
  morning: P('清晨', { sky: 'gold', key: { c: '#fff1dc', i: 1.02, az: 42, el: 24 }, amb: { c: '#ffe6f0', i: 1.05 }, rim: { c: '#ffd59a', i: .6 }, tint: '#fff8f0', shaft: { i: .6, c: '#ffe3b0' }, bokeh: { i: .20, c: '#ffe2b4', size: .8 }, haze: { i: .20, c: '#ffeadb' }, glow: .30, warm: .18, fall: { spark: .35 } }),
  dusk:   P('黄昏', { sky: 'sunset', key: { c: '#ffdcbd', i: 1, az: -58, el: 13 }, amb: { c: '#d7a9ea', i: 1.5 }, rim: { c: '#ff9a5c', i: 1.1 }, tint: '#ffcbc6', shadow: .6, shaft: { i: .42, c: '#ffb27c' }, bokeh: { i: .22, c: '#ffb27a', size: 1 }, haze: { i: .16, c: '#ffb3a8' }, glow: .36, warm: .30, vig: .22 }),
  moon:   P('月夜', { sky: 'night', key: { c: '#dfe3ff', i: .74, az: 38, el: 42 }, amb: { c: '#9c98ea', i: 1.45 }, rim: { c: '#a9c6ff', i: 1.1 }, tint: '#6f80c6', shadow: .6, halo: { i: .55, c: '#c3ccff', r: 1 }, shaft: { i: .16, c: '#c4d4ff' }, bokeh: { i: .18, c: '#cfdcff', size: .8 }, glow: .42, vig: .36, warm: -.05, fall: { star: .10, spark: .25 } }),
  window: P('窗格光', { sky: 'gold', key: { c: '#ffeed8', i: .98, az: 34, el: 30 }, amb: { c: '#ecdcf4', i: 1.1 }, rim: { c: '#ffd59a', i: .35 }, pat: { k: 'window', c: '#ffe3ae', i: .90, size: 1.15, soft: .22, ang: -.10, d: '#ab96cf' }, shaft: { i: .22, c: '#ffe3ac' }, glow: .30, warm: .16, vig: .2, fall: { spark: .4 } }),
  blinds: P('百叶窗', { key: { c: '#ffeedb', i: .98, az: 46, el: 24 }, amb: { c: '#ead3ee', i: 1.1 }, pat: { k: 'blinds', c: '#ffdfa6', i: .9, size: 1.1, soft: .22, ang: -.16, d: '#a890c6' }, glow: .28, warm: .22, vig: .24 }),
  leaves: P('树影', { sky: 'day', key: { c: '#fff4dc', i: 1, az: 28, el: 50 }, amb: { c: '#e4efe6', i: 1.1 }, rim: { c: '#fff0b8', i: .45 }, pat: { k: 'leaves', c: '#fff3c8', i: .66, size: 1, soft: .46, d: '#b4c3dc' }, shaft: { i: .36, c: '#fff4cc' }, bokeh: { i: .26, c: '#e9f3b0', size: .9 }, glow: .28, warm: .06, fall: { petal: .12 } }),
  spot:   P('舞台追光', { sky: 'night', key: { c: '#fff3ea', i: .66, az: 8, el: 58 }, amb: { c: '#a594e0', i: 1.1 }, rim: { c: '#ffc4ea', i: 1.3 }, sideL: { c: '#ff7ac0', i: .20 }, sideR: { c: '#79b6ff', i: .20 }, tint: '#6f68b4', shadow: .6, pat: { k: 'spot', c: '#fff3e4', i: .9, size: 1.3, soft: .30, d: '#6a62b0' }, cone: { i: .8, c: '#fff0d8', c2: '#ff9fd0' }, halo: { i: .30, c: '#ffe6e0', r: .8 }, bokeh: { i: .20, c: '#ffc4e4', size: .8 }, glow: .48, vig: .42, fall: { spark: .55 } }),
  neon:   P('霓虹', { sky: 'galaxy', key: { c: '#ffe6fb', i: .50, az: 0, el: 30 }, amb: { c: '#a994f0', i: 1.15 }, rim: { c: '#6fe4ff', i: 1.5 }, sideL: { c: '#ff4fa8', i: .42 }, sideR: { c: '#38c6ff', i: .42 }, tint: '#7a5fc0', shadow: .5, halo: { i: .45, c: '#ff9fdc', r: 1 }, bokeh: { i: .55, c: '#ff8ad2', size: 1.15 }, glow: .55, vig: .38, sat: 1.04, haze: { i: .10, c: '#a77af0' } }),
  candle: P('烛光', { sky: 'night', key: { c: '#ffdcb8', i: .72, az: -14, el: 6 }, amb: { c: '#a383bd', i: 1.25 }, rim: { c: '#ff9b52', i: .8 }, tint: '#8a77b8', shadow: .6, halo: { i: .45, c: '#ffbe7a', r: .9 }, bokeh: { i: .50, c: '#ffbe78', size: 1 }, glow: .48, warm: .25, vig: .46, fall: { spark: .3 } }),
  snow:   P('初雪', { sky: 'eve', key: { c: '#f6f4ff', i: .92, az: 20, el: 44 }, amb: { c: '#cfd6ff', i: 1.25 }, rim: { c: '#e2ecff', i: .6 }, tint: '#d6dbfb', haze: { i: .26, c: '#e3e6fb' }, bokeh: { i: .30, c: '#ffdcae', size: .9 }, glow: .36, warm: -.08, fall: { snow: .8 } }),
  sakura: P('花瓣雨', { sky: 'pink', key: { c: '#fff3ee', i: 1, az: 26, el: 34 }, amb: { c: '#ffdbe6', i: 1.15 }, rim: { c: '#ffc7d8', i: .6 }, tint: '#fff0f4', pat: { k: 'leaves', c: '#ffeef0', i: .45, size: 1.15, soft: .55, d: '#cfb0d6' }, shaft: { i: .30, c: '#ffe2e6' }, bokeh: { i: .30, c: '#ffc3d6', size: 1.1 }, glow: .34, haze: { i: .12, c: '#ffe3ea' }, fall: { petal: .9 } }),
  water:  P('水波光', { sky: 'day', key: { c: '#f6fbff', i: .98, az: 10, el: 60 }, amb: { c: '#cfe6ff', i: 1.2 }, rim: { c: '#c8f0ff', i: .6 }, tint: '#d9ecff', pat: { k: 'water', c: '#f0fcff', i: .72, size: 1, soft: .3, d: '#93b4e4' }, glow: .34, warm: -.12, fall: { bubble: .6 } }),
  prism:  P('棱镜彩虹', { key: { c: '#fff6f0', i: .96, az: 30, el: 34 }, amb: { c: '#efe2f6', i: 1.1 }, pat: { k: 'prism', c: '#ffffff', i: .85, size: .8, soft: .35, ang: .55, d: '#c4b5de' }, bokeh: { i: .22, c: '#ffd9f0', size: .8 }, glow: .32, vig: .18, fall: { spark: .3 } }),
  aurora: P('极光', { sky: 'aurora', key: { c: '#e6fbf4', i: .76, az: 30, el: 46 }, amb: { c: '#93a6ee', i: 1.45 }, rim: { c: '#8effd8', i: 1.0 }, tint: '#6d93c0', shadow: .5, halo: { i: .45, c: '#bff5e6', r: 1 }, bokeh: { i: .24, c: '#a6ffe0', size: .8 }, glow: .45, vig: .34, warm: -.05, fall: { snow: .25, fly: .2 } }),
  firefly: P('萤火虫夜', { sky: 'eve', key: { c: '#e9e9ff', i: .74, az: -30, el: 40 }, amb: { c: '#a3a2e6', i: 1.4 }, rim: { c: '#e3ffa8', i: .8 }, tint: '#8488c8', shadow: .5, halo: { i: .35, c: '#e6f7b8', r: .9 }, bokeh: { i: .40, c: '#dfff9c', size: .7 }, glow: .50, vig: .40, fall: { fly: .9 } })
};
export const lightOf = k => ({ k, ...merge(base(), LIGHTS[k].o) });
export const PATS = { none: '没有', window: '拱窗', blinds: '百叶窗', leaves: '树影', stars: '星星', hearts: '爱心', water: '水波', prism: '彩虹', spot: '圆形追光' };
/* 旧存档里缺的项目用默认值补上 */
export const fillLight = l => merge(base(), l || {});
