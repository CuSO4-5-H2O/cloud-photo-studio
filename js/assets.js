/* 模型的读取：下载（带进度和缓存）、解析、换成影片的卡通材质 */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {MToonMaterial} from '@pixiv/three-vrm';
import {SIZES} from './sizes.js';

export const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = a => new T.Color().setRGB(a[0], a[1], a[2]);
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/* ---------- 下载 ---------- */
const files = new Map();
let wanted = 0, got = 0;
export const progress = { on: null };
const tell = () => progress.on?.(got, wanted);

/* sizes：每个模型的字节数，用来显示真实进度 */
export const sizes = SIZES;
export function fetchFile(url) {
  if (files.has(url)) return files.get(url);
  const p = (async () => {
    const size = sizes[url] || 3e5;
    wanted += size; tell();
    let seen = 0;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('没有下载到 ' + url.split('/').pop() + '（' + r.status + '）');
      const reader = r.body?.getReader?.();
      if (!reader) return await r.arrayBuffer();
      const parts = []; let n = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); n += value.length;
        const add = Math.min(size, n) - seen; seen += add; got += add; tell();
      }
      const all = new Uint8Array(n); let o = 0;
      for (const q of parts) { all.set(q, o); o += q.length; }
      return all.buffer;
    } finally {
      got += size - seen; tell();
      if (got >= wanted) { got = wanted = 0; tell(); }
    }
  })();
  files.set(url, p);
  // 衣服很多，手机内存有限：只留最近用过的几套
  const worn = [...files.keys()].filter(k => /\/girl_/.test(k) && !k.endsWith('girl_head.glb')); if (worn.length > 6) files.delete(worn[0]);
  p.catch(() => files.delete(url));
  return p;
}

/* ---------- 材质 ---------- */
const plain = new MToonMaterial({});
/* 自己做的小物件用的卡通材质 */
export function toon({ color = '#fff', shade, map = null, toony = .55, shift = 0, rim = null, side = T.FrontSide, opacity = 1, alphaTest = 0, emissive = null } = {}) {
  const m = new MToonMaterial({ map, shadeMultiplyTexture: map });
  m.color.set(color);
  m.shadeColorFactor.copy(shade ? new T.Color(shade) : m.color.clone().lerp(new T.Color('#c98aa6'), .42));
  m.shadingToonyFactor = toony; m.shadingShiftFactor = shift; m.giEqualizationFactor = .9;
  m.matcapFactor?.set('#000');
  m.parametricRimColorFactor.set(rim || '#000');
  if (emissive) m.emissive.set(emissive);
  m.side = side; m.opacity = opacity; m.transparent = opacity < 1; m.alphaTest = alphaTest; m.depthWrite = opacity >= 1;
  m.userData.rim0 = m.parametricRimColorFactor.clone();
  m.update(0);
  return m;
}
/* 模型文件里记着影片的卡通参数（userData.toon），照着还原 */
function toToon(m) {
  const t = m.userData.toon;
  const q = new MToonMaterial({ map: m.map || null, shadeMultiplyTexture: m.map || null, transparentWithZWrite: false });
  q.color.copy(rgb(t.color)); q.shadeColorFactor.copy(rgb(t.shade));
  q.shadingShiftFactor = t.shift; q.shadingToonyFactor = t.toony; q.giEqualizationFactor = t.gi ?? .9; q.v0CompatShade = !!t.v0;
  q.matcapFactor?.set('#000');
  q.parametricRimColorFactor.copy(t.rim ? rgb(t.rim) : new T.Color(0));
  if (t.rim) { q.parametricRimFresnelPowerFactor = t.rimPower ?? 5; q.parametricRimLiftFactor = t.rimLift ?? 0; }
  q.name = m.name; q.side = m.side; q.transparent = m.transparent; q.opacity = m.opacity; q.alphaTest = m.alphaTest;
  q.depthWrite = t.depthWrite ?? !m.transparent;
  if (m.vertexColors) { q.vertexColors = true; q.ignoreVertexColor = false; q.fragmentShader = q.fragmentShader.replaceAll('*= vColor;', '*= vColor.rgb;'); }
  if (t.a2c) { // 猫毛：用多重采样做柔和的毛尖
    q.alphaToCoverage = true; q.blending = T.CustomBlending;
    q.blendSrc = T.OneFactor; q.blendDst = T.ZeroFactor; q.blendSrcAlpha = T.ZeroFactor; q.blendDstAlpha = T.OneFactor;
  }
  q.userData = { ...m.userData, rim0: q.parametricRimColorFactor.clone(), skinny: /face|eyes|skin/.test(m.name) };
  q.update(0);
  return q;
}
function outlineOf(q) {
  const o = q.userData.toon.outline, l = q.clone();
  l.isOutline = true; l.side = T.BackSide; l.outlineWidthMode = 'worldCoordinates'; l.outlineWidthFactor = o.width;
  l.outlineColorFactor.copy(rgb(o.color)); l.outlineLightingMixFactor = o.mix ?? 1; l.userData = {};
  l.update(0);
  return l;
}

