"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/auth";
import { OrderType } from "@/types/OrderType";
import { ObjectId } from "mongodb";

// _id is stored as a plain string by Better Auth's MongoDB adapter.
// Build a filter that tries both string _id and ObjectId _id.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildOrderFilter(orderId: string): Record<string, any> {
    if (ObjectId.isValid(orderId) && orderId.length === 24) {
        return { $or: [{ _id: orderId }, { _id: new ObjectId(orderId) }] };
    }
    return { _id: orderId };
}

export async function getAllOrders(): Promise<OrderType[]> {
    try {
        const db = await getDb();
        const orders = await db
            .collection("order")
            .find()
            .sort({ createdAt: -1, _id: -1 })
            .toArray();

        return orders.map((o) => ({
            ...o,
            _id: String(o._id),
            price: Number(o.price || 0),
        })) as OrderType[];
    } catch (err) {
        console.error("Failed to fetch all orders from DB:", err);
        return [];
    }
}

export async function updateAdminOrderStatusAction(
    orderId: string,
    status: "pending" | "accepted" | "preparing" | "delivered" | "cancelled"
) {
    try {
        const db = await getDb();
        const filter = buildOrderFilter(orderId);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = await db.collection("order").updateOne(filter as any, {
            $set: { status, updatedAt: new Date() },
        });

        if (result.matchedCount > 0) {
            revalidatePath("/dashboard/admin/orders");
            return { success: true, message: "Order status updated!" };
        }

        return { success: false, message: "Order not found." };
    } catch (err) {
        console.error("Failed to update order status in DB:", err);
        return { success: false, message: "Failed to update order status." };
    }
}

export async function deleteOrderAction(orderId: string) {
    try {
        const db = await getDb();
        const filter = buildOrderFilter(orderId);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = await db.collection("order").deleteOne(filter as any);

        if (result.deletedCount > 0) {
            revalidatePath("/dashboard/admin/orders");
            return { success: true, message: "Order deleted successfully!" };
        }

        return { success: false, message: "Order not found." };
    } catch (err) {
        console.error("Failed to delete order in DB:", err);
        return { success: false, message: "Failed to delete order." };
    }
}
