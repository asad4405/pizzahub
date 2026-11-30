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

export async function getCustomerOrders(
    customerId?: string,
    customerEmail?: string
): Promise<OrderType[]> {
    if (!customerId && !customerEmail) return [];

    try {
        const db = await getDb();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    try {
        const db = await getDb();
        const filter = buildOrderFilter(orderId);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = await db.collection("order").updateOne(filter as any, {
            $set: { status: "cancelled", updatedAt: new Date() },
        });

        if (result.matchedCount > 0) {
            revalidatePath("/dashboard/customer/orders");
            revalidatePath("/dashboard/customer/my-orders");
            return { success: true, message: "Order cancelled successfully!" };
        }

        return { success: false, message: "Order not found." };
    } catch (err) {
        console.error("Failed to cancel order in DB:", err);
        return { success: false, message: "Could not cancel order." };
    }
}
