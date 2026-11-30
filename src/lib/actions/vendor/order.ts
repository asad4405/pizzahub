"use server";

import { revalidatePath } from "next/cache";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { OrderType } from "@/types/OrderType";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function getVendorOrders(vendorId?: string): Promise<OrderType[]> {
    if (!vendorId) {
        return [];
    }

    if (API_URL) {
        const params = new URLSearchParams({ vendorId });

        try {
            const res = await fetchWithAuth(`${API_URL}/api/orders?${params.toString()}`, {
                cache: "no-store",
            });

            if (res.ok) {
                const data = await res.json().catch(() => null);
                const list = Array.isArray(data?.orders) ? data.orders : [];
                return list.filter((order: OrderType) => order.vendorId === vendorId);
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const orders = await db
            .collection("order")
            .find({ vendorId })
            .sort({ createdAt: -1, _id: -1 })
            .toArray();

        return orders.map((o) => ({
            ...o,
            _id: String(o._id),
            price: Number(o.price || 0),
        })) as OrderType[];
    } catch (err) {
        console.error("Failed to fetch vendor orders from DB:", err);
        return [];
    }
}

export async function updateOrderStatusAction(
    orderId: string,
    status: "pending" | "accepted" | "preparing" | "delivered" | "cancelled"
) {
    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/orders/${orderId}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status }),
                cache: "no-store",
            });

            const data = await res.json().catch(() => null);

            if (res.ok && data?.success) {
                revalidatePath("/dashboard/vendor/orders");
                return {
                    success: true,
                    message: data.message || "Order status updated!",
                };
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const filter = ObjectId.isValid(orderId)
            ? { $or: [{ _id: new ObjectId(orderId) }, { id: orderId }] }
            : { id: orderId };

        const result = await db.collection("order").updateOne(filter, {
            $set: { status, updatedAt: new Date() },
        });

        if (result.matchedCount > 0) {
            revalidatePath("/dashboard/vendor/orders");
            return {
                success: true,
                message: "Order status updated!",
            };
        }
    } catch (err) {
        console.error("Failed to update vendor order status in DB:", err);
    }

    return {
        success: false,
        message: "Failed to update order status.",
    };
}
