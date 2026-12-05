// Gerçek (GLB) modeller: Ferrari 458 (araç), Mixamo karakterleri (Michelle, Vanguard).
// Kaynak/lisanslar için bkz. CREDITS.md
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import ferrariUrl from '../assets/models/ferrari.glb?inline';
import cityUrl from '../assets/models/city.glb?inline';
import cityLodUrl from '../assets/models/city_lod.glb?inline';
import { makeGun, beamMat, beamGeo, setQCarFactory, type HumanModel, type CarModel, type CarType, CAR_SPECS } from './models';

// Quaternius (CC0) düşük çokgenli insan/araç paketleri: dosya adı -> data URI
const Q_URLS = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> }).glob('../assets/models/{m,w,c}_*.glb', { query: '?inline', import: 'default', eager: true });

interface Pack { city: GLTF; ferrari: GLTF; q: Record<string, GLTF> }
let PACK: Pack | null = null;
export const glbReady = () => !!PACK;

async function parse(url: string, loader: GLTFLoader): Promise<GLTF> {
  const buf = await (await fetch(url)).arrayBuffer();
  return loader.parseAsync(buf, '');
}
export async function loadGlbAssets(): Promise<void> {
  if (PACK) return;
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const [city, ferrari, cityLod] = await Promise.all([parse(cityUrl, loader), parse(ferrariUrl, loader), parse(cityLodUrl, loader)]);
  const q: Record<string, GLTF> = {};
  await Promise.all(Object.entries(Q_URLS).map(async ([path, url]) => { q[path.split('/').pop()!.replace('.glb', '')] = await parse(url, loader); }));
  for (const g of Object.values(q)) g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
  buildKit(city); buildKit(cityLod);
  PACK = { city, ferrari, q };
}

// ------------------------------------------------------------------ insanlar
export interface GlbAnim {
  play(clip: 'idle' | 'walk' | 'run' | 'dance', timeScale: number): void;
  update(dt: number): void;
  pose: 'none' | 'aim' | 'up' | 'phone';
  pitch: number;
}


export function makeFerrariModel(color: number): CarModel | null {
  if (!PACK) return null;
  const spec = CAR_SPECS.sport;
  const root = SkeletonUtils.clone(PACK.ferrari.scene) as THREE.Group;
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const holder = new THREE.Group(); holder.rotation.y = Math.PI; holder.add(root); body.add(holder);
  // boya malzemesi
  let bodyMat: THREE.MeshPhysicalMaterial | null = null;
  const lightsHead: THREE.Mesh[] = [], lightsTail: THREE.Mesh[] = [];
  const wheelNodes: Record<string, THREE.Object3D> = {};
  root.traverse((n) => {
    if (/^wheel_(fl|fr|rl|rr)$/.test(n.name)) wheelNodes[n.name] = n;
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = n.name === 'body' || n.name === 'glass';
    if (n.name === 'body') {
      const old = m.material as THREE.MeshStandardMaterial;
      bodyMat = new THREE.MeshPhysicalMaterial({ color, metalness: 0.75, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 });
      void old; m.material = bodyMat;
    }
    if (n.name === 'lights_red') lightsTail.push(m);
    if (n.name === 'lights') lightsHead.push(m);
  });
  if (!bodyMat) bodyMat = new THREE.MeshPhysicalMaterial({ color });
  // far / stop lambaları için ışık veren yüzeyler
  const head = new THREE.MeshBasicMaterial({ color: 0x222222 }), tail = new THREE.MeshBasicMaterial({ color: 0x330000 });
  const hz = 2.18, tz = -2.2;
  const beams: THREE.Mesh[] = [];
  const lampGeo = new THREE.SphereGeometry(1, 10, 6);
  for (const sx of [-1, 1]) {
    const bm = new THREE.Mesh(beamGeo, beamMat); bm.position.set(sx * 0.66, 0.62, hz); bm.rotation.x = 0.07; bm.visible = false; body.add(bm); beams.push(bm);
    const h = new THREE.Mesh(lampGeo, head); h.scale.set(0.2, 0.05, 0.1); h.position.set(sx * 0.66, 0.66, hz - 0.18); h.rotation.x = -0.15; body.add(h);
    const t = new THREE.Mesh(lampGeo, tail); t.scale.set(0.2, 0.05, 0.06); t.position.set(sx * 0.7, 0.8, tz + 0.04); body.add(t);
  }
  void lightsHead; void lightsTail;
  // far huzmesi: models.ts içindeki ortak malzemeyi kullanır
  const spins: THREE.Object3D[] = [], steers: THREE.Object3D[] = [];
  for (const key of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) {
    const w = wheelNodes[key]; if (!w) continue;
    const parent = w.parent!;
    const steer = new THREE.Group(), spin = new THREE.Group();
    steer.position.copy(w.position); steer.quaternion.copy(w.quaternion); steer.scale.copy(w.scale);
    for (const c of [...w.children]) spin.add(c);
    steer.add(spin); parent.add(steer); parent.remove(w);
    spins.push(spin); if (key.startsWith('wheel_f')) steers.push(steer);
  }
  return { group, body, spins, steers, head, tail, bodyMat, beams, spec };
}


