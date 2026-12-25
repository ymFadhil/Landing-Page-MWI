"use client";
import { useState } from "react";
import { address, phone, shown, site } from "@/content/site";
import { asset } from "@/lib/asset";
import { tel } from "@/lib/links";
import { track } from "@/lib/track";
import { Logo } from "./Brand";
import { WhatsAppCTA } from "./WhatsAppCTA";

export function RestaurantLocation() {
  const [map, setMap] = useState(false);
  const hours = shown(site.hours), social = shown(site.social);
  return (
    <section id="visit" className="visit">
      <img className="visit-bg" src={asset("/assets/world/stall-lit.webp")} alt="" width={1600} height={900} loading="lazy" />
      <div className="wrap">
        <h2 className="display" data-reveal="lines">Come hungry. Leave with a memory.</h2>
        <div className="visit-grid">
          <div className="visit-card">
            <h3>{site.name}</h3>
            <dl>
              {address && <div><dt>Find us</dt><dd><address>{address.street}<br />{address.area}<br />{address.postcode} {address.city}, {address.state}</address></dd></div>}
              {phone && tel && <div><dt>Call</dt><dd><a className="text-link" href={tel} onClick={() => track("phone", { place: "visit" })}>{phone.display}</a></dd></div>}
              <div><dt>Hours</dt><dd>{hours?.length ? hours.map((h) => <span key={h.days} className="hours">{h.days}<b>{h.hours}</b></span>) : <>Hours can change. <WhatsAppCTA place="hours" className="text-link" message={site.whatsapp.hours}>Ask if we’re open today</WhatsAppCTA></>}</dd></div>
              {social && social.length > 0 && <div><dt>Follow</dt><dd className="social">{social.map((s) => <a key={s.url} className="text-link" href={s.url} target="_blank" rel="noopener noreferrer" onClick={() => track("social", { label: s.label })}>{s.label}</a>)}</dd></div>}
            </dl>
            <WhatsAppCTA place="visit" />
            <small>{site.whatsapp.note}</small>
          </div>
          <div className="visit-map">
            {map ? (
              <iframe title={`Map to ${site.name}`} src="https://www.google.com/maps?q=Murtabak%20Wan%20Istimewa%20Ipoh&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            ) : (
              <button className="map-open" onClick={() => setMap(true)}>
                <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <g fill="none" stroke="#C28A50" strokeOpacity=".32" strokeWidth="7"><path d="M-10 190C80 170 130 205 220 160S340 70 420 60" /><path d="M120-10c10 70-20 120 5 190s10 60 5 90" /><path d="M270-10c-8 60 20 110-5 170s-10 70 0 110" /></g>
                  <g fill="none" stroke="#C28A50" strokeOpacity=".2" strokeWidth="3"><path d="M-10 70h140M125 100l145-20M20 270l30-90M330-10l10 80M270 200l150 20M60-10l10 80M180 270l10-90" /></g>
                  <path d="M196 92c-20 0-34 15-34 33 0 24 34 55 34 55s34-31 34-55c0-18-14-33-34-33Z" fill="#D5A46C" /><circle cx="196" cy="125" r="12" fill="#21150F" />
                </svg>
                <span>Show the map</span>
              </button>
            )}
            <div className="actions">
              <a className="btn btn-line" href={site.maps.google} target="_blank" rel="noopener noreferrer" onClick={() => track("google_maps", { place: "visit" })}>Google Maps</a>
              <a className="btn btn-line" href={site.maps.waze} target="_blank" rel="noopener noreferrer" onClick={() => track("waze", { place: "visit" })}>Waze</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-logo"><Logo /></div>
        <p className="footer-line">{site.tagline}</p>
        <nav aria-label="Footer">
          <a href="#film">The Craft</a><a href="#challenge">Challenge</a><a href="#menu">Menu</a><a href="#legacy">Our Story</a><a href="#gallery">Gallery</a><a href="#visit">Visit</a>
        </nav>
        <p className="footer-small">{site.name}, {site.city}{phone && <> · {phone.display}</>}</p>
      </div>
    </footer>
  );
}
