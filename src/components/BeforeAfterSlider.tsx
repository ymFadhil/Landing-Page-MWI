"use client";
import { useState, type CSSProperties } from "react";
import { asset } from "@/lib/asset";

type Side = { src: string; alt: string; label: string };
export function BeforeAfterSlider({ before, after, width, height, name, start = 50 }: { before: Side; after: Side; width: number; height: number; name: string; start?: number }) {
  const [v, setV] = useState(start);
  return (
    <div className="ba" style={{ "--v": `${v}%`, aspectRatio: `${width}/${height}` } as CSSProperties}>
      <img src={asset(after.src)} alt={after.alt} width={width} height={height} loading="lazy" draggable={false} />
      <img className="ba-top" src={asset(before.src)} alt={before.alt} width={width} height={height} loading="lazy" draggable={false} />
      <span className="ba-label l" style={{ opacity: v > 14 ? 1 : 0 }}>{before.label}</span>
      <span className="ba-label r" style={{ opacity: v < 86 ? 1 : 0 }}>{after.label}</span>
      <span className="ba-line" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" /></svg></span>
      <input type="range" min={0} max={100} step={0.5} value={v} onChange={(e) => setV(+e.target.value)} aria-label={name} aria-valuetext={`${Math.round(v)}% ${before.label}`} />
    </div>
  );
}
