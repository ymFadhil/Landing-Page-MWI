"use client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { imageNotice, imagesAreConcept } from "@/content/menu";
import { film, type FilmScene } from "@/content/story";
import { asset } from "@/lib/asset";
import { useReducedMotion, useStage } from "@/lib/hooks";
import type { FilmStage } from "@/three/film";

const LAST = film.length - 1;

/** Plain, stacked version: reduced motion, and what search engines and screen readers rely on. */
function FilmStills() {
  return (
    <ol className="film-stills wrap">
      {film.map((s) => (
        <li key={s.id}>
          <img src={asset(s.still)} alt={s.alt} width={1600} height={900} loading="lazy" />
          <h3>{s.line}</h3>
        </li>
      ))}
    </ol>
  );
}

function FoodScene({ scene, index, active }: { scene: FilmScene; index: number; active: boolean }) {
  return (
    <div className={`scene ${active ? "is-active" : ""} ${index === LAST ? "is-last" : ""}`} inert={!active}>
      <h3>{scene.line.split(" ").map((w, i) => <span key={i} className="word"><span style={{ transitionDelay: active ? `${i * 45}ms` : "0ms" }}>{w}</span> </span>)}</h3>
      {index === LAST && (
        <div className="actions">
          <a className="btn btn-gold" href="#menu">Explore our menu</a>
          <a className="btn btn-line" href="#challenge">Try making one</a>
        </div>
      )}
    </div>
  );
}

export function CinematicFoodStory() {
  const calm = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const reveal = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const progress = useRef(0);
  const [active, setActive] = useState(0);

  const { stage, status } = useStage<FilmStage>(host, async (el) => {
    const { FilmStage } = await import("@/three/film");
    const s = new FilmStage(el);
    s.progress = progress.current;
    return s;
  }, { enabled: !calm, margin: 900, patient: true });

  useEffect(() => {
    if (calm || !track.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const pos = { p: 0 };
    const apply = () => {
      progress.current = pos.p;
      if (stage.current) stage.current.progress = pos.p;
      const i = Math.min(LAST, Math.floor(pos.p + 0.04));
      setActive(i);
      // real footage, when supplied, is scrubbed by the same scroll position
      videos.current.forEach((v, k) => {
        if (!v) return;
        v.style.opacity = k === i ? "1" : "0";
        if (k === i && v.readyState >= 1 && v.duration) v.currentTime = Math.min(v.duration - 0.05, (pos.p - k) * v.duration);
      });
      // the last shot opens like a folded parcel
      const t = gsap.utils.clamp(0, 1, (pos.p - LAST - 0.02) / 0.42);
      const r = t * 105;
      if (reveal.current) {
        reveal.current.style.clipPath = `polygon(50% ${50 - r}%, ${50 + r}% 50%, 50% ${50 + r}%, ${50 - r}% 50%)`;
        reveal.current.style.visibility = t > 0 ? "visible" : "hidden";
        (reveal.current.firstElementChild as HTMLElement).style.transform = `scale(${1.16 - t * 0.12})`;
      }
    };
    const tween = gsap.to(pos, {
      p: film.length, ease: "none", onUpdate: apply,
      scrollTrigger: { trigger: track.current, start: "top top", end: "bottom bottom", scrub: 0.55 },
    });
    return () => { tween.scrollTrigger?.kill(); tween.kill(); };
  }, [calm, stage]);

  const toScene = (i: number) => {
    const t = track.current!;
    const top = t.getBoundingClientRect().top + scrollY;
    const at = i === LAST ? 0.96 : (i + 0.5) / film.length;
    scrollTo({ top: top + (t.offsetHeight - innerHeight) * at, behavior: "smooth" });
  };

  if (calm)
    return (
      <section id="film" className="film-calm">
        <div className="wrap"><h2 className="display">The art of making murtabak</h2></div>
        <FilmStills />
        <div className="wrap actions"><a className="btn btn-gold" href="#menu">Explore our menu</a></div>
      </section>
    );

  return (
    <section id="film" className="film" aria-label="The art of making murtabak">
      <div ref={track} className="film-track">
        <div className="film-view">
          {status !== "ready" && <img className="film-still" src={asset(film[active].still)} alt="" width={1600} height={900} loading="lazy" />}
          <div ref={host} className={`canvas-host ${status === "ready" ? "is-on" : ""}`} />
          {film.map((s, i) => s.video && (
            <video key={s.id} ref={(el) => { videos.current[i] = el; }} className="film-video" src={asset(s.video)} poster={asset(s.still)} muted playsInline preload="metadata" aria-label={s.alt} />
          ))}
          <div ref={reveal} className="film-reveal" style={{ visibility: "hidden" }}>
            <img src={asset("/assets/food/concept-hero-1672.webp")} srcSet={`${asset("/assets/food/concept-hero-640.avif")} 640w, ${asset("/assets/food/concept-hero-1100.avif")} 1100w, ${asset("/assets/food/concept-hero-1672.avif")} 1672w`} sizes="(max-aspect-ratio: 1/1) 180vh, 100vw" alt={film[LAST].alt} width={1672} height={941} loading="lazy" />
            {imagesAreConcept && <small className="notice">{imageNotice}</small>}
          </div>
          <div className="film-shade" />
          <div className="film-title">
            <h2>The art of making murtabak</h2>
            <a href="#challenge">Skip the film</a>
          </div>
          <div className="scenes">
            {film.map((s, i) => <FoodScene key={s.id} scene={s} index={i} active={i === active} />)}
          </div>
          <ol className="film-rail" aria-label="Scenes">
            {film.map((s, i) => (
              <li key={s.id}>
                <button onClick={() => toScene(i)} aria-current={i === active ? "step" : undefined}><span>{s.name}</span></button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
