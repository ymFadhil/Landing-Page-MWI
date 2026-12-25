/**
 * The food itself. One parametric dough sheet and one murtabak model are shared by the
 * kitchen, the film, the game and the product viewer, so the food looks the same everywhere.
 */
import * as THREE from "three";
import { asset } from "@/lib/asset";

/* ---------- small helpers ---------- */
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x: number, y: number, z: number) => {
  // integer hash: these run millions of times while textures are painted
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483629);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = lerp;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
    w,
  );
}

/* ---------- textures ---------- */
export type FoodTextures = ReturnType<typeof makeTextures>;

// drawing noise is slow, so shared textures are painted once and reused by later scenes
const painted = new Map<string, HTMLCanvasElement>();

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true, key?: string) {
  let el = key ? painted.get(key) : undefined;
  if (!el) {
    el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    draw(el.getContext("2d")!);
    if (key) painted.set(key, el);
  }
  const t = new THREE.CanvasTexture(el);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function noiseMap(size: number, scale: number, seed: number) {
  return canvasTexture(size, size, (c) => {
    const img = c.createImageData(size, size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        // blend across the edges so the map tiles
        const n = (px: number, py: number) =>
          noise3((px / size) * scale, (py / size) * scale, seed) * 0.6 + noise3((px / size) * scale * 2.7, (py / size) * scale * 2.7, seed + 9) * 0.4;
        const u = x / size, v = y / size;
        const a = lerp(n(x, y), n(x - size, y), u), b = lerp(n(x, y - size), n(x - size, y - size), u);
        const g = lerp(a, b, v) * 255, i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        img.data[i + 3] = 255;
      }
    c.putImageData(img, 0, 0);
  }, false, `noise-${size}-${scale}-${seed}`);
}

export function makeTextures(manager?: THREE.LoadingManager) {
  const loader = new THREE.TextureLoader(manager);
  const crust = loader.load(asset("/assets/textures/crust.webp"));
  crust.colorSpace = THREE.SRGBColorSpace;
  crust.wrapS = crust.wrapT = THREE.MirroredRepeatWrapping;
  crust.anisotropy = 8;
  const cut = loader.load(asset("/assets/textures/cut.webp"));
  cut.colorSpace = THREE.SRGBColorSpace;
  cut.anisotropy = 8;
  const meat = loader.load(asset("/assets/textures/meat.webp"));
  meat.colorSpace = THREE.SRGBColorSpace;
  meat.wrapS = meat.wrapT = THREE.MirroredRepeatWrapping;
  const bump = noiseMap(256, 9, 3);
  const fine = noiseMap(256, 34, 7);
  const wood = canvasTexture(1024, 512, (c) => {
    c.fillStyle = "#4a2d1b";
    c.fillRect(0, 0, 1024, 512);
    const r = rng(11);
    for (let i = 0; i < 900; i++) {
      const y = r() * 512, dark = r() > 0.45;
      c.strokeStyle = dark ? `rgba(24,12,6,${0.05 + r() * 0.2})` : `rgba(150,98,58,${0.03 + r() * 0.12})`;
      c.lineWidth = 0.5 + r() * 2.2;
      c.beginPath();
      const a = 2 + r() * 7, p = r() * 6;
      for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x / 170 + p) * a);
      c.stroke();
    }
  }, true, "wood");
  const steel = canvasTexture(512, 512, (c) => {
    c.fillStyle = "#8d8781";
    c.fillRect(0, 0, 512, 512);
    const r = rng(5);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = r() > 0.5 ? `rgba(255,245,230,${r() * 0.07})` : `rgba(30,20,14,${r() * 0.09})`;
      c.fillRect(r() * 512 - 60, r() * 512, 60 + r() * 260, 0.6 + r());
    }
  }, true, "steel");
  const griddle = canvasTexture(1024, 1024, (c) => {
    const g = c.createRadialGradient(512, 512, 40, 512, 512, 512);
    g.addColorStop(0, "#3a2a20");
    g.addColorStop(0.55, "#241a15");
    g.addColorStop(0.9, "#15100e");
    g.addColorStop(1, "#4b3b30");
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
    const r = rng(21);
    for (let i = 0; i < 700; i++) {
      const a = r() * 6.28, rad = r() * 480, len = 0.1 + r() * 0.9;
      c.strokeStyle = r() > 0.6 ? `rgba(200,150,105,${r() * 0.09})` : `rgba(0,0,0,${r() * 0.22})`;
      c.lineWidth = 0.6 + r() * 2;
      c.beginPath();
      c.arc(512, 512, rad, a, a + len);
      c.stroke();
    }
    for (let i = 0; i < 60; i++) {
      const a = r() * 6.28, rad = r() * 430, s = 8 + r() * 46;
      const x = 512 + Math.cos(a) * rad, y = 512 + Math.sin(a) * rad;
      const o = c.createRadialGradient(x, y, 0, x, y, s);
      o.addColorStop(0, `rgba(120,70,30,${0.08 + r() * 0.16})`);
      o.addColorStop(1, "rgba(120,70,30,0)");
      c.fillStyle = o;
      c.fillRect(x - s, y - s, s * 2, s * 2);
    }
  }, true, "griddle");
  const smoke = canvasTexture(256, 256, (c) => {
    const img = c.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const d = Math.hypot(x - 128, y - 128) / 128;
        const n = noise3(x / 58, y / 58, 2) * 0.62 + noise3(x / 25, y / 25, 5) * 0.28 + noise3(x / 11, y / 11, 8) * 0.1;
        const i = (y * 256 + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = 255 * Math.pow(1 - Math.min(1, d), 1.4) * smooth(0.22, 0.85, n);
      }
    c.putImageData(img, 0, 0);
  }, true, "smoke");
  const glow = canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,.42)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }, true, "glow");
  const dough = canvasTexture(512, 512, (c) => {
    const img = c.createImageData(512, 512);
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        const n = noise3(x / 70, y / 70, 4) * 0.5 + noise3(x / 22, y / 22, 9) * 0.3 + noise3(x / 6, y / 6, 1) * 0.2;
        const blister = smooth(0.7, 0.86, noise3(x / 17, y / 17, 31));
        const i = (y * 512 + x) * 4, k = 0.8 + n * 0.3 + blister * 0.07;
        img.data[i] = Math.min(255, 246 * k);
        img.data[i + 1] = Math.min(255, 226 * k * (0.97 + n * 0.05));
        img.data[i + 2] = Math.min(255, 186 * k * (0.9 + n * 0.16));
        img.data[i + 3] = 255;
      }
    c.putImageData(img, 0, 0);
    const r = rng(8);
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `rgba(255,250,238,${r() * 0.35})`;
      c.beginPath();
      c.arc(r() * 512, r() * 512, r() * 2.4, 0, 7);
      c.fill();
    }
  }, true, "dough");
  return { crust, cut, meat, dough, bump, fine, wood, steel, griddle, smoke, glow };
}

