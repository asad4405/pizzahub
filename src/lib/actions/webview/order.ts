"use server";

import { requireRole } from "@/lib/core/server";
import { OrderType } from "@/types/OrderType";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function createOrderAction(orderData: OrderType) {
    if (!API_URL) {
        return { success: false, message: "API URL is not configured." };
    }

    const { user } = await requireRole("customer");

    if (user.isBlocked) {
        return {
            success: false,
            message: "Your account is blocked. You cannot place orders.",
        };
    }

    const payload: OrderType = {
        ...orderData,
        customerId: user.id,
        customerName: user.name,
        customerEmail: user.email,
        customerRole: user.role,
    };

    const res = await fetch(`${API_URL}/api/orders`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.success) {
        return {
            success: false,
            message: data?.message || "Failed to place order. Please try again.",
        };
    }

    return {
        success: true,
        order: data.order ?? data.data ?? null,
        message: "Order placed successfully!",
    };
}