/** Murtabak World: a night-time stall the visitor can step into. */
import * as THREE from "three";
import { Dough, Filling, Murtabak, SIZE, Steam, canvasTexture, lerp, makeBoard, makeGriddle, makeTextures, rng, smooth, type FoodTextures } from "./food";
import { asset } from "@/lib/asset";
import { Stage } from "./stage";

export type SpotId = "griddle" | "dough" | "murtabak" | "heritage" | "sign";
type View = { pos: [number, number, number]; look: [number, number, number] };

const VIEWS: Record<"street" | "inside" | SpotId, View> = {
  street: { pos: [0, 1.75, 8.6], look: [0, 1.95, 0] },
  inside: { pos: [0, 2.0, 7.7], look: [0, 2.22, 0] },
  griddle: { pos: [-0.75, 1.85, 2.75], look: [-0.9, 1.05, 0.2] },
  dough: { pos: [0.5, 1.95, 2.3], look: [0.55, 1.03, 0.3] },
  murtabak: { pos: [1.85, 1.55, 2.0], look: [1.72, 1.1, 0.3] },
  heritage: { pos: [0.7, 1.95, 1.25], look: [0.75, 1.98, -1.5] },
  sign: { pos: [-0.35, 2.6, 6.4], look: [0, 3.0, 0.6] },
};
export const ANCHORS: Record<SpotId, THREE.Vector3> = {
  griddle: new THREE.Vector3(-1.15, 1.32, 0.35),
  dough: new THREE.Vector3(0.52, 1.18, 0.4),
  murtabak: new THREE.Vector3(1.78, 1.32, 0.4),
  heritage: new THREE.Vector3(0.78, 2.12, -1.45),
  sign: new THREE.Vector3(-1.75, 3.2, 1.0),
};

export class KitchenStage extends Stage {
  private view: View = VIEWS.street;
  private pos = new THREE.Vector3(...VIEWS.street.pos);
  private look = new THREE.Vector3(...VIEWS.street.look);
  private pointer = new THREE.Vector2();
  private sway = new THREE.Vector2();
  private lights = 0;
  private lightTarget = 0;
  private lit: { apply: (k: number) => void; delay: number }[] = [];
  private signMat!: THREE.MeshStandardMaterial;
  private steam: Steam[] = [];
  private dough: Dough;
  private stretch = 0.12;
  private flipT = 1;
  private flipper = new THREE.Group();
  private bulbs: THREE.Object3D[] = [];
  private portrait = false;
  private shift = -0.17;
  /** called every frame with screen positions for the HTML buttons */
  onProject: (p: Record<SpotId, { x: number; y: number; on: boolean }>) => void = () => {};
  private tmp = new THREE.Vector3();

  constructor(host: HTMLElement, displayFont: string) {
    super(host, { exposure: 1.2 });
    const tex = makeTextures(this.manager);
    this.scene.background = new THREE.Color("#0d0805");
    this.scene.fog = new THREE.Fog("#1a0f08", 9, 26);
    this.scene.environmentIntensity = 0.5;
    this.street(tex);
    this.stall(tex, displayFont);
    this.dough = new Dough(tex);
    this.counter(tex);
    this.lighting();

    this.onFrame = (t, dt) => this.frame(t, dt);
    this.onResize = (w, h) => {
      const a = w / h;
      this.portrait = a < 0.9;
      // keep the stall in frame on narrow screens
      this.camera.fov = a >= 1.5 ? 38 : a >= 0.9 ? 46 : 58;
    };
    this.resize();
  }

  /* ----- public controls ----- */
  lightsOn(instant = false) {
    this.lightTarget = 1;
    if (instant) this.lights = 1;
  }
  goTo(v: keyof typeof VIEWS, instant = false) {
    this.view = VIEWS[v];
    if (instant) {
      this.pos.set(...this.view.pos);
      this.look.set(...this.view.look);
    }
  }
  setPointer(x: number, y: number) {
    this.pointer.set(x, y);
  }
  setStretch(v: number) {
    this.stretch = v;
  }
  flip() {
    if (this.flipT >= 1) this.flipT = 0;
  }

