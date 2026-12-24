import Link from 'next/link';
import type { EditableSiteSettings } from '@/lib/db';

const FOOTER_LOCATIONS = [
  { href: '/best-eye-hospital-in-jalandhar/', label: 'Eye Hospital in Jalandhar' },
  { href: '/best-eye-hospital-near-nakodar/', label: 'Eye Hospital Near Nakodar' },
  { href: '/best-eye-hospital-near-noormehal/', label: 'Eye Hospital Near Noormehal' },
  { href: '/best-eye-hospital-near-malsian/', label: 'Eye Hospital Near Malsian' },
  { href: '/best-eye-hospital-near-shankot/', label: 'Eye Hospital Near Shankot' },
  { href: '/best-eye-hospital-near-nawanshahr/', label: 'Eye Hospital Near Nawanshahr' },
  { href: '/eye-hospital-in-srinagar/', label: 'Eye Hospital in Srinagar' },
  { href: '/eye-hospital-in-ludhiana/', label: 'Eye Hospital in Ludhiana' },
  { href: '/lasik-surgery-in-ludhiana/', label: 'LASIK Surgery in Ludhiana' },
  { href: '/blade-free-cataract-surgery-in-ludhiana/', label: 'Blade-Free Cataract in Ludhiana' },
];

export function SiteFooter({ settings }: { settings: EditableSiteSettings }) {
  return (
    <footer className="main-footer p_relative">
      <style>{`
        .main-footer .widget-section .links-widget .links-list li a:hover,
        .main-footer .widget-section .contact-widget .info li a:hover {
          color: #00E5FF !important;
        }
        .main-footer .footer-loc-list {
          margin: 0;
          padding: 0;
          list-style: none;
        }
        .main-footer .footer-loc-list li {
          margin-bottom: 7px !important;
        }
        .main-footer .contact-widget .info li a {
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        @media (max-width: 1199px) {
          .main-footer .mr_40,
          .main-footer .ml_30 {
            margin-right: 0 !important;
            margin-left: 0 !important;
          }
          .main-footer .footer-column {
            margin-bottom: 32px;
          }
        }
        @media (max-width: 991px) {
          .main-footer .widget-section {
            padding: 40px 0 28px;
          }
        }
        @media (max-width: 767px) {
          .main-footer .widget-title {
            margin-bottom: 16px;
          }
          .main-footer .widget-title h3 {
            font-size: 20px;
            line-height: 26px;
          }
          .main-footer .footer-column {
            margin-bottom: 26px;
          }
          .main-footer .footer-loc-list {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 6px 14px;
          }
          .main-footer .footer-loc-list li {
            margin-bottom: 0 !important;
          }
          .main-footer .footer-bottom {
            padding-bottom: 86px;
          }
        }
        @media (max-width: 420px) {
          .main-footer .footer-loc-list {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="widget-section">
        <div className="auto-container">
          <div className="row clearfix">
            <div className="col-xl-3 col-lg-4 col-md-6 col-sm-12 footer-column">
              <div className="about-widget footer-widget">
                <div className="footer-brand-logo" style={{ marginBottom: 16 }}>
                  <Link href="/" style={{ display: 'inline-block' }}>
                    <img
                      src="/assets/images/logo/footer-logo.png"
                      alt="Mitra Eye Hospital & LASIK Laser Centre"
                      width={220}
                      height={84}
                      loading="lazy"
                      style={{ maxWidth: 220, width: '100%', height: 'auto', display: 'block' }}
                    />
                  </Link>
                </div>
                <div className="widget-title" style={{ marginBottom: 14 }}>
                  <h3 style={{ color: '#ffffff' }}>Mitra Eye Hospital</h3>
                </div>
                <div className="widget-content">
                  <p>
                    Mitra Eye Hospital &amp; LASIK Laser Centre is North India&apos;s premier super-specialty eye care
                    hospital dedicated to providing all types of advanced laser and surgical eye treatments at an
                    affordable cost.
                  </p>
                  <ul className="social-links clearfix">
                    <li>
                      <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                        <i className="fab fa-facebook-f" />
                      </a>
                    </li>
                    <li>
                      <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                        <i className="fab fa-instagram" />
                      </a>
                    </li>
                    <li>
                      <a href={settings.youtubeUrl} target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                        <i className="fab fa-youtube" />
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="col-xl-2 col-lg-4 col-md-6 col-sm-12 footer-column">
              <div className="links-widget footer-widget">
                <div className="widget-title">
                  <h3 style={{ color: '#ffffff' }}>Key Treatments</h3>
                </div>
                <div className="widget-content">
                  <ul className="links-list clearfix">
                    <li><Link href="/wavelight-plus-innoveyes/">InnovEyes HD Vision</Link></li>
                    <li><Link href="/service/cataract-surgery/">Blade Free Cataract</Link></li>
                    <li><Link href="/service/lasik-surgery/">LASIK Laser Surgery</Link></li>
                    <li><Link href="/service/vitreo-retina-surgery/">Vitreo-Retina Surgery</Link></li>
                    <li><Link href="/service/glaucoma-management/">Glaucoma Care</Link></li>
                    <li><Link href="/service/oculoplastic-surgery/">Oculoplastic Surgery</Link></li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="col-xl-2 col-lg-4 col-md-6 col-sm-12 footer-column">
              <div className="links-widget footer-widget">
                <div className="widget-title">
                  <h3 style={{ color: '#ffffff' }}>Quick Links</h3>
                </div>
                <div className="widget-content">
                  <ul className="links-list clearfix">
                    <li><Link href="/faqs/">Patient FAQs</Link></li>
                    <li><Link href="/blog/">Eye Care Blog</Link></li>
                    <li><Link href="/medical-tourism/">Medical Tourism</Link></li>
                    <li><Link href="/insurance/">Cashless Insurance</Link></li>
                    <li><Link href="/tie-up-with-lpu/">Tie-up with LPU</Link></li>
                    <li><Link href="/book-an-appointment/">Appointment</Link></li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="col-xl-3 col-lg-6 col-md-6 col-sm-12 footer-column">
              <div className="links-widget footer-widget">
                <div className="widget-title">
                  <h3 style={{ color: '#ffffff' }}>Locations We Serve</h3>
                </div>
                <div className="widget-content">
                  <ul className="links-list footer-loc-list clearfix">
                    {FOOTER_LOCATIONS.map((loc) => (
                      <li key={loc.href}>
                        <Link href={loc.href}>{loc.label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="col-xl-2 col-lg-6 col-md-12 col-sm-12 footer-column">
              <div className="contact-widget footer-widget">
                <div className="widget-title">
                  <h3 style={{ color: '#ffffff' }}>Hospital Contact</h3>
                </div>
                <div className="widget-content">
                  <ul className="info clearfix">
                    <li>{settings.address}</li>
                    <li><a href={`tel:${settings.phone}`}>Appointment: {settings.phone}</a></li>
                    <li><a href={`tel:${settings.receptionPhone}`}>Reception: {settings.receptionPhone}</a></li>
                    <li><a href={`mailto:${settings.email}`}>{settings.email}</a></li>
                    <li><small style={{ color: '#00a8cc' }}>{settings.schedule}</small></li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom centred">
        <div className="auto-container">
          <div className="copyright">
            <p>
              <Link href="/">Mitra Eye Hospital &amp; LASIK Laser Centre</Link> &copy; 2026 All Rights Reserved. | Designed &amp; Developed By{' '}
              <a
                href="https://flymediatech.com/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#00A3C4', fontWeight: 700, textDecoration: 'none' }}
              >
                Flymedia Technology
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
