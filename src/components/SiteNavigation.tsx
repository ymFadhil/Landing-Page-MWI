"use client";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { jumpTo } from "@/lib/jump";
import { track } from "@/lib/track";
import { LogoOnDark } from "./Brand";
import { WhatsAppCTA } from "./WhatsAppCTA";

export const sections = [
  { id: "film", label: "The Craft" },
  { id: "challenge", label: "Challenge" },
  { id: "menu", label: "Menu" },
  { id: "legacy", label: "Our Story" },
  { id: "gallery", label: "Gallery" },
  { id: "visit", label: "Visit" },
];

export function SiteNavigation() {
  const [active, setActive] = useState("world");
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ["world", ...sections.map((s) => s.id), "reviews"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    // every in-page link on the site goes through jumpTo
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = a.hash.slice(1);
      if (!document.getElementById(id)) return;
      e.preventDefault();
      setOpen(false);
      if (id === "menu") track("menu_cta");
      jumpTo(id);
    };
    document.addEventListener("click", onClick);
    return () => {
      removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <a className="skip-link" href="#menu">Skip to the menu</a>
      <header className={`nav ${solid || open ? "is-solid" : ""}`}>
        <a href="#world" className="nav-brand" aria-label={`${site.name}, back to top`}><LogoOnDark /></a>
        <nav className="nav-links" aria-label="Main">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined}>{s.label}</a>
          ))}
        </nav>
        <WhatsAppCTA place="nav" className="btn btn-gold btn-small nav-order">Order now</WhatsAppCTA>
        <button ref={toggle} className="nav-toggle" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>
          <span className="sr">{open ? "Close navigation" : "Open navigation"}</span>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            {open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 7.500h18M3 16.500h18" />}
          </svg>
        </button>
      </header>
      <div id="mobile-nav" className={`mobile-nav ${open ? "is-open" : ""}`} inert={!open}>
        <nav aria-label="Mobile">
          {sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.label}</a>)}
        </nav>
        <WhatsAppCTA place="mobile-nav" />
      </div>
      <nav className="mobile-bar" aria-label="Quick actions">
        <a href="#menu">Menu</a>
        <WhatsAppCTA place="mobile-bar" className="bar-order">Order now</WhatsAppCTA>
        <a href={site.maps.google} target="_blank" rel="noopener noreferrer" onClick={() => track("google_maps", { place: "mobile-bar" })}>Directions</a>
      </nav>
    </>
  );
}