/* ---------- 新衣服的文件：脸和头发是共用的一份，动作是压紧的数据 ---------- */
const HEAD = 'glb/characters/girl_head.glb';
async function addHead(file, buf) {
  const h = await gltf.parseAsync(buf, ''), bones = {}, L = []; let home = file.scene;
  file.scene.traverse(o => { if (o.isBone) bones[o.name] = o; else if (o.isSkinnedMesh) home = o.parent; });
  h.scene.traverse(o => { if (o.isSkinnedMesh) L.push(o); });
  const sk = new Map();
  for (const o of L) {
    let k = sk.get(o.skeleton); if (!k) sk.set(o.skeleton, k = new T.Skeleton(o.skeleton.bones.map(b => bones[b.name] || home), o.skeleton.boneInverses));
    home.add(o); o.bind(k, o.bindMatrix);
  }
  return Object.fromEntries(h.animations.map(a => [a.name, a.tracks]));
}
/* 每个动作第一次用到时才展开。r 是转动、p 是位移；m 每帧都有值，s 整段不变 */
function unpack(M, view, faces, scene) {
  const out = {}, rest = {}; for (const n of M.names) rest[n] = scene.getObjectByName(n);
  for (const name in M.clips) {
    const c = M.clips[name]; let clip;
    Object.defineProperty(out, name, { enumerable: true, get() {
      if (clip) return clip;
      const tr = [...(faces[name] || [])], times = Float32Array.from({ length: c.n }, (_, i) => i / (c.n - 1) * c.d);
      for (const [q, z, Q, path, Track] of [[c.r, 4, M.qr, '.quaternion', T.QuaternionKeyframeTrack], [c.p, 3, M.qp, '.position', T.VectorKeyframeTrack]]) {
        const count = q.m.length * c.n + q.s.length; if (!count) continue;
        const raw = new Uint8Array(count * 8); MeshoptDecoder.decodeVertexBuffer(raw, count, 8, new Uint8Array(view, q.o, q.b));
        const A = new Int16Array(raw.buffer); let o = 0;
        const read = (n, i) => { const v = new Float32Array(n * z); for (let f = 0; f < n; f++, o += 4) { let l = 0; for (let e = 0; e < z; e++) { v[f * z + e] = A[o + e] / Q; l += v[f * z + e] ** 2; } if (z === 4) { l = Math.sqrt(l) || 1; for (let e = 0; e < 4; e++) v[f * 4 + e] /= l; } } if (rest[M.names[i]]) tr.push(new Track(M.names[i] + path, n > 1 ? times : [0], v)); };
        for (const i of q.m) read(c.n, i);
        for (const i of q.s) read(1, i);
      }
      return clip = new T.AnimationClip(name, c.d, tr);
    } });
  }
  return out;
}

