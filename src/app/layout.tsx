import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wght.css";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BrandingTag } from "@/components/BrandingTag";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL, site } from "@/lib/site";
import { graph, localBusinessSchemas, organizationSchema, websiteSchema } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${site.name} — Mechanical Contractor in British Columbia`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: SITE_URL }],
  creator: site.name,
  publisher: site.legalName,
  category: "Construction",
  keywords: [
    "mechanical contractor",
    "HVAC-R contractor",
    "commercial plumbing",
    "British Columbia",
    "Vancouver",
  ],
  formatDetection: { telephone: true, address: true, email: true },
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = {
  themeColor: "#071426",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" data-scroll-behavior="smooth">
      <head>
        <JsonLd
          data={graph(
            organizationSchema(),
            websiteSchema(),
            ...localBusinessSchemas()
          )}
        />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-sm focus:bg-forge-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-steel-100"
        >
          Skip to content
        </a>
        <div className="site-masthead">
          <p className="brand-strip">
            <strong>Mechanical Excellence.</strong>{" "}
            <span>Built to hold.</span>
          </p>
          <Header />
        </div>
        <main id="main">{children}</main>
        <Footer />
        <BrandingTag />
      </body>
    </html>
  );
}
