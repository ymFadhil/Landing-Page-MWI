/** Rotatable models for the product detail. */
import * as THREE from "three";
import { Filling, Murtabak, SIZE, Steam, canvasTexture, clamp01, lerp, makeBoard, makeTextures, noise3, rng, smooth, type FoodTextures } from "./food";
import { Stage } from "./stage";

export type ModelKind = "murtabak" | "roti-john" | "wrap-john" | "cheese";

const breadTexture = (tortilla: boolean) =>
  canvasTexture(1024, 512, (c) => {
    const img = c.createImageData(1024, 512);
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 1024; x++) {
        const n = noise3(x / 90, y / 90, 3) * 0.55 + noise3(x / 24, y / 24, 6) * 0.3 + noise3(x / 5, y / 5, 2) * 0.15;
        const i = (y * 1024 + x) * 4;
        let r, g, b;
        if (tortilla) {
          const spot = smooth(0.62, 0.86, noise3(x / 17, y / 14, 12)) * (0.35 + noise3(x / 70, y / 60, 3) * 0.6);
          r = lerp(238 + n * 14, 138, spot); g = lerp(205 + n * 26, 78, spot); b = lerp(150 + n * 40, 34, spot);
        } else {
          // darker along the crown of the loaf, pale near the cut edge
          const crown = Math.sin((y / 512) * Math.PI);
          const k = clamp01(crown * 1.15 - 0.12 + (n - 0.5) * 0.5);
          r = lerp(240, 164, k); g = lerp(196, 84, k); b = lerp(128, 28, k);
        }
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
    c.putImageData(img, 0, 0);
  }, true, tortilla ? "tortilla" : "bread");

/** Half a loaf: domed on one side, flat on the other. */
function loafGeometry(len: number, wide: number, high: number) {
  const U = 90, V = 28, g = new THREE.PlaneGeometry(1, 1, U, V);
  const p = g.attributes.position as THREE.BufferAttribute;
  let i = 0;
  for (let v = 0; v <= V; v++)
    for (let u = 0; u <= U; u++, i++) {
      const t = (u / U) * 2 - 1, a = (v / V) * Math.PI;
      const end = Math.pow(1 - Math.pow(Math.abs(t), 5), 0.42);
      const n = (noise3(t * 5, a * 2, 4) - 0.5) * 0.02;
      p.setXYZ(i, t * len * 0.5, Math.pow(Math.sin(a), 0.75) * high * (end + n), Math.cos(a) * wide * 0.5 * (end + n));
    }
  g.computeVertexNormals();
  return g;
}

function rotiJohn(tex: FoodTextures) {
  const g = new THREE.Group();
  const bread = new THREE.MeshPhysicalMaterial({ map: breadTexture(false), roughness: 0.55, side: THREE.DoubleSide, bumpMap: tex.fine, bumpScale: 0.7, clearcoat: 0.22, clearcoatRoughness: 0.5 });
  const crumb = new THREE.MeshStandardMaterial({ map: tex.dough, color: "#ffe9bd", roughness: 0.9, side: THREE.DoubleSide, bumpMap: tex.fine, bumpScale: 2 });
  const flat = () => {
    const f = new THREE.Mesh(new THREE.CircleGeometry(1, 60), crumb);
    const p = f.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setXY(i, Math.sign(x) * Math.pow(Math.abs(x), 0.5) * 0.84, Math.sign(y) * Math.pow(Math.abs(y), 0.6) * 0.24);
    }
    f.rotation.x = -Math.PI / 2;
    return f;
  };
  const bottom = new THREE.Group(), low = new THREE.Mesh(loafGeometry(1.7, 0.5, 0.14), bread);
  low.rotation.x = Math.PI;
  bottom.add(low, flat());
  bottom.position.y = 0.14;
  const top = new THREE.Group();
  const hi = new THREE.Mesh(loafGeometry(1.7, 0.52, 0.25), bread);
  top.add(hi, flat());
  top.position.set(0, 0.29, -0.05);
  top.rotation.x = -0.24;
  // egg fried onto the bread, with a ruffled edge
  const eg = new THREE.PlaneGeometry(1.62, 0.6, 120, 14);
  const ep = eg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < ep.count; i++) {
    const x = ep.getX(i), y = ep.getY(i), e = smooth(0.18, 0.3, Math.abs(y));
    const w = 1 - Math.pow(Math.abs(x) / 0.86, 6) * 0.5;
    ep.setXYZ(i, x, y * w * (0.93 + noise3(x * 6, y > 0 ? 1 : 9, 0) * 0.16), Math.sin(x * 34 + Math.sin(x * 11) * 2) * 0.02 * e - e * 0.035 + noise3(x * 9, y * 9, 1) * 0.02);
  }
  eg.computeVertexNormals();
  const egg = new THREE.Mesh(eg, new THREE.MeshPhysicalMaterial({ map: tex.dough, color: "#ffc648", roughness: 0.45, side: THREE.DoubleSide, clearcoat: 0.3, bumpMap: tex.fine, bumpScale: 1.4 }));
  egg.rotation.x = -Math.PI / 2;
  egg.position.set(0, 0.165, 0.02);
  const fill = new Filling(tex, 620, 0.36);
  fill.set(1);
  fill.mesh.scale.set(2.05, 1.15, 0.56);
  fill.mesh.position.set(0, 0.16, 0.05);
  const pts = Array.from({ length: 44 }, (_, i) => new THREE.Vector3(-0.72 + i * 0.0335, 0.262 + Math.sin(i * 1.9) * 0.008, 0.155 + (i % 2 ? 0.045 : -0.035)));
  const sauce = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.0115, 8), new THREE.MeshPhysicalMaterial({ color: "#a92a12", roughness: 0.18, clearcoat: 1 }));
  g.add(bottom, top, egg, fill.mesh, sauce);
  return g;
}

