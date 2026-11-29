import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { stripe } from "@/lib/stripe";
import { requireRole } from "@/lib/core/server";

export async function POST(req: Request) {
    try {
        const { user } = await requireRole("vendor");
        const headersList = await headers();
        const origin =
            headersList.get("origin") ||
            process.env.NEXT_PUBLIC_APP_URL;

        const body = await req.json().catch(() => ({}));
        const vendorId = String(body.vendorId || user.id || "").trim();
        const vendorEmail = String(body.vendorEmail || user.email || "").trim();
        const vendorName = String(body.vendorName || user.name || "").trim();

        const session = await stripe.checkout.sessions.create({
            line_items: [
                {
                    price_data: {
                        currency: "usd",
                        product_data: {
                            name: "Vendor Premium Plan",
                            description: "Unlimited active menu items",
                        },
                        unit_amount: 1999, // $19.99
                    },
                    quantity: 1,
                },
            ],
            mode: "payment",
            customer_email: vendorEmail || undefined,
            metadata: {
                vendorId,
                vendorEmail,
                vendorName,
                plan: "premium",
            },
            success_url: `${origin}/dashboard/vendor/subscription?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/dashboard/vendor/subscription?canceled=true`,
        });

        return NextResponse.json({
            success: true,
            id: session.id,
            url: session.url,
        });
    } catch (err) {
        const error = err as { message?: string; statusCode?: number };
        return NextResponse.json(
            {
                success: false,
                message: error.message || "Failed to create checkout session.",
            },
            { status: error.statusCode || 500 }
        );
    }
}