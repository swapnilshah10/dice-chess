import { Geist, Geist_Mono } from "next/font/google";
import "@/app/globals.css";
import { PwaRegister } from "@/components/Pwa";
import { Analytics } from "@/components/Analytics";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

/** Shared <html>/<body> shell. Each route group has its own root layout so the lang attribute matches the page content. */
export function RootHtml({ lang, children }: { lang: string; children: React.ReactNode }) {
    return (
        <html lang={lang}>
            <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>{children}<PwaRegister /><Analytics /></body>
        </html>
    );
}
