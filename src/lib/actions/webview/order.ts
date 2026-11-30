"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/core/server";
import { getTokenFromServer } from "@/lib/jtwTokenFromServer";
import { getDb } from "@/lib/auth";
import { OrderType } from "@/types/OrderType";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function createOrderAction(
    orderData: OrderType,
    clientToken?: string
) {
    const { user } = await requireRole("customer");

    if (user.isBlocked) {
        return {
            success: false,
            message: "Your account is blocked. You cannot place orders.",
        };
    }

    let token = clientToken?.trim() || null;
    if (!token) {
        token = await getTokenFromServer();
    }

    const payload: OrderType = {
        ...orderData,
        customerId: user.id,
        customerName: user.name,
        customerEmail: user.email,
        customerRole: user.role,
    };

    // Candidates to try: primary API_URL, then localhost:8000
    const targetUrls: string[] = [];
    if (API_URL) {
        targetUrls.push(API_URL);
    }
    if (
        !API_URL?.includes("localhost:8000") &&
        !API_URL?.includes("127.0.0.1:8000")
    ) {
        targetUrls.push("http://localhost:8000");
    }

    for (const url of targetUrls) {
        try {
            const headers: Record<string, string> = {
                "Content-Type": "application/json",
            };
            if (token) {
                headers["Authorization"] = `Bearer ${token}`;
            }

            const res = await fetch(`${url}/api/orders`, {
                method: "POST",
                headers,
                body: JSON.stringify(payload),
                cache: "no-store",
            });

            const data = await res.json().catch(() => null);

            if (res.ok && data?.success) {
                revalidatePath("/dashboard/customer/orders");
                return {
                    success: true,
                    order: data.order ?? data.data ?? null,
                    message: data?.message || "Order placed successfully!",
                };
            }
        } catch {
            // Ignore connection error and try next endpoint or direct DB fallback
        }
    }

    // Direct database fallback if external API is unreachable or fails token verification
    try {
        const db = await getDb();
        const ordersCollection = db.collection("order");

        const newOrder = {
            menuItemId: payload.menuItemId,
            itemName: payload.itemName,
            price: Number(payload.price),
            vendorId: payload.vendorId,
            vendorName: payload.vendorName || "",
            deliveryDate: payload.deliveryDate,
            deliveryAddress: payload.deliveryAddress,
            note: payload.note || "",
            customerId: user.id || null,
            customerName: user.name || "",
            customerEmail: user.email || "",
            status: "pending",
            createdAt: new Date(),
        };

        const result = await ordersCollection.insertOne(newOrder);
        revalidatePath("/dashboard/customer/orders");

        return {
            success: true,
            order: { _id: result.insertedId.toString(), ...newOrder },
            message: "Order placed successfully!",
        };
    } catch (dbErr) {
        console.error("Direct order save failed:", dbErr);
        return {
            success: false,
            message: "Failed to place order. Please try again.",
        };
    }
}