// ------------------------------------------------------------------ Quaternius insanları (prosedürel iskelet animasyonu)
const QO = ['Root', 'Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head', 'ShoulderL', 'UpperArmL', 'LowerArmL', 'HandL', 'ShoulderR', 'UpperArmR', 'LowerArmR', 'HandR', 'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR'];
const SKIN_NAMES = new Set(['Skin']), HAIR_NAMES = new Set(['Hair', 'Hair_Blond', 'Hair_Brown', 'Eyebrows', 'Hair_Black']), KEEP_NAMES = new Set(['Eye', 'Visor']);
const qMatCache = new Map<string, Map<string, THREE.Material>>();
export interface QHumanOpts { skin?: number; hair?: number; tint?: number; scale?: number }

function qMaterials(file: string, root: THREE.Object3D, o: QHumanOpts) {
  const key = `${file}|${o.skin}|${o.hair}|${o.tint}`;
  let map = qMatCache.get(key);
  if (!map) {
    map = new Map();
    root.traverse((n) => {
      const m = n as THREE.Mesh; if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if (map!.has(mat.uuid)) continue;
        const c = mat.clone() as THREE.MeshStandardMaterial;
        if (SKIN_NAMES.has(mat.name) && o.skin !== undefined) c.color.setHex(o.skin);
        else if (HAIR_NAMES.has(mat.name) && o.hair !== undefined) c.color.setHex(o.hair);
        else if (!KEEP_NAMES.has(mat.name) && !SKIN_NAMES.has(mat.name) && !HAIR_NAMES.has(mat.name) && o.tint !== undefined) c.color.multiply(new THREE.Color(o.tint));
        c.roughness = Math.max(c.roughness, 0.7); c.metalness = 0;
        map!.set(mat.uuid, c);
      }
    });
    qMatCache.set(key, map);
  }
  root.traverse((n) => { const m = n as THREE.Mesh; if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map((x) => map!.get(x.uuid) ?? x) : (map!.get(m.material.uuid) ?? m.material); });
}

const Rq = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));

