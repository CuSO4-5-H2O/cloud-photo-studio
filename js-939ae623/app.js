/* 云上照相馆：页面的主程序。S 是整张画面的数据，所有操作都是改 S，再让舞台照着摆 */
import { Stage } from './stage.js';
import { OUTFITS, RACKS, MATCH, CLIPPED, NECK, GIRL_ACTS, HANDS_BUSY, CATS, CAT_ACTS, FACES, SETS, STUDIO, PROPS, RATIOS } from './catalog.js';
import { LIGHTS, lightOf, fillLight, PATS } from './light.js';
import { SKIES } from './sky.js';
import { FALL } from './particles.js';
import { SLOTS, WEAR, CATSLOTS, CATWEAR } from './wear.js';
import { DECO, DECO_CATS, SEATS } from './deco.js';
import { TEMPLATES } from './templates.js';
import * as store from './store.js';
import { $, el, icon, btn, picture, thumb, grid, chips, row, slider, pct, deg, cm, colors, toggle, fold, toast, dialog } from './ui.js';

const copy = v => JSON.parse(JSON.stringify(v)), narrow = matchMedia('(max-width:900px)'), touch = matchMedia('(pointer:coarse)').matches;
const NICE = ['#ffffff', '#ffe2b4', '#ffb3c8', '#ff8ac0', '#c8a8ff', '#a9cdf5', '#7cc8ff', '#b6ecd6'];
let S, sel = null, tab = 'tpl', sub = 'act', slot = { girl: 'head', cat: 'head' }, st, hist = [], at = -1, touched = false, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const openFold = new Set(['f-main', 'f-fall']);

/* ---------- 数据 ---------- */
const item = (id = sel) => S.items.find(i => i.id === id);
const uid = () => { let n = 1; while (S.items.some(i => i.id === 'i' + n)) n++; return 'i' + n; };
const nameOf = d => d.kind === 'girl' ? OUTFITS[d.key] : d.kind === 'cat' ? CATS[d.key].zh : (d.kind === 'prop' ? PROPS : DECO)[d.key].zh;
const picOf = d => d.kind + ':' + d.key;
const known = d => d.kind === 'girl' ? OUTFITS[d.key] : d.kind === 'cat' ? CATS[d.key] : d.kind === 'prop' ? PROPS[d.key] : DECO[d.key];
/* 旧存档或别处来的数据：缺的补上，不认识的去掉 */
function clean(v) {
  const s = { v: 1, name: '未命名', set: 'dawn', studio: 'pink', ratio: '16:9', play: true, ...copy(v) };
  if (!SETS[s.set]) s.set = 'dawn'; if (!RATIOS[s.ratio]) s.ratio = '16:9'; if (!STUDIO[s.studio]) s.studio = 'pink';
  s.light = fillLight(s.light); s.items = (s.items || []).filter(d => d && known(d)); const c = SETS[s.set]; s.cam = { p: c.cam, t: c.at, fov: 30, roll: 0, ...s.cam };
  return s;
}
function commit() { // 记一步，可以撤销
  touched = true; const j = JSON.stringify(S); if (j === hist[at]) return;
  hist.splice(at + 1); hist.push(j); if (hist.length > 80) hist.shift(); at = hist.length - 1; store.keep(S); undoState();
}
const sameStep = () => { if (at >= 0) hist[at] = JSON.stringify(S); touched = true; store.keep(S); }; // 转镜头、播放暂停不单独占一步
function step(n) { const j = hist[at + n]; if (!j) return; at += n; const was = S; S = JSON.parse(j); S.play = was.play; if (S.set === was.set && S.name === was.name) S.cam = was.cam; /* 撤销摆放时镜头不跟着跳 */ if (!item()) sel = null; store.keep(S); show(); undoState(); }
function load(v, msg) { S = clean(v); if (still) S.play = false; sel = null; show(); commit(); if (msg) toast(msg, at > 0 ? ['撤销', () => step(-1)] : null); }
function undoState() { $('b-undo').disabled = at <= 0; $('b-redo').disabled = at >= hist.length - 1; }
/* 整张重摆，并刷新两侧 */
function show() { fit(); st.select(sel); st.sync(S); if (document.activeElement !== $('name')) $('name').value = S.name; panel(); inspect(); under(); playState(); }
const one = d => { const it = st.items.get(d.id), job = it ? it.sync(d) : st.sync(S); st.pickFocus(); st.setDetails(); st.dirty(); return job; };
const move = d => { const it = st.items.get(d.id); if (!it) return one(d); it.place(d); st.pickFocus(); st.dirty(); }; // 只挪位置，不重新检查衣服和配饰
let lq = 0; const light = () => { lq ||= requestAnimationFrame(() => { lq = 0; st.syncLight(S.light); }); }; // 拖滑块时一帧只算一次

