"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { imagesAreConcept } from "@/content/menu";
import { gallery } from "@/content/story";
import { asset } from "@/lib/asset";
import { Modal } from "./Modal";

function Lightbox({ start, onClose }: { start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const x0 = useRef<number | null>(null);
  const move = useCallback((d: number) => setI((n) => (n + d + gallery.length) % gallery.length), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [move]);
  const g = gallery[i];
  return (
    <Modal label="Gallery" className="lightbox" onClose={onClose}>
      <figure
        onPointerDown={(e) => { x0.current = e.clientX; }}
        onPointerUp={(e) => { const d = x0.current === null ? 0 : e.clientX - x0.current; x0.current = null; if (Math.abs(d) > 45) move(d < 0 ? 1 : -1); }}
      >
        <img key={g.src} src={asset(g.src)} alt={g.alt} width={g.width} height={g.height} draggable={false} />
        <figcaption aria-live="polite">{g.caption}{imagesAreConcept && " (concept artwork)"}<span>{i + 1} of {gallery.length}</span></figcaption>
      </figure>
      <button className="lb-nav prev" onClick={() => move(-1)} aria-label="Previous picture"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <button className="lb-nav next" onClick={() => move(1)} aria-label="Next picture"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
    </Modal>
  );
}

export function FoodGallery() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="gallery" className="gallery">
      <div className="wrap gallery-head">
        <h2 className="display" data-reveal="lines">Look closer</h2>
        {imagesAreConcept && <p className="notice">Concept artwork for now. Photographs from the stall will replace it.</p>}
      </div>
      <ul className="mosaic">
        {gallery.map((g, i) => (
          <li key={g.src} className={`is-${g.shape}`} data-reveal="mask">
            <button onClick={() => setOpen(i)} aria-label={`Open picture: ${g.caption}`}>
              <img src={asset(g.src)} alt={g.alt} width={g.width} height={g.height} loading="lazy" />
              <span>{g.caption}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox start={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