function wrapHalf(tex: FoodTextures, mat: THREE.Material, seed: number) {
  const g = new THREE.Group(), L = 0.95, R = 0.2;
  const geo = new THREE.CylinderGeometry(R, R, L, 56, 40, true);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), t = (y + L / 2) / L;
    const tuck = smooth(0, 0.2, t);
    const crease = (noise3(Math.cos(a) * 2 + seed, Math.sin(a) * 2, t * 5) - 0.5) * 0.045;
    const spiral = ((a + Math.PI) / (Math.PI * 2)) * 0.022;
    const r = R * (0.25 + tuck * 0.75) + crease * tuck + spiral;
    p.setXYZ(i, Math.cos(a) * r, y + (t > 0.96 ? Math.cos(a) * 0.05 : 0), Math.sin(a) * r * 0.86);
  }
  geo.computeVertexNormals();
  const skin = new THREE.Mesh(geo, mat);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(R * 0.76, 0.011, 8, 50, Math.PI * 1.7), mat);
  inner.rotation.x = Math.PI / 2;
  inner.scale.set(1, 0.86, 1);
  inner.position.y = L / 2 - 0.005;
  const f = new Filling(tex, 240, 0.16);
  f.set(1);
  f.mesh.scale.set(1.0, 0.8, 0.86);
  f.mesh.position.y = L / 2 - 0.055;
  const plug = new THREE.Mesh(new THREE.CircleGeometry(R * 0.96, 30), new THREE.MeshStandardMaterial({ color: "#5d3518", roughness: 1 }));
  plug.rotation.x = -Math.PI / 2;
  plug.position.y = L / 2 - 0.05;
  g.add(skin, inner, f.mesh, plug);
  return g;
}

function wrapJohn(tex: FoodTextures) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ map: breadTexture(true), roughness: 0.68, side: THREE.DoubleSide, bumpMap: tex.bump, bumpScale: 1.2 });
  const a = wrapHalf(tex, mat, 1), b = wrapHalf(tex, mat, 5);
  a.rotation.set(1.42, 0, 0.62);
  a.position.set(-0.3, 0.19, -0.02);
  b.rotation.set(1.02, 0, -0.55);
  b.position.set(0.3, 0.34, 0.0);
  g.add(a, b);
  return g;
}

