/** Murtabak Challenge: rules, scoring and 3D table. The React component only draws the interface. */
import * as THREE from "three";
import { Dough, Filling, Murtabak, SIZE, Sizzle, Steam, clamp01, lerp, makeBoard, makeGriddle, makeTextures, rng, smooth } from "./food";
import { Stage } from "./stage";

export type GamePhase = "ready" | "stretch" | "fill" | "fold" | "cook" | "done";
export type GameState = {
  phase: GamePhase;
  score: number;
  /** progress inside the current phase, 0 to 1 */
  progress: number;
  side: 1 | 2;
  heat: number;
  folded: number;
  message: string;
  tone: "info" | "good" | "warn";
};
export type GameSound = "tap" | "good" | "bad" | "flip" | "win" | "sizzle-on" | "sizzle-off";
export const FOLD_ORDER = ["left", "right", "back", "front"] as const;
export const SWEET: [number, number] = [0.72, 0.98];
const HEAT_MAX = 1.35;
const HEAT_SECONDS = 6.5;
const GRIDDLE = 3.6, BOARD = 7.2;

export class GameStage extends Stage {
  onState: (s: GameState) => void = () => {};
  onSound: (s: GameSound) => void = () => {};
  private state: GameState = { phase: "ready", score: 0, progress: 0, side: 1, heat: 0, folded: 0, message: "", tone: "info" };
  private dough: Dough;
  private scoops: Filling[] = [];
  private scoopAt = [0, 1, 2].map(() => ({ x: 0, z: 0, p: 0, on: false }));
  private corner = [0.1, 0.1, 0.1, 0.1];
  private foldTo = [0, 0, 0, 0];
  private food: Murtabak;
  private pivot = new THREE.Group();
  private target: THREE.LineLoop;
  private ring: THREE.Mesh;
  private handles: THREE.Sprite[] = [];
  private bowl = new THREE.Group();
  private carry: Filling;
  private steam: Steam;
  private endSteam: Steam;
  private sizzle = new Sizzle(70);
  private sparks: THREE.Points;
  private sparkT = 9;
  private key: THREE.SpotLight;
  private focusX = 0;
  private started = 0;
  private wrong = 0;
  private flipT = 1;
  private leaving = 0;
  private cooking = false;
  private drag: null | { kind: "corner" | "scoop" | "fold"; i: number; from: THREE.Vector3; base: number } = null;
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private hit = new THREE.Vector3();
  private portrait = false;
  private clock = 0;

