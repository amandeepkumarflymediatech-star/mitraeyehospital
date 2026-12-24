import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { FloatingWidgets } from '@/components/FloatingWidgets';
import { LegacyScripts } from '@/components/LegacyScripts';
import { GlobalScriptsHead } from '@/components/GlobalScriptsHead';
import { GlobalScriptsFooter } from '@/components/GlobalScriptsFooter';
import { getSiteConfig, resolvePageData } from '@/lib/content';
import { getEditableSiteSettings, getGlobalScripts } from '@/lib/db';
import { detectPageHtmlLang } from '@/lib/seo-schema';

const inter = localFont({
  src: '../../app/fonts/inter-400-800.woff2',
  weight: '400 800',
  variable: '--font-inter',
  display: 'swap',
  preload: false,
});

const jost = localFont({
  src: '../../app/fonts/jost-400-700.woff2',
  weight: '400 700',
  variable: '--font-jost',
  display: 'swap',
  preload: true,
});

const poppins = localFont({
  src: [
    { path: '../../app/fonts/poppins-400.woff2', weight: '400', style: 'normal' },
    { path: '../../app/fonts/poppins-500.woff2', weight: '500', style: 'normal' },
    { path: '../../app/fonts/poppins-600.woff2', weight: '600', style: 'normal' },
    { path: '../../app/fonts/poppins-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-poppins',
  display: 'swap',
  preload: false,
});

export const dynamic = 'force-dynamic';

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
  const reqHeaders = await headers();
  const pathname = reqHeaders.get('x-pathname') || '/';

  const siteConfig = getSiteConfig();
  const [globalScripts, siteSettings, resolvedPage] = await Promise.all([
    getGlobalScripts(),
    getEditableSiteSettings(),
    resolvePageData(pathname).catch(() => null),
  ]);

  const htmlLang = detectPageHtmlLang(resolvedPage);
  const headSchemas: Array<Record<string, unknown>> = resolvedPage?.seo?.jsonLd?.length
    ? resolvedPage.seo.jsonLd
    : [];

  const gtmId = siteConfig.integrations?.gtmId?.trim();
  const ga4Id = siteConfig.integrations?.ga4MeasurementId?.trim();
  const hasGtmInGlobal = gtmId ? globalScripts.headerScripts.includes(gtmId) : true;
  const hasGa4InGlobal = ga4Id ? globalScripts.headerScripts.includes(ga4Id) : true;

  return (
    <html lang={htmlLang} className={`${inter.variable} ${jost.variable} ${poppins.variable}`}>
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        {pathname === '/' && (
          <link
            rel="preload"
            as="image"
            href="/assets/images/banner/hero-video-thumb.webp"
            type="image/webp"
            fetchPriority="high"
          />
        )}
        <link href="/assets/css/bundle.min.css?v=1.2" rel="stylesheet" />
        <link href="/assets/css/font-awesome-all.css?v=2.1" rel="stylesheet" />
        <link href="/assets/css/flaticon.css?v=2.1" rel="stylesheet" />
        <link href="/assets/css/elpath.css?v=1.2" rel="stylesheet" />
        <noscript>
          <link href="/assets/css/owl.css?v=1.2" rel="stylesheet" />
          <link href="/assets/css/jquery.fancybox.min.css?v=1.2" rel="stylesheet" />
          <link href="/assets/css/animate.css?v=1.2" rel="stylesheet" />
          <link href="/assets/css/jquery-ui.css?v=1.2" rel="stylesheet" />
        </noscript>
        {headSchemas.map((schema, idx) => (
          <script
            key={`jsonld-${idx}`}
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
            }}
          />
        ))}
        {gtmId && !hasGtmInGlobal && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
            }}
          />
        )}
        {ga4Id && !hasGa4InGlobal && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');`,
              }}
            />
          </>
        )}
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