/* ---------- dough ---------- */
const N = 76;
/** Roll a flat sheet around an axis at `edge`, by angle `theta`, with bend radius r. */
function bend(d: number, h: number, edge: number, theta: number, r: number): [number, number] {
  if (d <= 0 || theta <= 0) return [edge + d, h];
  const arc = r * theta;
  const phi = d < arc ? d / r : theta;
  const e = d < arc ? 0 : d - arc;
  const s = Math.sin(phi), c = Math.cos(phi);
  return [edge + r * s + e * c - h * s, r * (1 - c) + e * s + h * c];
}

export class Dough {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial>;
  /** stretch per corner: back-left, back-right, front-left, front-right */
  corners = [0, 0, 0, 0];
  /** left, right, back, front: 0 open, 1 folded */
  folds = [0, 0, 0, 0];
  wobble = 0;
  private dirty = true;
  private last = "";
  static foldX = 0.4;
  static foldZ = 0.32;

  constructor(tex: FoodTextures) {
    const geo = new THREE.PlaneGeometry(2, 2, N, N);
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.dough, color: "#fff3dc", roughness: 0.58, side: THREE.DoubleSide, bumpMap: tex.bump, bumpScale: 1.6,
      sheen: 0.5, sheenColor: new THREE.Color("#ffdf9e"), sheenRoughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.45,
      emissive: "#7a4311", emissiveIntensity: 0.07,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.update(true);
  }
  setStretch(v: number) {
    this.corners.fill(v);
  }
  get stretch() {
    return (this.corners[0] + this.corners[1] + this.corners[2] + this.corners[3]) / 4;
  }
  update(force = false) {
    const key = [...this.corners, ...this.folds, this.wobble].map((n) => n.toFixed(4)).join();
    if (!force && !this.dirty && key === this.last) return;
    this.last = key;
    this.dirty = false;
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const [c0, c1, c2, c3] = this.corners;
    const [fl, fr, fb, ff] = this.folds;
    const soft = Math.PI;
    let i = 0;
    for (let iy = 0; iy <= N; iy++)
      for (let ix = 0; ix <= N; ix++, i++) {
        const u = (ix / N) * 2 - 1, v = (iy / N) * 2 - 1;
        const a = (u + 1) / 2, b = (v + 1) / 2;
        const e = lerp(lerp(c0, c1, a), lerp(c2, c3, a), b);
        // square grid pressed into a disc for the ball of dough
        const dx = u * Math.sqrt(1 - (v * v) / 2), dz = v * Math.sqrt(1 - (u * u) / 2);
        const rr = Math.hypot(dx, dz);
        const lump = noise3(u * 2.2 + 4, v * 2.2, 1.3) - 0.5;
        const R = 0.4 + lump * 0.03;
        const dome = Math.sqrt(Math.max(0, 1 - rr * rr));
        const sq = 0.8;
        const edge = 1 + (noise3(u * 2.4, v * 2.4, 7) - 0.5) * 0.05;
        const sx = lerp(dx, u, sq) * edge, sz = lerp(dz, v, sq) * edge;
        const grow = smooth(0, 1, e);
        let x = lerp(dx * R * 1.12, sx, grow), z = lerp(dz * R * 1.12, sz, grow);
        const thin = Math.max(Math.abs(u), Math.abs(v));
        let y =
          lerp(dome * 0.3 * (1 + lump * 0.2), 0.012 + (1 - smooth(0.86, 1, thin)) * 0.006, 1 - Math.pow(1 - e, 2.2)) +
          grow * (0.02 * (noise3(u * 5, v * 5, 3) - 0.35) + 0.014 * noise3(u * 13, v * 13, 6)) * (1 - 0.6 * smooth(0.9, 1, thin)) +
          // loose, wavy hem
          grow * smooth(0.55, 1, thin) * 0.03 * Math.max(0, Math.sin(Math.atan2(v, u) * 11 + noise3(u * 3, v * 3, 2) * 6)) * (1 - Math.max(fl, fr, fb, ff)) +
          Math.sin(this.wobble * 9 + u * 5 + v * 4) * 0.012 * Math.sin(Math.min(1, e) * Math.PI);
        if (fl > 0 && x < -Dough.foldX) {
          const [d, h] = bend(-x - Dough.foldX, y, Dough.foldX, fl * soft, 0.056);
          x = -d; y = h;
        } else if (fr > 0 && x > Dough.foldX) {
          const [d, h] = bend(x - Dough.foldX, y, Dough.foldX, fr * soft, 0.061);
          x = d; y = h;
        }
        if (fb > 0 && z < -Dough.foldZ) {
          const [d, h] = bend(-z - Dough.foldZ, y, Dough.foldZ, fb * soft, 0.115);
          z = -d; y = h;
        } else if (ff > 0 && z > Dough.foldZ) {
          const [d, h] = bend(z - Dough.foldZ, y, Dough.foldZ, ff * soft, 0.12);
          z = d; y = h;
        }
        pos.setXYZ(i, x, Math.max(0.004, y), z);
      }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/* ---------- filling ---------- */
export class Filling {
  mesh: THREE.InstancedMesh;
  private parts: { x: number; z: number; y: number; s: THREE.Vector3; q: THREE.Quaternion; d: number }[] = [];
  private m = new THREE.Matrix4();
  private last = "";
  constructor(tex: FoodTextures, count = 520, radius = 0.36) {
    const geo = new THREE.SphereGeometry(1, 11, 8);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 0.62 + noise3(x * 1.7 + 5, y * 1.7 + 5, z * 1.7 + 5) * 0.75;
      p.setXYZ(i, x * k, y * k, z * k);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.meat, roughness: 0.5, bumpMap: tex.fine, bumpScale: 1.2, clearcoat: 0.3, clearcoatRoughness: 0.4 });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    const r = rng(42);
    const meat = ["#d9a877", "#e8bd8c", "#c08a5c", "#f0c896", "#cf9c6c"], gold = ["#ffd45e", "#ffe28a"], pale = ["#ffe7bd", "#f5d7a0"];
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2, q = Math.sqrt(r());
      // squircle, so the filling reaches toward the corners
      const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const rad = q * radius * lerp(1, sq, 0.55);
      const kind = r();
      const size = kind > 0.9 ? 0.03 + r() * 0.016 : 0.017 + r() * 0.021;
      this.parts.push({
        x: Math.cos(a) * rad, z: Math.sin(a) * rad,
        y: 0.018 + r() * 0.085 * (1 - q * q * 0.75),
        s: new THREE.Vector3(size * (0.8 + r() * 0.5), size * (0.6 + r() * 0.4), size * (0.8 + r() * 0.5)),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)),
        d: r(),
      });
      const set = kind > 0.9 ? gold : kind > 0.82 ? pale : meat;
      this.mesh.setColorAt(i, col.set(set[Math.floor(r() * set.length)]));
    }
    this.set(0, 1);
  }
  /** p: 0 none dropped, 1 all landed. flat: vertical squash as the folds press down. */
  set(p: number, flat = 1) {
    const key = p.toFixed(4) + flat.toFixed(3);
    if (key === this.last) return;
    this.last = key;
    const v = new THREE.Vector3(), s = new THREE.Vector3();
    this.parts.forEach((o, i) => {
      const t = clamp01(p * 1.7 - o.d * 0.7);
      const fall = 1 - t * t;
      v.set(o.x * (1 + fall * 0.25), o.y * flat + fall * 1.0, o.z * (1 + fall * 0.25));
      s.copy(o.s).multiplyScalar(t <= 0 ? 0 : 1);
      this.mesh.setMatrixAt(i, this.m.compose(v, o.q, s));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- murtabak ---------- */
export const SIZE = { w: 0.94, d: 0.87, h: 0.2 };

function slabGeometry(w: number, d: number, h: number, open: boolean, offsetX: number) {
  const g = new THREE.BoxGeometry(1, 1, 1, open ? 30 : 54, 9, 54);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const r = h * 0.47;
  const v = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const faceX = nrm.getX(i) > 0.9;
    v.set(p.getX(i) * w, p.getY(i) * h, p.getZ(i) * d);
    q.set(
      Math.max(-(w / 2 - r), open ? v.x : Math.min(w / 2 - r, v.x)),
      THREE.MathUtils.clamp(v.y, -(h / 2 - r), h / 2 - r),
      THREE.MathUtils.clamp(v.z, -(d / 2 - r), d / 2 - r),
    );
    n.copy(v).sub(q);
    if (n.lengthSq() < 1e-9) n.set(0, Math.sign(v.y) || 1, 0);
    n.normalize();
    const y0 = v.y;
    if (!(open && faceX)) v.copy(q).addScaledVector(n, r);
    else {
      // keep the cut face inside the rounded crust outline
      const over = Math.max(0, Math.abs(v.z) - (d / 2 - r));
      const lim = Math.sqrt(Math.max(0, r * r - over * over)) + (h / 2 - r);
      v.y = THREE.MathUtils.clamp(v.y, -lim, lim);
    }
    const wx = v.x + offsetX;
    const top = clamp01(n.y * 1.4);
    const blister = (noise3(wx * 7 + 3, 1, v.z * 7) - 0.5) * 0.022 + (noise3(wx * 19, 4, v.z * 19) - 0.5) * 0.009;
    const sag = noise3(wx * 2.5, 8, v.z * 2.5) * 0.014;
    v.y += top * (blister + sag);
    if (!(open && v.x > w / 2 - 0.002)) v.addScaledVector(n, (1 - top) * (noise3(wx * 6, v.y * 9, v.z * 6) - 0.5) * 0.024);
    p.setXYZ(i, v.x, v.y + h / 2, v.z);
    if (open && faceX) uv.setXY(i, 0.5 - v.z / d, y0 / h + 0.5);
    else {
      const drop = (h / 2 - v.y) * 0.9;
      uv.setXY(i, 0.5 + (wx + n.x * drop) * 0.96, 0.5 + (v.z + n.z * drop) * 0.96);
    }
  }
  g.computeVertexNormals();
  return g;
}

export class Murtabak {
  group = new THREE.Group();
  whole: THREE.Mesh;
  left = new THREE.Group();
  right = new THREE.Group();
  /** 0 raw, 1 golden, above 1 overdone */
  brownTop = { value: 1 };
  brownBottom = { value: 1 };
  constructor(tex: FoodTextures, opts: { halves?: boolean; crumbs?: number } = {}) {
    const crust = this.crustMaterial(tex);
    this.whole = new THREE.Mesh(slabGeometry(SIZE.w, SIZE.d, SIZE.h, false, 0), crust);
    this.whole.castShadow = this.whole.receiveShadow = true;
    this.group.add(this.whole);
    if (opts.halves) {
      const face = new THREE.MeshPhysicalMaterial({ map: tex.cut, bumpMap: tex.cut, bumpScale: 3, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
      const mats = [face, crust, crust, crust, crust, crust];
      const hw = SIZE.w / 2;
      const a = new THREE.Mesh(slabGeometry(hw, SIZE.d, SIZE.h, true, -hw / 2), mats);
      a.position.x = -hw / 2;
      this.left.add(a);
      const b = new THREE.Mesh(slabGeometry(hw, SIZE.d, SIZE.h, true, -hw / 2), mats);
      b.position.x = hw / 2;
      b.rotation.y = Math.PI;
      this.right.add(b);
      [a, b].forEach((m) => (m.castShadow = m.receiveShadow = true));
      // loose filling along the cut gives it real depth
      const count = opts.crumbs ?? 80;
      [this.left, this.right].forEach((half, k) => {
        const f = new Filling(tex, count, 0.3);
        const r = rng(8 + k), m = new THREE.Matrix4();
        for (let i = 0; i < count; i++) {
          const s = 0.013 + r() * 0.021;
          m.compose(
            new THREE.Vector3((k ? 1 : -1) * (0.012 - r() * 0.02), 0.034 + r() * (SIZE.h - 0.07), (r() - 0.5) * (SIZE.d - 0.14)),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)),
            new THREE.Vector3(s, s * 0.8, s),
          );
          f.mesh.setMatrixAt(i, m);
        }
        half.add(f.mesh);
      });
      this.group.add(this.left, this.right);
      this.open(0);
    }
  }
  private crustMaterial(tex: FoodTextures) {
    const m = new THREE.MeshPhysicalMaterial({
      map: tex.crust, roughness: 0.6, bumpMap: tex.fine, bumpScale: 0.9, clearcoat: 0.16, clearcoatRoughness: 0.5,
    });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTop = this.brownTop;
      s.uniforms.uBottom = this.brownBottom;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;\nvarying float vH;")
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvUp = normal.y;\nvH = position.y;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vUp;\nvarying float vH;\nuniform float uTop;\nuniform float uBottom;")
        .replace(
          "#include <map_fragment>",
          /* glsl */ `
          vec3 crustC = texture2D(map, vMapUv).rgb;
          float lum = dot(crustC, vec3(.3,.59,.11));
          float b = mix(uBottom, uTop, smoothstep(-.35, .35, vUp));
          float side = 1. - smoothstep(.25, .75, abs(vUp));
          vec3 raw = vec3(.86,.72,.47) * (.92 + lum * .3);
          vec3 pale = mix(vec3(.80,.55,.24), crustC, .35);
          vec3 c = mix(raw, pale, smoothstep(.0, .55, b));
          float spot = 1. - smoothstep(.06, .3, lum);
          c = mix(c, crustC * 1.05, mix(smoothstep(.3, .7, b), smoothstep(.55, 1., b), spot));
          c = mix(c, vec3(.80,.57,.29) * (.75 + lum * .8), side * .62 * smoothstep(.2,1.,b));
          c = mix(c, vec3(.035,.02,.012), smoothstep(1.05, 1.7, b) * (.35 + spot * .65));
          diffuseColor.rgb *= c;`,
        );
    };
    return m;
  }
  /** 0 closed and whole, 1 cut and turned open toward the camera */
  open(t: number) {
    const cut = t > 0.001;
    this.whole.visible = !cut;
    this.left.visible = this.right.visible = cut;
    const e = smooth(0, 1, t);
    this.left.position.set(-e * 0.2, 0, 0);
    this.right.position.set(e * 0.2, e * 0.0, 0);
    this.left.rotation.set(0, -e * 0.42, 0);
    this.right.rotation.set(0, e * 0.42, 0);
  }
}

/* ---------- things around the food ---------- */
export function makeGriddle(tex: FoodTextures, radius = 1.15) {
  const g = new THREE.Group();
  const top = new THREE.MeshStandardMaterial({ map: tex.griddle, metalness: 0.55, roughness: 0.42, bumpMap: tex.fine, bumpScale: 0.3 });
  const rim = new THREE.MeshStandardMaterial({ color: "#2a211c", metalness: 0.8, roughness: 0.45 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.97, 0.05, 72), [rim, top, rim]);
  plate.position.y = -0.025;
  plate.receiveShadow = true;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.022, 10, 90), rim);
  lip.rotation.x = Math.PI / 2;
  const fire = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.86, 0.016, 8, 60), new THREE.MeshBasicMaterial({ color: "#ff7a1e" }));
  fire.rotation.x = Math.PI / 2;
  fire.position.y = -0.09;
  g.add(plate, lip, fire);
  return { group: g, fire };
}