export function makeHumanQ(file: string, o: QHumanOpts = {}): HumanModel {
  if (!PACK || !PACK.q[file]) throw new Error('Model yok: ' + file);
  const root = SkeletonUtils.clone(PACK.q[file].scene) as THREE.Group;
  root.updateMatrixWorld(true);
  const bones: Record<string, THREE.Object3D> = {};
  root.traverse((n) => { const nm = n.name; if (QO.includes(nm)) bones[nm] = n; });
  const restM: Record<string, THREE.Quaternion> = {}, restL: Record<string, THREE.Quaternion> = {}, parent: Record<string, string | null> = {};
  for (const n of QO) { const b = bones[n]; if (!b) continue; restM[n] = b.getWorldQuaternion(new THREE.Quaternion()); restL[n] = b.quaternion.clone(); parent[n] = b.parent && QO.includes(b.parent.name) ? b.parent.name : null; }
  const P0 = bones.Root.parent ? bones.Root.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
  const hipsY = bones.Hips.position.y;
  const sgnL = bones.UpperArmL.getWorldPosition(new THREE.Vector3()).x >= 0 ? 1 : -1; // sol kol hangi yönde
  qMaterials(file, root, o);
  const group = new THREE.Group(), rig = new THREE.Group(), holder = new THREE.Group();
  holder.scale.setScalar(o.scale ?? 0.94); holder.add(root); rig.add(holder); group.add(rig);

  const cur: Record<string, THREE.Quaternion> = {}, tgt: Record<string, THREE.Quaternion | undefined> = {};
  for (const n of QO) cur[n] = new THREE.Quaternion();
  const tmp = new THREE.Quaternion(), tmp2 = new THREE.Quaternion();
  const tq = (n: string, q: THREE.Quaternion) => { tgt[n] = (tgt[n] ?? new THREE.Quaternion()).copy(q).multiply(restM[n]); };

  let clip: 'idle' | 'walk' | 'run' | 'dance' = 'idle', ts = 1, phase = Math.random() * 6.28, blend = 0, t = 0;
  const hand = bones.HandR, handV = new THREE.Vector3();
  const guns = [new THREE.Group(), makeGun(1), makeGun(2), makeGun(3), makeGun(4)];
  const pivot = new THREE.Group(); root.add(pivot);
  for (let i = 1; i < guns.length; i++) pivot.add(guns[i]);

  const anim: GlbAnim = {
    pose: 'none', pitch: 0,
    play(c, s) { clip = c; ts = s; },
    update(dt) {
      t += dt;
      const moving = clip === 'walk' || clip === 'run';
      const base = clip === 'run' ? 9 : 5.7;
      if (moving) phase += dt * base * ts;
      blend += ((moving ? 1 : 0) - blend) * Math.min(1, dt * 8);
      const a = (clip === 'run' ? 0.95 : 0.5) * blend, kmax = (clip === 'run' ? 1.5 : 0.75) * blend;
      const sn = Math.sin(phase), cs = Math.cos(phase);
      for (const k of QO) tgt[k] = undefined;
      const sway = Math.sin(t * 1.6) * 0.03 * (1 - blend);
      // gövde eğimi
      if (clip === 'run') { tq('Abdomen', Rq(0.16 * blend, 0, 0)); }
      // bacaklar
      for (const side of ['L', 'R'] as const) {
        const sg = side === 'L' ? 1 : -1, s1 = sn * sg, c1 = cs * sg;
        const th = -a * s1, k = kmax * Math.max(0, c1);
        tq('UpperLeg' + side, Rq(th, 0, 0)); tq('LowerLeg' + side, Rq(th + k, 0, 0)); tmp.identity(); tgt['Foot' + side] = restM['Foot' + side].clone();
      }
      // kollar
      const armSide = (side: 'L' | 'R') => {
        const sd = side === 'L' ? sgnL : -sgnL, sg = side === 'L' ? 1 : -1;
        const down = Rq(0, 0, -sd * 1.3 + sway * sd);
        if (anim.pose === 'aim') {
          const q = Rq(-anim.pitch, 0, 0).multiply(Rq(0, -sd * (side === 'R' ? 1.5 : 1.35), 0));
          tq('UpperArm' + side, q); tq('LowerArm' + side, q); tq('Hand' + side, q);
        } else if (anim.pose === 'up') {
          const q = Rq(-0.15, 0, 0).multiply(Rq(0, 0, sd * 1.35)); tq('UpperArm' + side, q); tq('LowerArm' + side, q); tq('Hand' + side, q);
        } else if (anim.pose === 'phone' && side === 'R') {
          tq('UpperArm' + side, Rq(-0.35, 0, 0).multiply(down)); tq('LowerArm' + side, Rq(-2.2, 0, 0).multiply(down));
        } else {
          const sw = a * 0.8 * sn * sg;
          const bend = 0.12 + (clip === 'run' ? 0.9 : 0.25) * blend;
          tq('UpperArm' + side, Rq(sw, 0, 0).multiply(down)); tq('LowerArm' + side, Rq(sw - bend, 0, 0).multiply(down));
        }
      };
      armSide('L'); armSide('R');
      // iskelet zincirini uygula (üst -> alt)
      for (const n of QO) {
        const b = bones[n]; if (!b) continue;
        const pn = parent[n], pq = pn ? cur[pn] : P0, tg = tgt[n];
        if (tg) { tmp2.copy(pq).invert(); b.quaternion.copy(tmp2.multiply(tg)); cur[n].copy(tg); }
        else { b.quaternion.copy(restL[n]); cur[n].copy(pq).multiply(restL[n]); }
      }
      bones.Hips.position.y = hipsY + (clip === 'run' ? 0.03 : 0.015) * Math.abs(cs) * blend;
      // silah ele
      if (guns.some((g, i) => i > 0 && g.visible)) {
        root.updateMatrixWorld(true);
        hand.getWorldPosition(handV); root.worldToLocal(handV);
        pivot.position.copy(handV);
        if (anim.pose === 'aim') pivot.quaternion.copy(Rq(-anim.pitch, 0, 0)); else pivot.quaternion.copy(Rq(1.15, 0, 0));
      }
    },
  };
  const dummy = () => new THREE.Group();
  return { group, rig, legL: dummy(), legR: dummy(), armL: dummy(), armR: dummy(), guns, anim };
}

