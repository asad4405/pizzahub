"use server";

import { revalidatePath } from "next/cache";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { MenuItemType } from "@/types/CategoryType";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function getAllMenuItemsForAdmin(status = "all") {
    if (API_URL) {
        const query = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
        try {
            const res = await fetchWithAuth(`${API_URL}/api/admin/menu-items${query}`, {
                cache: "no-store",
            });

            if (res.ok) {
                const data = await res.json().catch(() => ({}));
                if (Array.isArray(data?.items)) {
                    return data.items as MenuItemType[];
                }
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const query = status && status !== "all" ? { status: { $regex: new RegExp(`^${status}$`, "i") } } : {};
        const items = await db.collection("menu").find(query).sort({ createdAt: -1 }).toArray();

        return items.map((i) => ({
            ...i,
            _id: String(i._id),
            price: Number(i.price || 0),
        })) as MenuItemType[];
    } catch (err) {
        console.error("Failed to fetch admin menu items from DB:", err);
        return [];
    }
}

export async function updateAdminMenuStatusAction(formData: FormData) {
    const id = String(formData.get("id") || "");
    const status = String(formData.get("status") || "");

    if (!id || !["approved", "rejected"].includes(status)) {
        return { error: "Invalid menu item or status." };
    }

    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/admin/menu-items/${id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ status }),
            });

            const data = await res.json().catch(() => ({}));

            if (res.ok && data.success !== false) {
                revalidatePath("/dashboard/admin/menu");
                revalidatePath("/dashboard/vendor/menu");

                return {
                    success: true,
                    message: data.message || `Menu item marked as ${status}!`,
                };
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const filter = ObjectId.isValid(id)
            ? { $or: [{ _id: new ObjectId(id) }, { id }] }
            : { id };

        await db.collection("menu").updateOne(filter, {
            $set: { status, updatedAt: new Date() },
        });

        revalidatePath("/dashboard/admin/menu");
        revalidatePath("/dashboard/vendor/menu");

        return {
            success: true,
            message: `Menu item marked as ${status}!`,
        };
    } catch (err) {
        console.error("Failed to update admin menu status in DB:", err);
        return { error: "Failed to update menu status." };
    }
}

export async function deleteAdminMenuItemAction(formData: FormData) {
    const id = String(formData.get("id") || "");

    if (!id) {
        return { error: "Invalid menu item." };
    }

    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/admin/menu-items/${id}`, {
                method: "DELETE",
            });

            const data = await res.json().catch(() => ({}));

            if (res.ok && data.success !== false) {
                revalidatePath("/dashboard/admin/menu");
                revalidatePath("/dashboard/vendor/menu");

                return {
                    success: true,
                    message: data.message || "Menu item deleted successfully!",
                };
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const filter = ObjectId.isValid(id)
            ? { $or: [{ _id: new ObjectId(id) }, { id }] }
            : { id };

        await db.collection("menu").deleteOne(filter);

        revalidatePath("/dashboard/admin/menu");
        revalidatePath("/dashboard/vendor/menu");

        return {
            success: true,
            message: "Menu item deleted successfully!",
        };
    } catch (err) {
        console.error("Failed to delete admin menu item in DB:", err);
        return { error: "Failed to delete menu item." };
    }
}
