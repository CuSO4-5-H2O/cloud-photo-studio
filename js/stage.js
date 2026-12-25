/* 舞台：把"场景数据"变成画面。数据怎么改由 app.js 负责，这里只管照着摆好、画出来 */
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadModel, attachTo, progress, sizes } from './assets.js';
import { Post, PATTERNS, LAMPS } from './post.js';
import { SKIES, skyTexture } from './sky.js';
import { FALL, particles } from './particles.js';
import { SETS, STUDIO, PROPS, CATS, HANDS_BUSY, MOMENT, NECK } from './catalog.js';
import { WEAR, CATWEAR } from './wear.js';
import { DRAPE } from './drape.js';
import { DECO, buildSet, seatFor } from './deco.js';

const Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const HELD = [[{ p: [.085, 1.070, .235], r: [-.04, -.22, -.12], s: .80 }], [{ p: [.182, 1.034, .230], r: [-.04, -.10, -.09], s: .86 }, { p: [-.182, 1.032, .230], r: [-.04, .10, .09], s: .80 }]];

const blobTex = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 62); g.addColorStop(0, 'rgba(150,110,140,1)'); g.addColorStop(1, 'rgba(150,110,140,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }; })();
function blob(w, d, a) { const o = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: a, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 })); o.rotation.x = -Math.PI / 2; o.position.y = .012; o.scale.set(w, d, 1); o.renderOrder = -5; o.name = 'blob'; return o; }

/* 手指弯起来握住东西 */
const FIST = { Index: [1.05, 1.35, .85], Middle: [1.12, 1.40, .85], Ring: [1.18, 1.40, .85], Little: [1.25, 1.35, .80] };
function grip(m, L) {
  const s = L === 'L' ? 1 : -1, g = m.fist ??= {}; let F = g[L];
  if (!F) { F = g[L] = []; const set = (n, axis, ang) => { const b = m.scene.getObjectByName(n), r = m.rest[n], p = b && m.rest[b.parent.name]; if (!b || !r || !p) return; const a = new T.Quaternion().setFromRotationMatrix(p).invert(), c = new T.Quaternion().setFromRotationMatrix(r); F.push([b, a.multiply(new T.Quaternion().setFromAxisAngle(axis, ang)).multiply(c)]); };
    for (const f in FIST) FIST[f].forEach((a, i) => set('J_Bip_' + L + '_' + f + (i + 1), V(0, 0, 1), -s * a));
    set('J_Bip_' + L + '_Thumb1', V(.35 * s, .3, -.9 * s).normalize(), .75); set('J_Bip_' + L + '_Thumb2', V(0, s, 0), .55); set('J_Bip_' + L + '_Thumb3', V(0, s, 0), .60); }
  for (const [b, q] of F) b.quaternion.copy(q);
}