// ------------------------------------------------------------------ Quaternius araçları
const Q_CARS: Partial<Record<CarType, string[]>> = { sedan: ['c_NormalCar1', 'c_NormalCar2'], suv: ['c_SUV'], taxi: ['c_Taxi'], police: ['c_Cop'], sport: ['c_SportsCar', 'c_SportsCar2'] };
function makeQCar(type: CarType, color: number): CarModel | null {
  const files = Q_CARS[type]; if (!PACK || !files) return null;
  const file = files[Math.floor(Math.random() * files.length)];
  const spec = CAR_SPECS[type];
  const root = PACK.q[file].scene.clone(true);
  const bb = new THREE.Box3().setFromObject(root), size = bb.getSize(new THREE.Vector3());
  const sc = spec.len / size.z;
  const group = new THREE.Group(), body = new THREE.Group(), holder = new THREE.Group();
  holder.scale.setScalar(sc); holder.add(root); body.add(holder); group.add(body);
  const head = new THREE.MeshBasicMaterial({ color: 0x222222 }), tail = new THREE.MeshBasicMaterial({ color: 0x330000 });
  let bodyMat: THREE.MeshPhysicalMaterial | null = null;
  const recolor = type !== 'taxi' && type !== 'police';
  const spins: THREE.Object3D[] = [], steers: THREE.Object3D[] = [];
  const wheels: THREE.Object3D[] = [];
  root.traverse((n) => {
    if (/Wheel/.test(n.name) && n.parent === root) wheels.push(n);
    const m = n as THREE.Mesh; if (!m.isMesh) return;
    m.castShadow = true;
    const swap = (mat: THREE.Material) => {
      if (mat.name === 'Paint') {
        if (!bodyMat) { const sm = mat as THREE.MeshStandardMaterial; bodyMat = new THREE.MeshPhysicalMaterial({ color: recolor ? color : sm.color, metalness: 0.7, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }); }
        return bodyMat;
      }
      if (mat.name === 'LampHead') return head;
      if (mat.name === 'LampTail') return tail;
      const sm = mat as THREE.MeshStandardMaterial; if (sm.isMeshStandardMaterial) { sm.metalness = Math.min(sm.metalness, 0.35); }
      return mat;
    };
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
  });
  if (!bodyMat) bodyMat = new THREE.MeshPhysicalMaterial({ color });
  for (const w of wheels) {
    const front = /Front/.test(w.name);
    const spin = new THREE.Group(), steer = new THREE.Group();
    steer.position.copy(w.position); w.position.set(0, 0, 0);
    root.remove(w); spin.add(w); steer.add(spin); root.add(steer);
    spins.push(spin); if (front) steers.push(steer);
  }
  const H = size.y * sc, L = spec.len;
  const beams: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) { const bm = new THREE.Mesh(beamGeo, beamMat); bm.position.set(sx * 0.6, H * 0.4, L / 2 - 0.1); bm.rotation.x = 0.07; bm.visible = false; body.add(bm); beams.push(bm); }
  let bar: CarModel['bar'];
  if (type === 'police') {
    const red = new THREE.MeshBasicMaterial({ color: 0x220000 }), blue = new THREE.MeshBasicMaterial({ color: 0x000022 });
    const geo = new THREE.BoxGeometry(0.42, 0.1, 0.22);
    const r = new THREE.Mesh(geo, red), b = new THREE.Mesh(geo, blue);
    r.position.set(-0.24, H + 0.02, -0.1); b.position.set(0.24, H + 0.02, -0.1); body.add(r, b);
    bar = { red, blue };
  }
  return { group, body, spins, steers, head, tail, bar, bodyMat, beams, spec };
}
setQCarFactory((type, color) => {
  if (type === 'sport' && (color === 0xd01830 || Math.random() < 0.08)) { const f = makeFerrariModel(color); if (f) return f; }
  return makeQCar(type, color);
});


