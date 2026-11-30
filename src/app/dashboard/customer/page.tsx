import RoleDashboardOverview from "@/components/shared/dashboard/RoleDashboardOverview";
import { requireRole } from "@/lib/core/server";
import { getDashboardOverview } from "@/lib/actions/dashboard/overview";

export default async function CustomerDashboardPage() {
    const { user } = await requireRole("customer");
    const overview = await getDashboardOverview({
        role: "customer",
        email: user.email || "",
        userId: user.id || "",
    });

    return (
        <RoleDashboardOverview
            title="Customer Overview"
            subtitle="Track your total orders, status summary, and latest 5 orders."
            roleBadge={user.role || "customer"}
            ordersHref="/dashboard/customer/orders"
            totalOrders={overview.totalOrders}
            statusCounts={overview.statusCounts}
            recentOrders={overview.recentOrders}
        />
    );
}
