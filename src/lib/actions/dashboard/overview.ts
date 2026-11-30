"use server";

import { fetchWithAuth } from "@/lib/fetchWithAuth";

export const getDashboardOverview = async ({
    role,
    email = "",
    userId = "",
}: {
    role: "admin" | "vendor" | "customer";
    email?: string;
    userId?: string;
}) => {
    const params = new URLSearchParams({
        role,
        email,
        userId,
    });

    const res = await fetchWithAuth(
        `${process.env.NEXT_PUBLIC_API_URL}/api/dashboard/overview?${params.toString()}`,
        { cache: "no-store" }
    );

    if (!res.ok) {
        return {
            totalOrders: 0,
            statusCounts: {},
            recentOrders: [],
        };
    }

    const data = await res.json();
    return {
        totalOrders: data.totalOrders || 0,
        statusCounts: data.statusCounts || {},
        recentOrders: data.recentOrders || [],
    };
};