import Link from 'next/link';
import type { EditableSiteSettings } from '@/lib/db';

export function SiteFooter({ settings }: { settings: EditableSiteSettings }) {
  return (
    <footer className="main-footer p_relative">
      <div className="footer-top">
        <div className="auto-container">
          <div className="top-inner">
            <ul className="footer-menu">
              <li><Link href="/about-us/">About Us</Link></li>
              <li><Link href="/technology/">Technology</Link></li>
              <li><Link href="/vision-mission/">Vision &amp; Mission</Link></li>
            </ul>
            <div className="footer-logo">
              <figure className="logo">
                <Link href="/">
                  <img
                    src="/assets/images/logo/footer-logo.png"
                    alt="Mitra Eye Hospital & LASIK Laser Centre"
                    width={353}
                    height={134}
                    loading="lazy"
                  />
                </Link>
              </figure>
            </div>
            <ul className="footer-menu">
              <li><Link href="/gallery/">Gallery</Link></li>
              <li><Link href="/videos/">Videos</Link></li>
              <li><Link href="/contact-us/">Contact Us</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="widget-section">
        <div className="auto-container">
          <div className="row clearfix">
            <div className="col-lg-4 col-md-6 col-sm-12 footer-column">
              <div className="about-widget footer-widget mr_40">
                <div className="widget-title">
                  <h4 style={{ color: '#ffffff' }}>Mitra Eye Hospital</h4>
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

            <div className="col-lg-3 col-md-6 col-sm-12 footer-column">
              <div className="links-widget footer-widget ml_30">
                <div className="widget-title">
                  <h4 style={{ color: '#ffffff' }}>Key Treatments</h4>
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

            <div className="col-lg-2 col-md-6 col-sm-12 footer-column">
              <div className="links-widget footer-widget">
                <div className="widget-title">
                  <h4 style={{ color: '#ffffff' }}>Quick Links</h4>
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

            <div className="col-lg-3 col-md-6 col-sm-12 footer-column">
              <div className="contact-widget footer-widget ml_30">
                <div className="widget-title">
                  <h4 style={{ color: '#ffffff' }}>Hospital Contact</h4>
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