/* ---------- 选中和增删 ---------- */
function choose(id, go) {
  const was = item(), had = sel; sel = id; st.select(id); const d = item(); if (d && (was?.kind !== d.kind)) sub = d.kind === 'girl' || d.kind === 'cat' ? 'act' : 'look';
  if (narrow.matches && go) document.body.classList.add('adj');
  if (d?.kind === 'girl') lead = id; if (had !== id || go) { inspect(true); under(); if (narrow.matches) tabs(); if (tab === 'girl' || tab === 'cat') panel(); }
}
const free = (x, z, r) => !S.items.some(i => Math.hypot(i.x - x, i.z - z) < r && !DECO[i.key]?.float && i.key !== 'rug');
function spot(kind, key) { // 点一下素材时放在哪里
  const c = SETS[S.set], base = c.y || 0, ax = c.at[0], def = kind === 'prop' ? PROPS[key] : DECO[key];
  if (kind === 'girl') { if (free(c.girl[0], c.girl[2], .35)) return { x: c.girl[0], y: c.girl[1], z: c.girl[2], home: 1 }; // 再来一位：在旁边找一块空地，不站进邮筒、柜台和猫里
    const at = (x, z) => st.floorAt(x, z, c.girl[1] + 2.4), L = []; for (const dx of [.62, -.62, .85, -.85, 1.15, -1.15, 1.5, -1.5, 2, -2]) for (const dz of [0, -.25, .3, -.55, .6]) L.push([c.girl[0] + dx, c.girl[2] + dz, Math.abs(dx) + Math.abs(dz) * .7]);
    const room = ([x, z]) => { let r = 1; for (const i of S.items) if (!DECO[i.key]?.float && i.key !== 'rug') r = Math.min(r, Math.hypot(i.x - x, i.z - z) / (i.kind === 'girl' ? .58 : i.kind === 'cat' ? .5 : .45)); const f = st.floorAt(x, z, c.girl[1] + 1.1); for (const [a, b] of [[0, 0], [.24, 0], [-.24, 0], [0, .22], [0, -.22]]) if (at(x + a, z + b) - f > .25) r = Math.min(r, .3); return r; };
    const best = L.map(q => [room(q), q]).sort((a, b) => b[0] - a[0] || a[1][2] - b[1][2])[0][1]; return drop(best[0], best[1], c.girl[1]); }
  if (kind === 'cat') { for (const p of c.cats) if (free(p[0], p[2], .3)) return { x: p[0], y: p[1], z: p[2], ry: Math.round(p[3] * 57.3) }; for (const dx of [.1, -1.15, 1.15, -1.6, 1.6]) if (free(ax + dx, .85, .32)) return drop(ax + dx, .85, base); }
  if (kind === 'deco' && def.float) return { x: ax + (key === 'string' || key === 'bunting' || key === 'starlight' ? 0 : S.items.filter(i => DECO[i.key]?.float).length % 2 ? 1.05 : -1.05), y: base + def.y, z: def.z ?? -.5 };
  if (key === 'arch') return { x: ax, y: base, z: -.45 }; if (key === 'rainbow') return { x: ax, y: base, z: -2.6 };
  const raise = def?.y || 0, L = def?.big || /cloud_island|number|mailbox/.test(key) ? [[-1.7, -.5], [1.7, -.5], [-2.5, -.9], [2.5, -.9], [0, -1.3]] : [[-1.1, .55], [1.1, .55], [-1.45, .05], [1.45, .05], [0, 1.05], [-.55, 1.05], [.55, 1.05], [-1.9, .3], [1.9, .3]];
  for (const r of [.52, .36]) for (const [x, z] of L) if (free(ax + x, z, r)) return drop(ax + x, z, base, raise);
  return drop(ax + (Math.random() - .5) * 2, .9, base, raise);
}
const drop = (x, z, base, raise = 0) => ({ x, z, y: st.floorAt(x, z, base + 1.1) + raise });
function add(kind, key, p) {
  if (S.items.length >= 60) return toast('舞台上已经有 60 样东西了，先收走几样');
  const q = p || spot(kind, key) || { x: 0, y: 0, z: .8 }, c = SETS[S.set], d = { id: uid(), kind, key, x: +q.x.toFixed(3), y: +q.y.toFixed(3), z: +q.z.toFixed(3), ry: q.ry || 0, s: 1 };
  if (kind === 'girl') Object.assign(d, q.home && c.act ? { act: c.act, seat: c.seat || 'none' } : { act: 'idle_smile' }, { wear: {} }), change(d, key);
  if (kind === 'cat') Object.assign(d, { act: 'sit:idle', wear: {} });
  if (kind === 'prop') d.s = PROPS[key].s; if (kind === 'deco') d.col = DECO[key].cols[0];
  S.items.push(d); choose(d.id, false); st.sync(S); commit(); if (kind === 'girl' && S.items.filter(i => i.kind === 'girl').length > 4) toast('人物多了画面会变慢，导出不受影响');
}
function remove(id = sel) { const d = item(id); if (!d) return; S.items = S.items.filter(i => i.id !== id); if (sel === id) choose(null); else if (tab === 'girl' || tab === 'cat') panel(); st.sync(S); commit(); inspect(); toast('收走了「' + nameOf(d) + '」', ['撤销', () => step(-1)]); }
function twin(id = sel) { const d = item(id); if (!d) return; const n = { ...copy(d), id: uid(), x: d.x + .45, z: d.z + .1 }; delete n.lock; S.items.push(n); choose(n.id); st.sync(S); commit(); }
function nudge(dx, dy, dz) { const d = item(); if (!d || d.lock) return; const a = Math.atan2(st.camera.position.x - st.orbit.target.x, st.camera.position.z - st.orbit.target.z), c = Math.cos(a), s = Math.sin(a); d.x = lim(d.x + dx * c + dz * s, 8); d.z = lim(d.z - dx * s + dz * c, 8); d.y = Math.max(-1, Math.min(6, d.y + dy)); move(d); later(); }
const spin = a => { const d = item(); if (!d || d.lock) return; d.ry = wrap((d.ry || 0) + a); move(d); later(); };
const lim = (v, m) => +Math.max(-m, Math.min(m, v)).toFixed(3);
let lt; const later = () => { clearTimeout(lt); lt = setTimeout(() => { commit(); if (sub === 'pos') inspect(); }, 350); };

/* ---------- 镜头 ---------- */
function shot(k) {
  const c = SETS[S.set]; if (k === 'all') { S.cam = { p: [...c.cam], t: [...c.at], fov: 30, roll: 0 }; return aimed(); }
  const d = item()?.kind === 'girl' || item()?.kind === 'cat' ? item() : S.items.find(i => i.kind === 'girl') || S.items.find(i => i.kind === 'cat'); if (!d) return toast('先放一个人物或一只猫');
  const cat = d.kind === 'cat', [h, y] = (cat ? { full: [.80, .25], half: [.52, .32], face: [.36, .36] } : { full: [2.05, .90], half: [1.02, 1.26], face: [.58, 1.50] })[k], s = d.s || 1, low = d.act === 'sit' && !cat ? .43 : 0;
  const a = Math.max(-1.3, Math.min(1.3, Math.atan2(st.camera.position.x - st.orbit.target.x, st.camera.position.z - st.orbit.target.z))), r = RATIOS[S.ratio], fov = k === 'face' ? 24 : 28, H = Math.max(h, (cat ? h * 1.15 : h * .62) / r) * s, D = H / 2 / Math.tan(fov * Math.PI / 360), t = [d.x, d.y + (y - low) * s, d.z], e = k === 'full' ? .10 : .05;
  S.cam = { t, p: [t[0] + Math.sin(a) * D * Math.cos(e), t[1] + Math.sin(e) * D, t[2] + Math.cos(a) * D * Math.cos(e)], fov, roll: 0 }; aimed();
}
function aimed() { still ? st.syncCam(S.cam) : st.flyTo(S.cam); sameStep(); if (!sel) inspect(); }

