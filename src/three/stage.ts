/** Renderer, loop and clean-up shared by every 3D scene. Only runs while visible. */
import * as THREE from "three";
import { makeEnvironment } from "./food";

export type Quality = { mobile: boolean; dpr: number; shadows: boolean };

export function detectQuality(): Quality {
  const mobile = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
  const weak = (navigator.hardwareConcurrency ?? 4) <= 4;
  return { mobile, dpr: Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.6) * (weak && !mobile ? 0.85 : 1), shadows: !(mobile && weak) };
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export class Stage {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.05, 80);
  renderer: THREE.WebGLRenderer;
  quality = detectQuality();
  protected manager = new THREE.LoadingManager();
  private warm = false;
  /** resolves once every texture has arrived, shaders are compiled and the first frame is drawn */
  ready = new Promise<void>((done) => { this.manager.onLoad = () => void this.warmUp().then(done); });
  onFrame: (time: number, dt: number) => void = () => {};
  onResize: (w: number, h: number) => void = () => {};
  width = 1;
  height = 1;
  private raf = 0;
  private visible = false;
  private last = 0;
  private time = 0;
  private slow = 0;
  private frames = 0;
  private scale = 1;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private env: THREE.WebGLRenderTarget;
  disposed = false;

  constructor(private host: HTMLElement, opts: { alpha?: boolean; exposure?: number } = {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !!opts.alpha, powerPreference: "high-performance" });
    // reading the compile log forces the browser to wait for the graphics driver
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = opts.exposure ?? 1;
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(this.renderer.domElement);
    this.env = makeEnvironment(this.renderer);
    this.scene.environment = this.env.texture;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.toggle();
    }, { rootMargin: "80px" });
    this.io.observe(host);
    document.addEventListener("visibilitychange", this.toggle);
    this.resize();
  }
  /** Compiles shaders in the background, so the page keeps scrolling while a scene loads. */
  private async warmUp() {
    if (this.warm || this.disposed) return;
    this.onFrame(this.time, 0);
    await this.renderer.compileAsync(this.scene, this.camera);
    this.warm = true;
    this.renderOnce();
  }
  resize() {
    if (this.disposed) return;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(this.quality.dpr * this.scale);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.onResize(w, h);
    this.camera.updateProjectionMatrix();
    if (!this.raf) this.renderOnce();
  }
  private toggle = () => {
    const run = this.visible && !document.hidden && !this.disposed;
    if (run && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    } else if (!run && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  };
  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const real = (now - this.last) / 1000;
    this.last = now;
    if (!this.warm) return;
    // drop the resolution a step when a device cannot keep up
    // (single long pauses are loading or tab switches, not a slow graphics chip)
    this.frames++;
    if (this.frames > 60 && real < 0.2) this.slow = this.slow * 0.97 + (real > 0.036 ? 0.03 : 0);
    if (this.slow > 0.65 && this.scale > 0.62) {
      this.scale *= 0.84;
      this.slow = 0;
      this.frames = 0;
      this.resize();
    }
    const dt = Math.min(real, 0.05);
    this.time += dt;
    this.onFrame(this.time, dt);
    this.renderer.render(this.scene, this.camera);
  };
  renderOnce() {
    if (this.disposed || !this.warm) return;
    this.onFrame(this.time, 0);
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    this.disposed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro.disconnect();
    this.io.disconnect();
    document.removeEventListener("visibilitychange", this.toggle);
    const textures = new Set<THREE.Texture>();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
      mats.forEach((mat) => {
        Object.values(mat).forEach((v) => v instanceof THREE.Texture && textures.add(v));
        mat.dispose();
      });
    });
    textures.forEach((t) => t.dispose());
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
