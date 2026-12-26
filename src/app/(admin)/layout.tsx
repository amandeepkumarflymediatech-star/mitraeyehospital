import type { Metadata, Viewport } from 'next';
import 'sweetalert2/dist/sweetalert2.min.css';
import './admin/admin.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'Admin Panel | Mitra Eye Hospital & LASIK Laser Centre',
  robots: 'noindex, nofollow',
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
