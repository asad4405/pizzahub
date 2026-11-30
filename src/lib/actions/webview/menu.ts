"use server";

import { getDb } from "@/lib/auth";
import { MenuItemType } from "@/types/CategoryType";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function getFeaturedMenuItems(): Promise<MenuItemType[]> {
    if (API_URL) {
        try {
            const res = await fetch(`${API_URL}/api/menu-items`, {
                cache: "no-store",
            });

            if (res.ok) {
                const data = await res.json().catch(() => ({}));
                const items: MenuItemType[] = Array.isArray(data?.items) ? data.items : [];
                return items.filter((item) => item.status === "approved").slice(0, 6);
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
            .find({ status: { $regex: /^approved$/i } })
            .sort({ createdAt: -1 })
            .limit(6)
            .toArray();

        return items.map((i) => ({
            ...i,
            _id: String(i._id),
            price: Number(i.price || 0),
        })) as MenuItemType[];
    } catch {
        return [];
    }
}

export async function getApprovedMenuItems(params?: {
    search?: string;
    category?: string;
    location?: string;
    sort?: string;
}): Promise<MenuItemType[]> {
    if (API_URL) {
        const searchParams = new URLSearchParams();
        if (params?.search) searchParams.set("search", params.search);
        if (params?.category) searchParams.set("category", params.category);
        if (params?.location) searchParams.set("location", params.location);
        if (params?.sort) searchParams.set("sort", params.sort);

        const queryString = searchParams.toString();
        const url = queryString
            ? `${API_URL}/api/menu-items?${queryString}`
            : `${API_URL}/api/menu-items`;

        try {
            const res = await fetch(url, {
                cache: "no-store",
            });

            if (res.ok) {
                const data = await res.json().catch(() => ({}));
                const items: MenuItemType[] = Array.isArray(data?.items) ? data.items : [];
                return items.filter((item) => item.status === "approved");
            }
        } catch {
            // Fallback to database
        }
    }

    // Direct database fallback
    try {
        const db = await getDb();
        const query: Record<string, any> = { status: { $regex: /^approved$/i } };

        if (params?.category && params.category !== "all") {
            query.category = params.category;
        }

        if (params?.location && params.location !== "all") {
            query.location = { $regex: params.location, $options: "i" };
        }

        if (params?.search && params.search.trim() !== "") {
            const term = params.search.trim();
            query.$or = [
                { itemName: { $regex: term, $options: "i" } },
                { description: { $regex: term, $options: "i" } },
            ];
        }

        const sortOption: Record<string, 1 | -1> = {};
        if (params?.sort === "price_asc") {
            sortOption.price = 1;
        } else if (params?.sort === "price_desc") {
            sortOption.price = -1;
        } else {
            sortOption.createdAt = -1;
        }

        const items = await db.collection("menu").find(query).sort(sortOption).toArray();

        return items.map((i) => ({
            ...i,
            _id: String(i._id),
            price: Number(i.price || 0),
        })) as MenuItemType[];
    } catch {
        return [];
    }
}

// menu details page
export async function getMenuItemById(id: string): Promise<MenuItemType | null> {
    if (!id) return null;

    if (API_URL) {
        try {
            const res = await fetch(`${API_URL}/api/menu-items/${id}`, {
                cache: "no-store",
            });

            if (res.ok) {
                const data = await res.json().catch(() => null);
                const item: MenuItemType | null = data?.item ?? data?.data ?? data ?? null;
                if (item && item._id && (!item.status || item.status === "approved")) {
                    return item;
                }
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

        const item = await db.collection("menu").findOne(filter);
        if (!item) return null;

        return {
            ...item,
            _id: String(item._id),
            price: Number(item.price || 0),
        } as MenuItemType;
    } catch {
        return null;
    }
}
