import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { SiteHeader, SiteFooter, DocumentLang } from "@/components/SiteChrome";
import "./globals.css";

// Clean typeface that covers both English and Arabic.
const plex = IBM_Plex_Sans_Arabic({
  subsets: ["latin", "arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Trivia",
  description: "Play trivia live with friends or practise on your own: science, history, geography, film, sport and more.",
};

export const viewport: Viewport = { themeColor: "#6b46e5" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" dir="ltr" className={`${plex.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <DocumentLang />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
