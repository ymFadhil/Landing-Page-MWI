"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { addressLine, phone, shown, site } from "@/content/site";
import { asset } from "@/lib/asset";
import { useReducedMotion, useStage } from "@/lib/hooks";
import { tel } from "@/lib/links";
import { track } from "@/lib/track";
import type { KitchenStage, SpotId } from "@/three/kitchen";
import { Logo } from "./Brand";
import { WhatsAppCTA } from "./WhatsAppCTA";

const SPOTS: { id: SpotId; label: string; title: string; text: string; cta?: { href: string; label: string } }[] = [
  { id: "sign", label: "The signboard", title: site.name, text: "" },
  { id: "griddle", label: "The griddle", title: "The griddle", text: "Everything ends up here. The dough goes on pale and comes off crisp. One side first, then the flip.", cta: { href: "#film", label: "Watch the film" } },
  { id: "dough", label: "The dough", title: "The dough", text: "It starts as a small rested ball. Stretch it and watch how much ground it covers.", cta: { href: "#challenge", label: "Make one yourself" } },
  { id: "murtabak", label: "Fresh murtabak", title: "Fresh off the heat", text: "Crisp outside, packed inside. Choose ayam, daging or kambing.", cta: { href: "#menu", label: "See the menu" } },
  { id: "heritage", label: "The family wall", title: "The family wall", text: "These frames are being kept for the people behind the stall.", cta: { href: "#legacy", label: "Read our story" } },
];
const doughWord = (v: number) => (v < 20 ? "Rested ball" : v < 55 ? "Opening up" : v < 88 ? "Getting thin" : "Ready to fold");

