import Link from 'next/link';
import type { EditableSiteSettings } from '@/lib/db';

export function FloatingWidgets({ settings }: { settings: EditableSiteSettings }) {
  const waHref = `https://api.whatsapp.com/send?phone=${encodeURIComponent(settings.whatsappNumber)}&text=Hello%20Mitra%20Eye%20Hospital,%20I%20would%20like%20to%20enquire%20about%20eye%20treatment.`;
  return (
    <>
      <div className="floating-left-badges d-none d-md-block">
        <Link href="/insurance/" className="floating-pill pill-cashless" title="Cashless Treatment">
          <span className="pill-text">Cashless Treatment</span>
          <span className="pill-icon"><i className="fas fa-shield-alt" /></span>
        </Link>
        <Link href="/tie-up-with-lpu/" className="floating-pill pill-lpu" title="Tie-up with LPU">
          <span className="pill-text">Tie-up with LPU</span>
          <span className="pill-icon"><i className="fas fa-university" /></span>
        </Link>
      </div>

      <div className="floating-action-buttons d-none d-md-flex">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="float-btn float-whatsapp"
          aria-label="Chat on WhatsApp"
        >
          <i className="fab fa-whatsapp" />
          <span className="float-label">Chat with Us</span>
        </a>
        <a href={`tel:${settings.phone}`} className="float-btn float-call" aria-label="Call Hospital">
          <i className="fas fa-phone" />
        </a>
      </div>

      <div className="mobile-sticky-bottom-bar d-md-none">
        <div className="bottom-bar-inner">
          <a href={`tel:${settings.phone}`} className="bottom-bar-item item-call" title="Call Hospital">
            <div className="bottom-bar-icon"><i className="fas fa-phone" /></div>
            <span>Call Now</span>
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="bottom-bar-item item-whatsapp"
            title="WhatsApp Doctor"
          >
            <div className="bottom-bar-icon"><i className="fab fa-whatsapp" /></div>
            <span>WhatsApp</span>
          </a>
          <Link href="/#appointment-booking" className="bottom-bar-item item-book" title="Book Appointment">
            <div className="bottom-bar-icon"><i className="fas fa-calendar-check" /></div>
            <span>Book Now</span>
          </Link>
          <Link href="/insurance/" className="bottom-bar-item item-cashless" title="Cashless Treatment">
            <div className="bottom-bar-icon"><i className="fas fa-shield-alt" /></div>
            <span>Cashless</span>
          </Link>
        </div>
      </div>

      <button type="button" className="scroll-top scroll-to-target" data-target="html" aria-label="Scroll to top">
        <i className="fal fa-long-arrow-up" aria-hidden="true" />
      </button>
    </>
  );
}
