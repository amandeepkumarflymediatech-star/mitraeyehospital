import type { Metadata } from 'next';
import { UpdateAuditTracker } from '@/components/UpdateAuditTracker';

export const metadata: Metadata = {
  title: 'Website & SEO Audit Status (/update) | Mitra Eye Hospital',
  description:
    'Live tracker of all completed and pending items from the Mitra Eye Hospital SEO & website audit.',
  robots: 'noindex, nofollow',
};

export default function UpdateStatusPage() {
  return <UpdateAuditTracker />;
}