  constructor(host: HTMLElement) {
    super(host, { exposure: 1.08 });
    const tex = makeTextures(this.manager), s = this.scene;
    s.background = new THREE.Color("#22140c");
    s.fog = new THREE.Fog("#22140c", 5.5, 11);
    s.environmentIntensity = 0.75;
    const wood = tex.wood.clone();
    wood.repeat.set(4, 2.2);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(26, 12), new THREE.MeshStandardMaterial({ map: wood, bumpMap: wood, bumpScale: 0.8, color: "#9a7a64", roughness: 0.62 }));
    table.rotation.x = -Math.PI / 2;
    table.position.set(3.6, 0, 0);
    table.receiveShadow = true;
    s.add(table);
    const flour = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshStandardMaterial({ map: tex.smoke, transparent: true, opacity: 0.55, depthWrite: false, color: "#fff1d8", roughness: 1 }));
    flour.rotation.x = -Math.PI / 2;
    flour.position.y = 0.002;
    s.add(flour);

    this.dough = new Dough(tex);
    s.add(this.dough.mesh);
    for (let i = 0; i < 3; i++) {
      const f = new Filling(tex, 170, 0.22);
      this.scoops.push(f);
      s.add(f.mesh);
    }
    this.carry = new Filling(tex, 120, 0.15);
    this.carry.set(1);
    this.carry.mesh.visible = false;
    s.add(this.carry.mesh);

    // where the dough should reach
    const sq = [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]].map(([x, z]) => new THREE.Vector3(x, 0.02, z));
    this.target = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(sq), new THREE.LineDashedMaterial({ color: "#f3d6a5", dashSize: 0.09, gapSize: 0.06, transparent: true }));
    this.target.computeLineDistances();
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.37, 60), new THREE.MeshBasicMaterial({ color: "#a75a22", transparent: true, opacity: 0.8, depthTest: false }));
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.05;
    s.add(this.target, this.ring);
    const dot = new THREE.CanvasTexture(this.handleArt());
    dot.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 4; i++) {
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, depthTest: false, toneMapped: false }));
      h.scale.setScalar(0.24);
      h.renderOrder = 5;
      this.handles.push(h);
      s.add(h);
    }

    const shell = new THREE.Mesh(new THREE.LatheGeometry([[0.12, 0], [0.25, 0.01], [0.42, 0.16], [0.47, 0.28], [0.45, 0.285], [0.38, 0.16], [0.2, 0.06], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 48), new THREE.MeshPhysicalMaterial({ color: "#d9c4a4", roughness: 0.35, side: THREE.DoubleSide, clearcoat: 0.4 }));
    shell.castShadow = shell.receiveShadow = true;
    const heap = new Filling(tex, 420, 0.33);
    heap.set(1);
    heap.mesh.scale.set(1.1, 1.4, 1.1);
    heap.mesh.position.y = 0.17;
    this.bowl.add(shell, heap.mesh);
    s.add(this.bowl);

    const { group } = makeGriddle(tex, 1.3);
    group.position.set(GRIDDLE, 0.08, 0);
    this.sizzle.mesh.position.copy(group.position);
    const board = makeBoard(tex, 2.1, 1.5);
    board.position.set(BOARD, 0.015, 0);
    s.add(group, this.sizzle.mesh, board);
    this.food = new Murtabak(tex, { halves: true, crumbs: 70 });
    this.food.group.position.y = -SIZE.h / 2;
    this.pivot.add(this.food.group);
    s.add(this.pivot);
    this.steam = new Steam(tex, 12, 0.5, 1.3, 0.8, 0.17);
    this.steam.group.position.set(GRIDDLE, 0.2, -0.1);
    this.endSteam = new Steam(tex, 7, 0.3, 1, 0.6, 0.13);
    this.endSteam.group.position.set(BOARD, 0.25, -0.1);
    s.add(this.steam.group, this.endSteam.group);

    const pts = new Float32Array(120 * 3);
    this.sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pts, 3)), new THREE.PointsMaterial({ map: tex.glow, color: "#ffc061", size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.sparks.frustumCulled = false;
    s.add(this.sparks);

    this.key = new THREE.SpotLight("#fff0dc", 42, 11, 0.75, 0.7, 1.8);
    this.key.castShadow = this.quality.shadows;
    this.key.shadow.mapSize.setScalar(this.quality.mobile ? 512 : 1024);
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.03;
    const fill = new THREE.HemisphereLight("#ffe3c0", "#5a3418", 0.7);
    s.add(this.key, this.key.target, fill);

    this.onResize = (w, h) => {
      this.portrait = w / h < 0.95;
      // the dough must always fit across the frame
      this.camera.fov = this.portrait ? Math.min(74, 2 * THREE.MathUtils.radToDeg(Math.atan(0.44 / (w / h)))) : 38;
      this.camera.setViewOffset(w, h, 0, this.portrait ? h * 0.02 : h * 0.03, w, h);
      this.bowl.position.set(this.portrait ? 0.72 : 1.72, 0, this.portrait ? 1.5 : 0.35);
      this.bowl.scale.setScalar(this.portrait ? 0.8 : 1);
    };
    this.onFrame = (t, dt) => this.frame(t, dt);
    this.reset();
    this.resize();
  }

  private handleArt() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "rgba(33,21,15,.82)";
    g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill();
    g.strokeStyle = "#f3d6a5"; g.lineWidth = 6;
    g.beginPath(); g.arc(64, 64, 46, 0, 7); g.stroke();
    g.fillStyle = "#f3d6a5";
    g.beginPath(); g.arc(64, 64, 15, 0, 7); g.fill();
    return c;
  }

  private set(p: Partial<GameState>) {
    this.state = { ...this.state, ...p };
    this.onState(this.state);
  }
  private add(points: number) {
    return Math.min(100, Math.round(this.state.score + points));
  }

  /* ----- flow ----- */
  reset() {
    this.corner.fill(0.1);
    this.foldTo.fill(0);
    this.dough.folds.fill(0);
    this.scoopAt.forEach((s) => { s.on = false; s.p = 0; });
    this.wrong = 0;
    this.flipT = 1;
    this.leaving = 0;
    this.cooking = false;
    this.drag = null;
    this.food.brownBottom.value = this.food.brownTop.value = 0;
    this.food.open(0);
    this.sparkT = 9;
    this.onSound("sizzle-off");
    this.set({ phase: "ready", score: 0, progress: 0, side: 1, heat: 0, folded: 0, message: "", tone: "info" });
  }
  start() {
    this.reset();
    this.started = this.clock;
    this.set({ phase: "stretch", message: "Pull each corner out to the dashed line.", tone: "info" });
    this.onSound("tap");
  }
  /** The button under the table. Does the next sensible move for keyboard and switch users. */
  assist() {
    const p = this.state.phase;
    if (p === "stretch") {
      const i = this.corner.indexOf(Math.min(...this.corner));
      this.corner[i] = Math.min(1, this.corner[i] + 0.46);
      this.onSound("tap");
      this.checkStretch();
    } else if (p === "fill") this.drop((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3);
    else if (p === "fold") this.finishFold(this.state.folded);
    else if (p === "cook") this.flip();
  }

  private checkStretch() {
    const done = this.corner.filter((c) => c >= 0.86).length;
    if (this.state.phase !== "stretch") return;
    if (done === 4) {
      const quick = this.clock - this.started < 11;
      this.onSound("good");
      this.set({ phase: "fill", progress: 0, score: this.add(quick ? 25 : 21), message: "Thin and even. Now three scoops in the middle.", tone: "good" });
    } else this.set({ progress: this.corner.reduce((a, b) => a + b, 0) / 4 });
  }
  private drop(x: number, z: number) {
    const n = this.scoopAt.filter((s) => s.on).length;
    if (this.state.phase !== "fill" || n >= 3) return;
    const d = Math.hypot(x, z);
    if (d > 0.62) {
      this.onSound("bad");
      this.set({ message: "Missed the middle. Try that scoop again.", tone: "warn" });
      return;
    }
    const k = Math.min(1, 0.26 / Math.max(d, 0.001));
    this.scoopAt[n] = { x: x * k, z: z * k, p: 0.35, on: true };
    const good = d < 0.3;
    this.onSound(good ? "good" : "tap");
    const last = n === 2;
    this.set({
      score: this.add(good ? 8.34 : 5.5),
      progress: (n + 1) / 3,
      message: last ? "Packed. Fold the left side first." : good ? "Right in the middle." : "A little off centre. Still good.",
      tone: good ? "good" : "info",
      ...(last ? { phase: "fold" as const, progress: 0 } : {}),
    });
  }
  private finishFold(i: number) {
    if (this.state.phase !== "fold" || i > 3 || i !== this.state.folded) return;
    this.foldTo[i] = 1;
    const n = i + 1;
    this.onSound(n === 4 ? "good" : "tap");
    if (n < 4) {
      this.set({ folded: n, progress: n / 4, score: this.add(6), message: ["Now the right side.", "Fold the back over.", "Last one. Bring the front up."][i], tone: "good" });
    } else {
      this.set({ folded: 4, progress: 1, score: this.add(7 - Math.min(5, this.wrong * 2)), message: "A neat square parcel.", tone: "good" });
      setTimeout(() => {
        if (this.disposed || this.state.folded !== 4 || this.state.phase !== "fold") return;
        this.leaving = 0.0001;
        this.set({ phase: "cook", progress: 0, side: 1, heat: 0, message: "Wait for the golden zone, then flip.", tone: "info" });
      }, 900);
    }
  }
  flip() {
    if (this.state.phase !== "cook" || !this.cooking || this.flipT < 1) return;
    const h = this.state.heat;
    const mid = (SWEET[0] + SWEET[1]) / 2, off = Math.abs(h - mid);
    const inZone = h >= SWEET[0] && h <= SWEET[1];
    if (h < 0.3) {
      this.set({ message: "Too soon. Let it colour first.", tone: "warn" });
      this.onSound("bad");
      return;
    }
    const pts = inZone ? 12.5 : Math.max(4, 11 - off * 16);
    const word = inZone ? "Golden." : h < SWEET[0] ? "A bit pale." : "A bit dark.";
    this.onSound("flip");
    this.flipT = 0;
    this.cooking = false;
    if (this.state.side === 1) this.set({ side: 2, heat: 0, score: this.add(pts), message: `${word} Same again on this side.`, tone: inZone ? "good" : "info" });
    else {
      this.set({ score: this.add(pts), message: `${word} Straight to the board.`, tone: inZone ? "good" : "info", heat: 0 });
      this.leaving = 1.0001;
      this.onSound("sizzle-off");
    }
  }

  /* ----- pointer ----- */
  private at(nx: number, ny: number, y = 0) {
    this.plane.constant = -y;
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    return this.ray.ray.intersectPlane(this.plane, this.hit) ? this.hit : null;
  }
  /** nx, ny in clip space. Returns true when something was picked up. */
  down(nx: number, ny: number): boolean {
    const p = this.at(nx, ny);
    if (!p) return false;
    const ph = this.state.phase;
    if (ph === "stretch") {
      if (Math.abs(p.x) > 1.35 || Math.abs(p.z) > 1.35) return false;
      const i = (p.x > 0 ? 1 : 0) + (p.z > 0 ? 2 : 0);
      this.drag = { kind: "corner", i, from: p.clone(), base: this.corner[i] };
      return true;
    }
    if (ph === "fill") {
      const b = this.bowl.position;
      if (Math.hypot(p.x - b.x, p.z - b.z) > 0.62) {
        this.set({ message: "Pick up a scoop from the bowl.", tone: "info" });
        return false;
      }
      this.drag = { kind: "scoop", i: 0, from: p.clone(), base: 0 };
      this.carry.mesh.visible = true;
      this.carry.mesh.position.set(p.x, 0.32, p.z);
      this.onSound("tap");
      return true;
    }
    if (ph === "fold" && this.state.folded < 4) {
      const side = Math.abs(p.x) > Math.abs(p.z) ? (p.x < 0 ? 0 : 1) : p.z < 0 ? 2 : 3;
      if (Math.max(Math.abs(p.x), Math.abs(p.z)) < 0.3 || Math.max(Math.abs(p.x), Math.abs(p.z)) > 1.3) return false;
      const want = this.state.folded;
      // once the sides are in, the parcel is narrow, so any touch near the front or back counts
      const got = want >= 2 ? (p.z < 0 ? 2 : 3) : side;
      if (got !== want) {
        this.wrong++;
        this.onSound("bad");
        this.set({ message: `The ${FOLD_ORDER[want]} side goes next.`, tone: "warn" });
        return false;
      }
      this.drag = { kind: "fold", i: want, from: p.clone(), base: 0 };
      return true;
    }
    if (ph === "cook") { this.flip(); return true; }
    return false;
  }
  move(nx: number, ny: number) {
    const d = this.drag;
    if (!d) return;
    const p = this.at(nx, ny, d.kind === "scoop" ? 0.25 : 0);
    if (!p) return;
    if (d.kind === "corner") {
      const sx = d.i % 2 ? 1 : -1, sz = d.i > 1 ? 1 : -1;
      const pull = ((p.x - d.from.x) * sx + (p.z - d.from.z) * sz) / 2;
      this.corner[d.i] = clamp01(Math.max(0.1, d.base + pull * 1.75));
      this.set({ progress: this.corner.reduce((a, b) => a + b, 0) / 4 });
    } else if (d.kind === "scoop") this.carry.mesh.position.set(p.x, 0.32, p.z);
    else {
      const v = d.i === 0 ? p.x - d.from.x : d.i === 1 ? d.from.x - p.x : d.i === 2 ? p.z - d.from.z : d.from.z - p.z;
      this.foldTo[d.i] = clamp01(v / 1.15);
    }
  }
  up() {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    if (d.kind === "corner") {
      if (this.corner[d.i] >= 0.8) this.corner[d.i] = Math.max(this.corner[d.i], 0.93);
      this.onSound("tap");
      this.checkStretch();
    } else if (d.kind === "scoop") {
      this.carry.mesh.visible = false;
      this.drop(this.carry.mesh.position.x, this.carry.mesh.position.z);
    } else if (this.foldTo[d.i] > 0.42) this.finishFold(d.i);
    else {
      this.foldTo[d.i] = 0;
      this.set({ message: "Bring it all the way to the middle.", tone: "info" });
    }
  }

  /* ----- drawing ----- */
  private frame(time: number, dt: number) {
    this.clock = time;
    const ph = this.state.phase, e = (k: number) => (dt ? 1 - Math.exp(-dt * k) : 1);
    const raw = !(ph === "cook" || ph === "done");
    const pulse = 1 + Math.sin(time * 4.5) * 0.1;

    this.dough.mesh.visible = raw;
    for (let i = 0; i < 4; i++) {
      this.dough.corners[i] = lerp(this.dough.corners[i], this.corner[i], e(this.drag ? 22 : 8));
      this.dough.folds[i] = lerp(this.dough.folds[i], this.foldTo[i], e(this.drag ? 20 : 7));
      if (this.foldTo[i] === 1 && this.dough.folds[i] > 0.996) this.dough.folds[i] = 1;
    }
    this.dough.wobble = this.drag?.kind === "corner" ? time * 0.6 : this.dough.wobble;
    this.dough.update();
    const press = lerp(1, 0.35, smooth(0, 0.6, Math.max(...this.dough.folds)));
    this.scoops.forEach((f, i) => {
      const s = this.scoopAt[i];
      f.mesh.visible = raw && s.on;
      if (!s.on) return;
      s.p = Math.min(1, s.p + dt * 1.8);
      f.mesh.position.set(s.x, 0, s.z);
      f.set(s.p, press);
    });

    this.target.visible = ph === "stretch";
    this.ring.visible = ph === "fill";
    this.ring.scale.setScalar(pulse);
    this.handles.forEach((h, i) => {
      h.visible = false;
      if (ph === "stretch" && this.corner[i] < 0.86) {
        const r = lerp(0.36, 0.86, smooth(0, 1, this.dough.corners[i]));
        h.position.set(i % 2 ? r : -r, 0.12, i > 1 ? r : -r);
        h.visible = true;
      }
      if (ph === "fold" && i === this.state.folded && !this.drag) {
        h.position.set(i === 0 ? -0.82 : i === 1 ? 0.82 : 0, 0.14, i === 2 ? -0.82 : i === 3 ? 0.82 : 0);
        h.visible = true;
      }
      if (ph === "fill" && i === 0 && !this.drag) {
        h.position.copy(this.bowl.position).setY(0.42);
        h.visible = true;
      }
      h.scale.setScalar((this.portrait ? 0.3 : 0.24) * pulse);
    });
    const showBowl = ph === "fill" || ph === "stretch" || ph === "ready";
    this.bowl.visible = !this.portrait || showBowl;

    // travel: 0 to 1 is table to griddle, 1 to 2 is griddle to board
    if (this.leaving > 0 && this.leaving < 1) {
      this.leaving = Math.min(1, this.leaving + dt / 1.1);
      if (this.leaving === 1) { this.cooking = true; this.onSound("sizzle-on"); }
    } else if (this.leaving > 1 && this.leaving < 2 && this.flipT >= 1) {
      this.leaving = Math.min(2, this.leaving + dt / 1.2);
      if (this.leaving === 2) {
        this.sparkT = 0;
        this.onSound("win");
        this.set({ phase: "done", progress: 1, message: "" });
      }
    }
    const a = smooth(0, 1, this.leaving), b = smooth(1, 2, this.leaving);
    if (this.flipT < 1) {
      this.flipT = Math.min(1, this.flipT + dt / 0.7);
      if (this.flipT === 1 && this.state.side === 2 && this.leaving === 1) this.cooking = true;
    }
    if (this.cooking && ph === "cook") {
      const heat = this.state.heat + (dt / HEAT_SECONDS) * (this.state.side === 2 ? 1.15 : 1);
      (this.state.side === 1 ? this.food.brownTop : this.food.brownBottom).value = heat;
      this.set({ heat, progress: heat / HEAT_MAX });
      if (heat >= HEAT_MAX) this.flip();
    }
    this.pivot.visible = !raw;
    const f = smooth(0, 1, this.flipT);
    this.pivot.position.set(lerp(lerp(0, GRIDDLE, a), BOARD, b), SIZE.h / 2 + lerp(lerp(0, 0.08, a), 0.09, b) + (Math.sin(a * Math.PI) + Math.sin(b * Math.PI)) * 0.45 + Math.sin(f * Math.PI) * 0.75, 0);
    // side 1 cooks face down, so the browned face is hidden until the flip
    this.pivot.rotation.x = this.state.side === 1 ? Math.PI : Math.PI * (1 - (this.leaving > 1 ? 1 : f)) + (this.leaving > 1 && this.flipT < 1 ? f * Math.PI * 2 : 0);
    if (ph === "done") this.food.open(Math.min(1, this.sparkT / 1.3));

    const hot = this.leaving >= 1 && ph === "cook" ? 1 : 0;
    this.sizzle.strength = lerp(this.sizzle.strength, hot, e(5));
    this.sizzle.update(time);
    this.steam.strength = lerp(this.steam.strength, hot * (0.5 + this.state.heat * 0.6), e(3));
    this.steam.update(time);
    this.endSteam.strength = ph === "done" ? 1 : 0;
    this.endSteam.update(time);

    this.sparkT += dt;
    this.sparks.visible = this.sparkT < 2.6;
    if (this.sparks.visible) {
      const p = this.sparks.geometry.attributes.position as THREE.BufferAttribute, r = rng(4);
      for (let i = 0; i < p.count; i++) {
        const an = r() * 6.283, sp = 0.5 + r() * 1.5, up = 1.3 + r() * 2;
        p.setXYZ(i, BOARD + Math.cos(an) * sp * this.sparkT, 0.2 + up * this.sparkT - 1.3 * this.sparkT * this.sparkT, Math.sin(an) * sp * this.sparkT);
      }
      p.needsUpdate = true;
      (this.sparks.material as THREE.PointsMaterial).opacity = 1 - this.sparkT / 2.6;
    }

    const goal = lerp(lerp(0, GRIDDLE, a), BOARD, b);
    this.focusX = lerp(this.focusX, goal, e(5));
    const near = ph === "done" ? 0.72 : ph === "cook" ? 0.8 : 1;
    const y = this.portrait ? 3.1 : 2.75, z = this.portrait ? 1.7 : 2.25;
    this.camera.position.lerp(this.hit.set(this.focusX, y * near, z * (ph === "done" ? 0.92 : near)), e(5));
    this.camera.position.x = this.focusX;
    this.camera.lookAt(this.focusX, 0.05, this.portrait ? 0.16 : 0.05);
    this.key.position.set(this.focusX - 1.4, 3.4, -1.7);
    this.key.target.position.set(this.focusX, 0, 0.1);
  }
}
