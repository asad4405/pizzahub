import { requireRole } from "@/lib/core/server";
import RoleDashboardOverview from "@/components/shared/dashboard/RoleDashboardOverview";

async function getAllOrders() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return [];

    const res = await fetch(`${apiUrl}/api/orders`, {
        cache: "no-store",
    });

    if (!res.ok) return [];
    const data = await res.json().catch(() => null);
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.orders)) return data.orders;
    return [];
}

export default async function AdminDashboardPage() {
    const { user } = await requireRole("admin");
    const orders = await getAllOrders();

    return (
        <RoleDashboardOverview
            title="Admin Overview"
            subtitle="Platform-wide total orders, status breakdown, and latest 5 orders."
            roleBadge={user.role ?? "admin"}
            ordersHref="/dashboard/admin/orders"
            orders={orders}
        />
    );
}