// ------------------------------------------------------------------ Quaternius Downtown City MegaKit (CC0)
export interface KitPart { geo: THREE.BufferGeometry; mat: THREE.Material }
const KIT = new Map<string, KitPart[]>();
function buildKit(gltf: GLTF) {
  gltf.scene.updateMatrixWorld(true);
  for (const child of gltf.scene.children) {
    const parts: KitPart[] = [];
    child.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const geo = m.geometry.clone();
      // meshopt/quantization: normalize edilmiş int16 öznitelikleri float'a çevir (matris uygularken kırpılmasın)
      for (const k of Object.keys(geo.attributes)) {
        const a = geo.getAttribute(k) as THREE.BufferAttribute;
        if (!(a.array instanceof Float32Array) || (a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) {
          const f = new Float32Array(a.count * a.itemSize);
          for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = [a.getX, a.getY, a.getZ, a.getW][c].call(a, i);
          geo.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
        }
      }
      geo.applyMatrix4(m.matrixWorld);
      geo.deleteAttribute('color'); // vertex rengi paketin aşınma maskesi; kapalı
      const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
      mat.vertexColors = false; mat.needsUpdate = true;
      parts.push({ geo, mat });
    });
    // aynı materyali paylaşan parçaları tek geometride birleştir (çizim çağrısı sayısını düşürür, görünüm aynı)
    const by = new Map<string, KitPart[]>();
    for (const q of parts) { const l = by.get(q.mat.uuid) ?? []; l.push(q); by.set(q.mat.uuid, l); }
    const merged: KitPart[] = [];
    for (const l of by.values()) {
      if (l.length === 1) { merged.push(l[0]); continue; }
      const keys = Object.keys(l[0].geo.attributes).filter((k) => l.every((q) => q.geo.attributes[k]));
      for (const q of l) for (const k of Object.keys(q.geo.attributes)) if (!keys.includes(k)) q.geo.deleteAttribute(k);
      for (const q of l) if (!q.geo.index) q.geo.setIndex([...Array(q.geo.attributes.position.count).keys()]);
      const g = mergeGeometries(l.map((q) => q.geo), false);
      merged.push(g ? { geo: g, mat: l[0].mat } : l[0]);
    }
    KIT.set(child.name, merged);
  }
}
export const kit = (name: string): KitPart[] => { const k = KIT.get(name); if (!k) throw new Error('Kit parçası yok: ' + name); return k; };
export const kitBox = (name: string) => { const b = new THREE.Box3(); for (const p of kit(name)) { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox!); } return b; };
