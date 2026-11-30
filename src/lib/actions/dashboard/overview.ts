"use server";

import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { OrderType } from "@/types/OrderType";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const getDashboardOverview = async ({
    role,
    email = "",
    userId = "",
}: {
    role: "admin" | "vendor" | "customer";
    email?: string;
    userId?: string;
}) => {
    if (API_URL) {
        const params = new URLSearchParams({
            role,
            email,
            userId,
        });

        try {
            const res = await fetchWithAuth(
                `${API_URL}/api/dashboard/overview?${params.toString()}`,
                { cache: "no-store" }
            );

            if (res.ok) {
                const data = await res.json().catch(() => null);
                if (data && (typeof data.totalOrders === "number" || data.statusCounts)) {
                    return {
                        totalOrders: data.totalOrders || 0,
                        statusCounts: data.statusCounts || {},
                        recentOrders: data.recentOrders || [],
                    };
                }
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const query: Record<string, any> = {};

        if (role === "admin") {
            // all orders
        } else if (role === "vendor") {
            if (userId) query.vendorId = userId;
        } else if (role === "customer") {
            if (userId && email) {
                query.$or = [{ customerId: userId }, { customerEmail: email }];
            } else if (userId) {
                query.customerId = userId;
            } else if (email) {
                query.customerEmail = email;
            }
        }

        const orders = await db
            .collection("order")
            .find(query)
            .sort({ createdAt: -1, _id: -1 })
            .toArray();

        const totalOrders = orders.length;
        const statusCounts: Record<string, number> = {};

        for (const order of orders) {
            const st = String(order.status || "pending").toLowerCase();
            statusCounts[st] = (statusCounts[st] || 0) + 1;
        }

        const recentOrders = orders.slice(0, 5).map((o) => ({
            ...o,
            _id: String(o._id),
            price: Number(o.price || 0),
        })) as OrderType[];

        return {
            totalOrders,
            statusCounts,
            recentOrders,
        };
    } catch (err) {
        console.error("Failed to compute dashboard overview from DB:", err);
        return {
            totalOrders: 0,
            statusCounts: {},
            recentOrders: [],
        };
    }
};
