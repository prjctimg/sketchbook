'use client';

import { GoogleAnalytics as GA } from '@next/third-parties/google';
import Script from 'next/script';

interface GoogleAnalyticsProps {
  measurementId?: string;
}

export function GoogleAnalytics({ measurementId = 'G-4STDNK2PXC' }: GoogleAnalyticsProps) {
  const gaId = 'G-4STDNK2PXC';
  if (!measurementId) {
    return null;
  }

  return (
    <>
      <Script
        id="ga4-config"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            
            gtag('config', '${measurementId}', {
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
      
      <GA gaId={gaId} />
    </>
  );
}
