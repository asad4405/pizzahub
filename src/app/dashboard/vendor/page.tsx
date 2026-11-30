import RoleDashboardOverview from "@/components/shared/dashboard/RoleDashboardOverview";
import { requireRole } from "@/lib/core/server";
import { getDashboardOverview } from "@/lib/actions/dashboard/overview";

export default async function VendorDashboardPage() {
    const { user } = await requireRole("vendor");
    const overview = await getDashboardOverview({
        role: "vendor",
        email: user.email || "",
        userId: user.id || "",
    });

    return (
        <RoleDashboardOverview
            title="Vendor Overview"
            subtitle="Monitor your kitchen order counts by status and recent 5 orders."
            roleBadge={user.role || "vendor"}
            ordersHref="/dashboard/vendor/orders"
            totalOrders={overview.totalOrders}
            statusCounts={overview.statusCounts}
            recentOrders={overview.recentOrders}
        />
    );
}
