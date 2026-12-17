"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

type Portrait = {
  title: string;
  slogan: string;
  line: string;
  image: string;
  video?: string;
  alt: string;
  href: string;
};

const portraits: Portrait[] = [
  {
    title: "Project Planning",
    slogan: "Good work starts on paper.",
    line: "We map out pipe and duct routes before the first crew arrives.",
    image: "/images/people/project-planning.webp",
    alt: "Illustrative portrait of a project planner beside mechanical drawings",
    href: "/process",
  },
  {
    title: "HVAC-R",
    slogan: "Comfort you can feel. Precision you can trust.",
    line: "Heating, cooling and refrigeration built around the people who use them.",
    image: "/images/people/hvac-r-portrait.webp",
    video: "/videos/people/hvac-r.mp4",
    alt: "Illustrative portrait of an HVAC-R worker beside rooftop equipment",
    href: "/services/hvac-r",
  },
  {
    title: "Trade Partners",
    slogan: "Different trades. One shared standard.",
    line: "Coordinated crews, clear communication and a shared commitment to the work.",
    image: "/images/people/trade-partners.webp",
    video: "/videos/people/trade-partners.mp4",
    alt: "Illustrative portrait of a construction coordination lead on site",
    href: "/services/trade-partners",
  },
  {
    title: "Commissioning",
    slogan: "Ready means tested.",
    line: "We check airflow, temperatures and controls before handover.",
    image: "/images/people/commissioning.webp",
    alt: "Illustrative portrait of a commissioning technician in a mechanical plant room",
    href: "/services/hvac-r",
  },
  {
    title: "Warranty & Aftercare",
    slogan: "Handover is a milestone. Our care goes on.",
    line: "Practical support and responsive service to keep your building working.",
    image: "/images/people/aftercare-portrait.webp",
    video: "/videos/people/aftercare.mp4",
    alt: "Illustrative portrait of an aftercare professional in a mechanical service area",
    href: "/services/warranty-aftercare",
  },
  {
    title: "Plumbing",
    slogan: "Every connection counts. Every detail matters.",
    line: "Water, gas and drainage systems planned carefully and installed with care.",
    image: "/images/people/plumbing-portrait.webp",
    video: "/videos/people/plumbing.mp4",
    alt: "Illustrative portrait of a plumbing professional in front of mechanical pipework",
    href: "/services/plumbing",
  },
];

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
          <p>From the first drawing to the final test, meet the people behind each system.</p>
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
              {portrait.video && (
                <video className="portrait-card-video" muted loop playsInline preload="none" poster={portrait.image} aria-hidden="true" onLoadedData={(event) => event.currentTarget.classList.add("is-ready")}>
                  <source src={portrait.video} type="video/mp4" />
                </video>
              )}
              <span className="portrait-card-shade" aria-hidden="true" />
              <span className="portrait-card-copy"><span className="portrait-card-service">{portrait.title}</span><strong>{portrait.slogan}</strong><span>{portrait.line}</span></span>
            </>;
            return (
              <Link
                key={position}
                href={portrait.href}
                className={`portrait-card ${active ? "is-active" : ""}`}
                aria-label={`Explore ${portrait.title}`}
                aria-hidden={duplicate || undefined}
                tabIndex={duplicate ? -1 : undefined}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="people-carousel-bottom home-pad">
        <div className="people-carousel-progress" aria-label="Choose a portrait">
          {portraits.map((portrait, position) => <button key={portrait.title} type="button" onClick={() => goTo(position)} aria-label={`Show ${portrait.title} portrait`} aria-current={index % portraits.length === position ? "true" : undefined} className={index % portraits.length === position ? "is-active" : ""} />)}
        </div>
        <p>Illustrative portraits · Explore our <Link href="/services">capabilities ↗</Link></p>
      </div>
    </section>
  );
}
