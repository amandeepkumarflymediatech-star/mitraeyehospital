import type { Metadata, Viewport } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { FloatingWidgets } from '@/components/FloatingWidgets';
import { LegacyScripts } from '@/components/LegacyScripts';
import { GlobalScriptsHead } from '@/components/GlobalScriptsHead';
import { GlobalScriptsFooter } from '@/components/GlobalScriptsFooter';
import { getSiteConfig } from '@/lib/content';
import { getEditableSiteSettings, getGlobalScripts } from '@/lib/db';

export const revalidate = 60;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export function generateMetadata(): Metadata {
  const config = getSiteConfig();
  return {
    metadataBase: new URL(config.baseUrl),
    title: {
      default: 'Best Eye Hospital in Phagwara, Punjab | Mitra Eye Hospital',
      template: '%s',
    },
    icons: {
      icon: '/assets/images/logo/favicon.jpg',
    },
    verification: config.integrations.googleSiteVerification
      ? { google: config.integrations.googleSiteVerification }
      : undefined,
  };
}

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [globalScripts, siteSettings] = await Promise.all([
    getGlobalScripts(),
    getEditableSiteSettings(),
  ]);

  return (
    <html lang="en">
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Jost:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap"
        />
        <link href="/assets/css/bundle.min.css?v=1.1" rel="stylesheet" />
        <link href="/assets/css/font-awesome-all.css?v=2.0" rel="stylesheet" />
        <link href="/assets/css/flaticon.css?v=2.0" rel="stylesheet" />
        <link href="/assets/css/owl.css?v=1.1" rel="stylesheet" />
        <link href="/assets/css/jquery.fancybox.min.css?v=1.1" rel="stylesheet" />
        <link href="/assets/css/animate.css?v=1.1" rel="stylesheet" />
        <link href="/assets/css/elpath.css?v=1.1" rel="stylesheet" />
        <link href="/assets/css/jquery-ui.css?v=1.1" rel="stylesheet" />
        <GlobalScriptsHead rawHtml={globalScripts.headerScripts} />
      </head>
      <body>
        <div className="boxed_wrapper">
          <SiteHeader settings={siteSettings} />
          {children}
          <SiteFooter settings={siteSettings} />
          <FloatingWidgets settings={siteSettings} />
        </div>
        <LegacyScripts />
        <GlobalScriptsFooter rawHtml={globalScripts.footerScripts} />
      </body>
    </html>
  );
}