/* ---------- 顶栏、素材栏 ---------- */
const TABS = [['tpl', '模板'], ['girl', '人物'], ['cat', '猫咪'], ['deco', '装饰'], ['prop', '道具'], ['set', '场景'], ['light', '光影']];
function top() {
  $('tools').append(btn('undo', '撤销', () => step(-1), { id: 'b-undo' }), btn('redo', '重做', () => step(1), { id: 'b-redo' }), btn('help', '怎么用', help, { id: 'b-help', class: 'hp' }), btn('folder', '我的场景', mine, { id: 'b-mine', text: '我的场景', class: 't' }), btn('save', '保存这张', keepScene, { id: 'b-save', text: '保存', class: 't' }), btn('out', '导出图片', exporter, { id: 'b-out', text: '导出图片', class: 'main' }));
  $('name').addEventListener('input', () => { S.name = $('name').value; }); $('name').addEventListener('change', () => { S.name = $('name').value.trim() || '未命名'; $('name').value = S.name; commit(); }); $('name').addEventListener('keydown', e => { if (e.key === 'Enter') $('view').focus(); });
}
function tabs() {
  const adj = document.body.classList.contains('adj'), T = [...(narrow.matches ? [['sel', sel ? '调整' : '镜头']] : []), ...TABS];
  $('tabs').replaceChildren(...T.map(([k, zh]) => el('button', { type: 'button', id: 'tab-' + k, class: k === 'sel' ? 'sel' : '', 'aria-selected': String(k === 'sel' ? adj : k === tab && !(narrow.matches && adj)), role: 'tab', onclick: () => { document.body.classList.toggle('adj', k === 'sel'); if (k !== 'sel') { tab = k; panel(true); } else inspect(true); tabs(); } }, icon(k === 'sel' ? 'tune' : k), zh)));
  $('tabs').setAttribute('role', 'tablist');
}
const goods = (kind, list) => list.map(([k, zh]) => thumb(kind + ':' + k, zh, () => { if (!dragged) add(kind, k); }, { title: touch ? null : '点一下放进来，或者拖到舞台上', data: { 'data-drag': kind + ':' + k } }));
/* 衣服架：按类别分开，上面一排可以只看一类 */
let rack = '';
const closet = (make, again) => [chips('哪一类衣服', [['', '全部'], ...RACKS.map(r => [r[0], r[0]])], rack, k => { rack = k; again(); }), ...RACKS.filter(r => !rack || r[0] === rack).flatMap(([zh, o]) => [el('h3', {}, zh), grid(3, ...make(Object.entries(o)))])];
/* 左边点衣服是给台上的人换，不会多出一个人；要多一位得点“再请一位上台” */
let lead = null; const girls = () => S.items.filter(i => i.kind === 'girl');
const target = () => { const G = girls(); return G.find(d => d.id === sel) || G.find(d => d.id === lead) || G.find(d => !d.off) || G[0]; };
const marks = () => { const k = target()?.key; for (const b of document.querySelectorAll('#panel [data-fit]')) b.setAttribute('aria-pressed', String(b.dataset.fit === k)); };
async function dress(k, d = target()) {
  if (!d) return add('girl', k); if (d.off) delete d.off; if (d.key === k) { if (sel !== d.id) choose(d.id); return; }
  change(d, k); lead = d.id; const job = one(d); commit(); if (sel !== d.id) choose(d.id); else inspect(); if (girls().length > 1) panel(); else marks();
  const B = [...document.querySelectorAll('[data-fit="' + k + '"]')]; B.forEach(b => b.classList.add('wait')); try { await job; } finally { document.querySelectorAll('.wait[data-fit="' + k + '"]').forEach(b => b.classList.remove('wait')); }
}
function another() { const on = new Set(girls().map(d => d.key)), k = Object.keys(OUTFITS).find(k => !on.has(k)) || 'sailor', n = girls().length; add('girl', k); if (girls().length > n) toast('又来了一位，点衣服就给这一位换', ['撤销', () => step(-1)]); }
/* 换衣服：上一套自带的头饰摘下来，新一套的戴上；自己挑的不动 */
function change(d, k) { const w = d.wear ??= {}; for (const s in w) if (w[s]?.own) delete w[s]; for (const [s, v] of Object.entries(MATCH[k] || {})) if (!w[s]) w[s] = { ...v, own: 1 }; d.key = k; if (d.act === 'dance_fan' && k !== 'qipao') d.act = 'idle_smile'; }
function panel(topOf) {
  const P = $('panel'), y = topOf ? 0 : P.scrollTop, K = [];
  if (tab === 'tpl') K.push(el('h2', { class: 'k' }, '挑一张开始'), el('p', { class: 'hint' }, '每张都搭好了，进去以后样样能改。'), grid(2, ...Object.entries(TEMPLATES).map(([k, f]) => { const v = f(); return thumb('tpl:' + k, v.name, () => load(v, '换成了「' + v.name + '」')); }), thumb('set:studio', '空舞台', () => load({ name: '新的画面', set: 'studio', studio: 'pink', light: lightOf('film'), items: [] }, '清空了，从头搭吧'))));
  if (tab === 'girl') { const G = girls(), t = target();
    K.push(el('h2', { class: 'k' }, G.length ? '换衣服' : '请人物上台'), el('p', { class: 'hint' }, !G.length ? '点一套衣服，人物就穿着它上台。' : G.length > 1 ? '先选给哪一位换，再点衣服。' : '点一套，台上的人物马上换上。'));
    if (G.length > 1) K.push(el('ul', { class: 'items who2' }, ...G.map(d => el('li', { class: d === t ? 'on' : '' }, el('button', { type: 'button', class: 'go', 'aria-pressed': String(d === t), onclick: () => { lead = d.id; choose(d.id); } }, picture(picOf(d)), nameOf(d)), btn('del', '收走「' + nameOf(d) + '」', () => remove(d.id))))));
    K.push(...closet(L => L.map(([k, zh]) => thumb('girl:' + k, zh, () => { if (!dragged) dress(k); }, { on: t?.key === k, data: { 'data-drag': 'girl:' + k, 'data-fit': k } })), () => panel(true)));
    if (G.length) K.push(el('div', { class: 'more1' }, el('p', { class: 'hint' }, '想要两个人同框？'), el('button', { type: 'button', class: 'alt', id: 'p-more', onclick: another }, '再请一位上台'))); }
  if (tab === 'cat') K.push(el('h2', { class: 'k' }, '请猫上台'), el('p', { class: 'hint' }, '已经在台上的，点一下就选中它。人物选“抱一只猫”时，猫会自己到怀里。'), grid(2, ...Object.entries(CATS).map(([k, v]) => thumb('cat:' + k, v.zh, () => { if (dragged) return; const d = S.items.find(i => i.kind === 'cat' && i.key === k); if (!d) return add('cat', k); choose(d.id); toast('「' + v.zh + '」已经在台上了，帮你选中了'); }, { on: S.items.some(i => i.kind === 'cat' && i.key === k), data: { 'data-drag': 'cat:' + k } }))));
  if (tab === 'deco') K.push(el('h2', { class: 'k' }, '小装饰'), ...DECO_CATS.flatMap(c => [el('h3', {}, c === '灯' ? '灯和蜡烛' : c), grid(3, ...goods('deco', Object.entries(DECO).filter(([, v]) => v.cat === c).map(([k, v]) => [k, v.zh])))]));
  if (tab === 'prop') K.push(el('h2', { class: 'k' }, '影片里的道具'), grid(3, ...goods('prop', Object.entries(PROPS).map(([k, v]) => [k, v.zh]))));
  if (tab === 'set') { K.push(el('h2', { class: 'k' }, '换布景'), wide(grid(2, ...Object.entries(SETS).map(([k, v]) => thumb('set:' + k, v.zh, () => setTo(k), { on: S.set === k })))));
    if (S.set === 'studio') K.push(el('h3', {}, '背景纸的颜色'), el('div', { class: 'cols' }, ...Object.entries(STUDIO).map(([k, v]) => el('button', { type: 'button', class: 'dot', style: { background: `linear-gradient(${v[0]},${v[1]})` }, 'aria-label': '背景 ' + k, 'aria-pressed': String(S.studio === k), onclick: () => { S.studio = k; st.sync(S); commit(); panel(); } })))); }
  if (tab === 'light') lights(K);
  P.replaceChildren(...K); P.scrollTop = y;
}
const wide = g => (g.classList.add('wide'), g);
function setTo(k) { // 换布景：人和猫跟着换到新位置，东西按相对位置搬过去
  const a = SETS[S.set], b = SETS[k]; if (a === b) return; const g = S.items.filter(i => i.kind === 'girl'), c = S.items.filter(i => i.kind === 'cat'), dx = b.girl[0] - a.girl[0], dz = b.girl[2] - a.girl[2], dy = (b.y || 0) - (a.y || 0);
  for (const d of S.items) { d.x = lim(d.x + dx, 8); d.y += dy; d.z = lim(d.z + dz, 8); }
  if (g[0]) { [g[0].x, g[0].y, g[0].z] = b.girl; g[0].ry = 0; if (b.act === 'sit') { g[0].act = 'sit'; g[0].seat = 'none'; } else if (a.act === 'sit' && g[0].act === 'sit') g[0].act = 'idle_smile'; }
  c.slice(0, 2).forEach((d, i) => { [d.x, d.y, d.z] = b.cats[i]; d.ry = Math.round(b.cats[i][3] * 57.3); });
  S.set = k; S.cam = { p: [...b.cam], t: [...b.at], fov: 30, roll: 0 }; st.sync(S); commit(); panel(); inspect(); under();
}
function lights(K) {
  const L = S.light, done = commit, F = (id, title, ...k) => { const d = fold(id, title, openFold.has(id), ...k); d.addEventListener('toggle', () => openFold[d.open ? 'add' : 'delete'](id)); return d; };
  const sl = (id, zh, o, k, r, fmt = pct) => slider('l-' + id, zh, r, o[k], v => { o[k] = v; light(); }, done, fmt), co = (id, zh, o, k, list = NICE) => colors('l-' + id, zh, list, o[k], v => { o[k] = v; light(); }, done);
  K.push(el('h2', { class: 'k' }, '打光'), el('p', { class: 'hint' }, '先挑一种光，再往下细调。'), wide(grid(2, ...Object.entries(LIGHTS).map(([k, v]) => thumb('light:' + k, v.zh, () => { S.light = lightOf(k); light(); commit(); panel(); }, { on: L.k === k })))));
  K.push(F('f-main', '主光：颜色、强弱、方向', co('kc', '', L.key, 'c', ['#ffffff', '#fff1dc', '#ffdcb8', '#ffc4d8', '#dfe3ff', '#d8f3ff', '#e6fbf4']), sl('ki', '强弱', L.key, 'i', [0, 1.4, .01]), sl('ka', '从左到右', L.key, 'az', [-90, 90, 1], deg), sl('ke', '从低到高', L.key, 'el', [4, 85, 1], deg), sl('sh', '影子深浅', L, 'shadow', [0, 1, .01])));
  K.push(F('f-pat', '投在身上的光影', chips('光影花纹', Object.entries(PATS), L.pat.k, k => { L.pat.k = k; if (k !== 'none' && L.pat.i < .3) L.pat.i = .8; light(); commit(); panel(); }), ...(L.pat.k === 'none' ? [] : [co('pc', '亮处', L.pat, 'c', ['#ffffff', '#ffe3ae', '#fff3c8', '#ffd0e0', '#d6ecff']), co('pd', '暗处', L.pat, 'd', ['#a994cf', '#93b4e4', '#b4c3dc', '#d8a9b8', '#6a62b0']), sl('pi', '强弱', L.pat, 'i', [0, 1, .01]), sl('ps', '大小', L.pat, 'size', [.4, 2.5, .01]), sl('pf', '柔和', L.pat, 'soft', [.05, .9, .01]), sl('pr', '旋转', L.pat, 'ang', [-1.6, 1.6, .01], v => Math.round(v * 57.3) + '°'), sl('px', '左右挪', L.pat, 'x', [-1.5, 1.5, .01], cm), sl('py', '上下挪', L.pat, 'y', [-1.5, 1.5, .01], cm)])));
  K.push(F('f-fall', '飘在空中的', ...Object.entries(FALL).map(([k, v]) => sl('f-' + k, v.zh, L.fall, k, [0, 1, .01]))));
  K.push(F('f-beam', '光束、追光、光斑', sl('si', '斜照的光束', L.shaft, 'i', [0, 1, .01]), co('sc', '', L.shaft, 'c'), sl('ci', '舞台追光', L.cone, 'i', [0, 1, .01]), co('cc', '', L.cone, 'c'), sl('bi', '虚化光斑', L.bokeh, 'i', [0, 1, .01]), sl('bs', '光斑大小', L.bokeh, 'size', [.4, 2, .01]), co('bc', '', L.bokeh, 'c')));
  K.push(F('f-side', '补光和彩灯', sl('ai', '四周的补光', L.amb, 'i', [0, 2, .01]), co('ac', '', L.amb, 'c'), sl('hi', '脸前的柔光', L.halo, 'i', [0, 1, .01]), co('hc', '', L.halo, 'c'), sl('ri', '边缘的亮边', L.rim, 'i', [0, 2, .01]), co('rc', '', L.rim, 'c'), sl('li', '左边彩灯', L.sideL, 'i', [0, 1, .01]), co('lc', '', L.sideL, 'c'), sl('di', '右边彩灯', L.sideR, 'i', [0, 1, .01]), co('dc', '', L.sideR, 'c')));
  K.push(F('f-sky', '天空和整体颜色', S.set === 'studio' ? el('p', { class: 'hint' }, '影棚用的是背景纸，颜色在“场景”里换。') : chips('天空', [['', '布景自带'], ...Object.entries(SKIES).map(([k, v]) => [k, v.zh])], L.sky || '', k => { L.sky = k || null; light(); commit(); panel(); }), co('tc', '染色', L, 'tint', ['#ffffff', '#ffe9ee', '#ffcbc6', '#d9ecff', '#d6dbfb', '#6f80c6'])));
  K.push(F('f-look', '画面质感', sl('v1', '亮度', L, 'bri', [.6, 1.5, .01]), sl('v2', '对比', L, 'con', [.7, 1.4, .01]), sl('v3', '鲜艳', L, 'sat', [0, 1.6, .01]), sl('v4', '冷暖', L, 'warm', [-.6, .6, .01], v => v > .02 ? '偏暖' : v < -.02 ? '偏冷' : '正常'), sl('v5', '柔光', L, 'glow', [0, 1, .01]), sl('v6', '背景虚化', L, 'dof', [0, 1, .01]), sl('v7', '雾气', L.haze, 'i', [0, 1, .01]), sl('v8', '四角压暗', L, 'vig', [0, 1, .01]), sl('v9', '胶片颗粒', L, 'grain', [0, 1, .01])));
}

