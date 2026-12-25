"use client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";

/** One place for the page's scroll reveals. Content is fully visible without it. */
export function Motion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const once = (el: Element, start = "top 84%") => ({ trigger: el, start, once: true });
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        const kind = el.dataset.reveal;
        if (kind === "lines") gsap.from(el, { clipPath: "inset(0 0 100% 0)", y: 46, duration: 0.75, ease: "power3.out", clearProps: "clipPath,transform", scrollTrigger: once(el, "top 90%") });
        if (kind === "rise") gsap.from(el, { y: 56, opacity: 0, duration: 0.7, ease: "power3.out", clearProps: "transform,opacity", scrollTrigger: once(el) });
        // opens from the middle, like a folded parcel
        if (kind === "mask") {
          gsap.fromTo(el, { clipPath: "polygon(50% 12%, 88% 50%, 50% 88%, 12% 50%, 50% 12%, 50% 12%, 50% 12%, 50% 12%)" }, { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, 0% 0%, 0% 0%, 0% 0%)", duration: 0.85, ease: "power3.inOut", clearProps: "clipPath", scrollTrigger: once(el) });
        }
      });
      document.querySelectorAll<HTMLElement>("[data-flap]").forEach((el) =>
        gsap.fromTo(el, { scaleY: 1 }, { scaleY: 0.12, ease: "none", scrollTrigger: { trigger: el, start: "top 85%", end: "top 5%", scrub: true } }),
      );
      gsap.fromTo(".visit-bg", { yPercent: -7, scale: 1.12 }, { yPercent: 7, scale: 1.12, ease: "none", scrollTrigger: { trigger: ".visit", start: "top bottom", end: "bottom top", scrub: true } });
    });
    const refresh = () => ScrollTrigger.refresh();
    addEventListener("load", refresh);
    void document.fonts.ready.then(refresh);
    return () => { removeEventListener("load", refresh); mm.revert(); };
  }, []);
  return null;
}
