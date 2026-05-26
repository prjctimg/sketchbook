import type { Metadata } from "next";
import "./globals.css";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import Script from "next/script";
import siteMeta from "@/sitemeta.json";

export const metadata: Metadata = {
  title: siteMeta.site.title,
  description: siteMeta.site.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                let theme = localStorage.getItem('theme') || 'system';
                if (theme === 'system') {
                  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (dark) document.documentElement.classList.add('dark');
                  else document.documentElement.classList.remove('dark');
                } else if (theme === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="antialiased">
        {children}
        <GoogleAnalytics />
        <Script
          id="ga-pageview-tracker"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (window.gtag) {
                window.gtag('config', '${siteMeta.googleAnalytics.measurementId}', {
                  page_path: window.location.pathname,
                  page_location: window.location.href,
                  page_title: document.title
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
