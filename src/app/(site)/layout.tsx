import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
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
        <style
          dangerouslySetInnerHTML={{
            __html:
              '.p_relative{position:relative}.p_absolute{position:absolute}.d_block{display:block}.fw_bold{font-weight:700}.fw_medium{font-weight:500}.fw_sbold{font-weight:600}.mr_30{margin-right:30px}.mr_40{margin-right:40px}.ml_30{margin-left:30px}.pr_130{padding-right:130px}.pb_100{padding-bottom:100px}.owl-carousel:not(.owl-loaded){display:flex;gap:20px;overflow-x:auto;scroll-snap-type:x mandatory}.owl-carousel:not(.owl-loaded)>*{flex:0 0 auto;max-width:100%}img,video{max-width:100%;height:auto}.blog-rich-body table,.service-details-content table{display:block;width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}@media(max-width:480px){.main-header .logo-box .logo img,.sticky-header .logo-box .logo img{max-width:155px!important;height:auto!important}}',
          }}
        />
        <noscript>
          <link href="/assets/css/font-awesome-all.css?v=2.1" rel="stylesheet" />
          <link href="/assets/css/flaticon.css?v=2.1" rel="stylesheet" />
          <link href="/assets/css/elpath.css?v=1.2" rel="stylesheet" />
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
        {gtmId && !hasGtmInGlobal ? (
          <Script
            id="gtm-loader"
            strategy="lazyOnload"
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
            }}
          />
        ) : (
          ga4Id &&
          !hasGa4InGlobal && (
            <>
              <Script
                src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`}
                strategy="lazyOnload"
              />
              <Script
                id="ga4-config"
                strategy="lazyOnload"
                dangerouslySetInnerHTML={{
                  __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');`,
                }}
              />
            </>
          )
        )}
        <GlobalScriptsFooter rawHtml={globalScripts.footerScripts} />
      </body>
    </html>
  );
}
