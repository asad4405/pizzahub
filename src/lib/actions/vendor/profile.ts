"use server";

import { revalidatePath } from "next/cache";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function updateVendorProfileAction(payload: {
    userId?: string;
    email?: string;
    name: string;
    businessName?: string;
    phone?: string;
    address?: string;
    description?: string;
    image?: string;
}) {
    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/vendor/profile`, {
                method: "PATCH",
                body: JSON.stringify(payload),
                cache: "no-store",
            });

            const data = await res.json().catch(() => null);

            if (res.ok && data?.success) {
                revalidatePath("/profile/vendor");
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
                businessName: payload.businessName || "",
                vendorName: payload.businessName || "",
                phone: payload.phone || "",
                address: payload.address || "",
                description: payload.description || "",
                image: payload.image || "",
                updatedAt: new Date(),
            },
        });

        revalidatePath("/profile/vendor");
        return {
            success: true,
            message: "Profile updated successfully!",
        };
    } catch (err) {
        console.error("Failed to update vendor profile in DB:", err);
        return {
            success: false,
            message: "Failed to update profile.",
        };
    }
}
