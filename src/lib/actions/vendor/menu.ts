"use server";

import { MenuItemType } from "@/types/CategoryType";
import { revalidatePath } from "next/cache";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function getMyMenuItems(vendorId: string) {
    if (!vendorId) {
        return { items: [] as MenuItemType[], isPremium: false };
    }

    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/menu-items/vendor/${vendorId}`, {
                cache: "no-store",
            });

            if (res.ok) {
                const data = await res.json();
                return {
                    items: (data.items || []) as MenuItemType[],
                    isPremium: Boolean(data.isPremium),
                };
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const items = await db
            .collection("menu")
            .find({ vendorId })
            .sort({ createdAt: -1 })
            .toArray();

        const vendor = await db.collection("user").findOne(
            ObjectId.isValid(vendorId)
                ? { $or: [{ id: vendorId }, { _id: new ObjectId(vendorId) }] }
                : { id: vendorId }
        );

        return {
            items: items.map((i) => ({
                ...i,
                _id: String(i._id),
                price: Number(i.price || 0),
            })) as MenuItemType[],
            isPremium: vendor?.subscriptionPlan === "premium",
        };
    } catch (err) {
        console.error("Failed to fetch vendor menu items from DB:", err);
        return { items: [] as MenuItemType[], isPremium: false };
    }
}

export async function createMenuItemAction(formData: FormData) {
    const vendorId = String(formData.get("vendorId") || "");
    if (!vendorId) {
        return { error: "Vendor not found." };
    }

    const image = String(formData.get("imageUrl") || "").trim();

    const payload = {
        vendorId,
        itemName: String(formData.get("itemName") || "").trim(),
        category: String(formData.get("category") || "Classic").trim(),
        description: String(formData.get("description") || "").trim(),
        price: Number(formData.get("price") || 0),
        location: String(formData.get("location") || "").trim(),
        image,
    };

    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/menu-items`, {
                method: "POST",
                body: JSON.stringify(payload),
            });

            const data = await res.json().catch(() => ({}));

            if (res.ok && data.success) {
                revalidatePath("/dashboard/vendor/menu");
                revalidatePath("/dashboard/vendor/add-menu");

                return {
                    success: true,
                    message: data.message || "Menu item added successfully!",
                    redirectTo: "/dashboard/vendor/menu",
                };
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const vendor = await db.collection("user").findOne(
            ObjectId.isValid(vendorId)
                ? { $or: [{ id: vendorId }, { _id: new ObjectId(vendorId) }] }
                : { id: vendorId }
        );
        const isPremium = vendor?.subscriptionPlan === "premium";

        const activeCount = await db.collection("menu").countDocuments({
            vendorId,
            status: { $in: ["pending", "approved"] },
        });

        if (!isPremium && activeCount >= 3) {
            return { error: "Free plan limit: max 3 active items. Please upgrade to premium." };
        }

        const newItem = {
            ...payload,
            status: "pending",
            createdAt: new Date(),
        };

        await db.collection("menu").insertOne(newItem);

        revalidatePath("/dashboard/vendor/menu");
        revalidatePath("/dashboard/vendor/add-menu");

        return {
            success: true,
            message: "Menu item added successfully!",
            redirectTo: "/dashboard/vendor/menu",
        };
    } catch (err) {
        console.error("Failed to add menu item in DB:", err);
        return { error: "Failed to add menu item." };
    }
}

export async function updateMenuItemAction(formData: FormData) {
    const id = String(formData.get("id") || "");
    const vendorId = String(formData.get("vendorId") || "");
    if (!id || !vendorId) {
        return { error: "Invalid menu item." };
    }

    const image = String(formData.get("imageUrl") || "").trim();

    const payload = {
        vendorId,
        itemName: String(formData.get("itemName") || "").trim(),
        category: String(formData.get("category") || "").trim(),
        price: Number(formData.get("price") || 0),
        location: String(formData.get("location") || "").trim(),
        description: String(formData.get("description") || "").trim(),
        image,
    };

    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/menu-items/${id}`, {
                method: "PATCH",
                body: JSON.stringify(payload),
            });

            const data = await res.json().catch(() => ({}));

            if (res.ok && data.success !== false) {
                revalidatePath("/dashboard/vendor/menu");
                revalidatePath(`/dashboard/vendor/menu/${id}/edit`);

                return {
                    success: true,
                    message: data.message || "Menu item updated successfully!",
                    redirectTo: "/dashboard/vendor/menu",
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
            $set: {
                ...payload,
                updatedAt: new Date(),
            },
        });

        revalidatePath("/dashboard/vendor/menu");
        revalidatePath(`/dashboard/vendor/menu/${id}/edit`);

        return {
            success: true,
            message: "Menu item updated successfully!",
            redirectTo: "/dashboard/vendor/menu",
        };
    } catch (err) {
        console.error("Failed to update menu item in DB:", err);
        return { error: "Failed to update menu item." };
    }
}

export async function toggleMenuStatusAction(formData: FormData) {
    const id = String(formData.get("id") || "");
    const vendorId = String(formData.get("vendorId") || "");
    const nextStatus = String(formData.get("nextStatus") || "inactive");
    if (!id || !vendorId) {
        return { error: "Invalid menu item." };
    }

    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/menu-items/${id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ vendorId, status: nextStatus }),
            });

            const data = await res.json().catch(() => ({}));

            if (res.ok && data.success !== false) {
                revalidatePath("/dashboard/vendor/menu");

                return {
                    success: true,
                    message: data.message || `Menu item marked as ${nextStatus}!`,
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
            $set: { status: nextStatus, updatedAt: new Date() },
        });

        revalidatePath("/dashboard/vendor/menu");

        return {
            success: true,
            message: `Menu item marked as ${nextStatus}!`,
        };
    } catch (err) {
        console.error("Failed to update menu item status in DB:", err);
        return { error: "Failed to update status." };
    }
}

export async function deleteMenuItemAction(formData: FormData) {
    const id = String(formData.get("id") || "");
    const vendorId = String(formData.get("vendorId") || "");
    if (!id || !vendorId) {
        return { error: "Invalid menu item." };
    }

    if (API_URL) {
        try {
            const res = await fetchWithAuth(
                `${API_URL}/api/menu-items/${id}?vendorId=${encodeURIComponent(vendorId)}`,
                {
                    method: "DELETE",
                    body: JSON.stringify({ vendorId }),
                }
            );

            const data = await res.json().catch(() => ({}));

            if (res.ok && data.success !== false) {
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

        revalidatePath("/dashboard/vendor/menu");

        return {
            success: true,
            message: "Menu item deleted successfully!",
        };
    } catch (err) {
        console.error("Failed to delete menu item in DB:", err);
        return { error: "Failed to delete menu item." };
    }
}
