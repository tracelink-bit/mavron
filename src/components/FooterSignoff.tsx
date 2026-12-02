import Image from "next/image";

export function FooterSignoff({ home = false }: { home?: boolean }) {
  return (
    <div className={`footer-giant-signoff${home ? " footer-giant-signoff--home" : ""}`} aria-label="Mavron Mechanical Group">
      <div className="footer-giant-top"><span>Mechanical excellence, built to last.</span><span>British Columbia · Canada</span></div>
      <div className="footer-giant-wordmark" data-reveal><Image src="/brand/mavron-wordmark-black.svg" alt="Mavron" width={665} height={160} sizes="100vw" /></div>
      <div className="footer-giant-bottom"><span>Mavron Mechanical Group</span><a href={home ? "#top" : "#main"}>Back to top ↑</a></div>
    </div>
  );
}