function cheesePull(tex: FoodTextures) {
  const g = new THREE.Group();
  const m = new Murtabak(tex, { halves: true, crumbs: 60 });
  m.open(1);
  m.left.position.set(-0.22, 0, 0);
  m.right.position.set(0.24, 0.2, 0);
  m.left.rotation.set(0, -0.3, 0);
  m.right.rotation.set(0, 0.3, 0.2);
  g.add(m.group);
  const mat = new THREE.MeshPhysicalMaterial({ color: "#ffd98c", roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3, emissive: "#a8641a", emissiveIntensity: 0.12 });
  const r = rng(31);
  for (let i = 0; i < 24; i++) {
    const z = -0.32 + (i / 23) * 0.66 + (r() - 0.5) * 0.03;
    const a = new THREE.Vector3(-0.23 + z * 0.3, 0.1 + r() * 0.05, z), b = new THREE.Vector3(0.24 - z * 0.3, 0.29 + r() * 0.05, z);
    const sag = 0.05 + r() * 0.11;
    const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.3).setY(lerp(a.y, b.y, 0.3) - sag), a.clone().lerp(b, 0.65).setY(lerp(a.y, b.y, 0.65) - sag * 0.8), b]);
    const thick = 0.009 + r() * 0.016, geo = new THREE.TubeGeometry(curve, 26, thick, 8);
    const p = geo.attributes.position as THREE.BufferAttribute, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let k = 0; k <= 26; k++) {
      curve.getPointAt(k / 26, c);
      const w = 0.42 + Math.pow(Math.abs(k / 13 - 1), 2.4) * 1.9;
      for (let j = 0; j <= 8; j++) {
        const n = k * 9 + j;
        v.fromBufferAttribute(p, n).sub(c).multiplyScalar(w).add(c);
        p.setXYZ(n, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mat));
  }
  return g;
}

export class ProductStage extends Stage {
  turn = { x: -0.35, y: 0.5 };
  zoom = 1;
  private cur = { x: -0.35, y: 0.5, zoom: 1, open: 0 };
  private openTo = 0;
  private food?: Murtabak;
  private held = false;

  constructor(host: HTMLElement, kind: ModelKind) {
    super(host, { exposure: 1.05 });
    const tex = makeTextures(this.manager);
    this.scene.background = new THREE.Color("#1a0f0a");
    this.scene.fog = new THREE.Fog("#1a0f0a", 3.4, 7);
    this.scene.environmentIntensity = 0.8;
    const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: tex.wood, color: "#4c382c", roughness: 0.8 }));
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.075;
    table.receiveShadow = true;
    const spin = new THREE.Group();
    const board = makeBoard(tex, 2.1, 1.35);
    board.position.y = -0.076;
    let model: THREE.Object3D;
    if (kind === "murtabak") {
      this.food = new Murtabak(tex, { halves: true, crumbs: 80 });
      model = this.food.group;
      model.scale.setScalar(1.12);
    } else model = kind === "roti-john" ? rotiJohn(tex) : kind === "wrap-john" ? wrapJohn(tex) : cheesePull(tex);
    model.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
    spin.add(board, model);
    this.scene.add(table, spin);
    const steam = new Steam(tex, 7, 0.3, 1, 0.55, 0.1);
    steam.group.position.set(0, SIZE.h, -0.1);
    this.scene.add(steam.group);

    const key = new THREE.SpotLight("#fff0dc", 26, 9, 0.62, 0.7, 1.8);
    key.position.set(-1.3, 2.7, -1.2);
    key.castShadow = this.quality.shadows;
    key.shadow.mapSize.setScalar(1024);
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
    const front = new THREE.PointLight("#ffd9b0", 7, 7, 1.7);
    front.position.set(1.4, 1.3, 1.9);
    this.scene.add(key, key.target, front);

    this.onResize = (w, h) => { this.camera.fov = w / h < 1 ? 42 : 32; };
    this.onFrame = (t, dt) => {
      const e = dt ? 1 - Math.exp(-dt * 7) : 1, c = this.cur;
      if (!this.held && dt && !matchMedia("(prefers-reduced-motion: reduce)").matches) this.turn.y += dt * 0.12;
      c.x = lerp(c.x, this.turn.x, e);
      c.y = lerp(c.y, this.turn.y, e);
      c.zoom = lerp(c.zoom, this.zoom, e);
      c.open = lerp(c.open, this.openTo, dt ? 1 - Math.exp(-dt * 4) : 1);
      this.food?.open(c.open < 0.004 ? 0 : c.open);
      spin.rotation.y = c.y;
      const d = 3.3 / c.zoom, a = 0.42 - c.x * 0.55;
      this.camera.position.set(0, 0.1 + Math.sin(a) * d, Math.cos(a) * d);
      this.camera.lookAt(0, 0.1, 0);
      steam.update(t);
    };
    this.resize();
  }
  hold(v: boolean) { this.held = v; }
  drag(dx: number, dy: number) {
    this.turn.y += dx * 0.009;
    this.turn.x = THREE.MathUtils.clamp(this.turn.x - dy * 0.006, -1.5, 0.55);
  }
  setZoom(z: number) { this.zoom = THREE.MathUtils.clamp(z, 0.9, 2.1); }
  setOpen(v: number) { this.openTo = v; }
}
