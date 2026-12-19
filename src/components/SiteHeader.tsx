import Link from 'next/link';
import type { EditableSiteSettings } from '@/lib/db';

export function SiteHeader({ settings }: { settings: EditableSiteSettings }) {
  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <header className="main-header">
        {/* Header Top */}
        <div className="header-top">
          <div className="auto-container">
            <div className="top-inner">
              <div className="left-column">
                <ul className="info clearfix">
                  <li>
                    <i className="icon-1" />
                    <a href={`mailto:${settings.email}`}>{settings.email}</a>
                  </li>
                  <li>
                    <i className="icon-2" />
                    <a href="https://goo.gl/maps/Fc3HyQG5E4SDMP3R7" target="_blank" rel="noopener noreferrer">
                      {settings.address}
                    </a>
                  </li>
                  <li>
                    <i className="icon-3" />
                    <a href={`tel:${settings.phone}`}>{settings.phone}</a>
                  </li>
                </ul>
              </div>
              <div className="right-column">
                <div className="schedule">
                  <i className="icon-4" />
                  {settings.schedule}
                </div>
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
        </div>

        {/* Header Lower */}
        <div className="header-lower">
          <div className="auto-container">
            <div className="outer-box">
              <div className="logo-box">
                <figure className="logo">
                  <Link href="/">
                    <img
                      src="/assets/images/logo/logo.png"
                      alt="Mitra Eye Hospital & LASIK Laser Centre"
                      width={216}
                      height={82}
                    />
                  </Link>
                </figure>
              </div>
              <div className="menu-area clearfix">
                <button
                  type="button"
                  className="mobile-nav-toggler"
                  aria-label="Open navigation menu"
                >
                  <i className="icon-bar" aria-hidden="true" />
                  <i className="icon-bar" aria-hidden="true" />
                  <i className="icon-bar" aria-hidden="true" />
                </button>
                <nav className="main-menu navbar-expand-md navbar-light" aria-label="Primary">
                  <div className="collapse navbar-collapse show clearfix" id="navbarSupportedContent">
                    <ul className="navigation clearfix">
                      <li>
                        <Link href="/">Home</Link>
                      </li>
                      <li className="dropdown">
                        <Link href="/about-us/">About Us</Link>
                        <ul>
                          <li><Link href="/about-us/">About Hospital</Link></li>
                          <li><Link href="/vision-mission/">Vision &amp; Mission</Link></li>
                          <li><Link href="/technology/">Technology</Link></li>
                          <li><Link href="/dr-akshay-mitra/">Dr. Akshay Mitra</Link></li>
                          <li><Link href="/dr-harinder-mitra/">Dr. Harinder Mitra</Link></li>
                        </ul>
                      </li>
                      <li className="dropdown">
                        <a href="#">Services</a>
                        <div className="megamenu">
                          <div className="row clearfix">
                            <div className="col-lg-4 column">
                              <ul>
                                <li><div className="megamenu-heading">Surgeries</div></li>
                                <li><Link href="/wavelight-plus-innoveyes/">Wavelight Plus InnovEyes</Link></li>
                                <li><Link href="/service/cataract-surgery/">Blade Free Cataract Surgery</Link></li>
                                <li><Link href="/service/lasik-surgery/">LASIK Laser Surgery</Link></li>
                                <li><Link href="/service/contoura-vision/">Contoura Vision Surgery</Link></li>
                                <li><Link href="/service/vitreo-retina-surgery/">Vitreoretinal Surgery</Link></li>
                                <li><Link href="/service/glaucoma-management/">Glaucoma Treatment</Link></li>
                                <li><Link href="/service/squint-management/">Squint Alignment</Link></li>
                                <li><Link href="/service/oculoplastic-surgery/">Oculoplastic Surgery</Link></li>
                              </ul>
                            </div>
                            <div className="col-lg-4 column">
                              <ul>
                                <li><div className="megamenu-heading">Eye Care</div></li>
                                <li><Link href="/service/glaucoma-management/">Glaucoma Management</Link></li>
                                <li><Link href="/service/squint-management/">Squint Management</Link></li>
                                <li><Link href="/keratoconus/">Keratoconus</Link></li>
                                <li><Link href="/diabetic-retinopathy/">Diabetic Retinopathy</Link></li>
                                <li><Link href="/retinal-detachment/">Retinal Detachment</Link></li>
                                <li><Link href="/amblyopia/">Amblyopia</Link></li>
                                <li><Link href="/red-eyes/">Red Eyes</Link></li>
                                <li><Link href="/floaters/">Floaters</Link></li>
                                <li><Link href="/night-blindness/">Night Blindness</Link></li>
                              </ul>
                            </div>
                            <div className="col-lg-4 column">
                              <ul>
                                <li><div className="megamenu-heading">Specialities</div></li>
                                <li><Link href="/general-eye-examination/">General Eye Examination</Link></li>
                                <li><Link href="/paediatric-eye-care/">Paediatric Eye Care</Link></li>
                                <li><Link href="/eye-strain/">Eye Strain</Link></li>
                                <li><Link href="/eye-trauma/">Eye Trauma</Link></li>
                                <li><Link href="/lasik-surgery-in-ludhiana/">Lasik in Ludhiana</Link></li>
                                <li><Link href="/blade-free-cataract-surgery-in-ludhiana/">Blade-Free Cataract Ludhiana</Link></li>
                              </ul>
                            </div>
                          </div>
                        </div>
                      </li>
                      <li><Link href="/gallery/">Gallery</Link></li>
                      <li><Link href="/videos/">Videos</Link></li>
                      <li><Link href="/contact-us/">Contact</Link></li>
                    </ul>
                  </div>
                </nav>
              </div>
              <div className="nav-right">
                <div className="btn-box">
                  <Link href="/book-an-appointment/" className="theme-btn btn-one">
                    Book Appointment
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Header (populated by script.js on initial load) */}
        <div className="sticky-header">
          <div className="auto-container">
            <div className="outer-box">
              <div className="logo-box">
                <figure className="logo">
                  <Link href="/">
                    <img
                      src="/assets/images/logo/logo.png"
                      alt="Mitra Eye Hospital & LASIK Laser Centre"
                      width={216}
                      height={82}
                    />
                  </Link>
                </figure>
              </div>
              <div className="menu-area clearfix">
                <nav className="main-menu clearfix" aria-label="Sticky" />
              </div>
              <div className="nav-right">
                <div className="btn-box">
                  <Link href="/book-an-appointment/" className="theme-btn btn-one">
                    Book Appointment
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu (menu-outer populated by script.js) */}
      <div className="mobile-menu">
        <div className="menu-backdrop" />
        <button
          type="button"
          className="close-btn"
          aria-label="Close navigation menu"
        >
          <i className="fas fa-times" aria-hidden="true" />
        </button>
        <nav className="menu-box" aria-label="Mobile">
          <div className="nav-logo">
            <Link href="/">
              <img
                src="/assets/images/logo/logo.png"
                alt="Mitra Eye Hospital & LASIK Laser Centre"
                width={216}
                height={82}
              />
            </Link>
          </div>
          <div className="menu-outer" />
          <div className="contact-info">
            <div className="contact-info-title">Contact Info</div>
            <ul>
              <li>{settings.address}</li>
              <li><a href={`tel:${settings.phone}`}>{settings.phone}</a></li>
              <li><a href={`mailto:${settings.email}`}>{settings.email}</a></li>
            </ul>
          </div>
          <div className="social-links">
            <ul className="clearfix">
              <li>
                <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                  <span className="fab fa-facebook-f" />
                </a>
              </li>
              <li>
                <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                  <span className="fab fa-instagram" />
                </a>
              </li>
              <li>
                <a href={settings.youtubeUrl} target="_blank" rel="noopener noreferrer" aria-label="YouTube">
                  <span className="fab fa-youtube" />
                </a>
              </li>
            </ul>
          </div>
        </nav>
      </div>
    </>
  );
}