export class Steam {
  group = new THREE.Group();
  strength = 1;
  private puffs: { s: THREE.Sprite; o: number; x: number; z: number; w: number }[] = [];
  constructor(tex: FoodTextures, count: number, private spread: number, private height: number, private size: number, private alpha = 0.16) {
    const r = rng(count * 7 + 1);
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.smoke, transparent: true, depthWrite: false, color: "#ffe9cf", opacity: 0 }));
      s.material.rotation = r() * 6;
      this.group.add(s);
      this.puffs.push({ s, o: i / count, x: (r() - 0.5) * 2, z: (r() - 0.5) * 2, w: r() * 6 });
    }
  }
  update(time: number) {
    this.group.visible = this.strength > 0.01;
    if (!this.group.visible) return;
    for (const p of this.puffs) {
      const t = (time * 0.16 + p.o) % 1;
      p.s.position.set(p.x * this.spread + Math.sin(time * 0.5 + p.w + t * 3) * 0.14 * t * this.height, t * this.height, p.z * this.spread);
      const sc = this.size * (0.35 + t * 1.2);
      p.s.scale.set(sc * 0.8, sc * 1.25, 1);
      p.s.material.rotation = p.w + time * 0.09;
      p.s.material.opacity = Math.sin(Math.pow(t, 0.6) * Math.PI) * this.alpha * this.strength;
    }
  }
}

