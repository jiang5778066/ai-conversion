import type { Metadata } from "next";
import Script from "next/script";
import { Analytics } from '@vercel/analytics/next';

import "./globals.css";
import { themeStorageKey } from "@/features/theme/theme";

export const metadata: Metadata = {
  title: "AI Conversion Hub",
  description: "Private, browser-first document tools with AI-enhanced workflows."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html data-scroll-behavior="smooth" lang="en" suppressHydrationWarning>
      <head />
      <body>
        <Script id="theme-init" strategy="beforeInteractive">
          {`
            (function () {
              try {
                var stored = window.localStorage.getItem("${themeStorageKey}");
                var preference = stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
                var systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                var theme = preference === "system" ? (systemDark ? "dark" : "light") : preference;
                document.documentElement.dataset.theme = theme;
                document.documentElement.style.colorScheme = theme;
              } catch (error) {
                document.documentElement.dataset.theme = "light";
                document.documentElement.style.colorScheme = "light";
              }
            })();
          `}
        </Script>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
