import type { Metadata } from "next";
import { RootHtml } from "@/components/RootHtml";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  icons: { icon: "/pieces/w-knight.svg", apple: "/apple-icon.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Dice Chess", statusBarStyle: "black" },
  robots: { index: true, follow: true },
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#312e2b" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootHtml lang="ru">{children}</RootHtml>;
}
