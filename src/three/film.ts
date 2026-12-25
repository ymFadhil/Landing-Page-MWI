/** The film: one continuous take, driven entirely by scroll. progress runs 0 to 6, one unit per scene. */
import * as THREE from "three";
import { Dough, Filling, Murtabak, SIZE, Sizzle, Steam, clamp01, lerp, makeBoard, makeGriddle, makeKnife, makeTextures, rng, smooth } from "./food";
import { Stage } from "./stage";

const GRIDDLE = 3.4, BOARD = 6.8;
type Key = [number, [number, number, number], [number, number, number]];
const CAMERA: Key[] = [
  [0, [0.45, 0.42, 1.55], [0, 0.13, 0]],
  [0.55, [-0.35, 1.0, 2.15], [0, 0.03, 0]],
  [1, [0.1, 1.25, 2.35], [0, 0.02, 0]],
  [1.55, [0.7, 0.66, 1.45], [0, 0.05, 0]],
  [2, [0.15, 1.75, 1.95], [0, 0, 0.05]],
  [2.5, [-0.55, 1.4, 1.95], [0, 0.03, 0]],
  [3, [0, 0.95, 1.85], [0, 0.08, 0]],
  [3.22, [3.1, 0.95, 2.1], [GRIDDLE, 0.12, 0]],
  [3.55, [4.0, 0.5, 1.6], [GRIDDLE, 0.12, 0]],
  [3.75, [3.75, 0.72, 1.85], [GRIDDLE, 0.24, 0]],
  [4, [3.3, 0.72, 1.6], [GRIDDLE, 0.12, 0]],
  [4.24, [6.4, 0.95, 2.1], [BOARD, 0.18, 0]],
  [4.5, [6.35, 0.75, 1.75], [BOARD, 0.16, 0]],
  [5, [6.8, 0.52, 1.28], [BOARD, 0.14, 0]],
  [6, [6.8, 0.62, 1.5], [BOARD, 0.14, 0]],
];

export class FilmStage extends Stage {
  progress = 0;
  private dough: Dough;
  private filling: Filling;
  private food: Murtabak;
  private pivot = new THREE.Group();
  private steam: Steam;
  private boardSteam: Steam;
  private sizzle = new Sizzle();
  private knife = makeKnife();
  private key: THREE.SpotLight;
  private rim: THREE.PointLight;
  private fire: THREE.PointLight;
  private look = new THREE.Vector3();

