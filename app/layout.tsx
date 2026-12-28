import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import "./globals.css";
import "./look.css";

// Made for people with low vision: letters that scammers swap, like l, I and 1, look clearly different.
// Next.js downloads it when it builds the site, so visitors' browsers never contact Google.
const font = Atkinson_Hyperlegible_Next({ subsets: ["latin"], display: "swap", variable: "--font-main", adjustFontFallback: false });

export const metadata: Metadata = {
  title: "Hookline: is this message a scam?",
  description: "Paste a message or add a screenshot. Hookline points out the warning signs and tells you what to do next.",
  // Before launch: keep the app out of search results (the public waitlist comes in Phase 7).
  robots: { index: false, follow: false },
  // Phones turn numbers and emails in text into tappable links. Red-flag quotes can hold a
  // scammer's number, so turn that off everywhere.
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`h-full antialiased ${font.variable}`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