  /* ----- set building ----- */
  private box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  private street(tex: FoodTextures) {
    // Ipoh at night: limestone hills, shophouses, a few lit windows
    const sky = canvasTexture(2048, 1024, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 1024);
      g.addColorStop(0, "#0a0706");
      g.addColorStop(0.5, "#1c110b");
      g.addColorStop(0.78, "#5a2f17");
      g.addColorStop(1, "#7a4320");
      c.fillStyle = g;
      c.fillRect(0, 0, 2048, 1024);
      const r = rng(17);
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgba(255,236,205,${r() * 0.5})`;
        c.fillRect(r() * 2048, r() * 420, 1.4, 1.4);
      }
      const hills = (base: number, amp: number, col: string, seed: number) => {
        const q = rng(seed);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(0, 1024);
        let x = 0;
        c.lineTo(0, base);
        while (x < 2048) {
          const w = 110 + q() * 200, h = amp * (0.35 + q() * 0.65);
          c.bezierCurveTo(x + w * 0.12, base - h * 0.9, x + w * 0.25, base - h, x + w * 0.5, base - h);
          c.bezierCurveTo(x + w * 0.76, base - h * 0.96, x + w * 0.84, base - h * 0.5, x + w, base - 12 * q());
          x += w;
        }
        c.lineTo(2048, 1024);
        c.fill();
      };
      hills(700, 260, "#2b180f", 5);
      hills(760, 170, "#1e110b", 9);
      let x = 0;
      while (x < 2048) {
        const w = 70 + r() * 70, h = 110 + r() * 70, y = 860 - h;
        c.fillStyle = "#130b07";
        c.fillRect(x, y, w + 1, 1024);
        c.beginPath();
        c.moveTo(x - 4, y);
        c.lineTo(x + w / 2, y - 24 - r() * 16);
        c.lineTo(x + w + 4, y);
        c.fill();
        for (let k = 0; k < 8; k++) {
          c.fillStyle = r() > 0.62 ? `rgba(255,${150 + r() * 50},84,${0.2 + r() * 0.45})` : "#1f130c";
          c.fillRect(x + 9 + (k % 4) * ((w - 14) / 4), y + 20 + (k > 3 ? 40 : 0), (w - 46) / 4, 17);
        }
        x += w;
      }
    });
    const back = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 15, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false }));
    sky.repeat.x = -1;
    back.position.set(0, 4.6, 3);
    this.scene.add(back);

    const r = rng(6);
    for (let i = 0; i < 34; i++) {
      const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: ["#ff9a3c", "#ffc77d", "#c95f2a"][i % 3], transparent: true, opacity: 0.12 + r() * 0.3, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      const side = i % 2 ? 1 : -1;
      g.position.set(side * (3.4 + r() * 6), 0.6 + r() * 3, -5 - r() * 6);
      g.scale.setScalar(0.2 + r() * 0.7);
      this.scene.add(g);
    }
    const asphalt = tex.bump.clone();
    asphalt.repeat.set(14, 14);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: "#2a1c14", roughness: 0.62, roughnessMap: asphalt, bumpMap: asphalt, bumpScale: 1.4, metalness: 0.25 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    // light spilling onto the road
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ map: tex.glow, color: "#ff9a45", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(0, 0.01, 2.6);
    this.scene.add(spill);
    this.lit.push({ delay: 0.25, apply: (k) => ((spill.material as THREE.MeshBasicMaterial).opacity = k * 0.24) });
  }

  private stall(tex: FoodTextures, font: string) {
    const woodA = tex.wood.clone();
    woodA.repeat.set(1.6, 0.5);
    const wood = new THREE.MeshStandardMaterial({ map: woodA, bumpMap: woodA, bumpScale: 1, roughness: 0.68, color: "#c79a78" });
    const dark = new THREE.MeshStandardMaterial({ map: tex.wood, color: "#8a6a52", roughness: 0.75 });
    const copper = new THREE.MeshStandardMaterial({ color: "#c28a50", metalness: 0.95, roughness: 0.32 });
    const steelT = tex.steel.clone();
    steelT.repeat.set(3, 1);
    const steel = new THREE.MeshStandardMaterial({ map: steelT, metalness: 0.75, roughness: 0.38, color: "#cbbba9" });

    // counter: slatted front, copper rail, steel top
    this.box(5.3, 0.94, 1.2, dark, 0, 0.47, 0.25);
    const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.78, 0.04), wood, 24);
    const m = new THREE.Matrix4(), col = new THREE.Color(), r = rng(12);
    for (let i = 0; i < 24; i++) {
      slats.setMatrixAt(i, m.makeTranslation(-2.53 + i * 0.22, 0.47, 0.87));
      slats.setColorAt(i, col.setScalar(0.75 + r() * 0.35));
    }
    slats.receiveShadow = true;
    this.scene.add(slats);
    this.box(5.36, 0.035, 0.05, copper, 0, 0.9, 0.9);
    this.box(5.36, 0.035, 0.05, copper, 0, 0.06, 0.9);
    this.box(5.5, 0.06, 1.38, steel, 0, 0.97, 0.25);

    // posts, back wall, side panels
    for (const x of [-2.62, 2.62]) {
      this.box(0.11, 3.0, 0.11, dark, x, 1.5, 0.82);
      this.box(0.11, 3.0, 0.11, dark, x, 1.5, -1.6);
      this.box(0.05, 1.5, 2.3, dark, x, 0.75, -0.4);
    }
    const wallT = tex.wood.clone();
    wallT.rotation = Math.PI / 2;
    wallT.repeat.set(1, 2.2);
    this.box(5.3, 2.9, 0.06, new THREE.MeshStandardMaterial({ map: wallT, color: "#b98c69", roughness: 0.8 }), 0, 1.5, -1.62);

    // shelf with jars, plates and pots
    this.box(2.1, 0.05, 0.32, wood, -1.4, 1.72, -1.42);
    this.box(2.1, 0.05, 0.32, wood, -1.4, 2.22, -1.42);
    const jar = new THREE.CylinderGeometry(0.075, 0.075, 0.2, 18);
    const jarCols = ["#7d3f1e", "#b98a45", "#5b3520", "#96602f", "#cdb084", "#64301b"];
    for (let i = 0; i < 8; i++) {
      const j = new THREE.Mesh(jar, new THREE.MeshPhysicalMaterial({ color: jarCols[i % 6], roughness: 0.25, clearcoat: 1 }));
      j.position.set(-2.3 + i * 0.25, 1.85, -1.42);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.035, 18), copper);
      lid.position.y = 0.115;
      j.add(lid);
      this.scene.add(j);
    }
    const pot = (x: number, y: number, z: number, s: number) => {
      const p = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.23, 0.04], [0.235, 0.24], [0.255, 0.25], [0.255, 0.265]].map(([a, b]) => new THREE.Vector2(a, b)), 30), steel);
      p.scale.setScalar(s);
      p.position.set(x, y, z);
      p.castShadow = true;
      this.scene.add(p);
    };
    pot(-2.05, 2.245, -1.42, 0.75);
    pot(-1.55, 2.245, -1.42, 0.9);
    pot(-1.0, 2.245, -1.42, 0.65);

    // heritage wall: empty mounts and fold drawings, waiting for the family's photographs
    const frame = (x: number, y: number, w: number, h: number, kind: number, tilt = 0) => {
      const art = canvasTexture(256, Math.round((256 * h) / w), (c) => {
        const W = c.canvas.width, H = c.canvas.height;
        c.fillStyle = "#e9d8bd";
        c.fillRect(0, 0, W, H);
        c.fillStyle = "#d9c3a0";
        c.fillRect(26, 26, W - 52, H - 52);
        c.strokeStyle = "#7a5230";
        c.lineWidth = 3;
        c.translate(W / 2, H / 2);
        const q = Math.min(W, H) * 0.24;
        c.strokeRect(-q, -q, q * 2, q * 2);
        c.beginPath();
        if (kind === 0) { c.moveTo(-q, -q); c.lineTo(q, q); c.moveTo(q, -q); c.lineTo(-q, q); }
        if (kind === 1) { c.moveTo(-q, 0); c.lineTo(0, -q); c.lineTo(q, 0); c.lineTo(0, q); c.closePath(); }
        if (kind === 2) { c.moveTo(-q / 3, -q); c.lineTo(-q / 3, q); c.moveTo(q / 3, -q); c.lineTo(q / 3, q); }
        c.stroke();
      });
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.035), copper);
      const a = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: art, roughness: 0.8 }));
      a.position.z = 0.019;
      g.add(b, a);
      g.position.set(x, y, -1.56);
      g.rotation.z = tilt;
      this.scene.add(g);
    };
    frame(0.28, 2.05, 0.5, 0.64, 0, 0.012);
    frame(0.95, 2.26, 0.56, 0.42, 1, -0.015);
    frame(0.92, 1.76, 0.42, 0.4, 2, 0.01);
    frame(1.53, 2.06, 0.34, 0.46, 1, 0.02);

    // hand-lettered board
    const list = canvasTexture(512, 512, (c) => {
      c.fillStyle = "#1c120c";
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = "#c28a50";
      c.lineWidth = 6;
      c.strokeRect(20, 20, 472, 472);
      c.fillStyle = "#f1dfc0";
      c.textAlign = "center";
      c.font = `600 64px ${font}`;
      ["Murtabak", "Roti John", "Wrap John"].forEach((t, i) => c.fillText(t, 256, 160 + i * 115));
    });
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: list, roughness: 0.9 }));
    lb.position.set(2.16, 2.0, -1.57);
    this.scene.add(lb);

    // striped canvas awning with a scalloped edge
    const stripes = canvasTexture(1024, 64, (c) => {
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 2 ? "#efe0c6" : "#8a3f1c";
        c.fillRect(i * 64, 0, 64, 64);
      }
    });
    const cloth = new THREE.MeshStandardMaterial({ map: stripes, side: THREE.DoubleSide, roughness: 0.9, emissive: "#ff9b4a", emissiveMap: stripes, emissiveIntensity: 0 });
    const ag = new THREE.PlaneGeometry(6, 1.5, 48, 10);
    const ap = ag.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ap.count; i++) ap.setZ(i, Math.sin(((ap.getY(i) + 0.75) / 1.5) * Math.PI) * -0.07 + Math.sin(ap.getX(i) * 8.4) * 0.01);
    ag.computeVertexNormals();
    const awning = new THREE.Mesh(ag, cloth);
    awning.rotation.x = -Math.PI / 2 + 0.36;
    awning.position.set(0, 2.98, 0.72);
    awning.castShadow = true;
    this.scene.add(awning);
    const scallop = new THREE.Shape();
    scallop.moveTo(-0.1875, 0).lineTo(0.1875, 0).lineTo(0.1875, -0.1).absarc(0, -0.1, 0.1875, 0, Math.PI, true);
    const sg = new THREE.ShapeGeometry(scallop, 10);
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: i % 2 ? "#efe0c6" : "#8a3f1c", side: THREE.DoubleSide, roughness: 0.9 }));
      s.position.set(-2.8125 + i * 0.375, 2.72, 1.425);
      this.scene.add(s);
    }
    this.box(5.3, 0.06, 1.9, dark, 0, 3.12, -0.7, false);

    // the signboard
    const word = (glow: boolean) => {
      const paint = (c: CanvasRenderingContext2D, logo?: HTMLImageElement) => {
        if (glow) c.fillStyle = "#000";
        else {
          const g = c.createLinearGradient(0, 0, 0, 440);
          g.addColorStop(0, "#3d2415");
          g.addColorStop(1, "#24140c");
          c.fillStyle = g;
        }
        c.fillRect(0, 0, 2048, 440);
        c.strokeStyle = "#c28a50";
        c.lineWidth = 8;
        if (!glow) c.strokeRect(26, 26, 1996, 388);
        c.fillStyle = glow ? "#b8763a" : "#c28a50";
        c.fillRect(110, 218, 260, 5);
        c.fillRect(1678, 218, 260, 5);
        if (!logo) return;
        // the shop's own lettering, tinted warm
        const t = document.createElement("canvas");
        t.width = 988; t.height = 360;
        const k = t.getContext("2d")!;
        k.drawImage(logo, 0, 0, 988, 360);
        k.globalCompositeOperation = "source-in";
        k.fillStyle = glow ? "#ffd59a" : "#f5dfb8";
        k.fillRect(0, 0, 988, 360);
        c.drawImage(t, 530, 40);
      };
      const map = canvasTexture(2048, 440, (c) => paint(c));
      const url = asset("/assets/brand/wordmark-light.webp"), img = new Image();
      this.manager.itemStart(url);
      img.onload = () => { paint((map.image as HTMLCanvasElement).getContext("2d")!, img); map.needsUpdate = true; this.manager.itemEnd(url); };
      img.onerror = () => { this.manager.itemError(url); this.manager.itemEnd(url); };
      img.src = url;
      return map;
    };
    this.signMat = new THREE.MeshStandardMaterial({ map: word(false), emissiveMap: word(true), emissive: "#ffffff", emissiveIntensity: 0, roughness: 0.6 });
    const side = new THREE.MeshStandardMaterial({ color: "#3a2315", roughness: 0.6 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.88, 0.12), [side, side, side, side, this.signMat, side]);
    sign.position.set(0, 3.55, 0.95);
    sign.rotation.x = 0.06;
    this.scene.add(sign);
    for (const x of [-1.5, 1.5]) this.box(0.05, 0.5, 0.05, copper, x, 3.15, 0.85, false);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: "#ff9d45", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.set(0, 3.55, 0.7);
    halo.scale.set(7.5, 3, 1);
    this.scene.add(halo);
    this.lit.push({
      delay: 0,
      apply: (k) => {
        // a neon-like stutter as it comes on
        const f = k < 0.5 ? (Math.sin(k * 90) > 0.2 ? k * 1.4 : k * 0.3) : k;
        this.signMat.emissiveIntensity = f * 1.25;
        halo.material.opacity = f * 0.3;
        cloth.emissiveIntensity = f * 0.05;
      },
    });

    // bulbs strung along the front
    const wire = new THREE.CatmullRomCurve3([-3.4, -1.7, 0, 1.7, 3.4].map((x, i) => new THREE.Vector3(x, 2.66 - (i % 2 ? 0.16 : 0), 1.52)));
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 60, 0.008, 5), new THREE.MeshBasicMaterial({ color: "#0c0705" })));
    const bulbGeo = new THREE.SphereGeometry(0.042, 14, 10);
    for (let i = 0; i < 11; i++) {
      const p = wire.getPoint((i + 0.5) / 11);
      const mat = new THREE.MeshBasicMaterial({ color: "#3a2413", toneMapped: false });
      const b = new THREE.Mesh(bulbGeo, mat);
      b.position.copy(p).y -= 0.07;
      const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: "#ffb05c", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      g.scale.setScalar(0.55);
      b.add(g);
      this.scene.add(b);
      this.bulbs.push(b);
      const off = new THREE.Color("#3a2413"), on = new THREE.Color("#ffe3b0");
      this.lit.push({ delay: 0.1 + i * 0.035, apply: (k) => { mat.color.lerpColors(off, on, k); g.material.opacity = k * 0.62; } });
    }

    // street furniture
    const stoolTop = new THREE.CylinderGeometry(0.2, 0.19, 0.05, 26), leg = new THREE.CylinderGeometry(0.014, 0.018, 0.56, 8);
    [[-1.9, 2.1], [-0.95, 2.35], [1.35, 2.3], [2.25, 2.05]].forEach(([x, z]) => {
      const t = new THREE.Mesh(stoolTop, wood);
      t.position.set(x, 0.58, z);
      t.castShadow = true;
      this.scene.add(t);
      for (let k = 0; k < 4; k++) {
        const l = new THREE.Mesh(leg, dark);
        const a = (k * Math.PI) / 2 + 0.6;
        l.position.set(x + Math.cos(a) * 0.14, 0.28, z + Math.sin(a) * 0.14);
        l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
        l.castShadow = true;
        this.scene.add(l);
      }
    });
    // potted palms frame the stall
    const leafMat = new THREE.MeshStandardMaterial({ color: "#3f4a22", side: THREE.DoubleSide, roughness: 0.6 });
    const clay = new THREE.MeshStandardMaterial({ color: "#8c4f2c", roughness: 0.85 });
    for (const [px, pz, s] of [[-3.45, 1.1, 1.05], [3.5, 0.9, 1.2]] as const) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.42, 22), clay);
      p.position.set(px, 0.21, pz);
      p.castShadow = true;
      this.scene.add(p);
      for (let i = 0; i < 11; i++) {
        const lg = new THREE.PlaneGeometry(0.17, 1.15 * s, 2, 10);
        const lp = lg.attributes.position as THREE.BufferAttribute;
        for (let k = 0; k < lp.count; k++) {
          const t = (lp.getY(k) + 0.575 * s) / (1.15 * s);
          lp.setX(k, lp.getX(k) * Math.sin(Math.PI * (0.08 + t * 0.92)) * 1.2);
          lp.setZ(k, t * t * 0.5 * s + Math.abs(lp.getX(k)) * 0.35);
          lp.setY(k, t * 1.1 * s - t * t * 0.22);
        }
        lg.computeVertexNormals();
        const l = new THREE.Mesh(lg, leafMat);
        l.position.set(px, 0.4, pz);
        l.rotation.set(0.12 + r() * 0.35, i * 2.4, 0, "YXZ");
        this.scene.add(l);
      }
    }
  }

  private counter(tex: FoodTextures) {
    const TOP = 1.0;
    // griddle station
    const { group, fire } = makeGriddle(tex, 0.62);
    group.position.set(-1.15, TOP + 0.17, 0.35);
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.12, 40), new THREE.MeshStandardMaterial({ color: "#1d1512", metalness: 0.7, roughness: 0.5 }));
    burner.position.set(-1.15, TOP + 0.05, 0.35);
    this.scene.add(group, burner);
    this.lit.push({ delay: 0.35, apply: (k) => (fire.material as THREE.MeshBasicMaterial).color.set("#ff7a1e").multiplyScalar(0.1 + k * 0.9) });
    const mk = (s: number, brown = 1) => {
      const f = new Murtabak(tex);
      f.brownTop.value = brown;
      f.group.scale.setScalar(s);
      return f;
    };
    const a = mk(0.42), b = mk(0.4, 0.55);
    a.group.position.y = -SIZE.h * 0.21;
    this.flipper.add(a.group);
    this.flipper.position.set(-1.36, TOP + 0.17 + SIZE.h * 0.21, 0.32);
    this.flipper.rotation.y = 0.25;
    b.group.position.set(-0.87, TOP + 0.17, 0.42);
    b.group.rotation.y = -0.3;
    this.scene.add(this.flipper, b.group);
    const s1 = new Steam(tex, this.quality.mobile ? 8 : 16, 0.3, 1.5, 0.75, 0.24);
    s1.group.position.set(-1.15, TOP + 0.3, 0.3);
    this.steam.push(s1);

    // spatula
    const steel = new THREE.MeshStandardMaterial({ color: "#d2c7ba", metalness: 0.95, roughness: 0.28 });
    const sp = new THREE.Group();
    sp.add(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.008, 0.2), steel));
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 8), steel);
    rod.rotation.x = Math.PI / 2 - 0.22;
    rod.position.set(0, 0.045, 0.29);
    sp.add(rod);
    sp.position.set(-0.38, TOP + 0.02, 0.35);
    sp.rotation.y = 0.5;
    this.scene.add(sp);

    // dough board
    const board = makeBoard(tex, 0.98, 0.84);
    board.scale.y = 0.5;
    board.position.set(0.55, TOP, 0.36);
    this.dough.mesh.scale.setScalar(0.36);
    this.dough.mesh.position.set(0.55, TOP + 0.04, 0.38);
    this.scene.add(board, this.dough.mesh);
    const ballGeo = new THREE.SphereGeometry(0.095, 26, 16);
    ballGeo.scale(1, 0.68, 1);
    [[0.18, -0.13], [0.42, -0.17], [0.66, -0.15], [0.9, -0.12]].forEach(([x, z], i) => {
      const d = new THREE.Mesh(ballGeo, this.dough.mesh.material);
      d.position.set(x, TOP + 0.062, z);
      d.rotation.y = i;
      d.castShadow = true;
      this.scene.add(d);
    });

    // bowl of filling
    const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0], [0.1, 0.005], [0.185, 0.09], [0.215, 0.15], [0.205, 0.152], [0.17, 0.09]].map(([x, y]) => new THREE.Vector2(x, y)), 36), new THREE.MeshStandardMaterial({ color: "#d8c6ab", roughness: 0.35, side: THREE.DoubleSide }));
    bowl.position.set(-0.2, TOP, 0.0);
    bowl.castShadow = true;
    const heap = new Filling(tex, 260, 0.33);
    heap.set(1);
    heap.mesh.scale.set(0.5, 0.95, 0.5);
    heap.mesh.position.set(-0.2, TOP + 0.085, 0);
    this.scene.add(bowl, heap.mesh);

    // the finished stack
    const b2 = makeBoard(tex, 1.05, 0.8);
    b2.scale.y = 0.6;
    b2.position.set(1.78, TOP, 0.36);
    this.scene.add(b2);
    const low = mk(0.56), cut = new Murtabak(tex, { halves: true, crumbs: 110 });
    low.group.position.set(1.72, TOP + 0.045, 0.27);
    low.group.rotation.y = 0.22;
    cut.group.scale.setScalar(0.5);
    cut.open(0.75);
    cut.group.position.set(1.8, TOP + 0.045 + SIZE.h * 0.56, 0.36);
    cut.group.rotation.y = -0.12;
    cut.group.rotation.x = 0.05;
    this.scene.add(low.group, cut.group);
    const s2 = new Steam(tex, this.quality.mobile ? 4 : 7, 0.14, 0.8, 0.34, 0.12);
    s2.group.position.set(1.78, TOP + 0.2, 0.3);
    this.steam.push(s2);
    this.steam.forEach((s) => { s.strength = 0; this.scene.add(s.group); });
    this.lit.push({ delay: 0.5, apply: (k) => this.steam.forEach((s) => (s.strength = k)) });

    // stacked plates
    const plate = new THREE.CylinderGeometry(0.17, 0.1, 0.022, 34), white = new THREE.MeshStandardMaterial({ color: "#e4d4bb", roughness: 0.35 });
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(plate, white);
      p.position.set(2.35, TOP + 0.012 + i * 0.02, -0.08);
      p.castShadow = true;
      this.scene.add(p);
    }
  }

  private lighting() {
    const hemi = new THREE.HemisphereLight("#a08c88", "#3a2213", 0.7);
    const key = new THREE.SpotLight("#ffecd2", 0, 9, 1.15, 0.75, 1.6);
    key.position.set(0.4, 2.62, 1.15);
    key.target.position.set(0, 0.95, -0.1);
    key.castShadow = this.quality.shadows;
    key.shadow.mapSize.setScalar(this.quality.mobile ? 512 : 1024);
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.015;
    key.shadow.camera.near = 0.5;
    const inner = new THREE.PointLight("#ffc78e", 0, 5.5, 1.6);
    inner.position.set(-0.3, 2.55, -0.55);
    const ember = new THREE.PointLight("#ff6f22", 0, 2.6, 1.7);
    ember.position.set(-1.15, 1.42, 0.95);
    const front = new THREE.PointLight("#ffdab0", 0, 9, 1.6);
    front.position.set(0.4, 1.9, 4.2);
    this.scene.add(hemi, key, key.target, inner, ember, front);
    this.lit.push(
      { delay: 0.2, apply: (k) => (key.intensity = k * 13) },
      { delay: 0.12, apply: (k) => (inner.intensity = k * 9) },
      { delay: 0.35, apply: (k) => (ember.intensity = k * 2.4) },
      { delay: 0.25, apply: (k) => (front.intensity = k * 15) },
    );
  }

  private frame(time: number, dt: number) {
    // lights: one master value, each lamp with its own delay
    if (this.lights !== this.lightTarget) this.lights = Math.min(this.lightTarget, this.lights + dt / 2.1);
    for (const l of this.lit) l.apply(smooth(l.delay, l.delay + 0.45, this.lights));

    const ease = 1 - Math.exp(-dt * 2.3);
    const far = this.portrait ? 1.18 : 1;
    const v = this.view;
    this.tmp.set(lerp(v.look[0], v.pos[0], far), v.pos[1], lerp(v.look[2], v.pos[2], far));
    this.pos.lerp(this.tmp, ease);
    this.look.lerp(this.tmp.set(...v.look), ease);
    this.sway.lerp(this.pointer, 1 - Math.exp(-dt * 3));
    const reach = Math.min(1, this.pos.z / 6);
    this.camera.position.set(
      this.pos.x + this.sway.x * 0.85 * reach + Math.sin(time * 0.28) * 0.03,
      this.pos.y - this.sway.y * 0.32 * reach + Math.sin(time * 0.4) * 0.015,
      this.pos.z,
    );
    this.camera.lookAt(this.look);
    // leave room for the headline while the visitor is still on the street
    const wide = this.width / this.height;
    const side = wide < 1.15 || this.view === VIEWS.inside ? 0 : this.view === VIEWS.street ? -0.17 : 0.13;
    this.shift = dt ? lerp(this.shift, side, ease) : side;
    const lift = this.portrait ? (this.view === VIEWS.street ? 0.2 : 0.12) : 0;
    this.camera.setViewOffset(this.width, this.height, this.width * this.shift, this.height * lift, this.width, this.height);

    this.steam.forEach((s) => s.update(time));
    this.bulbs.forEach((b, i) => (b.rotation.z = Math.sin(time * 0.9 + i) * 0.06));
    this.dough.setStretch(lerp(this.dough.stretch, this.stretch, dt ? 1 - Math.exp(-dt * 7) : 1));
    this.dough.update();
    if (this.flipT < 1) {
      this.flipT = Math.min(1, this.flipT + dt / 0.75);
      this.flipper.position.y = 1.17 + SIZE.h * 0.21 + Math.sin(this.flipT * Math.PI) * 0.42;
      this.flipper.rotation.x = -smooth(0, 1, this.flipT) * Math.PI * 2;
    }

    const out = {} as Record<SpotId, { x: number; y: number; on: boolean }>;
    this.camera.updateMatrixWorld();
    (Object.keys(ANCHORS) as SpotId[]).forEach((id) => {
      const p = this.tmp.copy(ANCHORS[id]).project(this.camera);
      out[id] = { x: (p.x * 0.5 + 0.5) * this.width, y: (-p.y * 0.5 + 0.5) * this.height, on: p.z < 1 && Math.abs(p.x) < 0.97 && Math.abs(p.y) < 0.95 };
    });
    this.onProject(out);
  }
}
