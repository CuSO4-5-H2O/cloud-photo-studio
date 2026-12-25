/* 小控件：图标、滑块、颜色、缩略图、弹窗、提示 */
import { THUMBS } from './thumbs.js';

export const $ = id => document.getElementById(id);
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style') for (const n in v) n.startsWith('--') ? e.style.setProperty(n, v[n]) : e.style[n] = v[n];
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}

/* ---------- 图标：24 格，圆头细线 ---------- */
const PATHS = {
  tpl: 'M4 5h16v11H4zM8 20h8M12 16v4M4 13l4-4 4 4 3-3 5 5',
  girl: 'M12 4a4 4 0 0 1 4 4v3H8V8a4 4 0 0 1 4-4zM8 11l-1 3M16 11l1 3M9.5 13 6 20h12l-3.5-7',
  cat: 'M5 5l3.5 2.6a9 9 0 0 1 7 0L19 5v8a7 7 0 0 1-14 0zM9.3 12v.6M14.7 12v.6M11 15.4l1 .7 1-.7',
  deco: 'M12 11c-3-5-8-5-8-1.5S9 14 12 11zM12 11c3-5 8-5 8-1.5S15 14 12 11zM12 11l-4 8M12 11l4 8',
  prop: 'M4 8l8 5 8-5M4 7h16v11H4z',
  set: 'M7 18a4 4 0 0 1-.6-7.9A5.6 5.6 0 0 1 17 9.300A4.400 4.400 0 0 1 17 18z',
  light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400',
  tune: 'M5 7h8M17 7h2M5 12h2M11 12h8M5 17h6M15 17h4M15 5v4M9 10v4M13 15v4',
  undo: 'M9 7 4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2', redo: 'M15 7l4.500 4.500L15 16M19 11.500h-9a5 5 0 0 0 0 10h2',
  play: 'M8 5.500v13l10.500-6.500z', pause: 'M8.500 6v12M15.500 6v12',
  folder: 'M4 7h6l2 2h8v10H4z', save: 'M5 5h11l3 3v11H5zM8 5v5h7V5M8 19v-5h8v5', out: 'M12 4v10M8 10.500l4 4 4-4M5 19h14',
  copy: 'M9 9h10v10H9zM5 15V5h10', del: 'M5 7h14M10 7V4.500h4V7M7 7l1 12h8l1-12M10.500 10.500v5M13.500 10.500v5', x: 'M6 6l12 12M18 6 6 18',
  eye: 'M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', eyeoff: 'M4 4l16 16M6.500 7.700C4.300 9.500 3 12 3 12s3.500 6 9 6c1.500 0 2.900-.4 4-1M10 6.200A8 8 0 0 1 12 6c5.500 0 9 6 9 6s-.8 1.400-2.200 2.800',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', unlock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 6.500-1.800',
  rotl: 'M5 5v5h5M5.500 10a7.500 7.500 0 1 1-.6 5', rotr: 'M19 5v5h-5M18.500 10a7.500 7.500 0 1 0 .6 5',
  aim: 'M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM12 3v4M12 17v4M3 12h4M17 12h4', help: 'M9 9a3 3 0 1 1 4.200 2.700c-.8.400-1.200 1-1.200 2M12 17v.3M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  ok: 'M5 12.500l4.500 4.500L19 7.500', edit: 'M5 19l1-4L16 5l3 3L9 18z', down: 'M12 5v10M8 11l4 4 4-4M6 19h12'
};
export function icon(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.classList.add('ic'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', PATHS[n]); s.append(p); return s; }
export const btn = (n, label, onclick, o = {}) => el('button', { type: 'button', class: 'ib ' + (o.class || ''), title: label, 'aria-label': label, id: o.id, disabled: o.disabled, onclick }, icon(n), o.text ? el('span', {}, o.text) : null);

/* ---------- 缩略图 ---------- */
export function picture(id) {
  const t = THUMBS[id], d = el('span', { class: 'im' }); if (!t) return d;
  const [g, c, r] = t, [w, h, cols, rows] = THUMBS['#' + g];
  if (h > w * 1.2) d.classList.add('tall'); Object.assign(d.style, { aspectRatio: w + '/' + h, backgroundImage: `url(img/${g}.webp)`, backgroundSize: cols * 100 + '% ' + rows * 100 + '%', backgroundPosition: (cols > 1 ? c / (cols - 1) * 100 : 0) + '% ' + (rows > 1 ? r / (rows - 1) * 100 : 0) + '%' });
  return d;
}
export const thumb = (id, label, onclick, o = {}) => el('button', { type: 'button', class: 'th' + (o.class ? ' ' + o.class : ''), 'aria-pressed': o.on == null ? null : String(!!o.on), title: o.title, onclick, ...(o.data || {}) }, o.none ? el('span', { class: 'im none' }, icon('x')) : picture(id), el('span', { class: 'nm' }, label));
export const grid = (n, ...kids) => el('div', { class: 'grid', style: { '--n': n } }, ...kids);
export const chips = (label, list, on, pick) => el('div', { class: 'chips', role: 'group', 'aria-label': label }, ...list.map(([k, zh, x]) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(k === on), onclick: () => pick(k) }, x || null, zh)));
export const row = (label, ...kids) => el('div', { class: 'row' }, el('span', { class: 'lb' }, label), ...kids);

