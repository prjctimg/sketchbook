'use client';

import Script from 'next/script';

const MEASUREMENT_ID = 'G-4STDNK2PXC';

export function GoogleAnalytics() {
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`}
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
            
            gtag('config', '${MEASUREMENT_ID}', {
              cookie_domain: 'prjctimg.me',
              cookie_flags: 'SameSite=Lax; Secure',
              linker: {
                domains: ['prjctimg.me', 'blg.prjctimg.me', 'grdn.prjctimg.me', 
                          'dvlg.prjctimg.me', 'stats.prjctimg.me', 'skchbk.prjctimg.me'],
                accept_incoming: true,
                decorate_forms: true
              },
              anonymize_ip: true,
              allow_google_signals: false
            });
          `,
        }}
      />
    </>
  );
}