/* ---------- 右边：调整 ---------- */
function inspect(topOf) {
  const I = $('insp'), y = topOf ? 0 : I.scrollTop, d = item(); I.replaceChildren(...(d ? ofItem(d) : ofView())); I.scrollTop = y;
}
function ofView() {
  const live = f => { const c = S.cam = copy(S.cam); f(c); st.syncCam(c); }, c = S.cam, L = [...S.items].reverse();
  return [el('h2', { class: 'k' }, '镜头'),
    slider('c-fov', '远近感', [14, 60, 1], c.fov, v => live(c => { const k = Math.tan(c.fov * Math.PI / 360) / Math.tan(v * Math.PI / 360); c.p = c.p.map((q, i) => c.t[i] + (q - c.t[i]) * k); c.fov = v; }), sameStep, v => v < 24 ? '长焦' : v < 38 ? '自然' : '广角'),
    slider('c-roll', '倾斜', [-25, 25, 1], c.roll, v => live(c => { c.roll = v; }), sameStep, deg),
    el('h3', {}, '画幅'), ratios(), el('h3', {}, '台上的东西'),
    L.length ? el('ul', { class: 'items' }, ...L.map(d => el('li', { class: d.off ? 'off' : '' }, el('button', { type: 'button', class: 'go', onclick: () => choose(d.id, true) }, picture(picOf(d)), nameOf(d)), d.lock ? btn('lock', '解锁「' + nameOf(d) + '」', () => { delete d.lock; st.sync(S); commit(); inspect(); }) : null, btn(d.off ? 'eyeoff' : 'eye', (d.off ? '显示' : '隐藏') + '「' + nameOf(d) + '」', () => { d.off ? delete d.off : d.off = 1; one(d); commit(); inspect(); })))) : el('p', { class: 'hint' }, '还是空的。从素材栏点一样东西放进来。')];
}
const ratios = after => chips('画幅', [['16:9', '横 16:9'], ['4:3', '横 4:3'], ['1:1', '方 1:1'], ['3:4', '竖 3:4'], ['9:16', '竖 9:16']], S.ratio, k => { S.ratio = k; fit(); commit(); inspect(); after?.(); });
function ofItem(d) {
  const who = d.kind === 'girl' || d.kind === 'cat', live = () => one(d), A = [el('div', { class: 'who' }, el('h2', { class: 'k' }, nameOf(d)), btn('x', '不选了', () => choose(null)))];
  A.push(el('div', { class: 'acts' }, btn('copy', '再放一个', () => twin()), btn(d.off ? 'eyeoff' : 'eye', d.off ? '显示' : '隐藏', () => { d.off ? delete d.off : d.off = 1; live(); commit(); inspect(); }), btn(d.lock ? 'lock' : 'unlock', d.lock ? '解锁' : '锁住，防止误碰', () => { d.lock ? delete d.lock : d.lock = 1; live(); commit(); inspect(); }), btn('del', '收走', () => remove())));
  const T = d.kind === 'girl' ? [['act', '动作'], ['fit', '衣服'], ['wear', '配饰'], ['pos', '位置']] : d.kind === 'cat' ? [['act', '动作'], ['wear', '配饰'], ['pos', '位置']] : [['look', '样子'], ['pos', '位置']];
  if (!T.some(t => t[0] === sub)) sub = T[0][0];
  A.push(el('div', { class: 'seg', role: 'group', 'aria-label': '调整什么' }, ...T.map(([k, zh]) => el('button', { type: 'button', 'aria-pressed': String(sub === k), onclick: () => { sub = k; inspect(true); } }, zh))));
  if (sub === 'act') A.push(...(d.kind === 'girl' ? girlActs(d) : catActs(d)));
  if (sub === 'fit') { if (CLIPPED.has(d.key)) A.push(toggle('i-clip', '自带的发夹', !d.noclip, v => { v ? delete d.noclip : d.noclip = 1; live(); commit(); })); if (MATCH[d.key]) A.push(el('p', { class: 'hint' }, '配套的头饰跟着一起戴好了，在“配饰”里可以摘下或换掉。')); A.push(...closet(L => L.map(([k, zh]) => thumb('girl:' + k, zh, () => dress(k, d), { on: d.key === k, data: { 'data-fit': k } })), () => inspect())); }
  if (sub === 'wear') A.push(...wearing(d));
  if (sub === 'look') A.push(...looks(d));
  if (sub === 'pos') A.push(...places(d));
  return A;
}
function freeze(d) {
  const L = [toggle('i-hold', '定住这个姿势', d.t != null, v => { const it = st.items.get(d.id); if (v) d.t = +(it?.model?.phase || 0).toFixed(3); else delete d.t; one(d); commit(); inspect(); })];
  if (d.t != null) L.push(slider('i-t', '动作的哪一刻', [0, 1, .005], d.t, v => { d.t = v; one(d); }, commit, pct));
  return L;
}
function girlActs(d) {
  const L = [grid(3, ...Object.entries(GIRL_ACTS).filter(([k]) => k !== 'dance_fan' || d.key === 'qipao').map(([k, zh]) => thumb('act:' + k, zh, () => { d.act = k; if (k === 'sit' && !d.seat) d.seat = 'cloud'; one(d); commit(); inspect(); }, { on: d.act === k })))], M = [];
  if (d.act === 'hug_cat') M.push(row('抱哪只', chips('抱哪只', Object.entries(CATS).map(([k, v]) => [k, v.zh]), d.hold || 'A', k => { d.hold = k; one(d); commit(); inspect(); })));
  if (d.act === 'sit') M.push(row('坐在', chips('坐在', Object.entries(SEATS), d.seat || 'cloud', k => { d.seat = k; one(d); commit(); inspect(); })));
  return [...M, ...freeze(d), ...L];
}
function catActs(d) {
  return [...freeze(d), grid(3, ...Object.entries(CAT_ACTS).map(([k, zh]) => thumb('cact:' + k, zh, () => { d.act = k; one(d); commit(); inspect(); }, { on: d.act === k }))), el('h3', {}, '表情'), chips('表情', Object.entries(FACES), d.face || 'auto', k => { d.face = k; if (k === 'auto') delete d.face; st.items.get(d.id).act = null; one(d); commit(); inspect(); }), toggle('i-bow', '胸前的' + CATS[d.key].bow, !d.nobow, v => { v ? delete d.nobow : d.nobow = 1; one(d); commit(); })];
}
function wearing(d) {
  const G = d.kind === 'girl', SL = G ? SLOTS : CATSLOTS, W = G ? WEAR : CATWEAR, pre = G ? 'wear:' : 'catwear:', k = slot[d.kind], w = d.wear ??= {}, a = w[k], put = v => { v ? w[k] = v : delete w[k]; one(d); commit(); inspect(); };
  const L = [chips('戴在哪里', Object.entries(SL).map(([s, zh]) => [s, zh, w[s] ? el('i', { class: 'd' }) : null]), k, s => { slot[d.kind] = s; inspect(); })];
  if (a && W[a.k]) L.push(colors('i-wc', '颜色', W[a.k].cols, a.c, v => { a.c = v; one(d); }, commit));
  if (a && G && ['hand', 'clip'].includes(k)) L.push(row('哪一边', chips('哪一边', [['R', '人物的右边'], ['L', '人物的左边']], a.v || 'R', v => { a.v = v; one(d); commit(); inspect(); })));
  if (G && k === 'hand' && HANDS_BUSY.has(d.act)) L.push(el('p', { class: 'hint' }, '“' + GIRL_ACTS[d.act] + '”两只手都占着，手里的东西先不显示。'));
  if (a && G && NECK[d.key]?.includes(a.k)) L.push(el('p', { class: 'hint' }, '这套衣服的领口已经满了，脖子上的这件先不显示。'));
  L.push(el('div', { style: { height: '12px' } }), grid(3, thumb('', '不戴', () => put(null), { on: !a, none: 1 }), ...Object.entries(W).filter(([, v]) => v.slot === k).map(([n, v]) => thumb(pre + n, v.zh, () => put({ k: n, c: v.cols[0], ...(a?.v ? { v: a.v } : {}) }), { on: a?.k === n }))));
  return L;
}
function looks(d) {
  const L = []; if (d.kind === 'deco') { const D = DECO[d.key]; L.push(colors('i-col', '颜色', D.cols, d.col || D.cols[0], v => { d.col = v; one(d); }, commit)); if (st.items.get(d.id)?.lamps.length || D.cat === '灯') L.push(slider('i-lit', '灯的亮度', [0, 2, .01], d.lit ?? 1, v => { d.lit = v; st.dirty(); }, commit, pct)); }
  else if (PROPS[d.key].clip) L.push(toggle('i-open', '打开', d.open, v => { v ? d.open = 1 : delete d.open; one(d); commit(); }));
  L.push(slider('i-s2', '大小', [.2, 4, .01], +(d.s / base(d)).toFixed(2), v => { d.s = +(v * base(d)).toFixed(4); one(d); }, commit, pct)); return L;
}
const base = d => d.kind === 'prop' ? PROPS[d.key].s : 1;
function places(d) {
  const f = (id, zh, k, r, fmt) => slider('i-' + id, zh, r, d[k] || 0, v => { d[k] = v; move(d); }, commit, fmt), who = d.kind === 'girl' || d.kind === 'cat';
  return [f('x', '左右', 'x', [-4, 4, .01], cm), f('z', '前后', 'z', [-5, 3, .01], cm), f('y', '高低', 'y', [-.5, 4, .01], cm), f('ry', '转身', 'ry', [-180, 180, 1], deg),
    slider('i-s', '大小', [.2, 4, .01], +(d.s / base(d)).toFixed(2), v => { d.s = +(v * base(d)).toFixed(4); one(d); }, commit, pct), ...(who ? [] : [f('rx', '前后倾', 'rx', [-180, 180, 1], deg), f('rz', '左右歪', 'rz', [-180, 180, 1], deg)]),
    el('div', { class: 'chips' }, el('button', { type: 'button', class: 'chip', onclick: () => { d.y = +st.floorAt(d.x, d.z, d.y + .3, d.id).toFixed(3); one(d); commit(); inspect(); } }, icon('down'), '放到地上'), el('button', { type: 'button', class: 'chip', onclick: () => { d.ry = Math.round(Math.atan2(st.camera.position.x - d.x, st.camera.position.z - d.z) * 57.3); one(d); commit(); inspect(); } }, icon('eye'), '面向镜头'))];
}