/* ---------- 一件东西 ---------- */
class Item {
  constructor(stage, d) { this.st = stage; this.id = d.id; this.root = new T.Group(); this.root.userData.item = this; stage.world.add(this.root); this.wear = {}; this.extra = {}; this.lamps = []; this.box = new T.Box3(V(-.2, 0, -.2), V(.2, .4, .2)); this.blob = null; }
  modelKey(d) {
    if (d.kind === 'girl') return 'glb/characters/girl_' + d.key + '.glb';
    if (d.kind === 'cat') return 'glb/characters/cat_' + CATS[d.key].file + '_' + d.act.split(':')[0] + '.glb';
    if (d.kind === 'prop') return 'glb/props/' + d.key + '.glb';
    return 'deco:' + d.key + ':' + (d.col || '');
  }
  async sync(d) {
    this.d = d;
    this.root.position.set(d.x, d.y, d.z); this.root.rotation.set((d.rx || 0) * D, (d.ry || 0) * D, (d.rz || 0) * D, 'YXZ'); this.root.scale.setScalar(d.s || 1);
    this.root.visible = d.off !== 1;
    const key = this.modelKey(d);
    if (key !== this.key) {
      this.key = key; const my = ++this.st.loads; this.want = my; this.st.busy(1);
      try {
        const m = key.startsWith('deco:') ? DECO[d.key].make(d.col || DECO[d.key].cols[0]) : await loadModel(key);
        if (this.gone || this.want !== my) { m.dispose?.(); return; }
        this.setModel(m); d = this.d;
      } catch (e) { this.key = null; this.st.fail(e); return; } finally { this.st.busy(-1); }
    }
    if (this.want && !this.model) return;
    this.pose(d); await this.dress(d); this.st.dirty();
  }
  setModel(m) {
    if (this.model) { this.root.remove(this.model.scene); this.model.dispose?.(); for (const k in this.wear) this.wear[k].tick = null; this.wear = {}; for (const k in this.extra) this.extra[k].dispose?.(); this.extra = {}; this.act = null; }
    this.model = m; this.root.add(m.scene); this.lamps = m.lamps || [];
    this.st.tintModel(m);
    const k = this.d.kind; this.blob?.removeFromParent(); this.blob = null;
    if (k === 'girl') { this.box.set(V(-.27, 0, -.22), V(.27, 1.74, .24)); this.root.add(this.blob = blob(.62, .56, .34)); }
    else if (k === 'cat') { this.box.set(V(-.17, 0, -.26), V(.17, .50, .22)); this.root.add(this.blob = blob(.62, .66, .34)); }
    else {
      m.scene.updateMatrixWorld(true); const inv = this.root.matrixWorld.clone().invert(); this.box.makeEmpty();
      m.scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.billboard && !o.userData.nobox) { o.geometry.computeBoundingBox(); this.box.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); } });
      if (this.box.isEmpty()) this.box.set(V(-.2, 0, -.2), V(.2, .4, .2));
      const s = this.box.getSize(V()); if (!m.float && !/cloud|stair|post|star|plane/.test(this.d.key) && this.box.min.y > -.08 && this.box.min.y < .08) this.root.add(this.blob = blob(s.x * 1.5, Math.max(s.z, .1) * 1.6, .26));
    }
  }
  pose(d) {
    const m = this.model; if (!m?.play) return;
    let clip = d.kind === 'girl' ? d.act : d.kind === 'cat' ? d.act.split(':')[1] : d.open ? 'open' : null;
    if (d.kind === 'prop') { if (m.clips.open && this.open !== d.open) { if (d.open) m.play('open', { loop: false }); else if (this.open) m.play('close', { loop: false }); this.open = d.open; } return; }
    if (!m.clips[clip]) clip = 'idle';
    if (d.t != null) { if (this.act !== clip + d.t) m.hold(clip, d.t); this.act = clip + d.t; }
    else if (this.act !== clip) { const run = this.st.play; m.play(clip, { fade: this.act && run ? .35 : 0 }); if (!run) m.seek(MOMENT[d.act] || 0); this.act = clip; }
    this.frozen = d.t != null;
  }
  /* 配饰、抱着的猫、信纸、凳子 */
  async dress(d) {
    const m = this.model, L = d.kind === 'girl' ? WEAR : d.kind === 'cat' ? CATWEAR : null; if (!L) return;
    const w = { ...(d.wear || {}) }, sig = (slot, a) => a.k + a.c + (a.v || '') + (slot === 'bag' && d.act === 'sit' ? 's' : ''); if (d.kind === 'girl') { if (HANDS_BUSY.has(d.act)) delete w.hand; for (const k in w) if (w[k] && NECK[d.key]?.includes(w[k].k)) delete w[k]; const fit = m.scene.userData.fit; if (fit) DRAPE[d.key] = fit; }
    for (const slot in this.wear) { const a = w[slot]; if (!a || this.wear[slot].sig !== sig(slot, a)) { this.wear[slot].holder.removeFromParent(); this.wear[slot].o.skin?.removeFromParent(); delete this.wear[slot]; } }
    for (const slot in w) {
      const a = w[slot]; if (!a || this.wear[slot] || !L[a.k]) continue;
      const def = L[a.k], o = def.make(a.c, d, m, a), at = def.at(d, a, m);
      const holder = attachTo(m, at.bone, o.scene || o, at); if (o.skin) m.scene.add(o.skin); this.st.tintModel({ scene: holder, toons: o.toons });
      this.wear[slot] = { sig: sig(slot, a), holder, tick: o.tick, up: def.up, stick: def.stick, base: holder.quaternion.clone(), inv: m.rest[at.bone].clone().invert(), side: a.v === 'L' ? 'L' : 'R', o };
    }
    if (d.kind === 'cat') { const own = !d.nobow && !w.neck; m.scene.traverse(o => { if (/^trim/.test(o.name) || o.material?.name === 'cat_trim') o.visible = own; }); }
    if (d.kind !== 'girl') return;
    m.scene.traverse(o => { if (/^hair_clip/.test(o.name)) { o.userData.off = !!d.noclip || !!WEAR[w.head?.k]?.cover; o.visible = !o.userData.off; } });
    // 抱猫
    const hold = d.act === 'hug_cat' ? [d.hold || 'A'] : d.act === 'hug_two_cats' ? ['A', 'B'] : [], held = hold.join('');
    if ((this.extra.cats?.sig || '') !== held) {
      this.extra.cats?.dispose(); delete this.extra.cats;
      if (hold.length) {
        const my = this.extra.cats = { sig: held, list: [], dispose() { for (const c of this.list) { c.scene.parent?.removeFromParent(); c.dispose(); } this.list = []; } }; this.st.busy(1);
        try { const L2 = await Promise.all(hold.map(k => loadModel('glb/characters/cat_' + CATS[k].file + '_held.glb'))); if (this.extra.cats !== my || this.gone || this.model !== m) { for (const c of L2) c.dispose(); } else L2.forEach((c, i) => { my.list.push(c); this.st.tintModel(c); attachTo(m, 'J_Bip_C_Chest', c.scene, HELD[hold.length - 1][i]); c.play('idle'); }); } catch (e) { this.st.fail(e); } finally { this.st.busy(-1); }
      }
    }
    // 信
    if (d.act === 'read_letter' && !this.extra.letter) { const e = this.extra.letter = { dispose() { this.h?.removeFromParent(); this.m?.dispose(); } }; this.st.busy(1); try { const l = await loadModel('glb/props/letter_sheet.glb'); if (this.extra.letter !== e || this.model !== m) l.dispose(); else { e.m = l; this.st.tintModel(l); e.h = attachTo(m, 'J_Bip_C_Chest', l.scene, { p: [0, 1.195, .335], r: [-.62, Math.PI, 0], s: 1.15 }); } } catch (x) { this.st.fail(x); } finally { this.st.busy(-1); } }
    if (d.act !== 'read_letter' && this.extra.letter) { this.extra.letter.dispose(); delete this.extra.letter; }
    // 坐着时的凳子
    const seat = d.act === 'sit' ? d.seat || 'cloud' : 'none';
    if ((this.extra.seat?.sig || 'none') !== seat) { this.extra.seat?.dispose(); delete this.extra.seat; const o = seatFor(seat); if (o) { this.st.tintModel({ scene: o }); this.root.add(o); this.extra.seat = { sig: seat, dispose() { o.removeFromParent(); } }; } }
    if (this.blob) this.blob.visible = d.act !== 'sit' || seat !== 'none';
  }
  update(dt, t, cam) {
    const m = this.model; if (!m) return;
    m.update?.(dt, cam, this.frozen); m.tick?.(t, cam);
    if (this.d.kind === 'cat' && this.d.face && this.d.face !== 'auto') m.face(this.d.face);
    const c = this.extra.cats; if (c) for (const q of c.list) q.update(this.frozen ? 0 : dt, cam);
    this.extra.letter?.m?.update(dt, cam);
    if (this.wear.hand) grip(m, this.wear.hand.side); else if (this.held && this.frozen) { this.act = null; this.pose(this.d); } this.held = !!this.wear.hand;
    for (const k in this.wear) { const w = this.wear[k]; w.tick?.(t, dt, this);
      if (w.up) { const h = w.holder; h.parent.updateWorldMatrix(true, false); h.parent.getWorldQuaternion(Q1).invert(); this.root.getWorldQuaternion(Q2); h.quaternion.copy(Q1.multiply(Q2)); }
      if (w.stick) { const h = w.holder, s = w.side === 'L' ? 1 : -1; h.parent.updateWorldMatrix(true, false); const fy = V(s, 0, 0).transformDirection(w.inv).transformDirection(h.parent.matrixWorld).y; h.quaternion.copy(w.base).premultiply(Q1.setFromAxisAngle(V(0, 1, 0), s * (fy > 0 ? 1.05 : .55) * fy)); } } // 举起手时棒子朝上，垂手时朝前 // 拎着的东西始终朝下
  }
  dispose() { this.gone = true; this.root.removeFromParent(); this.model?.dispose?.(); for (const k in this.extra) this.extra[k].dispose?.(); }
}

