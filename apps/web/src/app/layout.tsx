import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { siteName, siteUrl } from "@/lib/site";
import "./globals.css";

// Pages set their own title and canonical link; the social images come from
// the opengraph-image files next to them.
export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: siteName, template: `%s · ${siteName}` },
  description:
    "Free skills that teach Claude, Codex, Cursor and other AI agents how you work: design reviews, app launches, safer code changes and tidier code.",
  openGraph: { siteName, type: "website" },
  twitter: { card: "summary_large_image" },
};

// Runs before first paint: the saved choice ("skills-theme", also used by
// ThemeToggle), else the system setting. Light stays when scripts don't run.
const themeScript = `(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem("skills-theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.setAttribute("data-theme",t)})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static theme script, no user input
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <a
          href="#main"
          className="type-cta sr-only rounded-full bg-ink text-ink-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-5 focus:py-3"
        >
          Skip to content
        </a>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
