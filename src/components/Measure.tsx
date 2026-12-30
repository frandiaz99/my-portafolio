"use client";

import { useEffect } from "react";
import type { Lang } from "@/lib/content";
import { measureVisit } from "@/lib/visit";

export function Measure({ lang }: { lang: Lang }) {
  useEffect(() => measureVisit(lang), [lang]);
  return null;
}