/* ---------- 舞台下面的小条 ---------- */
function under() {
  $('bar').replaceChildren(btn(S.play ? 'pause' : 'play', S.play ? '暂停动作' : '播放动作', () => { S.play = !S.play; st.play = S.play; st.dirty(); sameStep(); under(); }, { id: 'b-play' }), ...[['all', '全景'], ['full', '全身'], ['half', '半身'], ['face', '特写']].map(([k, zh]) => el('button', { type: 'button', class: 'chip', onclick: () => shot(k) }, zh)), ...(sel ? [btn('rotl', '往左转一点', () => spin(-15)), btn('rotr', '往右转一点', () => spin(15)), btn('del', '收走', () => remove())] : []));
}
const playState = () => { st.play = S.play !== false; };

/* ---------- 画布大小 ---------- */
let fitted = '';
function fit() {
  document.body.style.setProperty('--r', RATIOS[S.ratio] || 1.78); const b = $('stage').getBoundingClientRect(), c = getComputedStyle($('stage')), W = b.width - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), H = b.height - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - $('bar').offsetHeight - parseFloat(c.rowGap || 0) - 4, r = RATIOS[S.ratio] || 16 / 9;
  const w = Math.max(80, Math.floor(Math.min(W, H * r))), h = Math.round(w / r), k = w + 'x' + h + '@' + devicePixelRatio; if (k === fitted || H < 40) return; fitted = k;
  Object.assign($('frame').style, { width: w + 'px', height: h + 'px' }); st.resize(w, h, devicePixelRatio || 1);
}

