"use client";
import { useState } from "react";
import { imageNotice, imagesAreConcept, products, type Product } from "@/content/menu";
import { site } from "@/content/site";
import { asset } from "@/lib/asset";
import { priceList } from "./price";
import { ProductDetail } from "./ProductDetail";
import { WhatsAppCTA } from "./WhatsAppCTA";

function ProductCard({ product, lead, onOpen }: { product: Product; lead: boolean; onOpen: () => void }) {
  const img = product.images[0], prices = priceList(product);
  return (
    <article className={`product ${lead ? "is-lead" : ""}`} data-reveal="rise">
      <button className="product-pic" onClick={onOpen} aria-label={`View details for ${product.name}`}>
        <img src={asset(img.src)} alt={img.alt} width={img.width} height={img.height} loading="lazy" />
      </button>
      <div className="product-text">
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <dl>
          {product.options.map((o) => (
            <div key={o.id}><dt>{o.label}</dt><dd>{o.choices.join(", ")}</dd></div>
          ))}
          {prices?.map((p) => <div key={p.label}><dt>{p.label}</dt><dd>{p.price}</dd></div>)}
        </dl>
        <div className="actions">
          <button className="btn btn-line" onClick={onOpen}>View details</button>
          <WhatsAppCTA place="menu" item={product.name} className="btn btn-text">Order</WhatsAppCTA>
        </div>
      </div>
    </article>
  );
}

export function InteractiveFoodMenu() {
  const [open, setOpen] = useState<Product | null>(null);
  const unpriced = products.some((p) => !p.prices);
  return (
    <section id="menu" className="menu">
      <div className="wrap">
        <div className="menu-head">
          <h2 className="display" data-reveal="lines">Discover our signature food</h2>
          <p>{unpriced ? "Prices and availability can change from day to day. Message us and we'll tell you what's on the griddle." : site.whatsapp.note}</p>
        </div>
        <div className="products">
          {products.map((p, i) => <ProductCard key={p.id} product={p} lead={i === 0} onOpen={() => setOpen(p)} />)}
        </div>
        {imagesAreConcept && <p className="notice">Menu pictures: {imageNotice.charAt(0).toLowerCase() + imageNotice.slice(1)}</p>}
      </div>
      {open && <ProductDetail product={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
