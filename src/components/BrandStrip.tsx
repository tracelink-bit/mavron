"use client";

import { useState } from "react";

const slogans = [
  "Complex projects. Intelligent solutions.",
  "Beyond engineering. Beyond expectations.",
  "Redefining mechanical excellence.",
];

export function BrandStrip() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="brand-strip">
      <div className="brand-strip-window">
        {/* Four groups fill even a wide screen. The fifth replaces the first as it exits. */}
        <div className="brand-strip-track" style={{ animationPlayState: paused ? "paused" : undefined }}>
          {Array.from({ length: 5 }, (_, index) => (
            <p key={index} aria-hidden={index > 0}>
              {slogans.map((slogan) => <span key={slogan}>{slogan}</span>)}
            </p>
          ))}
        </div>
      </div>
      <button
        type="button"
        aria-label={paused ? "Resume scrolling slogans" : "Pause scrolling slogans"}
        onClick={() => setPaused(!paused)}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
          <path d={paused ? "M2 1L11 6L2 11Z" : "M2 1h3v10H2zM7 1h3v10H7z"} />
        </svg>
      </button>
    </div>
  );
}
