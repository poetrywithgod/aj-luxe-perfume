import { requireAdmin } from "@/lib/auth";
import { getNotificationCounts } from "@/lib/dashboard";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const admin = await requireAdmin();
  // The bell is a nicety — a failed count query must not take the whole
  // admin down, so fall back to "nothing pending".
  const notifications = await getNotificationCounts().catch(() => ({
    pendingReviews: 0,
    pendingOrders: 0,
  }));

  return (
    <AdminShell admin={admin} notifications={notifications}>
      {children}
    </AdminShell>
  );
}
