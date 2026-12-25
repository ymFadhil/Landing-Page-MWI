"use client";
import { useState, type CSSProperties } from "react";
import { anatomy, imageNotice, imagesAreConcept } from "@/content/menu";
import { asset } from "@/lib/asset";
import { BeforeAfterSlider } from "./BeforeAfterSlider";

const points = anatomy.filter((p) => p.confirmed);

export function MurtabakAnatomy() {
  const [on, setOn] = useState<string | null>(null);
  const cur = points.find((p) => p.id === on);
  return (
    <section id="inside" className="anatomy" aria-labelledby="inside-title">
      <div className="wrap anatomy-grid">
        <div className="anatomy-text">
          <h2 id="inside-title" className="display" data-reveal="lines">What’s inside</h2>
          <ul>
            {points.map((p) => (
              <li key={p.id} className={on === p.id ? "is-on" : ""}>
                <button aria-expanded={on === p.id} onClick={() => setOn(on === p.id ? null : p.id)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(p.id)}>{p.title}</button>
                <div className="fold-text"><p>{p.text}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <figure className={`anatomy-pic ${cur ? "is-focus" : ""}`} data-reveal="mask" style={cur ? ({ "--x": `${cur.x}%`, "--y": `${cur.y}%`, "--r": `${cur.r}%` } as CSSProperties) : undefined}>
          <img src={asset("/assets/food/concept-hero-1672.webp")} srcSet={`${asset("/assets/food/concept-hero-640.avif")} 640w, ${asset("/assets/food/concept-hero-1100.avif")} 1100w, ${asset("/assets/food/concept-hero-1672.avif")} 1672w`} sizes="(max-width: 900px) 100vw, 60vw" alt="Murtabak cut open, showing the crisp outside and the filling" width={1672} height={941} loading="lazy" />
          <div className="lift" aria-hidden="true"><img src={asset("/assets/food/concept-hero-1672.webp")} alt="" width={1672} height={941} loading="lazy" /></div>
          {points.map((p) => (
            <button key={p.id} className={`pin ${on === p.id ? "is-on" : ""}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-label={p.title} aria-pressed={on === p.id} onClick={() => setOn(on === p.id ? null : p.id)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(p.id)}><span /></button>
          ))}
        </figure>
      </div>
      <div className="wrap cut-row">
        <div>
          <h3>Now cut it</h3>
          <p>Drag the handle across to open it up.</p>
          {imagesAreConcept && <p className="notice">{imageNotice}</p>}
        </div>
        <BeforeAfterSlider name="Compare the whole murtabak with the cut one" width={1600} height={900} start={62}
          before={{ src: "/assets/food/whole.webp", alt: "A whole murtabak on a board", label: "Whole" }}
          after={{ src: "/assets/food/cut-open.webp", alt: "The same murtabak cut open to show its filling", label: "Cut open" }} />
      </div>
    </section>
  );
}
