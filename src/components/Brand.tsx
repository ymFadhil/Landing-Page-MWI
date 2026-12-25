import { site } from "@/content/site";
import { asset } from "@/lib/asset";

/** The fold: a decorative square of dough with four sides folded in. Used for empty photo mounts. */
export function FoldMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M4 4h40L24 24z" fill="#D5A46C" />
      <path d="M44 4v40L24 24z" fill="#C28A50" />
      <path d="M44 44H4l20-20z" fill="#E9D8BD" />
      <path d="M4 44V4l20 20z" fill="#A9713B" />
    </svg>
  );
}

/** The shop's logo as supplied. Needs a light background. */
export function Logo({ className }: { className?: string }) {
  return <img className={className} src={asset("/assets/brand/logo.webp")} alt={`${site.name}, since ${site.since}. Logo with a drawn portrait of a man in a cap and apron`} width={697} height={372} />;
}

/** Same logo for dark backgrounds: portrait on an ivory tile, lettering reversed out in ivory. */
export function LogoOnDark() {
  return (
    <span className="wordmark" aria-hidden="true">
      <span className="face"><img src={asset("/assets/brand/icon-180.png")} alt="" width={180} height={180} /></span>
      <img className="lettering" src={asset("/assets/brand/wordmark-light.webp")} alt="" width={406} height={148} />
    </span>
  );
}
