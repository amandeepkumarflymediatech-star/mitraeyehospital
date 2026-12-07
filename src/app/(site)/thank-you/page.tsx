import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Thank You | Mitra Eye Hospital & LASIK Laser Centre',
  description: 'Thank you for contacting Mitra Eye Hospital & LASIK Laser Centre. Our patient care team will call you shortly.',
  robots: 'noindex, nofollow',
};

export default function ThankYouPage() {
  return (
    <main id="main-content" className="py-5" style={{ background: '#F8FAFD', minHeight: '60vh' }}>
      <div className="auto-container py-5">
        <div
          className="mx-auto text-center bg-white p-5"
          style={{
            maxWidth: 680,
            borderRadius: 20,
            boxShadow: '0 12px 35px rgba(0, 59, 115, 0.08)',
            border: '1px solid #E2E8F0',
          }}
        >
          <div
            className="mx-auto mb-4 d-flex align-items-center justify-content-center"
            style={{
              width: 76,
              height: 76,
              borderRadius: '50%',
              background: '#E6FFFA',
              color: '#0E6245',
              fontSize: '2rem',
            }}
          >
            <i className="fas fa-check-circle" />
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#003B73', marginBottom: 14 }}>
            Appointment Request Received
          </h1>
          <p style={{ fontSize: '1.05rem', color: '#475569', lineHeight: 1.7, marginBottom: 28 }}>
            Thank you for reaching out to <strong>Mitra Eye Hospital &amp; LASIK Laser Centre</strong>. Our patient
            coordination desk will contact you shortly to confirm your consultation slot. For urgent assistance, please
            call <a href="tel:95011-16997" style={{ color: '#00A3C4', fontWeight: 700 }}>95011-16997</a>.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-3">
            <Link href="/" className="theme-btn btn-one">
              Back to Home
            </Link>
            <Link href="/service/cataract-surgery/" className="theme-btn btn-two">
              Explore Treatments
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