/** Oil beads that shiver on the hot plate around the food. */
export class Sizzle {
  mesh: THREE.InstancedMesh;
  strength = 0;
  private d: { x: number; z: number; s: number; w: number }[] = [];
  constructor(count = 90) {
    const mat = new THREE.MeshPhysicalMaterial({ color: "#e9b45c", roughness: 0.08, transparent: true, opacity: 0.55, clearcoat: 1 });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), mat, count);
    this.mesh.frustumCulled = false;
    const r = rng(77);
    for (let i = 0; i < count; i++) {
      const a = r() * 6.283, sq = 0.5 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const rad = sq + 0.015 + r() * r() * 0.16;
      this.d.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad * 0.96, s: 0.006 + r() * 0.012, w: r() * 40 });
    }
  }
  update(time: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    this.d.forEach((o, i) => {
      const k = Math.max(0, Math.sin(time * (5 + (o.w % 5)) + o.w)) * this.strength;
      const z = o.s * (0.35 + k);
      this.mesh.setMatrixAt(i, m.compose(p.set(o.x, 0.002, o.z), q, s.set(z, z * 0.6, z).multiplyScalar(this.strength > 0.01 ? 1 : 0)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export function makeBoard(tex: FoodTextures, w = 1.9, d = 1.35) {
  const shape = new THREE.Shape();
  const r = 0.09, x = w / 2, y = d / 2;
  shape.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3 });
  geo.rotateX(-Math.PI / 2);
  const t = tex.wood.clone();
  t.repeat.set(0.55, 0.8);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1, roughness: 0.6 }));
  m.receiveShadow = m.castShadow = true;
  return m;
}

export function makeKnife() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 0).lineTo(1.25, 0.0).quadraticCurveTo(1.42, 0.05, 1.45, 0.2).lineTo(0, 0.24).closePath();
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: "#d8d2ca", metalness: 1, roughness: 0.22 }));
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.5, 6, 14), new THREE.MeshStandardMaterial({ color: "#2c1a10", roughness: 0.5 }));
  handle.rotation.z = Math.PI / 2;
  handle.position.set(-0.32, 0.17, 0.006);
  g.add(blade, handle);
  g.traverse((o) => (o.castShadow = true));
  return g;
}

/** A small, warm studio for reflections. */
export function makeEnvironment(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color("#0c0705");
  const add = (c: string, i: number, x: number, y: number, z: number, w: number, h: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  add("#ffd9a0", 9, 0, 5, -4, 6, 2);
  add("#ffb867", 5, -5, 2.5, 1, 2, 3);
  add("#ffcf96", 3.4, 5, 3, 2, 2, 3);
  add("#7f92b5", 0.7, 0, 3, 6, 8, 3);
  add("#5a3217", 0.8, 0, -4, 0, 12, 12);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.03);
  pm.dispose();
  s.traverse((o) => {
    if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); }
  });
  return rt;
}
