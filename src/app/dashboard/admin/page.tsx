import { requireRole } from "@/lib/core/server";
import RoleDashboardOverview from "@/components/shared/dashboard/RoleDashboardOverview";
import { getDashboardOverview } from "@/lib/actions/dashboard/overview";

export default async function AdminDashboardPage() {
    const { user } = await requireRole("admin");
    const overview = await getDashboardOverview({
        role: "admin",
        email: user.email || "",
        userId: user.id || "",
    });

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
