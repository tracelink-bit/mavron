import Image from "next/image";
import styles from "./BrandingTag.module.css";

export function BrandingTag() {
  return (
    <div className={styles.tag} aria-hidden="true">
      <Image
        src="/images/mavron-edge-tag.png"
        alt=""
        width={430}
        height={1889}
        unoptimized
      />
    </div>
  );
}
