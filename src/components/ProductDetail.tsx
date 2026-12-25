"use client";
import { useRef, useState, type MouseEvent } from "react";
import { site } from "@/content/site";
import { imageNotice, imagesAreConcept, type Product } from "@/content/menu";
import { asset } from "@/lib/asset";
import { useStage } from "@/lib/hooks";
import type { ProductStage } from "@/three/product";
import { Modal } from "./Modal";
import { priceFor } from "./price";
import { WhatsAppCTA } from "./WhatsAppCTA";

function Turntable({ kind }: { kind: NonNullable<Product["model"]> }) {
  const host = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [cut, setCut] = useState(false);
  const { stage, status } = useStage<ProductStage>(host, async (el) => {
    const { ProductStage } = await import("@/three/product");
    return new ProductStage(el, kind);
  }, { margin: 0 });
  const z = (d: number) => { const n = Math.min(2.1, Math.max(0.9, zoom + d)); setZoom(n); stage.current?.setZoom(n); };
  if (status === "off") return <p className="turn-off">3D view is not available in this browser. The pictures below still are.</p>;
  return (
    <>
      <div
        ref={host} className={`canvas-host turntable ${status === "ready" ? "is-on" : ""}`} tabIndex={0} role="application"
        aria-label="Rotatable model. Use the arrow keys to turn it, plus and minus to zoom."
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = { x: e.clientX, y: e.clientY }; stage.current?.hold(true); }}
        onPointerMove={(e) => { if (!last.current) return; stage.current?.drag(e.clientX - last.current.x, e.clientY - last.current.y); last.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={() => { last.current = null; }}
        onPointerCancel={() => { last.current = null; }}
        onKeyDown={(e) => {
          const k: Record<string, [number, number]> = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, -18], ArrowDown: [0, 18] };
          if (k[e.key]) { e.preventDefault(); stage.current?.hold(true); stage.current?.drag(...k[e.key]); }
          if (e.key === "+" || e.key === "=") z(0.25);
          if (e.key === "-") z(-0.25);
        }}
      />
      <div className="turn-tools">
        {kind === "murtabak" && <button aria-pressed={cut} onClick={() => { setCut(!cut); stage.current?.setOpen(cut ? 0 : 1); }}>{cut ? "Close it" : "Cut it open"}</button>}
        <button onClick={() => z(-0.3)} aria-label="Zoom out">−</button>
        <button onClick={() => z(0.3)} aria-label="Zoom in">+</button>
      </div>
    </>
  );
}

export function ProductDetail({ product, onClose }: { product: Product; onClose: () => void }) {
  const [view, setView] = useState<number | "3d">(0);
  const [zoomed, setZoomed] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries(product.options.filter((o) => !o.optional).map((o) => [o.id, o.choices[0]])),
  );
  const chosen = product.options.filter((o) => picked[o.id]).map((o) => ({ label: o.label, value: picked[o.id] }));
  const price = priceFor(product, picked);
  const img = view === "3d" ? null : product.images[view];
  const zoom = (e: MouseEvent<HTMLButtonElement>) => {
    if (zoomed) return setZoomed(null);
    const r = e.currentTarget.getBoundingClientRect();
    // keyboard activation has no pointer position, so zoom to the middle
    setZoomed(e.detail === 0 ? "50% 50%" : `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <Modal label={product.name} className="detail" onClose={onClose}>
      <div className="detail-media">
        <div className="detail-view">
          {img ? (
            <button className={`zoomer ${zoomed ? "is-zoomed" : ""}`} onClick={zoom} aria-label={zoomed ? "Zoom out" : "Zoom in on the picture"}>
              <img key={img.src} src={asset(img.src)} alt={img.alt} width={img.width} height={img.height} style={{ transformOrigin: zoomed ?? "50% 50%" }} />
            </button>
          ) : <Turntable kind={product.model!} />}
        </div>
        <div className="thumbs">
          {product.images.map((im, i) => (
            <button key={im.src} aria-pressed={view === i} onClick={() => { setView(i); setZoomed(null); }}><img src={asset(im.src)} alt={im.alt} width={im.width} height={im.height} /></button>
          ))}
          {product.model && <button className="thumb-3d" aria-pressed={view === "3d"} onClick={() => setView("3d")}>Turn it in 3D</button>}
        </div>
        {imagesAreConcept && <small className="notice">{imageNotice}</small>}
      </div>
      <div className="detail-info">
        <h2>{product.name}</h2>
        <p>{product.description}</p>
        {product.options.map((o) => (
          <fieldset key={o.id}>
            <legend>{o.label}{o.optional && <em> (optional)</em>}</legend>
            {(o.optional ? ["None", ...o.choices] : o.choices).map((c) => {
              const on = c === "None" ? !picked[o.id] : picked[o.id] === c;
              return (
                <label key={c} className={on ? "is-on" : ""}>
                  <input type="radio" name={`${product.id}-${o.id}`} checked={on} onChange={() => setPicked((p) => { const n = { ...p }; if (c === "None") delete n[o.id]; else n[o.id] = c; return n; })} />
                  {c}
                </label>
              );
            })}
          </fieldset>
        ))}
        <p className="price">{price ?? "Ask us for today's price"}</p>
        <WhatsAppCTA place="detail" item={product.name} options={chosen}>Order {product.name} on WhatsApp</WhatsAppCTA>
        <small>{site.whatsapp.note}</small>
      </div>
    </Modal>
  );
}
