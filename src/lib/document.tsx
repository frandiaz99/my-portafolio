import type { Metadata } from "next";
import { Overpass } from "next/font/google";
import { content, type Lang } from "./content";
import "@/app/globals.css";

const sans = Overpass({ subsets: ["latin"], variable: "--sans" });

const SITE = "https://frandiaz99.github.io/my-portafolio";

export function metadataFor(lang: Lang): Metadata {
  const { title, description } = content[lang];
  const url = lang === "es" ? `${SITE}/` : `${SITE}/en/`;
  // Lo que se ve al compartir el link en LinkedIn o WhatsApp. Está en public/.
  const image = { url: `${SITE}/${lang === "es" ? "og.png" : "og-en.png"}`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    alternates: { canonical: url, languages: { es: `${SITE}/`, en: `${SITE}/en/` } },
    openGraph: { title, description, url, type: "website", locale: lang === "es" ? "es_AR" : "en_US", images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export function Document({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
