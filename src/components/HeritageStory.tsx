"use client";
import { useState } from "react";
import { chapters, thenNow } from "@/content/story";
import { asset } from "@/lib/asset";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { FoldMark, Logo } from "./Brand";

function HeritageTimeline() {
  const [at, setAt] = useState(0);
  const c = chapters[at];
  return (
    <div className="album">
      <div className="mount" key={c.id}>
        {c.photo ? (
          <img src={asset(c.photo.src)} alt={c.photo.alt} width={c.photo.width} height={c.photo.height} loading="lazy" />
        ) : (
          <div className="mount-empty"><FoldMark /><p>{c.slot}</p><small>Kept for a photograph from the family album</small></div>
        )}
        <i /><i /><i /><i />
      </div>
      <ol className="chapters">
        {chapters.map((ch, i) => (
          <li key={ch.id} className={i === at ? "is-on" : ""}>
            <button aria-expanded={i === at} onClick={() => setAt(i)}>{ch.year && <span>{ch.year}</span>}{ch.title}</button>
            <div className="fold-text"><p>{ch.text}</p></div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function HeritageStory() {
  return (
    <section id="legacy" className="legacy">
      <div className="flap" data-flap aria-hidden="true" />
      <div className="wrap">
        <div className="legacy-head">
          <Logo className="legacy-logo" />
          <h2 className="display" data-reveal="lines">More than food. A legacy.</h2>
          <p className="accent">A journey of tradition, passion and family.</p>
        </div>
        <HeritageTimeline />
        <figure className="then-now" data-reveal="mask">
          <BeforeAfterSlider name={thenNow.isIllustration ? "Compare the drawing with the lit stall" : "Compare then and now"} before={thenNow.before} after={thenNow.after} width={thenNow.width} height={thenNow.height} />
          <figcaption>{thenNow.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
