"use client";
import { shown, site } from "@/content/site";
import { track } from "@/lib/track";

export function CustomerReviews() {
  const { items, url } = site.reviews;
  const rating = shown(site.reviews.rating);
  return (
    <section id="reviews" className="reviews">
      <div className="wrap">
        <h2 className="display" data-reveal="lines">Loved by generations.</h2>
        <div>
          {rating && <p className="rating"><b>{rating.score.toFixed(1)}</b> from {rating.count} Google reviews</p>}
          <p>Read what customers say on Google, in their own words.</p>
          <a className="btn btn-line" href={url} target="_blank" rel="noopener noreferrer" onClick={() => track("reviews")}>Read Google reviews</a>
        </div>
        {items.length > 0 && (
          <ul className="quotes">
            {items.map((r) => <li key={r.url}><blockquote>{r.quote}</blockquote><a href={r.url} target="_blank" rel="noopener noreferrer">{r.author}, {r.source}</a></li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
