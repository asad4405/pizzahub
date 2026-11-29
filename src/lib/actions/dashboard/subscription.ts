"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { stripe } from "@/lib/stripe";
import { requireRole } from "@/lib/core/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function startPremiumCheckoutAction() {
    const { user } = await requireRole("vendor");

    const vendorId = String(user.id || "").trim();
    const vendorEmail = String(user.email || "").trim();
    const vendorName = String(user.name || "").trim();

    if (API_URL) {
        const profileRes = await fetch(
            `${API_URL}/api/vendor/profile?userId=${encodeURIComponent(
                vendorId
            )}&email=${encodeURIComponent(vendorEmail)}`,
            { cache: "no-store" }
        );
        const profileData = profileRes.ok ? await profileRes.json().catch(() => null) : null;
        if (profileData?.profile?.subscriptionPlan === "premium") {
            redirect("/dashboard/vendor/subscription");
        }
    }

    const headersList = await headers();
    const origin =
        headersList.get("origin") ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: vendorEmail || undefined,
        line_items: [
            {
                price_data: {
                    currency: "usd",
                    product_data: {
                        name: "Vendor Premium Plan",
                        description: "Unlimited active menu items",
                    },
                    unit_amount: 1999, 
                },
                quantity: 1,
            },
        ],
        metadata: {
            vendorId,
            vendorEmail,
            vendorName,
            plan: "premium",
        },
        success_url: `${origin}/dashboard/vendor/subscription?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/dashboard/vendor/subscription?canceled=true`,
    });

    if (session.url) {
        redirect(session.url);
    }
}