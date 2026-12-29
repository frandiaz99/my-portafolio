import type { Metadata } from "next";
import { Overpass, Overpass_Mono } from "next/font/google";
import { content, type Lang } from "./content";
import "@/app/globals.css";

const sans = Overpass({ subsets: ["latin"], variable: "--sans" });
const mono = Overpass_Mono({ subsets: ["latin"], variable: "--mono" });

const SITE = "https://frandiaz99.github.io/my-portafolio";

export function metadataFor(lang: Lang): Metadata {
  const { title, description } = content[lang];
  const url = lang === "es" ? `${SITE}/` : `${SITE}/en/`;
  return {
    title,
    description,
    alternates: { canonical: url, languages: { es: `${SITE}/`, en: `${SITE}/en/` } },
    openGraph: { title, description, url, type: "website", locale: lang === "es" ? "es_AR" : "en_US" },
  };
}

export function Document({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
