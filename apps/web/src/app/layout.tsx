import { Analytics } from "@vercel/analytics/next";
import { LucideProvider } from "lucide-react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteName, siteUrl } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Pages set their own title and canonical link; the social images come from
// the opengraph-image files next to them.
export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "Agent skills for Claude Code, Codex and Cursor · Tartiner Labs",
    template: `%s · ${siteName}`,
  },
  description:
    "Free skills that teach Claude, Codex, Cursor and other AI agents how you work: design reviews, app launches, safer code changes and tidier code.",
  openGraph: { siteName, type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // next-themes sets data-theme before first paint.
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <NuqsAdapter>
          <a
            href="#main"
            className="type-cta sr-only rounded-full bg-ink text-ink-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-5 focus:py-3"
          >
            Skip to content
          </a>
          <ThemeProvider defaultTheme="system">
            <LucideProvider size={16}>
              <SiteHeader />
              {children}
              <SiteFooter />
            </LucideProvider>
          </ThemeProvider>
        </NuqsAdapter>
        <Analytics />
      </body>
    </html>
  );
}
