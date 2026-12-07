import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main-content" className="py-5" style={{ background: '#F8FAFD', minHeight: '55vh' }}>
      <div className="auto-container py-5 text-center">
        <div
          className="mx-auto bg-white p-5"
          style={{
            maxWidth: 640,
            borderRadius: 20,
            boxShadow: '0 10px 30px rgba(0, 59, 115, 0.08)',
            border: '1px solid #E2E8F0',
          }}
        >
          <h1 style={{ fontSize: '3.2rem', fontWeight: 800, color: '#003B73', marginBottom: 10 }}>404</h1>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0F172A', marginBottom: 14 }}>
            Page Not Found
          </h2>
          <p style={{ color: '#64748B', marginBottom: 28 }}>
            The page you are looking for may have moved or is no longer available.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-3">
            <Link href="/" className="theme-btn btn-one">
              Return Home
            </Link>
            <Link href="/book-an-appointment/" className="theme-btn btn-two">
              Book Appointment
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
