"use server";

import { redirect } from "next/navigation";
import { stripe } from "@/lib/stripe";
import { requireRole } from "@/lib/core/server";

function getAppUrl() {
    const raw = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").trim();
    if (!raw) return "http://localhost:3000";
    if (/^https?:\/\//i.test(raw)) return raw.replace(/\/+$/, "");
    const scheme = raw.startsWith("localhost") || raw.startsWith("127.0.0.1") ? "http" : "https";
    return `${scheme}://${raw.replace(/\/+$/, "")}`;
}

export async function startPremiumCheckoutAction() {
    const { user } = await requireRole("vendor");
    const appUrl = getAppUrl();

    const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: user.email || undefined,
        line_items: [
            {
                price_data: {
                    currency: "usd",
                    product_data: {
                        name: "PizzaHub Vendor Premium Plan",
                        description: "Unlimited active menu items & featured vendor benefits",
                    },
                    unit_amount: 1999, 
                },
                quantity: 1,
            },
        ],
        metadata: {
            vendorId: String(user.id || ""),
            vendorEmail: String(user.email || ""),
            vendorName: String(user.name || ""),
        },
        success_url: `${appUrl}/dashboard/vendor/subscription?upgraded=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/dashboard/vendor/subscription?canceled=true`,
    });

    if (!session.url) {
        throw new Error("Failed to create Stripe Checkout session");
    }

    redirect(session.url);
}