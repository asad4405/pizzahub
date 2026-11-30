"use server";

import { revalidatePath } from "next/cache";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function updateCustomerProfileAction(payload: {
    userId?: string;
    email?: string;
    name: string;
    phone?: string;
    address?: string;
    image?: string;
}) {
    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/customer/profile`, {
                method: "PATCH",
                body: JSON.stringify(payload),
                cache: "no-store",
            });

            const data = await res.json().catch(() => null);

            if (res.ok && data?.success) {
                revalidatePath("/profile/customer");
                return {
                    success: true,
                    message: data.message || "Profile updated successfully!",
                };
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const filter = payload.email
            ? { email: payload.email.trim() }
            : payload.userId && ObjectId.isValid(payload.userId)
            ? { $or: [{ id: payload.userId }, { _id: new ObjectId(payload.userId) }] }
            : { id: payload.userId };

        await db.collection("user").updateOne(filter, {
            $set: {
                name: payload.name,
                phone: payload.phone || "",
                address: payload.address || "",
                image: payload.image || "",
                updatedAt: new Date(),
            },
        });

        revalidatePath("/profile/customer");
        return {
            success: true,
            message: "Profile updated successfully!",
        };
    } catch (err) {
        console.error("Failed to update customer profile in DB:", err);
        return {
            success: false,
            message: "Failed to update profile.",
        };
    }
}
