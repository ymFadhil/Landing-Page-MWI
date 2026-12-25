# Murtabak Wan Istimewa

Landing page: a 3D night stall, a scroll film, a playable murtabak game, menu, story and visit details.
Next.js (static export), Three.js and GSAP. The finished site is plain files in `out/`, so any host works.

## Change content

| What | Where |
|---|---|
| Name, phone, address, hours, WhatsApp messages, links | `src/content/site.ts` |
| Menu, options, prices, picture labels | `src/content/menu.ts` |
| Film scenes, story chapters, gallery | `src/content/story.ts` |
| Pictures and logo | `public/assets/` |

Facts still to confirm are in `docs/OWNER-CHECKLIST.md`. That file has unapproved prices and names, so it stays on the shop's computer and is not in this repository.

## Run

```
npm install
npm run dev        # http://localhost:3210
npm run lint
npm run typecheck
npm run build      # writes out/
npm run preview    # serves out/ on http://localhost:3211
```

## Build for WAMP (http://localhost/mwi/out/)

```powershell
$env:NEXT_PUBLIC_BASE_PATH = "/mwi/out"; npm run build; Remove-Item Env:NEXT_PUBLIC_BASE_PATH
```

## GitHub Pages (test address)

https://ymfadhil.github.io/Landing-Page-MWI/

```
npm run deploy
```

This builds the site on your computer and pushes the finished files to the `main` branch, which GitHub Pages serves.
The code lives on the `source` branch, so commit and push your edits there as well.
Search engines are kept away until `NEXT_PUBLIC_NOINDEX` is removed from `scripts/deploy.mjs`.

## Build for the real domain

```powershell
$env:NEXT_PUBLIC_SITE_URL = "https://your-domain.example"; npm run build; Remove-Item Env:NEXT_PUBLIC_SITE_URL
```

Upload the contents of `out/`. Setting the address turns on search indexing, the sitemap and correct share links.

## Fallbacks

- Reduced motion: the film becomes a set of stills and the stall stays a picture.
- No WebGL or data saver on: pictures replace every 3D scene, and everything else still works.
