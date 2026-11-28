import RoleDashboardOverview from "@/components/shared/dashboard/RoleDashboardOverview";
import { requireRole } from "@/lib/core/server";

async function getVendorOverview(email?: string, userId?: string) {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || (!email && !userId)) {
        return { totalOrders: 0, statusCounts: {}, recentOrders: [] };
    }

    const params = new URLSearchParams({
        role: "vendor",
        email: email || "",
        userId: userId || "",
    });

    const res = await fetch(
        `${apiUrl}/api/dashboard/overview?${params.toString()}`,
        { cache: "no-store" }
    );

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

export default async function VendorDashboardPage() {
    const { user } = await requireRole("vendor");
    const overview = await getVendorOverview(user.email, user.id);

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