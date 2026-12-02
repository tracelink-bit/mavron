"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const portraits = [
  { slug: "hvac-r", title: "HVAC-R", line: "Performance in every space.", image: "/images/people/hvac-r-portrait.webp", video: "/videos/people/hvac-r.mp4", alt: "Illustrative portrait of an HVAC-R worker beside rooftop equipment" },
  { slug: "plumbing", title: "Plumbing", line: "Built at every connection.", image: "/images/people/plumbing-portrait.webp", video: "/videos/people/plumbing.mp4", alt: "Illustrative portrait of a plumbing professional in front of mechanical pipework" },
  { slug: "warranty-aftercare", title: "Warranty & Aftercare", line: "Care that carries on.", image: "/images/people/aftercare-portrait.webp", video: "/videos/people/aftercare.mp4", alt: "Illustrative portrait of an aftercare professional in a mechanical service area" },
  { slug: "trade-partners", title: "Trade Partners", line: "Every trade working together.", image: "/images/people/trade-partners.webp", video: "/videos/people/trade-partners.mp4", alt: "Illustrative portrait of a construction coordination lead on site" },
] as const;

const loopStart = portraits.length;
const loopCards = [...portraits, ...portraits, ...portraits];

export function PeopleCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<number>(loopStart);
  const [layout, setLayout] = useState({ stride: 0, cardWidth: 0, viewportWidth: 0, paddingLeft: 0 });
  const [animate, setAnimate] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    const first = track?.querySelector<HTMLElement>(".portrait-card");
    const viewport = track?.parentElement;
    if (!track || !first || !viewport) return;
    const measure = () => setLayout({
      stride: first.offsetWidth + parseFloat(getComputedStyle(track).gap || "0"),
      cardWidth: first.offsetWidth,
      viewportWidth: viewport.clientWidth,
      paddingLeft: parseFloat(getComputedStyle(track).paddingLeft || "0"),
    });
    const observer = new ResizeObserver(measure);
    observer.observe(first);
    observer.observe(viewport);
    measure();
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const home = track?.closest(".mav-home");
    if (!track || !home) return;
    const videos = Array.from(track.querySelectorAll("video"));
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const visible = new Set<HTMLVideoElement>();
    const sync = () => {
      const shouldPlay = !document.hidden && !media.matches && !home.classList.contains("motion-paused");
      videos.forEach((video) => {
        if (shouldPlay && visible.has(video)) void video.play().catch(() => {});
        else video.pause();
      });
    };
    const viewportObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) visible.add(video);
        else visible.delete(video);
      });
      sync();
    }, { rootMargin: "300px 0px", threshold: 0.01 });
    videos.forEach((video) => viewportObserver.observe(video));
    const observer = new MutationObserver(sync);
    observer.observe(home, { attributes: true, attributeFilter: ["class"] });
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer.disconnect();
      viewportObserver.disconnect();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      videos.forEach((video) => video.pause());
    };
  }, []);

  useEffect(() => {
    if (focusPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector(".mav-home.motion-paused")) return;
      setIndex((current) => current + 1);
    }, 7600);
    return () => window.clearInterval(timer);
  }, [focusPaused, reducedMotion]);

  const goTo = (next: number) => {
    setAnimate(true);
    setIndex(loopStart + next);
  };

  const goNext = () => {
    setAnimate(true);
    setIndex((current) => reducedMotion && current === loopStart + portraits.length - 1 ? loopStart : Math.min(current + 1, loopStart + portraits.length));
  };

  const goPrevious = () => {
    setAnimate(true);
    setIndex((current) => reducedMotion && current === loopStart ? loopStart + portraits.length - 1 : Math.max(current - 1, loopStart - 1));
  };

  const onSlideEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
    if (index !== loopStart - 1 && index !== loopStart + portraits.length) return;
    setAnimate(false);
    setIndex(index === loopStart - 1 ? loopStart + portraits.length - 1 : loopStart);
    requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
  };

  return (
    <section className="people-carousel" aria-label="Mavron service portraits" aria-roledescription="carousel" onFocus={() => setFocusPaused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusPaused(false); }}>
      <div className="people-carousel-heading home-pad">
        <div>
          <span className="people-carousel-kicker" data-reveal>THE CRAFT BEHIND THE WORK</span>
          <h2 data-reveal>People make<br />the difference.</h2>
        </div>
        <div className="people-carousel-intro" data-reveal>
          <p>Four connected disciplines. The knowledge and care to make every system work.</p>
          <div className="people-carousel-arrows">
            <button type="button" onClick={goPrevious} aria-label="Previous portrait">←</button>
            <button type="button" onClick={goNext} aria-label="Next portrait">→</button>
          </div>
        </div>
      </div>

      <div className="people-carousel-viewport">
        <div ref={trackRef} className={`people-carousel-track ${animate && !reducedMotion ? "is-animated" : ""}`} style={{ transform: `translate3d(${layout.viewportWidth / 2 - layout.cardWidth / 2 - layout.paddingLeft - index * layout.stride}px, 0, 0)`, visibility: layout.stride ? "visible" : "hidden" }} onTransitionEnd={onSlideEnd} aria-live="off">
          {loopCards.map((portrait, position) => {
            const duplicate = position < loopStart || position >= loopStart + portraits.length;
            const active = position === index;
            const content = <>
              <Image src={portrait.image} alt={duplicate ? "" : portrait.alt} fill sizes="(max-width: 767px) 78vw, (max-width: 1100px) 35vw, 27vw" />
              <video className="portrait-card-video" muted loop playsInline preload="none" poster={portrait.image} aria-hidden="true" onLoadedData={(event) => event.currentTarget.classList.add("is-ready")}>
                <source src={portrait.video} type="video/mp4" />
              </video>
              <span className="portrait-card-shade" aria-hidden="true" />
              <span className="portrait-card-copy"><span className="portrait-card-number">0{position % portraits.length + 1} / {String(portraits.length).padStart(2, "0")}</span><strong>{portrait.title}</strong><span>{portrait.line}</span></span>
            </>;
            return duplicate ? <div key={`copy-${position}-${portrait.slug}`} className={`portrait-card ${active ? "is-active" : ""}`} aria-hidden="true">{content}</div> : <Link key={portrait.slug} href={`/services/${portrait.slug}`} className={`portrait-card ${active ? "is-active" : ""}`} aria-label={`Explore ${portrait.title} services`}>{content}</Link>;
          })}
        </div>
      </div>

      <div className="people-carousel-bottom home-pad">
        <div className="people-carousel-progress" aria-label="Choose a portrait">
          {portraits.map((portrait, position) => <button key={portrait.slug} type="button" onClick={() => goTo(position)} aria-label={`Show ${portrait.title} portrait`} aria-current={index % portraits.length === position ? "true" : undefined} className={index % portraits.length === position ? "is-active" : ""} />)}
        </div>
        <p>Illustrative portraits · Explore our <Link href="/services">capabilities ↗</Link></p>
      </div>
    </section>
  );
}
