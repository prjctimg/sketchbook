'use client';

import Script from 'next/script';
import siteMeta from '@/sitemeta.json';

const { measurementId, cookieDomain, linkerDomains } = siteMeta.googleAnalytics;

export function GoogleAnalytics() {
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script
        id="ga4-config"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            
            gtag('config', '${measurementId}', {
              cookie_domain: '${cookieDomain}',
              cookie_flags: 'SameSite=Lax; Secure',
              linker: {
                domains: ${JSON.stringify(linkerDomains)},
                accept_incoming: true,
                decorate_forms: true
              },
              anonymize_ip: true,
              allow_google_signals: true
            });
          `,
        }}
      />
    </>
  );
}
