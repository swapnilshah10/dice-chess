import type { Metadata } from "next";
import { RootHtml } from "@/components/RootHtml";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Page not found | Dice Chess",
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return (
    <RootHtml lang="en">
      <main style={{ minHeight: "100vh", background: "#312e2b", color: "#c3c0bb", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, fontFamily: "system-ui, sans-serif" }}>
        <h1 style={{ fontSize: 28, color: "#fff" }}>Page not found</h1>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global-not-found renders outside the app layout, a full page load is intended */}
        <p>That page does not exist. <a href="/" style={{ color: "#81b64c" }}>Play Dice Chess</a> or read the <a href="/how-to-play" style={{ color: "#81b64c" }}>rules</a>.</p>
      </main>
    </RootHtml>
  );
}
