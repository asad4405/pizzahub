import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { requireRole } from "@/lib/core/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function POST(req: Request) {
    try {
        const { user } = await requireRole("vendor");

        if (!API_URL) {
            return NextResponse.json(
                { success: false, message: "NEXT_PUBLIC_API_URL is not configured." },
                { status: 500 }
            );
        }

        const { sessionId } = await req.json().catch(() => ({}));

        if (!sessionId) {
            return NextResponse.json(
                { success: false, message: "Session ID is required." },
                { status: 400 }
            );
        }

        const session = await stripe.checkout.sessions.retrieve(String(sessionId));

        if (session.payment_status !== "paid") {
            return NextResponse.json(
                { success: false, message: "Payment is not completed yet." },
                { status: 400 }
            );
        }

        const backendRes = await fetch(`${API_URL}/api/vendor/subscription/confirm`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                stripeSessionId: session.id,
                paymentIntentId: String(session.payment_intent || ""),
                vendorId: String(session.metadata?.vendorId || user.id || ""),
                vendorEmail: String(
                    session.metadata?.vendorEmail || session.customer_email || user.email || ""
                ),
                vendorName: String(session.metadata?.vendorName || user.name || ""),
                amount: (session.amount_total || 1999) / 100,
                currency: (session.currency || "usd").toUpperCase(),
            }),
            cache: "no-store",
        });

        const backendData = await backendRes.json().catch(() => null);

        if (!backendRes.ok || !backendData?.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: backendData?.message || "Failed to save transaction in backend.",
                },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: backendData.message || "Payment confirmed! Your plan is now Premium.",
        });
    } catch (err) {
        const error = err as { message?: string };
        return NextResponse.json(
            { success: false, message: error.message || "Payment verification failed." },
            { status: 500 }
        );
    }
}