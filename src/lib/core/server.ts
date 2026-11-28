"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export const getSession = async () => {
    const session = await auth.api.getSession({
        headers: await headers(),
    });
    return session;
};

export const requireSession = async () => {
    const session = await getSession();
    const user = session?.user as
        | {
              id?: string;
              name?: string;
              email?: string;
              image?: string;
              role?: string;
              isBlocked?: boolean;
          }
        | undefined;

    if (!session || !user) {
        redirect("/?auth=signin");
    }

    if (user.isBlocked) {
        redirect("/unauthorized");
    }

    return { session, user };
};

export const requireRole = async (role: string) => {
    const { session, user } = await requireSession();
    const currentRole = String(user.role || "customer").toLowerCase();

    if (currentRole !== role.toLowerCase()) {
        redirect("/unauthorized");
    }

    return { session, user };
};