/* ---------- 解析成一个可以用的角色或物件 ---------- */
export async function loadModel(url) {
  const [buf, headBuf] = await Promise.all([fetchFile(url), /\/girl_/.test(url) && !/girl_(sailor|coat|qipao)\./.test(url) ? fetchFile(HEAD) : null]);
  const file = await gltf.parseAsync(buf, '');
  const root = file.scene, U = root.userData;
  const faceTracks = headBuf && U.head ? await addHead(file, headBuf) : {};
  const packed = U.motion ? unpack(U.motion, await file.parser.getDependency('bufferView', U.motion.view), faceTracks, root) : null;
  delete U.motion;
  const rest = {}, boards = [], drift = [], side = [], clipPins = [], faces = {}, cache = new Map(), lines = [];
  const toons = new Set(), flats = new Set();
  root.updateMatrixWorld(true);
  root.traverse(o => { if (o.isBone) rest[o.name] = o.matrixWorld.clone(); });
  root.traverse(o => {
    o.frustumCulled = !o.isSkinnedMesh && o.frustumCulled;
    if (o.userData.billboard) boards.push(o);
    if (o.userData.drift) drift.push([o, o.position.x, o.userData.drift]);
    const f = /^face_(open|closed|happy|half)$/.exec(o.name); if (f) faces[f[1]] = o;
    if (!o.isMesh) return;
    const src = o.material, u = src.userData;
    let m = cache.get(src);
    if (!m) {
      m = src;
      if (u.toon) { m = toToon(src); toons.add(m); }
      if (u.flat) {
        if (u.flat.additive) m.blending = T.AdditiveBlending;
        m.toneMapped = false; m.fog = false;
        if (u.flat.depthWrite === false) m.depthWrite = false;
        if (u.flat.depthTest === false) m.depthTest = false;
        m.userData.base = m.color.clone();
        flats.add(m);
      }
      cache.set(src, m);
    }
    o.material = m;
    o.renderOrder = u.toon?.order ?? u.flat?.order ?? o.userData.order ?? 0;
    if (/^hair_clip/.test(o.name)) clipPins.push(o);
    if (o.morphTargetDictionary && 'side_L' in o.morphTargetDictionary) side.push(o);
    if (u.toon?.outline) lines.push([o, m]);
    // 投影：毛尖、眼睛和半透明的东西不参加
    o.castShadow = !!u.toon && !m.transparent && !/fur|eyes|face/.test(m.name);
  });
  const oc = new Map();
  for (const [o, m] of lines) {
    let l = oc.get(m); if (!l) oc.set(m, l = outlineOf(m));
    const c = o.isSkinnedMesh ? new T.SkinnedMesh(o.geometry, l) : new T.Mesh(o.geometry, l);
    if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix);
    if (o.morphTargetInfluences) { c.morphTargetInfluences = o.morphTargetInfluences; c.morphTargetDictionary = o.morphTargetDictionary; }
    c.name = o.name + '__line'; c.frustumCulled = false; c.renderOrder = o.renderOrder;
    if (o.isSkinnedMesh) { o.parent.add(c); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); } else o.add(c);
  }
  const mixer = new T.AnimationMixer(root), clips = packed || Object.fromEntries(file.animations.map(a => [a.name, a]));
  let now = null, time = 0;
  const head = root.getObjectByName('Face_J_Bip_C_Head'), v = new T.Vector3(), p = new T.Vector3(), q = new T.Quaternion();
  const api = {
    scene: root, rest, clips, mixer, faces, toons, flats,
    play(name, { fade = .3, loop = true } = {}) {
      const a = clips[name]; if (!a) return;
      const n = mixer.clipAction(a);
      n.reset(); n.setLoop(loop ? T.LoopRepeat : T.LoopOnce); n.clampWhenFinished = !loop; n.paused = false; n.enabled = true; n.setEffectiveWeight(1);
      if (now && now !== n) { if (fade) n.crossFadeFrom(now, fade, false); else now.stop(); }
      n.play(); now = n;
    },
    /* 停在动作的某一刻，u 从 0 到 1 */
    hold(name, u) {
      const a = clips[name]; if (!a) return;
      if (!now || now.getClip() !== a) this.play(name, { fade: 0 });
      mixer.stopAllAction(); now = mixer.clipAction(a); now.reset(); now.setLoop(T.LoopRepeat); now.play();
      mixer.setTime(Math.min(.9995, u) * a.duration);
    },
    seek(u) { if (!now) return; now.time = u * now.getClip().duration; mixer.update(0); },
    get phase() { return now ? now.time / now.getClip().duration : 0; },
    face(name) { for (const k in faces) faces[k].scale.setScalar(k === name ? 1 : 1e-4); },
    update(dt, camera, frozen) {
      time += dt; if (!frozen) mixer.update(dt);
      for (const [o, x, d] of drift) o.position.x = x + time * d;
      for (const o of boards) { o.parent.getWorldQuaternion(q).invert(); o.quaternion.copy(q.multiply(camera.quaternion)); }
      if (head && (side.length || clipPins.length)) { // 从侧面看时，鬓发张开、发夹隐去
        head.updateWorldMatrix(true, false); p.setFromMatrixPosition(head.matrixWorld); head.getWorldQuaternion(q);
        v.copy(camera.position).sub(p).applyQuaternion(q.invert());
        const a = Math.atan2(-v.x, -v.z);
        for (const o of side) { o.morphTargetInfluences[o.morphTargetDictionary.side_L] = step(.34, 1.15, a); o.morphTargetInfluences[o.morphTargetDictionary.side_R] = step(.34, 1.15, -a); }
        for (const o of clipPins) { const k = step(-.62, -.4, a); o.material.opacity = k; o.visible = k > .02 && !o.userData.off; }
      }
    },
    dispose() {
      mixer.stopAllAction(); mixer.uncacheRoot(root);
      root.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); o.skeleton?.dispose?.(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } });
    }
  };
  if (faces.open) api.face('open');
  return api;
}

/* 把 child 挂到骨骼上。位置按角色站在原点、面向 +Z、没有动作时的坐标写 */
export function attachTo(model, bone, child, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  const b = model.scene.getObjectByName(bone), h = new T.Group();
  h.position.set(...p); h.rotation.set(...r, 'YXZ');
  if (Array.isArray(s)) h.scale.set(...s); else h.scale.setScalar(s);
  h.add(child); h.updateMatrix(); h.applyMatrix4(model.rest[bone].clone().invert());
  b.add(h);
  return h;
}
