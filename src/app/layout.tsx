import type { Metadata, Viewport } from "next";
import { Archivo, Bowlby_One } from "next/font/google";
import type { ReactNode } from "react";
import { AppEffects } from "@/components/AppEffects";
import { Toast } from "@/components/Toast";
import { NavigationMemory } from "@/components/ui";
import "@/theme/global";

const display = Bowlby_One({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "block" });
const body = Archivo({ subsets: ["latin"], variable: "--font-body", display: "swap" });

// Next adds the base path to links and scripts, but not to these.
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "Siebner",
  description: "Unofficial score tracker for Flip 7",
  manifest: `${base}/manifest.webmanifest`,
  icons: { icon: `${base}/icon-192.png`, apple: `${base}/icon-180.png` },
  appleWebApp: { capable: true, title: "Siebner", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fbf1d9",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        {children}
        <Toast />
        <AppEffects />
        <NavigationMemory />
      </body>
    </html>
  );
}
