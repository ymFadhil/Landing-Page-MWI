"use client";
/** In-page navigation. Short trips scroll; long ones cut behind a folding curtain, so nobody
 *  has to fast-forward through the whole film to reach the menu. */
export function jumpTo(id: string, focus = true) {
  const target = document.getElementById(id);
  if (!target) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const top = () => (id === "world" ? 0 : target.getBoundingClientRect().top + scrollY);
  const far = Math.abs(target.getBoundingClientRect().top) > innerHeight * 2.2;
  const land = () => {
    history.replaceState(null, "", `#${id}`);
    if (!focus) return;
    const h = target.querySelector<HTMLElement>("h1, h2") ?? target;
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  };
  if (calm || !far) {
    scrollTo({ top: top(), behavior: calm ? "instant" : "smooth" });
    return land();
  }
  const c = document.getElementById("curtain");
  c?.classList.add("is-shut");
  setTimeout(() => {
    scrollTo({ top: top(), behavior: "instant" });
    // sections above may settle their height as they load
    requestAnimationFrame(() => scrollTo({ top: top(), behavior: "instant" }));
    land();
    setTimeout(() => c?.classList.remove("is-shut"), 130);
  }, c ? 340 : 0);
}