/* ---------- 在舞台上动手 ---------- */
let g = null, dragged = false; const fingers = new Map();
const ndc = (x, y) => { const b = $('view').getBoundingClientRect(); return [(x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2]; };
function hands() {
  const v = $('view'), f = $('frame');
  f.addEventListener('pointerdown', e => {
    if (e.target !== v) return; const [x, y] = ndc(e.clientX, e.clientY); fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (g && g.mode !== 'cam' && fingers.size === 2) { const [a, b] = [...fingers.values()], d = item(); if (d) g = { mode: 'pinch', d, s0: d.s, r0: d.ry || 0, l: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), moved: true }; return; }
    if (g || e.button > 0) return; const d0 = item(), h = d0 && !d0.lock ? st.pickHandle(x, y) : null;
    if (h) { g = { mode: h, d: d0, id: e.pointerId, y0: d0.y, off: h === 'up' ? (upHit(x, y, d0)?.y ?? d0.y) - d0.y : 0 }; }
    else {
      const p = st.pick(x, y); if (!p) { g = { mode: 'cam', id: e.pointerId, sx: e.clientX, sy: e.clientY }; return; }
      const d = item(p.id), it = st.items.get(p.id), q = st.orbit.target.clone().set(d.x, d.y, d.z).project(st.camera), floor = st.floorAt(d.x, d.z, d.y + .25, d.id), fly = DECO[d.key]?.float || it.model?.float || d.y - floor > .5;
      g = { mode: 'move', d, id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: x - q.x, oy: y - q.y, lift: d.y - floor > .035 ? d.y - floor : 0, fly }; if (fly) { const n = st.camera.position.clone().sub(st.orbit.target).setY(0).normalize(); g.n = n; g.at = st.orbit.target.clone().set(d.x, d.y, d.z); const c = st.planeHit(x, y, n, g.at); g.fx = c ? c.sub(g.at) : null; }
      if (sel !== d.id) choose(d.id, narrow.matches && document.body.classList.contains('adj'));
    }
    st.orbit.enabled = false; try { v.setPointerCapture(e.pointerId); } catch { }
  }, true);
  let last = null; st.on.tick = () => { const e = last; last = null; if (e) drag(e); };
  f.addEventListener('pointermove', e => { if (g?.mode === 'cam' || (!g && e.pointerType !== 'mouse')) return drag(e); last = { pointerId: e.pointerId, pointerType: e.pointerType, clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey, buttons: e.buttons }; if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]); if (g) { st.touch(); st.dirty(); } });
  const drag = e => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const [x, y] = ndc(e.clientX, e.clientY);
    if (!g) { if (e.pointerType !== 'mouse') return; if (e.buttons) return; const d = item(), h = d && !d.lock ? st.pickHandle(x, y) : null; v.className = h || (st.pick(x, y) ? 'hit' : ''); return; }
    if (g.mode === 'pinch') { const [a, b] = [...fingers.values()]; if (!b) return; g.d.s = +Math.max(.2 * base(g.d), Math.min(4 * base(g.d), g.s0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / g.l)).toFixed(3); g.d.ry = wrap(g.r0 - (Math.atan2(b[1] - a[1], b[0] - a[0]) - g.a) * 57.3); move(g.d); return; }
    if (g.id !== e.pointerId) return; if (g.mode === 'cam') { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 5) g.moved = true; return; }
    const d = g.d;
    if (g.mode === 'turn') { const p = st.planeHit(x, y, st.camera.up.clone().set(0, 1, 0), st.orbit.target.clone().set(d.x, d.y, d.z)); if (p) { let a = Math.atan2(p.x - d.x, p.z - d.z) * 57.3; if (e.shiftKey) a = Math.round(a / 15) * 15; d.ry = wrap(a); } }
    else if (g.mode === 'up') { const p = upHit(x, y, d); if (p) d.y = +Math.max(-1, Math.min(6, p.y - g.off)).toFixed(3); }
    else {
      if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 5) return; if (d.lock) return;
      if (g.fly && g.fx) { const p = st.planeHit(x, y, g.n, g.at); if (p) { p.sub(g.fx); d.x = lim(p.x, 8); d.y = +Math.max(-.5, Math.min(6, p.y)).toFixed(3); d.z = lim(p.z, 8); } }
      else { const p = st.ground(x - g.ox, y - g.oy, d.id, d.y - g.lift); if (p) { d.x = lim(p.x, 8); d.z = lim(p.z, 8); d.y = +(p.y + g.lift).toFixed(3); } }
    }
    g.moved = true; move(d);
  };
  const end = e => {
    if (last && g && e.pointerId === last.pointerId) { const q = last; last = null; drag(q); } fingers.delete(e.pointerId); if (!g || (g.mode !== 'pinch' && g.id !== e.pointerId)) return; const was = g; if (g.mode === 'pinch' && fingers.size) return; g = null; st.orbit.enabled = true;
    if (was.mode === 'cam') { if (!was.moved && e.type === 'pointerup' && sel) choose(null); return; } if (was.moved) { one(was.d); commit(); if (sub === 'pos' || sub === 'look') inspect(); }
    else if (was.mode === 'move' && narrow.matches && e.type === 'pointerup') choose(was.d.id, true);
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  st.on.camera = c => { S.cam = c; sameStep(); };
  v.addEventListener('dblclick', () => { if (sel) shot('half'); });
}
const wrap = a => { a = Math.round(a); while (a > 180) a -= 360; while (a < -180) a += 360; return a; };
const upHit = (x, y, d) => st.planeHit(x, y, st.camera.position.clone().sub(st.orbit.target).setY(0).normalize(), st.orbit.target.clone().set(d.x, d.y, d.z));

