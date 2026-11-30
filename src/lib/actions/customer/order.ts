"use server";

import { revalidatePath } from "next/cache";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { OrderType } from "@/types/OrderType";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function getCustomerOrders(
    customerId?: string,
    customerEmail?: string
): Promise<OrderType[]> {
    if (!customerId && !customerEmail) {
        return [];
    }

    if (API_URL) {
        const params = new URLSearchParams();
        if (customerId) params.set("customerId", customerId);
        else if (customerEmail) params.set("customerEmail", customerEmail);

        try {
            const res = await fetchWithAuth(`${API_URL}/api/orders?${params.toString()}`, {
                cache: "no-store",
            });

            if (res.ok) {
                const data = await res.json().catch(() => null);
                if (Array.isArray(data?.orders)) {
                    return data.orders;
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
        if (customerId && customerEmail) {
            query.$or = [{ customerId }, { customerEmail }];
        } else if (customerId) {
            query.customerId = customerId;
        } else if (customerEmail) {
            query.customerEmail = customerEmail;
        }

        const orders = await db
            .collection("order")
            .find(query)
            .sort({ createdAt: -1, _id: -1 })
            .toArray();

        return orders.map((o) => ({
            ...o,
            _id: String(o._id),
            price: Number(o.price || 0),
        })) as OrderType[];
    } catch (err) {
        console.error("Failed to fetch customer orders from DB:", err);
        return [];
    }
}

export async function cancelOrderAction(orderId: string) {
    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/orders/${orderId}/cancel`, {
                method: "PATCH",
                cache: "no-store",
            });

            const data = await res.json().catch(() => null);
            if (res.ok && data?.success) {
                revalidatePath("/dashboard/customer/orders");
                revalidatePath("/dashboard/customer/my-orders");
                return {
                    success: true,
                    message: data.message || "Order cancelled successfully!",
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
            $set: { status: "cancelled", updatedAt: new Date() },
        });

        if (result.matchedCount > 0) {
            revalidatePath("/dashboard/customer/orders");
            revalidatePath("/dashboard/customer/my-orders");
            return {
                success: true,
                message: "Order cancelled successfully!",
            };
        }
    } catch (err) {
        console.error("Failed to cancel order in DB:", err);
    }

    return {
        success: false,
        message: "Could not cancel order.",
    };
}
