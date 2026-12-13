import { ServiceSculpture } from "./ServiceSculpture";
import styles from "./ServiceHero.module.css";

export function ServiceHero({ kicker, title, lead, href, variant = 0 }: {
  kicker: string; title: string; lead: string; href: string; variant?: number;
}) {
  return <header className={styles.hero}>
    <ServiceSculpture variant={variant} />
    <div className={styles.copy}>
      <p className={styles.kicker}><span aria-hidden="true" />{kicker}</p>
      <h1>{title.split("|").map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</h1>
      <p className={styles.lead}>{lead}</p>
      <a className={styles.link} href={href}>Explore the scope <span aria-hidden="true">↓</span></a>
    </div>
    <div className={styles.foot} aria-hidden="true"><span>Mavron Mechanical Group</span><span>Every connection matters.</span></div>
  </header>;
}
