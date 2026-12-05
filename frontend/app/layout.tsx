import type { Metadata } from "next";
import localFont from "next/font/local";
import ScrollToTop from "./components/shared/ScrollToTop";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

// Homepage redesign fonts (docs/design/DESIGN.md). Exposed as CSS variables only —
// they are NOT applied as a default here, so every non-homepage route keeps
// Geist. The homepage wrapper (see page.module.css `.home`) opts in via
// --font-inter / --font-jetbrains-mono.
// Self-hosted (latin subset, variable weight) rather than next/font/google so
// the build never depends on fetching from Google Fonts.
const inter = localFont({
  src: "./fonts/InterVF-latin.woff2",
  variable: "--font-inter",
  weight: "400 700",
  display: "swap",
});
const jetbrainsMono = localFont({
  src: "./fonts/JetBrainsMonoVF-latin.woff2",
  variable: "--font-jetbrains-mono",
  weight: "400 500",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SentientMarkets",
  description: "AI-powered market sentiment analysis",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
        <ScrollToTop />
        {children}
      </body>
    </html>
  );
}
