"use server";

import { revalidatePath } from "next/cache";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function toggleBlockUserAction(userId: string, isBlocked: boolean) {
    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/users/${encodeURIComponent(userId)}/block`, {
                method: "PATCH",
                body: JSON.stringify({ isBlocked }),
                cache: "no-store",
            });

            const data = await res.json().catch(() => null);

            if (res.ok && data?.success) {
                revalidatePath("/dashboard/admin/users");
                return {
                    success: true,
                    message: data.message || "User status updated.",
                };
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const filter = ObjectId.isValid(userId)
            ? { $or: [{ id: userId }, { _id: new ObjectId(userId) }] }
            : { id: userId };

        await db.collection("user").updateOne(filter, {
            $set: { isBlocked, updatedAt: new Date() },
        });

        revalidatePath("/dashboard/admin/users");
        return {
            success: true,
            message: `User ${isBlocked ? "blocked" : "unblocked"} successfully.`,
        };
    } catch (err) {
        console.error("Failed to update user block status in DB:", err);
        return {
            success: false,
            message: "Failed to update block status.",
        };
    }
}

export async function deleteUserAction(userId: string) {
    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/users/${encodeURIComponent(userId)}`, {
                method: "DELETE",
                cache: "no-store",
            });

            const data = await res.json().catch(() => null);

            if (res.ok && data?.success) {
                revalidatePath("/dashboard/admin/users");
                return {
                    success: true,
                    message: data.message || "User deleted.",
                };
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const filter = ObjectId.isValid(userId)
            ? { $or: [{ id: userId }, { _id: new ObjectId(userId) }] }
            : { id: userId };

        await db.collection("user").deleteOne(filter);

        revalidatePath("/dashboard/admin/users");
        return {
            success: true,
            message: "User deleted successfully.",
        };
    } catch (err) {
        console.error("Failed to delete user in DB:", err);
        return {
            success: false,
            message: "Failed to delete user.",
        };
    }
}
