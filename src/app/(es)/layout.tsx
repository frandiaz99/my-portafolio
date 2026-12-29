import { Document, metadataFor } from "@/lib/document";

export const metadata = metadataFor("es");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="es">{children}</Document>;
}
