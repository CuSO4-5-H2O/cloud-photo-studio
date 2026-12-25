/* 存档：存在访客自己这台设备的浏览器里 */
const KEY = 'cloud-studio';
const local = { get(k) { try { return JSON.parse(localStorage.getItem(KEY + ':' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(KEY + ':' + k, JSON.stringify(v)); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(KEY + ':' + k); } catch { } } };
let db = null, root = null, first;
const cap = () => Promise.resolve(null);
const saver = { async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } };
export const downloads = Promise.resolve(saver);
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

/* 连上私人资料夹；连不上就只用本机 */
export const online = first = (async () => {
  try { const [d, u] = await Promise.all([cap('db'), cap('user')]); if (!d || !u) return false; const id = await u.id(); if (!id) return false; db = d; root = 'data/users/' + id; return true; } catch { return false; }
})();
const doc = id => db.doc(root + '/' + id);

/* 正在做的这一张：本机马上存，云端隔几秒存一次 */
let wait, busy = false, next = null, seen = false;
export const lastLocal = () => local.get('now');
export async function lastCloud() {
  if (!await first) return null;
  try { const s = await limit(doc('now').get(), 10000); if (s.metadata?.fromCache && !s.exists) return null; seen = true; if (!s.exists) return null; const v = s.data(); return { at: v.at, data: JSON.parse(v.data) }; } catch { return null; }
}
export function keep(S) {
  const v = { at: Date.now(), data: S }; local.set('now', v); next = { kind: 'now', at: v.at, data: JSON.stringify(S) };
  clearTimeout(wait); wait = setTimeout(push, 4000);
}
async function push() {
  if (!db || !seen || !next) return; if (busy) { wait = setTimeout(push, 2000); return; } const v = next; next = null; busy = true;
  try { await doc('now').set(v); } catch { next ??= v; } finally { busy = false; }
}
export const flush = () => { clearTimeout(wait); return push(); };

/* 我的场景 */
const own = () => local.get('scenes') || {};
export async function list() {
  const L = Object.entries(own()).map(([id, v]) => ({ id, ...v, here: true })); let bad = false;
  if (await first) try { const q = await limit(db.collection(root).get(), 10000); for (const s of q.docs) { const v = s.data(); if (v.kind === 'scene') L.push({ id: s.id, name: v.name, at: v.at, thumb: v.thumb, data: v.data }); } } catch { bad = true; }
  return { bad, items: L.sort((a, b) => b.at - a.at) };
}
export async function put(id, name, S, thumb) {
  const v = { kind: 'scene', name, at: Date.now(), thumb, data: JSON.stringify(S) };
  if (await first) try { await limit(doc(id).set(v), 12000); const o = own(); if (o[id]) { delete o[id]; local.set('scenes', o); } return 'cloud'; } catch { }
  const o = own(); o[id] = v; if (!local.set('scenes', o)) throw new Error('存不下了'); return 'local';
}
export async function drop(id, here) {
  if (here) { const o = own(); delete o[id]; local.set('scenes', o); return; }
  await limit(doc(id).delete(), 12000);
}
export const parse = v => typeof v.data === 'string' ? JSON.parse(v.data) : v.data;
