import RoleDashboardOverview from "@/components/shared/dashboard/RoleDashboardOverview";
import { requireRole } from "@/lib/core/server";

async function getCustomerOverview(email?: string, userId?: string) {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || (!email && !userId)) {
        return { totalOrders: 0, statusCounts: {}, recentOrders: [] };
    }

    const params = new URLSearchParams({
        role: "customer",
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

export default async function CustomerDashboardPage() {
    const { user } = await requireRole("customer");
    const overview = await getCustomerOverview(user.email, user.id);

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