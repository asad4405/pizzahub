import { requireRole } from "@/lib/core/server";
import RoleDashboardOverview from "@/components/shared/dashboard/RoleDashboardOverview";

async function getAdminOverview() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) {
        return { totalOrders: 0, statusCounts: {}, recentOrders: [] };
    }

    const res = await fetch(`${apiUrl}/api/dashboard/overview?role=admin`, {
        cache: "no-store",
    });

    if (!res.ok) {
        return { totalOrders: 0, statusCounts: {}, recentOrders: [] };
    }

    const data = await res.json().catch(() => null);
    return {
        totalOrders: data?.totalOrders || 0,
        statusCounts: data?.statusCounts || {},
        recentOrders: Array.isArray(data?.recentOrders) ? data.recentOrders : [],
    };
}

export default async function AdminDashboardPage() {
    const { user } = await requireRole("admin");
    const overview = await getAdminOverview();

    return (
        <RoleDashboardOverview
            title="Admin Overview"
            subtitle="Platform-wide total orders, status breakdown, and latest 5 orders."
            roleBadge={user.role ?? "admin"}
            ordersHref="/dashboard/admin/orders"
            totalOrders={overview.totalOrders}
            statusCounts={overview.statusCounts}
            recentOrders={overview.recentOrders}
        />
    );
}