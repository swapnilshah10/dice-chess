import type { Metadata } from "next";
import { RootHtml } from "@/components/RootHtml";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: "Dice Chess: Play Chess With Dice Online Free", template: "%s | Dice Chess" },
  description: "A chess variant where dice rolls determine your moves. Free, with online play against a friend.",
  icons: { icon: "/pieces/w-knight.svg", apple: "/apple-icon.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Dice Chess", statusBarStyle: "black" },
  robots: { index: true, follow: true },
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#312e2b" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootHtml lang="en">{children}</RootHtml>;
}
