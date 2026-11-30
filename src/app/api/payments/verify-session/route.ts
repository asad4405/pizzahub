import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { requireRole } from "@/lib/core/server";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function POST(req: Request) {
    try {
        const { user } = await requireRole("vendor");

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

        const txPayload = {
            stripeSessionId: session.id,
            paymentIntentId: String(session.payment_intent || ""),
            vendorId: String(session.metadata?.vendorId || user.id || ""),
            vendorEmail: String(
                session.metadata?.vendorEmail || session.customer_email || user.email || ""
            ),
            vendorName: String(session.metadata?.vendorName || user.name || ""),
            amount: (session.amount_total || 1999) / 100,
            currency: (session.currency || "usd").toUpperCase(),
        };

        if (API_URL) {
            try {
                const backendRes = await fetchWithAuth(`${API_URL}/api/vendor/subscription/confirm`, {
                    method: "POST",
                    body: JSON.stringify(txPayload),
                    cache: "no-store",
                });

                const backendData = await backendRes.json().catch(() => null);

                if (backendRes.ok && backendData?.success) {
                    return NextResponse.json({
                        success: true,
                        message: backendData.message || "Payment confirmed! Your plan is now Premium.",
                    });
                }
            } catch {
                // Fallback to database
            }
        }

        // Direct database fallback
        try {
            const db = await getDb();
            const existingTx = await db.collection("transactions").findOne({
                stripeSessionId: session.id,
            });

            if (!existingTx) {
                await db.collection("transactions").insertOne({
                    ...txPayload,
                    plan: "premium",
                    status: "paid",
                    createdAt: new Date(),
                });
            }

            const vendorFilter = txPayload.vendorEmail
                ? { email: txPayload.vendorEmail.trim() }
                : txPayload.vendorId && ObjectId.isValid(txPayload.vendorId)
                ? { $or: [{ id: txPayload.vendorId }, { _id: new ObjectId(txPayload.vendorId) }] }
                : { id: txPayload.vendorId };

            await db.collection("user").updateOne(vendorFilter, {
                $set: {
                    subscriptionPlan: "premium",
                    upgradedAt: new Date(),
                    updatedAt: new Date(),
                },
            });

            return NextResponse.json({
                success: true,
                message: "Payment confirmed! Your plan is now Premium.",
            });
        } catch (dbErr) {
            console.error("Failed to save transaction in DB:", dbErr);
            return NextResponse.json(
                { success: false, message: "Payment verification failed." },
                { status: 500 }
            );
        }
    } catch (err) {
        const error = err as { message?: string };
        return NextResponse.json(
            { success: false, message: error.message || "Payment verification failed." },
            { status: 500 }
        );
    }
}