/* 地面有一点起伏时站平；起伏大了就跟着地面走 */
const settle = (y, b) => { const d = y - b, a = Math.abs(d); return a < .05 ? b : a < .2 ? b + d * (a - .05) / .15 : y; };

/* ---------- 舞台 ---------- */
export class Stage {
  constructor(canvas, opt = {}) {
    this.canvas = canvas; this.on = {}; this.loads = 0; this.pending = 0; this.t = 0; this.items = new Map(); this.play = true; this.quality = 1; this.need = 2;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = true;
    this.phone = opt.phone; this.post = new Post(r, 4);
    const s = this.scene = new T.Scene(); s.background = new T.Color('#fbe9e6');
    this.world = new T.Group(); this.setG = new T.Group(); s.add(this.setG, this.world);
    this.camera = new T.PerspectiveCamera(30, 16 / 9, .05, 200); this.camera.position.set(.3, 1.35, 4.8);
    // 灯
    const k = this.key = new T.DirectionalLight('#fff', Math.PI * .82); k.castShadow = true; k.shadow.mapSize.set(opt.phone ? 1024 : 2048, opt.phone ? 1024 : 2048); k.shadow.radius = 5; k.shadow.bias = -.0006;
    const c = k.shadow.camera; c.left = c.bottom = -3.2; c.right = c.top = 3.2; c.near = .5; c.far = 26;
    this.amb = new T.AmbientLight('#fff', Math.PI * .18); this.sideL = new T.DirectionalLight('#f8c', 0); this.sideR = new T.DirectionalLight('#8cf', 0);
    this.sideL.position.set(-3, 1.6, -1.2); this.sideR.position.set(3, 1.6, -1.2); s.add(k, k.target, this.amb, this.sideL, this.sideR);
    // 影子落在这几张透明的平面上
    this.catch = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShadowMaterial({ color: '#5a3a78', opacity: .3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 })); this.catch.rotation.x = -Math.PI / 2; this.catch.position.y = .014; this.catch.receiveShadow = true; this.catch.renderOrder = -4; s.add(this.catch);
    // 天空
    this.sky = new T.Mesh(new T.SphereGeometry(42, 48, 32), new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false })); this.sky.scale.x = -1; this.sky.renderOrder = -100; this.sky.visible = false; this.sky.frustumCulled = false; s.add(this.sky);
    // 飘落物、追光锥
    this.fall = Object.fromEntries(Object.keys(FALL).map(f => { const p = particles(f); s.add(p.mesh); return [f, p]; }));
    this.cones = this.makeCones(); s.add(this.cones);
    // 镜头
    const o = this.orbit = new OrbitControls(this.camera, canvas); o.enableDamping = true; o.dampingFactor = .12; o.minDistance = .5; o.maxDistance = 14; o.target.set(0, .95, 0); o.zoomSpeed = .8; o.rotateSpeed = .45; o.maxPolarAngle = 1.72;
    o.addEventListener('change', () => this.dirty()); o.addEventListener('end', () => this.on.camera?.(this.camOut()));
    this.focus = V(0, .95, 0); this.overlay = new T.Scene(); this.makeGizmo();
    this.set = { key: null, models: [], solids: [] }; this.L = null; this.last = 0; this.slow = 0;
    this.tints = { flat: new T.Color(1, 1, 1), rim: new T.Color(0) };
    progress.on = (a, b) => this.on.progress?.(a, b);
  }
  busy(n) { this.pending += n; this.on.busy?.(this.pending); this.dirty(4); if (!this.pending) { this.on.idle?.(); } }
  idle() { return this.pending ? new Promise(r => { const f = () => this.pending ? setTimeout(f, 30) : r(); f(); }) : Promise.resolve(); }
  fail(e) { console.warn(e); this.on.error?.(e); }
  dirty(n = 2) { this.need = Math.max(this.need, n); }

  /* ----- 照着数据摆 ----- */
  async sync(S) {
    this.S = S; this.play = S.play !== false;
    this.syncLight(S.light); this.syncCam(S.cam); const jobs = [this.syncSet(S)];
    const keep = new Set(S.items.map(i => i.id)); for (const [id, it] of this.items) if (!keep.has(id)) { it.dispose(); this.items.delete(id); }
    for (const d of S.items) { let it = this.items.get(d.id); if (!it) this.items.set(d.id, it = new Item(this, d)); jobs.push(it.sync(d)); }
    this.pickFocus(); this.dirty(); await Promise.all(jobs); this.pickFocus(); this.dirty(3);
  }
  async syncSet(S) {
    const key = S.set + (S.set === 'studio' ? ':' + (S.studio || 'pink') : ''), def = SETS[S.set]; this.def = def; this.syncSky();
    this.catch.position.y = (def.y || 0) + .014;
    if (this.set.key === key) { this.setDetails(); return; }
    this.set.key = key; const my = this.setLoad = (this.setLoad || 0) + 1; this.busy(1);
    try {
      let L;
      if (def.make) L = [buildSet(def.make, STUDIO[S.studio || 'pink'])];
      else L = await Promise.all([loadModel('glb/sets/set_' + (def.file || S.set) + '.glb'), ...(def.extra ? [loadModel('glb/props/' + def.extra + '.glb')] : [])]);
      if (my !== this.setLoad) { for (const m of L) m.dispose?.(); return; }
      for (const m of this.set.models) { this.setG.remove(m.scene); m.dispose?.(); }
      this.set.models = L; this.set.solids = [];
      for (const m of L) { this.setG.add(m.scene); this.tintModel(m); m.scene.updateMatrixWorld(true); m.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = false; if (o.renderOrder <= -100) this.set.dome = o; else if (!o.material.transparent && !o.userData.billboard && !o.name.endsWith('__line')) this.set.solids.push(o); }); }
      this.setDetails(); this.syncSky();
    } catch (e) { this.set.key = null; this.fail(e); } finally { this.busy(-1); }
  }
  setDetails() {
    const m = this.set.models[0]; if (!m) return;
    const b = m.scene.getObjectByName('blanket'); if (b) b.visible = this.S.items.some(i => i.kind === 'girl' && i.act === 'sit' && i.seat === 'none' && Math.hypot(i.x, i.z) < .15 && Math.abs(i.y) < .05);
    const p = m.scene.getObjectByName('pl'); if (p) p.visible = false;
    for (const n of this.set.models) n.lights?.(this.L);
  }
  syncSky() {
    const L = this.L; if (!L) return; const own = this.def?.sky, k = L.sky || own, dome = this.set.dome, studio = !own;
    const swap = !studio && L.sky && L.sky !== own || this.def?.make === 'stage';
    if (dome && dome.parent) dome.visible = !swap; this.sky.visible = !!swap;
    if (swap) { const t = skyTexture(k || 'night'); if (this.sky.material.map !== t) { this.sky.material.map = t; this.sky.material.needsUpdate = true; } }
  }
  syncLight(L) {
    this.L = L; const P = this.post.u, dir = (az, el) => V(Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), Math.cos(az * D) * Math.cos(el * D));
    const d = this.dir = dir(L.key.az, L.key.el);
    this.key.color.set(L.key.c); this.key.intensity = Math.PI * .82 * L.key.i; this.amb.color.set(L.amb.c); this.amb.intensity = Math.PI * .18 * L.amb.i;
    this.sideL.color.set(L.sideL.c); this.sideL.intensity = Math.PI * .8 * L.sideL.i; this.sideR.color.set(L.sideR.c); this.sideR.intensity = Math.PI * .8 * L.sideR.i;
    this.catch.material.opacity = L.shadow * .62;
    this.tints.flat.set(L.tint); this.tints.rim.set(L.rim.c).multiplyScalar(L.rim.i * .62); this.retint();
    const p = L.pat; P.pk.value = Math.max(0, PATTERNS.indexOf(p.k)); P.pc.value.set(p.c).convertLinearToSRGB(); P.pd.value.set(p.d).convertLinearToSRGB(); P.pp.value.set(p.i, p.size, p.soft, p.ang);
    const pd = p.k === 'spot' ? dir(L.key.az * .3, 78) : d; const u = V(0, 1, 0).cross(pd).normalize(), v = pd.clone().cross(u).normalize(); P.Ld.value.copy(pd); P.Lu.value.copy(u); P.Lv.value.copy(v);
    P.shc.value.set(L.shaft.c).convertLinearToSRGB(); P.sh.value.x = L.shaft.i; P.sh.value.w = 1; P.bk.value.set(L.bokeh.i, L.bokeh.size, 3.7, 0); P.bkc.value.set(L.bokeh.c).convertLinearToSRGB();
    P.glow.value = L.glow; P.dof.value = L.dof; P.vig.value = L.vig; P.warm.value = L.warm; P.sat.value = L.sat; P.con.value = L.con; P.bri.value = L.bri; P.grain.value = L.grain;
    P.hz.value.set(L.haze.i, .20, 0, 0); P.hazeColor.value.set(L.haze.c).convertLinearToSRGB();
    this.cones.visible = L.cone.i > .01; const C = this.cones.children; C.forEach((c, i) => { c.material.uniforms.c.value.set(i ? L.cone.c2 : L.cone.c).convertLinearToSRGB(); c.material.uniforms.i.value = L.cone.i * (i ? .55 : 1); });
    if (this.def) { this.syncSky(); this.setDetails(); } this.dirty();
  }
  retint() { for (const m of this.set.models) this.tintModel(m); for (const it of this.items.values()) { if (it.model) this.tintModel(it.model); for (const k in it.wear) this.tintModel({ scene: it.wear[k].holder }); for (const c of it.extra.cats?.list || []) this.tintModel(c); if (it.extra.letter?.m) this.tintModel(it.extra.letter.m); } }
  tintModel(m) {
    const inSet = this.set?.models.includes(m);
    m.scene.traverse(o => { const q = o.material; if (!q || Array.isArray(q)) return; const u = q.userData;
      if (u.base && q.blending !== T.AdditiveBlending && !u.self) q.color.copy(u.base).multiply(this.tints.flat);
      if (u.rim0 && q.parametricRimColorFactor) { const k = inSet ? .2 : u.skinny ? .22 : /fur/.test(q.name) ? .45 : 1; q.parametricRimColorFactor.copy(u.rim0).add(new T.Color().copy(this.tints.rim).multiplyScalar(k)); q.parametricRimFresnelPowerFactor = 2.6; q.parametricRimLiftFactor = .02; q.rimLightingMixFactor = .25; } });
  }
  syncCam(c) { if (!c) return; this.camera.position.set(...c.p); this.orbit.target.set(...c.t); this.camera.fov = c.fov; this.roll = c.roll || 0; this.camera.updateProjectionMatrix(); const lim = this.S?.set && !SETS[this.S.set].free; this.orbit.minAzimuthAngle = lim ? -1.45 : -Infinity; this.orbit.maxAzimuthAngle = lim ? 1.45 : Infinity; this.dirty(); }
  camOut() { const f = v => v.toArray().map(x => +x.toFixed(3)); return { p: f(this.camera.position), t: f(this.orbit.target), fov: this.camera.fov, roll: this.roll }; }
  /* 投影光和对焦以谁为中心：第一个人物，没有人就用猫 */
  pickFocus() { const L = this.S.items, m = L.find(i => i.kind === 'girl') || L.find(i => i.kind === 'cat'); if (m) this.focus.set(m.x, m.y + (m.kind === 'girl' ? (m.act === 'sit' ? .85 : .98) : .24) * (m.s || 1), m.z); else this.focus.set(...(this.def?.at || [0, .9, 0])); }

  /* ----- 追光 ----- */
  makeCones() {
    const G = new T.Group(), g = new T.CylinderGeometry(.05, 1, 1, 48, 1, true); g.translate(0, -.5, 0);
    const mk = () => new T.Mesh(g, new T.ShaderMaterial({ uniforms: { c: { value: new T.Color() }, i: { value: 0 }, t: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false,
      vertexShader: 'varying float h;varying vec3 n,e;void main(){h=-position.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform vec3 c;uniform float i,t;varying float h;varying vec3 n,e;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.2);float a=f*mix(1.,.10,smoothstep(0.,1.,h))*smoothstep(1.,.86,h)*(.92+.08*sin(t*1.7+h*9.));gl_FragColor=vec4(c*a*i*.34,1.);}' }));
    for (let i = 0; i < 3; i++) { const o = mk(); o.renderOrder = 48; o.frustumCulled = false; G.add(o); } return G;
  }
  aimCones(t) {
    const f = this.focus, base = V(f.x, (this.def?.y || 0), f.z), R = 1.15 * this.L.pat.size / 1.25;
    this.cones.children.forEach((o, i) => { const sway = Math.sin(t * .5 + i * 2.1) * .35, top = i ? V(f.x + (i > 1 ? 3.4 : -3.4), base.y + 5.2, f.z - 1.6) : V(f.x + .7, base.y + 5.6, f.z + .9), end = i ? V(f.x + (i > 1 ? .9 : -.9) + sway, base.y, f.z - .7) : base; o.position.copy(top); const v = top.clone().sub(end); o.quaternion.setFromUnitVectors(V(0, 1, 0), v.clone().normalize()); o.scale.set(i ? .75 : R, v.length(), i ? .75 : R); o.material.uniforms.t.value = t; });
  }

  /* ----- 选中的提示圈 ----- */
  makeGizmo() {
    const G = this.giz = new T.Group(); const m = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, toneMapped: false });
    const ring = new T.Mesh(new T.RingGeometry(.94, 1, 72), m('#ffffff', .95)), ring2 = new T.Mesh(new T.RingGeometry(1, 1.035, 72), m('#e2718d', .9)); ring.rotation.x = ring2.rotation.x = -Math.PI / 2;
    const knob = new T.Mesh(new T.SphereGeometry(.10, 24, 16), m('#e2718d')), knob2 = new T.Mesh(new T.SphereGeometry(.06, 20, 14), m('#ffffff')); knob.position.z = knob2.position.z = 1.0; knob2.renderOrder = 2; knob.userData.h = 'turn';
    const up = new T.Group(), stick = new T.Mesh(new T.CylinderGeometry(.012, .012, .22, 10), m('#e2718d')), tip = new T.Mesh(new T.ConeGeometry(.055, .12, 20), m('#e2718d')); stick.position.y = .11; tip.position.y = .27; up.add(stick, tip); tip.userData.h = 'up';
    G.add(ring2, ring, knob, knob2); this.knobs = { ring: [ring, ring2, knob, knob2], up, knob, tip }; this.gizUp = up; this.overlay.add(G, up); G.visible = up.visible = false;
  }
  select(id) { this.sel = id; this.dirty(); }
  placeGizmo() {
    const it = this.sel && this.items.get(this.sel), on = !!(it && it.model && this.ui !== false); this.giz.visible = this.gizUp.visible = on; if (!on) return;
    const b = it.box, s = it.d.s || 1, r = Math.min(1.6, Math.max(.16, Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) * .5 * s) * 1.02); this.giz.position.copy(it.root.position); this.giz.position.y += .02 + Math.min(0, 0); this.giz.rotation.y = it.root.rotation.y; this.giz.scale.setScalar(r);
    for (const k of this.knobs.ring.slice(2)) k.scale.setScalar(Math.min(1.4, .42 / r + .2) * Math.min(1.6, this.camera.position.distanceTo(this.giz.position) / 5 * (this.phone ? 1.6 : 1)));
    this.gizUp.position.copy(it.root.position); this.gizUp.position.y += b.max.y * s + .06; const top = V(), k = this.gizUp.position; for (let i = 0; i < 24 && top.copy(k).setY(k.y + .30).project(this.camera).y > .95 && k.y > it.root.position.y + .1; i++) k.y -= .08; this.gizUp.scale.setScalar(Math.min(1.8, Math.max(.35, this.camera.position.distanceTo(this.gizUp.position) / 5 * (this.phone ? 1.5 : 1))));
  }

  /* ----- 点到了什么 ----- */
  ray(nx, ny) { const r = this._r ??= new T.Raycaster(); this.camera.updateMatrixWorld(); r.setFromCamera({ x: nx, y: ny }, this.camera); return r; }
  pickHandle(nx, ny) { if (!this.giz.visible) return null; this.overlay.updateMatrixWorld(true); const test = (o, px) => { const p = o.getWorldPosition(V()).project(this.camera), w = this.canvas.clientWidth / 2, h = this.canvas.clientHeight / 2; return Math.hypot((p.x - nx) * w, (p.y - ny) * h) < px; }; const px = this.phone ? 18 : 17; return test(this.knobs.tip, px) ? 'up' : test(this.knobs.knob, px) ? 'turn' : null; }
  pick(nx, ny) {
    const r = this.ray(nx, ny); let best = null, bd = 1e9; const inv = new T.Matrix4(), q = new T.Ray(), h = V();
    for (const it of this.items.values()) {
      if (!it.model || !it.root.visible || it.d.lock) continue; it.root.updateMatrixWorld(true);
      if (it.d.kind === 'girl' || it.d.kind === 'cat') { inv.copy(it.root.matrixWorld).invert(); q.copy(r.ray).applyMatrix4(inv); const b = it.box.clone(); if (it.d.kind === 'girl' && it.d.act === 'sit') b.max.y = 1.32; if (!q.intersectBox(b, h)) continue; const d = h.applyMatrix4(it.root.matrixWorld).distanceTo(r.ray.origin); if (d < bd) { bd = d; best = it; } }
      else { inv.copy(it.root.matrixWorld).invert(); q.copy(r.ray).applyMatrix4(inv); const b = it.box.clone().expandByScalar(.03 / (it.d.s || 1)); if (!q.intersectBox(b, h)) continue; const hit = r.intersectObject(it.model.scene, true).find(k => !k.object.userData.nobox && !k.object.userData.billboard); const small = it.box.getSize(V()).multiplyScalar(it.d.s || 1).length() < .9; const d = hit ? hit.distance : small ? h.applyMatrix4(it.root.matrixWorld).distanceTo(r.ray.origin) + .02 : 1e9; if (d < bd) { bd = d; best = it; } }
    }
    return best && { id: best.id, dist: bd };
  }
  /* 鼠标下面能放东西的地方：先找朝上的表面，找不到就用当前高度的平面 */
  ground(nx, ny, except, y = this.def?.y || 0) {
    const r = this.ray(nx, ny), L = []; for (const it of this.items.values()) if (it.id !== except && it.model && it.root.visible && (it.d.kind === 'prop' || it.d.kind === 'deco') && !it.model.float) L.push(it.model.scene);
    const hits = r.intersectObjects(this.set.solids, false).concat(L.length ? r.intersectObjects(L, true) : []).sort((a, b) => a.distance - b.distance), n = V();
    for (const h of hits) { if (h.object.userData.billboard || h.object.userData.nobox || !h.face || h.distance > 16) continue; n.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (n.y < 0) n.negate(); if (n.y < .72) continue; const p = h.point; p.y = settle(p.y, this.def?.y || 0); return p; }
    const p = V(); if (r.ray.intersectPlane(new T.Plane(V(0, 1, 0), -y), p) && p.distanceTo(this.camera.position) < 14) return p; return null;
  }
  floorAt(x, z, from, except) {
    const r = this._down ??= new T.Raycaster(), base = this.def?.y || 0, L = []; r.set(V(x, from, z), V(0, -1, 0));
    for (const it of this.items.values()) if (it.id !== except && it.model && it.root.visible && (it.d.kind === 'prop' || it.d.kind === 'deco') && !it.model.float) L.push(it.model.scene);
    const n = V(); for (const h of r.intersectObjects(this.set.solids, false).concat(L.length ? r.intersectObjects(L, true) : []).sort((a, b) => a.distance - b.distance)) { if (h.object.userData.billboard || h.object.userData.nobox || !h.face) continue; n.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (Math.abs(n.y) < .72) continue; return settle(h.point.y, base); }
    return base;
  }
  planeHit(nx, ny, normal, at) { return this.ray(nx, ny).ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(normal, at), V()); }

  /* ----- 画 ----- */
  resize(w, h, dpr) { this.vw = w; this.vh = h; this.dpr = dpr; this.apply(); }
  apply() { const k = this.dpr * this.quality, w = Math.max(2, Math.round(this.vw * k)), h = Math.max(2, Math.round(this.vh * k)); if (this.pw === w && this.ph === h) return; this.pw = w; this.ph = h; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.post.size(w, h); this.post.blurSize(w, h); this.camera.aspect = this.vw / this.vh; this.camera.updateProjectionMatrix(); this.dirty(); }
  /* 镜头最低能放到哪里：不从下往上拍人物 */
  lowest(p) {
    let y = (this.def?.y || 0) + .40;
    for (const it of this.items.values()) { const d = it.d; if (d.kind !== 'girl' || !it.root.visible) continue; const s = d.s || 1, r = Math.hypot(p.x - d.x, p.z - d.z), hem = d.act === 'sit' ? .78 - .06 * r : d.act === 'jump' ? 1.30 - .07 * r : .80 - .28 * r; y = Math.max(y, d.y + Math.max(.40, hem) * s); }
    return y;
  }
  prepare(dt) {
    this.t += dt; const t = this.t, cam = this.camera;
    if (this.orbit.enabled) this.orbit.update(); cam.position.y = Math.max(cam.position.y, this.lowest(cam.position)); cam.lookAt(this.orbit.target); if (this.roll) cam.rotateZ(this.roll * D); cam.updateMatrixWorld();
    for (const m of this.set.models) { m.update?.(dt, cam); m.tick?.(t, cam); }
    for (const it of this.items.values()) it.update(dt, t, cam);
    const L = this.L; for (const k in this.fall) this.fall[k].update(t, cam, L.fall[k] || 0, V(this.focus.x * .6, this.focus.y - .95 + (this.def?.y || 0) * .3 + .9, this.focus.z * .4));
    this.key.target.position.copy(this.focus); this.key.position.copy(this.focus).addScaledVector(this.dir, 9); this.key.target.updateMatrixWorld();
    if (this.cones.visible) this.aimCones(t);
    // 小灯：离焦点近的先算
    const lamps = L.halo.i > .01 ? [{ p: V(this.focus.x + this.dir.x * .5, this.focus.y - .35, this.focus.z + .9), l: { r: 3.6 * L.halo.r, c: L.halo.c, i: L.halo.i }, s: 1, k: 1 }] : []; for (const it of this.items.values()) if (it.root.visible) for (const l of it.lamps) { const p = V(...l.p); it.root.updateMatrixWorld(); p.applyMatrix4(it.root.matrixWorld); lamps.push({ p, l, s: it.d.s || 1, k: (it.d.lit ?? 1) * (l.flicker ? .86 + .14 * Math.sin(t * 9 + it.id.length * 3) * Math.sin(t * 5.3 + 1) : 1) }); }
    for (const m of this.set.models) for (const l of m.lamps || []) lamps.push({ p: V(...l.p), l, s: 1, k: 1 });
    lamps.sort((a, b) => a.p.distanceTo(this.focus) - b.p.distanceTo(this.focus)); const P = this.post.u;
    for (let i = 0; i < LAMPS; i++) { const q = lamps[i]; if (q) { P.lp.value[i].set(q.p.x, q.p.y, q.p.z, q.l.r * q.s); P.lc.value[i].set(q.l.c).convertLinearToSRGB().multiplyScalar(q.l.i * q.k); } else P.lp.value[i].w = 0; }
    P.time.value = t; P.focus.value.copy(this.focus); P.focus.value.x += L.pat.x; P.focus.value.y += L.pat.y; P.cam.value.copy(cam.position); P.fd.value.x = cam.position.distanceTo(this.focus);
    // 光束从主光那一侧的上方照进来
    const right = V().setFromMatrixColumn(cam.matrixWorld, 0), sx = Math.max(-1, Math.min(1, this.dir.dot(right) * 1.6 || .3)); P.sh.value.y = .5 + sx * .62; P.sh.value.z = 1.22;
    this.r.shadowMap.needsUpdate = L.shadow > .01;
  }
  draw() {
    const cam = this.camera, P = this.post; P.u.iVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
    P.scenePass(this.scene, cam); P.blur(); P.finish(cam, cam.aspect); this.placeGizmo();
    if (this.giz.visible) { this.r.setRenderTarget(null); this.r.render(this.overlay, cam); }
  }
  frame(now) {
    if (this.phone && this.need < 2 && now - this.last < 30) return; // 手机上每秒三十帧就够，省电
    const dt = Math.min(.1, (now - (this.last || now)) / 1000); this.last = now; if (this.off || !this.S || !this.pw) return;
    if (this.play) this.need = Math.max(this.need, 1); if (this.need <= 0) { if (this.orbit.enabled && this.orbit.update()) this.need = 1; else return; }
    this.need--; this.prepare(this.play ? dt : 0); this.draw();
    // 太慢就降一点清晰度，流畅了再回来
    if (this.play && !this.pending && dt > 0) { this.avg = (this.avg || dt) * .92 + dt * .08; if (++this.slow > 45) { this.slow = 0; if (this.avg > .040 && this.quality > .4) { this.quality = Math.max(.4, this.quality * .82); this.apply(); } else if (this.avg < .019 && this.quality < 1) { this.quality = Math.min(1, this.quality * 1.12); this.apply(); } } }
  }
  start() { const f = n => { this._id = requestAnimationFrame(f); this.frame(n); }; this._id = requestAnimationFrame(f); }

  /* 导出：大图分块画，再拼起来，显存小也能出 4K；ss 是超采样倍数，边缘更细 */
  render(W, H, { dt = 0, ss = 2, maxTile = 2048 } = {}) {
    const cam = this.camera, asp = cam.aspect, M = 32, P = this.post, r = this.r;
    this.ui = false; cam.aspect = W / H; cam.updateProjectionMatrix();
    // 先画一张小的整图，算柔光
    const sw = Math.min(W, 1280), sh = Math.round(sw * H / W);
    r.setPixelRatio(1); r.setSize(sw, sh, false); P.size(sw, sh); P.blurSize(sw, sh); this.prepare(dt);
    P.u.iVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); P.scenePass(this.scene, cam); P.blur();
    // 再一块一块画大图
    const out = document.createElement('canvas'); out.width = W; out.height = H; const x = out.getContext('2d'); x.imageSmoothingQuality = 'high';
    const nx = Math.ceil(W * ss / maxTile), ny = Math.ceil(H * ss / maxTile), tw = Math.ceil(W / nx), th = Math.ceil(H / ny), fw = (tw + 2 * M) * ss, fh = (th + 2 * M) * ss;
    r.setSize(fw, fh, false); P.size(fw, fh);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const ox = i * tw - M, oy = j * th - M, w = tw + 2 * M, h = th + 2 * M;
      cam.setViewOffset(W, H, ox, oy, w, h); P.scenePass(this.scene, cam); P.finish(cam, W / H, [ox / W, 1 - (oy + h) / H, w / W, h / H]);
      x.drawImage(this.canvas, M * ss, M * ss, tw * ss, th * ss, i * tw, j * th, tw, th);
    }
    cam.clearViewOffset(); cam.aspect = asp; cam.updateProjectionMatrix(); this.ui = true; this.pw = 0; this.apply(); this.dirty(3);
    return out;
  }
}
export { sizes };