  constructor(host: HTMLElement) {
    super(host, { exposure: 1.0 });
    const tex = makeTextures(this.manager);
    const s = this.scene;
    s.background = new THREE.Color("#120a06");
    s.fog = new THREE.Fog("#120a06", 3.6, 8.5);
    s.environmentIntensity = 0.75;

    const steel = tex.steel.clone();
    steel.repeat.set(5, 6);
    const counter = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 18),
      new THREE.MeshStandardMaterial({ map: steel, color: "#8a7466", metalness: 0.4, roughness: 0.5, bumpMap: tex.fine, bumpScale: 0.12 }),
    );
    counter.rotation.x = -Math.PI / 2;
    counter.position.set(3, 0, -6.6);
    counter.receiveShadow = true;
    s.add(counter);

    // flour on the work surface
    const r = rng(3);
    for (let i = 0; i < 7; i++) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshStandardMaterial({ map: tex.smoke, transparent: true, opacity: 0.5, depthWrite: false, color: "#fff1d8", roughness: 1 }));
      f.rotation.set(-Math.PI / 2, 0, r() * 6);
      f.position.set((r() - 0.5) * 2.6, 0.001 + i * 0.0002, (r() - 0.5) * 1.8);
      s.add(f);
    }
    // blurred lamps of the street behind
    for (let i = 0; i < 26; i++) {
      const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: ["#ff9d3f", "#ffc67a", "#d9652a"][i % 3], transparent: true, opacity: 0.1 + r() * 0.24, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      g.position.set(-3 + r() * 14, 0.3 + r() * 2.4, -4 - r() * 1.5);
      g.scale.setScalar(0.25 + r() * 0.8);
      s.add(g);
    }

    this.dough = new Dough(tex);
    this.filling = new Filling(tex, this.quality.mobile ? 340 : 560);
    s.add(this.dough.mesh, this.filling.mesh);

    const { group } = makeGriddle(tex, 1.25);
    group.position.set(GRIDDLE, 0.06, 0);
    this.sizzle.mesh.position.copy(group.position);
    s.add(group, this.sizzle.mesh);
    const board = makeBoard(tex);
    board.position.set(BOARD, 0.015, 0);
    s.add(board);

    this.food = new Murtabak(tex, { halves: true, crumbs: this.quality.mobile ? 50 : 85 });
    this.food.group.position.y = -SIZE.h / 2;
    this.pivot.add(this.food.group);
    s.add(this.pivot, this.knife);

    this.steam = new Steam(tex, this.quality.mobile ? 9 : 16, 0.5, 1.3, 0.75, 0.2);
    this.steam.group.position.set(GRIDDLE, 0.15, -0.1);
    this.boardSteam = new Steam(tex, this.quality.mobile ? 5 : 9, 0.3, 1.0, 0.55, 0.13);
    this.boardSteam.group.position.set(BOARD, 0.2, -0.1);
    s.add(this.steam.group, this.boardSteam.group);

    this.key = new THREE.SpotLight("#fff0dc", 26, 9, 0.62, 0.7, 1.8);
    this.key.castShadow = this.quality.shadows;
    this.key.shadow.mapSize.setScalar(this.quality.mobile ? 512 : 1024);
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.03;
    this.key.shadow.radius = 5;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 6;
    this.rim = new THREE.PointLight("#ffd2a4", 5, 6, 1.8);
    this.fire = new THREE.PointLight("#ff7a2a", 0, 3.5, 1.8);
    this.fire.position.set(GRIDDLE + 0.7, 0.35, 0.95);
    s.add(this.key, this.key.target, this.rim, this.fire);

    this.onFrame = (t) => this.frame(t);
    this.onResize = (w, h) => {
      const portrait = w / h < 0.9;
      this.camera.fov = portrait ? 48 : w / h < 1.35 ? 40 : 34;
      if (portrait) this.camera.setViewOffset(w, h, 0, h * 0.1, w, h);
      else this.camera.setViewOffset(w, h, -w * 0.13, 0, w, h);
      this.portrait = portrait;
    };
    this.resize();
  }
  private portrait = false;

  private frame(time: number) {
    const P = this.progress;
    const at = (s: number, a: number, b: number) => smooth(s + a, s + b, P);

    // camera
    let i = 0;
    while (i < CAMERA.length - 2 && P > CAMERA[i + 1][0]) i++;
    const [pa, ca, ta] = CAMERA[i], [pb, cb, tb] = CAMERA[i + 1];
    const k = smooth(0, 1, (P - pa) / (pb - pa));
    const m = (n: number) => lerp(ca[n], cb[n], k), q = (n: number) => lerp(ta[n], tb[n], k);
    this.look.set(q(0), q(1), q(2));
    const back = this.portrait ? 1.32 : 1;
    this.camera.position.set(
      this.look.x + (m(0) - this.look.x) * back + Math.sin(time * 0.35) * 0.012,
      this.look.y + (m(1) - this.look.y) * back + Math.sin(time * 0.5) * 0.008,
      this.look.z + (m(2) - this.look.z) * back,
    );
    this.camera.lookAt(this.look);

    // dough, filling, folds
    const raw = P < 3;
    this.dough.mesh.visible = raw;
    this.filling.mesh.visible = raw && P > 1 && P < 2.9;
    this.dough.setStretch(at(0, 0.12, 0.92));
    this.dough.wobble = P;
    this.dough.folds = [at(2, 0.05, 0.32), at(2, 0.24, 0.5), at(2, 0.44, 0.7), at(2, 0.62, 0.9)];
    this.dough.update();
    this.filling.set(clamp01((P - 0.98) / 0.72), lerp(1, 0.35, at(1, 0.9, 1.15)));

    // to the griddle, flip, then to the board
    this.pivot.visible = !raw;
    const go = at(3, 0.02, 0.22), move = at(4, 0.0, 0.22), flip = at(3, 0.52, 0.74);
    const h = SIZE.h / 2;
    const y1 = lerp(0, 0.06, go), y2 = lerp(y1, 0.09, move);
    this.pivot.position.set(
      lerp(lerp(0, GRIDDLE, go), BOARD, move),
      h + y2 + Math.sin(go * Math.PI) * 0.5 + Math.sin(flip * Math.PI) * 0.62 + Math.sin(move * Math.PI) * 0.45,
      0,
    );
    this.pivot.rotation.z = Math.PI * (1 - flip) - Math.sin(go * Math.PI) * 0.25 - Math.sin(move * Math.PI) * 0.2;
    this.food.brownTop.value = at(3, 0.2, 0.56) * 1.0;
    this.food.brownBottom.value = at(3, 0.72, 1);
    const cut = at(4, 0.36, 0.56), open = at(4, 0.56, 0.92);
    this.food.open(open);

    this.knife.visible = P > 4.2 && P < 4.72;
    this.knife.rotation.set(0, Math.PI / 2, -0.12 + cut * 0.12);
    this.knife.position.set(BOARD, lerp(0.95, 0.1, cut) + at(4, 0.58, 0.7) * 1.4, 0.95 - Math.sin(cut * Math.PI * 3) * 0.16);

    // heat
    const heat = at(3, 0.18, 0.3) * (1 - at(4, 0.0, 0.12));
    this.sizzle.strength = heat * (1 - Math.sin(flip * Math.PI));
    this.sizzle.update(time);
    this.steam.strength = heat;
    this.steam.update(time);
    this.boardSteam.strength = at(4, 0.5, 0.75);
    this.boardSteam.update(time);
    this.fire.intensity = heat * (4.2 + Math.sin(time * 11) * 0.35 + Math.sin(time * 17) * 0.25);

    // light follows the food
    const x = this.pivot.visible ? this.pivot.position.x : 0;
    this.key.position.set(x - 1.25, 2.7, -1.55);
    this.key.target.position.set(x, 0, 0.05);
    this.rim.position.set(x + 1.7, 0.95, 0.9);
  }
}