export function HeroExperience() {
  const host = useRef<HTMLDivElement>(null);
  const buttons = useRef<Partial<Record<SpotId, HTMLButtonElement | null>>>({});
  const panel = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const [intro, setIntro] = useState<"play" | "done">("play");
  const [inside, setInside] = useState(false);
  const [spot, setSpot] = useState<SpotId | null>(null);
  const [stretch, setStretch] = useState(12);
  const state = useRef({ intro: "play", inside: false, spot: null as SpotId | null });

  const { stage, status } = useStage<KitchenStage>(host, async (el) => {
    const { KitchenStage } = await import("@/three/kitchen");
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "Georgia, serif";
    await Promise.all([document.fonts.load(`700 40px ${font}`, "MURTABAK"), document.fonts.load(`600 40px ${font}`, "WAN")]).catch(() => {});
    const s = new KitchenStage(el, font);
    s.goTo(state.current.spot ?? (state.current.inside ? "inside" : "street"), true);
    s.lightsOn(state.current.intro === "done");
    s.onProject = (p) => {
      for (const id in p) {
        const b = buttons.current[id as SpotId], v = p[id as SpotId];
        if (!b) continue;
        b.style.transform = `translate(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px)`;
        b.classList.toggle("is-off", !v.on);
      }
    };
    return s;
  }, { enabled: !calm && intro === "done", margin: 300, delay: 1700 });

  const finish = useCallback(() => {
    state.current.intro = "done";
    setIntro("done");
    try { sessionStorage.setItem("mwi-intro", "1"); } catch {}
  }, []);

  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem("mwi-intro"); } catch {}
    const deep = location.hash && location.hash !== "#world";
    const t = setTimeout(finish, seen || calm || deep ? 0 : Math.max(600, 2700 - performance.now()));
    return () => clearTimeout(t);
  }, [calm, finish]);

  // gentle camera sway
  useEffect(() => {
    const el = host.current?.parentElement;
    if (!el) return;
    let down: { x: number; at: number } | null = null, base = 0;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.pointerType === "mouse") stage.current?.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
      else if (down) {
        base = Math.max(-1.4, Math.min(1.4, down.at - ((e.clientX - down.x) / r.width) * 2.4));
        stage.current?.setPointer(base, 0);
      }
    };
    const start = (e: PointerEvent) => { if (e.pointerType !== "mouse") down = { x: e.clientX, at: base }; };
    const end = () => { down = null; };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", start);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
    };
  }, [stage]);

  const go = (id: SpotId | null) => {
    state.current.spot = id;
    setSpot(id);
    stage.current?.goTo(id ?? "inside");
    if (id) requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
  };
  const enter = () => {
    finish();
    state.current.inside = true;
    setInside(true);
    stage.current?.lightsOn(true);
    stage.current?.goTo("inside");
  };
  const leave = () => {
    state.current.inside = false;
    state.current.spot = null;
    setInside(false);
    setSpot(null);
    stage.current?.goTo("street");
  };
  useEffect(() => {
    if (!inside) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && state.current.spot) { state.current.spot = null; setSpot(null); stage.current?.goTo("inside"); } };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [inside, stage]);

  const current = SPOTS.find((s) => s.id === spot);
  const live = status === "ready";
  const hours = shown(site.hours);

  return (
    <section id="world" className={`hero ${intro === "play" ? "is-intro" : "is-lit"} ${inside ? "is-inside" : ""} ${live ? "is-live" : ""}`} aria-label="Murtabak World">
      <div className="hero-stage">
        <picture>
          <source media="(max-aspect-ratio: 9/10)" srcSet={asset("/assets/world/poster-tall.webp")} width={900} height={1948} />
          <img className="poster" src={asset("/assets/world/poster-wide.webp")} alt="A murtabak stall at night: striped awning, glowing signboard, hot griddle and rising steam" width={1600} height={900} fetchPriority="high" />
        </picture>
        <div ref={host} className="canvas-host" />
        <div className="hero-shade" />
      </div>

      <div className="hero-copy" inert={inside}>
        <h1>
          <span className="line"><span>Welcome to</span></span>
          <span className="line"><span>Murtabak</span></span>
          <span className="line"><span>World</span></span>
        </h1>
        <p className="hero-tag">{site.tagline}</p>
        <div className="actions">
          <button className="btn btn-gold" onClick={enter}>Enter the kitchen</button>
          <a className="btn btn-line" href="#menu">Explore the menu</a>
        </div>
      </div>

      {intro === "play" && (
        <>
          <div className="intro" aria-hidden="true">
            <div className="intro-card"><Logo /></div>
          </div>
          <button className="skip-intro" onClick={finish}>Skip intro</button>
        </>
      )}

      <div className="world-ui" inert={!inside}>
        <div className={`hotspots ${spot ? "is-quiet" : ""}`} hidden={!live}>
          {SPOTS.map((s) => (
            <button key={s.id} ref={(el) => { buttons.current[s.id] = el; }} className="hotspot" onClick={() => go(s.id)} aria-label={`Look at ${s.label.toLowerCase()}`}>
              <span className="dot" />
              <span className="tip">{s.label}</span>
            </button>
          ))}
        </div>

        {current && (
          <div className="world-panel" key={current.id} ref={panel} tabIndex={-1} role="group" aria-label={current.label}>
            <h2>{current.title}</h2>
            {current.text && <p>{current.text}</p>}
            {current.id === "dough" && (
              <div className="stretch" style={{ "--v": stretch } as CSSProperties}>
                <label htmlFor="stretch">Stretch it <output>{doughWord(stretch)}</output></label>
                <input id="stretch" type="range" min={0} max={100} value={stretch} onChange={(e) => { const v = +e.target.value; setStretch(v); stage.current?.setStretch(v / 100); }} />
              </div>
            )}
            {current.id === "sign" && (
              <>
                {addressLine && <p>{addressLine}</p>}
                <p>{hours?.length ? hours.map((h) => `${h.days}: ${h.hours}`).join(". ") : "Message us for today's hours."}</p>
                {phone && tel && <p><a className="text-link" href={tel} onClick={() => track("phone", { place: "world" })}>{phone.display}</a></p>}
              </>
            )}
            <div className="actions">
              {current.id === "griddle" && live && <button className="btn btn-line" onClick={() => stage.current?.flip()}>Flip it</button>}
              {current.id === "sign" && (
                <>
                  <WhatsAppCTA place="world" />
                  <a className="btn btn-line" href={site.maps.google} target="_blank" rel="noopener noreferrer" onClick={() => track("google_maps", { place: "world" })}>Get directions</a>
                </>
              )}
              {current.cta && <a className="btn btn-gold" href={current.cta.href}>{current.cta.label}</a>}
            </div>
            <button className="close" onClick={() => go(null)}><span className="sr">Close</span><svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
          </div>
        )}

        <div className="world-dock">
          <button className="dock-exit" onClick={leave}>Step back outside</button>
          <ul>
            {SPOTS.map((s) => (
              <li key={s.id}><button aria-pressed={spot === s.id} onClick={() => go(spot === s.id ? null : s.id)}>{s.label.replace(/^The /, "").replace(/^\w/, (c) => c.toUpperCase())}</button></li>
            ))}
          </ul>
        </div>
      </div>
      <a className="scroll-cue" href="#film" aria-label="Continue to the film"><span /></a>
    </section>
  );
}
