import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { isAdminAuthenticated, isAdminConfigured } from '@/lib/admin-auth';
import { isMysqlConfigured } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  return (
    <AdminDashboard
      initialAuthenticated={authenticated}
      mysqlConfigured={isMysqlConfigured()}
      adminConfigured={isAdminConfigured()}
    />
  );
}