/* 从素材栏拖到舞台（鼠标或笔）；手机上点一下就放进来 */
function carry() {
  let c = null; const over = e => { const b = $('view').getBoundingClientRect(); return e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom; };
  $('panel').addEventListener('pointerdown', e => { dragged = false; const t = e.target.closest('[data-drag]'); if (!t || e.pointerType === 'touch' || e.button) return; e.preventDefault(); t.focus({ preventScroll: true }); c = { t, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (!c) return; if (!c.gh) { if (Math.hypot(e.clientX - c.x, e.clientY - c.y) < 7) return; c.gh = el('div', { class: 'ghost' }, c.t.querySelector('.im').cloneNode()); document.body.append(c.gh); } c.gh.style.left = e.clientX + 'px'; c.gh.style.top = e.clientY + 'px'; c.gh.classList.toggle('no', !over(e)); });
  addEventListener('pointerup', e => {
    const q = c; c = null; if (!q?.gh) return; q.gh.remove(); dragged = true; setTimeout(() => dragged = false, 60); if (!over(e)) return;
    const i = q.t.dataset.drag.indexOf(':'), kind = q.t.dataset.drag.slice(0, i), key = q.t.dataset.drag.slice(i + 1), [x, y] = ndc(e.clientX, e.clientY), f = SETS[S.set], def = kind === 'deco' ? DECO[key] : {};
    if (def.float) { const n = st.camera.position.clone().sub(st.orbit.target).setY(0).normalize(), p = st.planeHit(x, y, n, st.orbit.target.clone().setZ(def.z ?? -.3)); return add(kind, key, p || undefined); }
    if (kind === 'girl' && girls().length) { const hit = st.pick(x, y), d = hit && item(hit.id); return dress(key, d?.kind === 'girl' ? d : target()); } if (kind === 'cat') { const d = S.items.find(i => i.kind === 'cat' && i.key === key), p = d && !d.lock && st.ground(x, y, d.id); if (d) { if (p) { d.x = lim(p.x, 8); d.y = +p.y.toFixed(3); d.z = lim(p.z, 8); one(d); commit(); } return choose(d.id); } }
    const p = st.ground(x, y); if (p) add(kind, key, { x: lim(p.x, 8), z: lim(p.z, 8), y: p.y + (kind === 'prop' ? PROPS[key].y || 0 : 0) }); else add(kind, key);
  });
  addEventListener('pointercancel', () => { c?.gh?.remove(); c = null; });
}
function keys() {
  addEventListener('keydown', e => {
    if ($('dlg').open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !/range|checkbox|color/.test(e.target.type)) return; const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), range = e.target.type === 'range';
    const hit = m && k === 'z' ? () => step(e.shiftKey ? 1 : -1) : m && k === 'y' ? () => step(1) : m && k === 'd' ? () => twin() : m && k === 's' ? keepScene : m || e.altKey ? null
      : k === 'escape' ? () => choose(null) : (k === 'delete' || k === 'backspace') && sel ? () => remove() : k === ' ' && e.target === $('view') ? () => $('b-play').click()
      : sel && !range && k.startsWith('arrow') && (e.target === $('view') || e.target === document.body) ? () => { const n = e.shiftKey ? .2 : .04; k === 'arrowleft' ? nudge(-n, 0, 0) : k === 'arrowright' ? nudge(n, 0, 0) : k === 'arrowup' ? nudge(0, 0, -n) : nudge(0, 0, n); }
      : sel && k === 'pageup' ? () => nudge(0, .04, 0) : sel && k === 'pagedown' ? () => nudge(0, -.04, 0) : sel && (k === '[' || k === ']') ? () => spin(k === '[' ? -10 : 10) : null;
    if (hit) { e.preventDefault(); hit(); }
  });
}

