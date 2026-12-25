"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { Stage } from "@/three/stage";

const media = (q: string) => (cb: () => void) => {
  const m = matchMedia(q);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export const useMedia = (q: string) =>
  useSyncExternalStore(media(q), () => matchMedia(q).matches, () => false);
export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");

const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/**
 * Creates a 3D stage when its host nears the viewport and frees it when far away.
 * status "off" means the static picture stays: no WebGL, data saver, or an error.
 */
export function useStage<T extends Stage>(
  host: RefObject<HTMLElement | null>,
  create: (el: HTMLElement) => Promise<T>,
  opts: { enabled?: boolean; margin?: number; delay?: number; patient?: boolean } = {},
) {
  const { enabled = true, margin = 700, delay = 0, patient = false } = opts;
  const stage = useRef<T | null>(null);
  const make = useRef(create);
  const [status, setStatus] = useState<"idle" | "ready" | "off">("idle");
  useEffect(() => { make.current = create; });

  useEffect(() => {
    const el = host.current;
    if (!el || !enabled) return;
    let near = false, busy = false, dead = false, timer = 0;
    const drop = () => {
      stage.current?.dispose();
      stage.current = null;
    };
    // patient scenes let the first screen finish loading: they wait for a scroll, or six seconds
    let free = !patient || scrollY > 10;
    const release = () => {
      free = true;
      removeEventListener("scroll", release);
      if (near) void build();
    };
    if (!free) addEventListener("scroll", release, { passive: true });
    const later = free ? 0 : window.setTimeout(release, 6000);
    const build = async () => {
      if (!free || busy || stage.current || dead) return;
      busy = true;
      try {
        const { webglAvailable } = await import("@/three/stage");
        if (saveData() || !webglAvailable()) return setStatus("off");
        const s = await make.current(el);
        if (dead || !near) return s.dispose();
        stage.current = s;
        s.renderer.domElement.addEventListener("webglcontextlost", () => !s.disposed && setStatus("off"));
        await s.ready;
        if (!dead && stage.current === s) setStatus("ready");
      } catch (e) {
        console.warn("3D scene unavailable, showing the still instead.", e);
        setStatus("off");
      } finally {
        busy = false;
      }
    };
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      clearTimeout(timer);
      if (near) timer = window.setTimeout(build, delay);
      else if (stage.current) timer = window.setTimeout(() => { drop(); setStatus("idle"); }, 1500);
    }, { rootMargin: `${margin}px 0px` });
    io.observe(el);
    return () => {
      dead = true;
      clearTimeout(timer);
      clearTimeout(later);
      removeEventListener("scroll", release);
      io.disconnect();
      drop();
    };
  }, [host, enabled, margin, delay, patient]);

  return { stage, status: enabled ? status : ("off" as const) };
}