/* ---------- 滑块：拖动时即时变化，松手才记一步 ---------- */
export function slider(id, label, [min, max, step], value, live, done, fmt = v => v) {
  const o = el('output', { htmlFor: id }, fmt(value)), show = v => { o.textContent = fmt(v); r.style.setProperty('--p', (v - min) / (max - min) * 100 + '%'); };
  const r = el('input', { type: 'range', id, min, max, step, value: String(value), oninput: () => { live(+r.value); show(+r.value); }, onchange: () => done() });
  show(+value);
  return el('div', { class: 'sl' }, el('label', { htmlFor: id }, label), o, r);
}
export const pct = v => Math.round(v * 100) + '%';
export const deg = v => Math.round(v) + '°';
export const cm = v => (v * 100).toFixed(0) + ' 厘米';

/* ---------- 颜色 ---------- */
export function colors(id, label, list, value, live, done) {
  const pick = el('input', { type: 'color', id, value: hex(value), 'aria-label': label + '：自己选', title: '自己选颜色', oninput: () => { live(pick.value); mark(pick.value); }, onchange: () => done() });
  const dots = list.map(c => el('button', { type: 'button', class: 'dot', style: { background: c }, 'aria-label': label + ' ' + c, onclick: () => { live(c); pick.value = hex(c); mark(c); done(); } }));
  const mark = v => dots.forEach((d, i) => d.setAttribute('aria-pressed', String(list[i].toLowerCase() === String(v).toLowerCase())));
  mark(value);
  return el('div', { class: 'cols' }, label ? el('span', { class: 'lb' }, label) : null, ...dots, el('label', { class: 'dot own', title: '自己选颜色' }, pick));
}
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : /^#[0-9a-f]{3}$/i.test(c) ? '#' + [...c.slice(1)].map(x => x + x).join('') : '#ffffff';
export const toggle = (id, label, on, set) => el('label', { class: 'tg', htmlFor: id }, el('input', { type: 'checkbox', id, checked: !!on, onchange: e => set(e.target.checked) }), el('span', { class: 'sw' }), el('span', {}, label));
export const fold = (id, title, open, ...kids) => { const d = el('details', { class: 'fold', id, open }, el('summary', {}, title), el('div', { class: 'in' }, ...kids)); return d; };

/* ---------- 提示条和弹窗 ---------- */
let tt;
export function toast(text, act) {
  const t = $('toast'); clearTimeout(tt); t.replaceChildren(el('span', {}, text), ...(act ? [el('button', { type: 'button', onclick: () => { t.classList.remove('on'); act[1](); } }, act[0])] : []));
  t.classList.add('on'); tt = setTimeout(() => t.classList.remove('on'), act ? 6000 : 3200);
}
export function dialog(title, ...kids) {
  const d = $('dlg'), back = document.activeElement;
  d.replaceChildren(el('div', { class: 'dh' }, el('h2', { class: 'k', id: 'dlgt' }, title), btn('x', '关闭', () => d.close())), el('div', { class: 'db' }, ...kids));
  d.onclose = () => { d.replaceChildren(); back?.focus?.(); d.after_?.(); d.after_ = null; };
  if (!d.open) d.showModal();
  return d;
}