/* ---------- 弹窗：怎么用、导出、我的场景 ---------- */
function help() {
  const K = touch ? [['点一套衣服', '给台上的人物换上'], ['点一下别的素材', '放到舞台上'], ['拖动台上的东西', '挪位置'], ['先按住东西，再加一根手指', '放大缩小、转身'], ['在空白处拖动', '转镜头'], ['两根手指捏合', '拉近拉远'], ['点一下东西', '下面出现它的动作、衣服、配饰']]
    : [['点一套衣服', '给台上的人物换上；想多一位，点衣服下面的“再请一位上台”'], ['拖动台上的东西', '挪位置，会自己落在地面和桌面上'], ['粉色圆点', '转身（按住 Shift 每次 15 度）'], ['头顶的箭头', '抬高、放低'], ['空白处拖动', '转镜头；右键拖动平移，滚轮拉近'], ['方向键', '挪一点点，加 Shift 挪一大步'], ['[ 和 ]', '转身'], ['PageUp / PageDown', '抬高、放低'], ['Delete', '收走'], ['Ctrl+D', '再放一个'], ['Ctrl+Z / Ctrl+Y', '撤销、重做'], ['Ctrl+S', '保存这张']];
  dialog('怎么用', el('dl', { class: 'keys' }, ...K.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])), el('p', { class: 'hint', style: { marginTop: '18px' } }, '改动会自动记住，下次打开接着上次的画面。想留几张不同的，用“保存”。画面和存档只存在这台设备的浏览器里，别人看不到；清除浏览器数据会一起清掉。'));
}
const SIZE = { 1920: '网上发（长边 1920）', 2560: '高清（长边 2560）', 3840: '4K（长边 3840）' }, today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()); };
let ex = { size: 2560, type: 'png' };
async function exporter() {
  let url = null, blob = null; const out = el('div', {}), go = el('button', { type: 'button', class: 'go2', id: 'x-go' }), pick = el('div', {});
  const px = () => { const r = RATIOS[S.ratio]; return r >= 1 ? [+ex.size, Math.round(ex.size / r)] : [Math.round(ex.size * r), +ex.size]; };
  const draw = () => { pick.replaceChildren(el('h3', {}, '画幅'), ratios(() => { draw(); reset(); }), el('h3', {}, '清晰度'), chips('清晰度', Object.entries(SIZE), String(ex.size), k => { ex.size = +k; draw(); reset(); }), el('h3', {}, '格式'), chips('格式', [['png', 'PNG 原画质'], ['jpg', 'JPG 文件小']], ex.type, k => { ex.type = k; draw(); reset(); })); go.textContent = '拍一张 ' + px().join(' × '); };
  const reset = () => { out.replaceChildren(); if (url) URL.revokeObjectURL(url); url = blob = null; go.hidden = pick.hidden = false; };
  const snap = async () => {
    go.disabled = true; go.textContent = '正在冲洗，请等几秒'; await st.idle(); await new Promise(r => setTimeout(r, 60));
    try {
      const [W, H] = px(), c = st.render(W, H, { ss: ex.size > 3000 ? 1.5 : 2 }); fitted = ''; fit(); blob = await new Promise(r => c.toBlob(r, ex.type === 'png' ? 'image/png' : 'image/jpeg', .94)); c.width = c.height = 1; if (!blob) throw new Error('empty');
      url = URL.createObjectURL(blob); const name = '云上照相馆-' + S.name.replace(/[\\/:*?"<>|\s]+/g, '') + '-' + today() + '.' + ex.type, dl = await Promise.race([store.downloads, new Promise(r => setTimeout(r, 2500, null))]);
      const img = el('img', { class: 'shot', id: 'x-img', src: url, alt: '导出的画面：' + S.name }), mb = (blob.size / 1048576).toFixed(1) + ' MB';
      const sv = dl && el('button', { type: 'button', class: 'go2', id: 'x-save', onclick: async () => { sv.disabled = true; try { await dl.save({ filename: name, data: blob }); toast('已经开始下载'); } catch (e) { toast(e?.code === 'declined' ? '没有保存' : e?.code === 'too_large' ? '文件太大，换成 JPG 或小一号再试' : e?.code === 'rate_limited' ? '保存得太快了，过一会儿再点' : '没存成，' + (touch ? '长按图片' : '在图片上点右键') + '也能保存'); } sv.disabled = false; } }, '保存图片 ' + mb);
      out.replaceChildren(img, el('div', { class: 'row', style: { justifyContent: 'center' } }, sv || el('p', { class: 'hint' }, (touch ? '长按图片' : '在图片上点右键') + '，选“保存图片”（' + mb + '）')), el('div', { class: 'row', style: { justifyContent: 'center' } }, el('button', { type: 'button', class: 'alt', onclick: () => { reset(); draw(); } }, '换个设定重拍'))); go.hidden = pick.hidden = true;
    } catch (e) { console.warn(e); out.replaceChildren(el('p', { class: 'hint' }, '这台设备画不出这么大的图，选小一号再试。')); }
    go.disabled = false; draw();
  };
  go.addEventListener('click', snap); draw(); const d = dialog('导出图片', pick, el('div', { class: 'row', style: { justifyContent: 'center', marginTop: '20px' } }, go), out); d.after_ = () => { if (url) URL.revokeObjectURL(url); };
}
function mini() { const r = RATIOS[S.ratio], W = 256, H = Math.round(W / r), k = H > 256 ? 256 / H : 1, c = st.render(Math.round(W * k), Math.round(H * k), { ss: 2 }); fitted = ''; fit(); return c.toDataURL('image/jpeg', .72); }
async function keepScene() {
  if (!S.sid) S.sid = 's' + Date.now().toString(36); const b = $('b-save'); if (b.disabled) return; b.disabled = true; await st.idle();
  try { const w = await store.put(S.sid, S.name, S, mini()); sameStep(); toast(w === 'cloud' ? '「' + S.name + '」存好了，在“我的场景”里' : '「' + S.name + '」存在这台设备的浏览器里了'); } catch (e) { console.warn(e); toast('没存成，这台设备的空间可能满了'); } b.disabled = false;
}
async function mine() {
  const body = el('div', {}, el('p', { class: 'hint' }, '正在找你的存档')); dialog('我的场景', body);
  const draw = async () => {
    const { bad, items } = await store.list(), K = [];
    if (bad) K.push(el('p', { class: 'hint' }, '云端的存档这会儿没读到，下面只有这台设备上的。'));
    K.push(el('div', { class: 'row', style: { marginTop: 0 } }, el('button', { type: 'button', class: 'go2', id: 'm-new', onclick: async () => { delete S.sid; await keepScene(); draw(); } }, icon('save'), '把现在这张另存一份')));
    K.push(items.length ? el('div', { class: 'mine' }, ...items.map(v => {
      const d = new Date(v.at), ok = typeof v.thumb === 'string' && v.thumb.startsWith('data:image/jpeg;base64,'); let sure = 0;
      const del = btn('del', '删掉「' + v.name + '」', async () => { if (!sure) { sure = 1; del.replaceChildren('确定删掉'); del.style.color = 'var(--rose)'; setTimeout(() => { if (del.isConnected && sure) { sure = 0; del.replaceChildren(icon('del')); del.style.color = ''; } }, 4000); return; } sure = 0; try { await store.drop(v.id, v.here); if (S.sid === v.id) delete S.sid; draw(); } catch { toast('没删成，过一会儿再试'); } });
      return el('article', {}, el('button', { type: 'button', class: 'open', onclick: () => { try { const s = store.parse(v); s.sid = v.id; $('dlg').close(); load(s, '打开了「' + v.name + '」'); } catch { toast('这份存档读不出来'); } } }, el('img', { alt: '', src: ok ? v.thumb : '' }), el('span', { class: 'n' }, v.name)), el('div', { class: 'foot' }, d.getMonth() + 1 + ' 月 ' + d.getDate() + ' 日' + (v.here ? '，只在这台设备' : ''), del));
    })) : el('p', { class: 'hint' }, '还没有存过。搭好一张以后点“保存”，它就会出现在这里。')); body.replaceChildren(...K);
  }; draw();
}

/* ---------- 开始 ---------- */
async function start(back) {
  const c = $('view'); let ok = true;
  try { st = new Stage(c, { phone: narrow.matches || touch }); } catch (e) { console.warn(e); ok = false; }
  if (!ok) { $('load').replaceChildren(el('p', { class: 'k' }, '这里画不出 3D'), el('p', {}, '换一个新一点的浏览器，或者打开浏览器的硬件加速再试。')); return; }
  st.plain = still; st.memo = v => { try { if (v) localStorage.setItem('cloud-studio:scale', v.toFixed(2)); else return +localStorage.getItem('cloud-studio:scale') || 0; } catch { return 0; } };
  for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove']) addEventListener(e, () => st.touch(), { passive: true, capture: true }); for (const n of ['panel', 'insp']) $(n).addEventListener('scroll', () => { st.calm = performance.now() + 160; }, { passive: true });
  const saved = back?.S ? { at: Infinity, data: back.S } : store.lastLocal();
  try { S = clean(saved?.data || TEMPLATES.dawn()); } catch { S = clean(TEMPLATES.dawn()); } if (still) S.play = false; if (back?.tab) tab = back.tab; if (back?.sel && item(back.sel)) sel = back.sel;
  hist = [JSON.stringify(S)]; at = 0;
  let first = true, big = 0; const mb = n => (n / 1048576).toFixed(1);
  st.on.progress = (a, b) => { if (!first || !b) return; big = Math.max(big, a / b); $('load').querySelector('i').style.width = big * 100 + '%'; $('loadn').textContent = '已经搬来 ' + mb(a) + ' MB，共 ' + mb(b) + ' MB'; };
  st.on.busy = n => { $('more').hidden = first || !n; }; st.on.error = () => toast('有一样素材没搬过来', ['再试一次', () => st.sync(S)]);
  top(); tabs(); hands(); carry(); keys(); show(); undoState();
  new ResizeObserver(() => fit()).observe($('stage')); narrow.addEventListener('change', () => { document.body.classList.remove('adj'); tabs(); fitted = ''; fit(); });
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); st.off = true; toast('画面断了一下', ['重新打开', () => location.reload()]); });
  addEventListener('pagehide', () => { if (touched) store.keep(S); store.flush(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) store.flush(); });
  // 别的设备上改过更新的一版：还没动手就直接接着那一版；已经动手了，就把那一版放进“我的场景”，两边都不丢
  const far = back?.S ? Promise.resolve(null) : store.lastCloud(), newer = v => v && v.at > (saved?.at || 0) + 1000;
  const take = v => { S = clean(v.data); hist = [JSON.stringify(S)]; at = 0; sel = null; show(); undoState(); };
  const early = await Promise.race([far, new Promise(r => setTimeout(r, 2500))]); if (newer(early)) take(early);
  await st.idle(); st.start(); st.dirty(3); first = false; requestAnimationFrame(() => requestAnimationFrame(() => { $('load').classList.add('done'); setTimeout(() => $('load').remove(), 600); })); $('more').hidden = !st.pending;
  let told = false; try { told = localStorage.getItem('cloud-studio:told'); localStorage.setItem('cloud-studio:told', '1'); } catch { } if (!told) toast(touch ? '拖动人和东西来摆放，在空白处拖动转镜头' : '拖动人和东西来摆放，空白处拖动转镜头，滚轮拉近');
  if (early === undefined) far.then(async v => { if (!newer(v)) return; if (!touched) return take(v); const o = clean(v.data); try { await store.put('s' + Date.now().toString(36), o.name + '（另一台设备）', o, ''); toast('另一台设备上改过的那张，放进“我的场景”了'); } catch (e) { console.warn(e); } });
  if (location.hostname === '127.0.0.1') window.app = { get S() { return S; }, get st() { return st; }, get sel() { return sel; }, choose, add, load, shot, step, setTo, TEMPLATES, clean };
}
start({});
