import Link from "next/link";
import {
    Check,
    Crown,
    Sparkles,
    CheckCircle2,
    Info,
    ShieldCheck,
    UtensilsCrossed,
    Calendar,
    CreditCard,
} from "lucide-react";
import { requireRole } from "@/lib/core/server";
import { startPremiumCheckoutAction } from "@/lib/actions/dashboard/subscription";
import CheckoutSubmitButton from "@/components/dashboard/vendor/CheckoutSubmitButton";
import { stripe } from "@/lib/stripe";
import { getDb } from "@/lib/auth";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { ObjectId } from "mongodb";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function getVendorSubscriptionInfo(
    vendorId: string,
    email?: string,
    sessionId?: string
) {
    const db = await getDb();
    const vendorEmail = (email || "").trim();

    if (sessionId) {
        try {
            const session = await stripe.checkout.sessions.retrieve(sessionId);

            if (session.payment_status === "paid") {
                const vendorFilter = ObjectId.isValid(vendorId)
                    ? { $or: [{ id: vendorId }, { _id: new ObjectId(vendorId) }, ...(vendorEmail ? [{ email: vendorEmail }] : [])] }
                    : { $or: [{ id: vendorId }, ...(vendorEmail ? [{ email: vendorEmail }] : [])] };

                await db.collection("user").updateOne(vendorFilter, {
                    $set: {
                        subscriptionPlan: "premium",
                        upgradedAt: new Date(),
                        updatedAt: new Date(),
                    },
                });

                const existingTx = await db.collection("transactions").findOne({
                    stripeSessionId: sessionId,
                });

                if (!existingTx) {
                    await db.collection("transactions").insertOne({
                        stripeSessionId: sessionId,
                        paymentIntentId: String(session.payment_intent || ""),
                        vendorId,
                        vendorEmail,
                        plan: "premium",
                        amount: Number(((session.amount_total || 1999) / 100).toFixed(2)),
                        currency: String(session.currency || "usd").toUpperCase(),
                        status: "paid",
                        createdAt: new Date(),
                    });
                }

                if (API_URL) {
                    fetchWithAuth(`${API_URL}/api/vendor/subscription/confirm`, {
                        method: "POST",
                        body: JSON.stringify({
                            stripeSessionId: sessionId,
                            vendorId,
                            vendorEmail,
                        }),
                    }).catch(() => null);
                }
            }
        } catch (err) {
            console.error("Error verifying Stripe session on subscription page:", err);
        }
    }

    const userFilter = ObjectId.isValid(vendorId)
        ? { $or: [{ id: vendorId }, { _id: new ObjectId(vendorId) }, ...(vendorEmail ? [{ email: vendorEmail }] : [])] }
        : { $or: [{ id: vendorId }, ...(vendorEmail ? [{ email: vendorEmail }] : [])] };

    const userDoc = await db.collection("user").findOne(userFilter);
    const isPremium = userDoc?.subscriptionPlan === "premium";

    const activeCount = await db.collection("menu").countDocuments({
        vendorId,
        status: { $in: ["pending", "approved"] },
    });

    const plan = isPremium ? ("premium" as const) : ("free" as const);
    const upgradedAt = userDoc?.upgradedAt || null;

    return { plan, activeCount, upgradedAt };
}

export default async function VendorSubscriptionPage({
    searchParams,
}: {
    searchParams: Promise<{
        upgraded?: string;
        canceled?: string;
        session_id?: string;
    }>;
}) {
    const { user } = await requireRole("vendor");
    const params = await searchParams;

    const vendorId = String(user.id || "");
    const { plan, activeCount, upgradedAt } = await getVendorSubscriptionInfo(
        vendorId,
        user.email,
        params.session_id
    );
    const isPremium = plan === "premium";

    return (
        <div className="mx-auto max-w-5xl space-y-6 p-6">
            <div>
                <h1 className="text-2xl font-extrabold text-stone-900">
                    Subscription & Membership
                </h1>
                <p className="mt-1 text-sm text-stone-600">
                    {isPremium
                        ? "Your Premium plan is active. Enjoy unlimited menu items."
                        : "Free plan allows up to 3 active menu items. Upgrade to Premium for unlimited items."}
                </p>
            </div>

            {params.upgraded === "true" && (
                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                        {isPremium
                            ? "Payment verified successfully! Your Premium Plan is now active."
                            : "Payment completed! Updating your membership..."}
                    </span>
                </div>
            )}

            {params.canceled === "true" && !isPremium && (
                <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800">
                    <Info className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>Checkout was canceled. No charge was made.</span>
                </div>
            )}

            {isPremium ? (
                <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-amber-50/40 p-7 shadow-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-6">
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs">
                                <Crown className="h-6 w-6" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-xl font-extrabold text-stone-900">
                                        Vendor Premium Plan
                                    </h2>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        Purchased & Active
                                    </span>
                                </div>
                                <p className="mt-1 text-sm text-stone-600">
                                    Lifetime access • No recurring monthly charges
                                </p>
                            </div>
                        </div>

                        <Link
                            href="/dashboard/vendor/add-menu"
                            className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-stone-800"
                        >
                            <UtensilsCrossed className="h-4 w-4" />
                            Add New Menu Item
                        </Link>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
                            <span className="text-xs font-semibold text-stone-500">
                                Menu Item Limit
                            </span>
                            <p className="mt-1 text-lg font-extrabold text-stone-900">
                                {activeCount} / Unlimited
                            </p>
                        </div>

                        <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-stone-500">
                                <CreditCard className="h-3.5 w-3.5" />
                                Amount Paid
                            </span>
                            <p className="mt-1 text-lg font-extrabold text-stone-900">
                                $19.99 USD{" "}
                                <span className="text-xs font-medium text-emerald-600">
                                    (Paid)
                                </span>
                            </p>
                        </div>

                        <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-stone-500">
                                <Calendar className="h-3.5 w-3.5" />
                                Activated On
                            </span>
                            <p className="mt-1 text-lg font-extrabold text-stone-900">
                                {upgradedAt
                                    ? new Date(upgradedAt).toLocaleDateString("en-CA")
                                    : "Active"}
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 rounded-2xl border border-emerald-100 bg-white/80 p-5">
                        <h3 className="text-sm font-bold text-stone-900">
                            Included Benefits
                        </h3>
                        <ul className="mt-3 grid grid-cols-1 gap-2.5 text-sm text-stone-700 sm:grid-cols-2">
                            <li className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-emerald-600" />
                                Unlimited active pizza & menu items
                            </li>
                            <li className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-emerald-600" />
                                Full order & kitchen dashboard access
                            </li>
                            <li className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-emerald-600" />
                                Priority storefront visibility
                            </li>
                            <li className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-emerald-600" />
                                One-time payment (no renewal needed)
                            </li>
                        </ul>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-orange-300 bg-amber-50/40 p-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-extrabold text-stone-900">Free Plan</h2>
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                                Current Plan
                            </span>
                        </div>
                        <p className="mt-2 text-3xl font-extrabold text-stone-900">
                            $0 <span className="text-xs font-medium text-stone-500">/ forever</span>
                        </p>
                        <p className="mt-1 text-xs text-stone-600">
                            Active Menu Items:{" "}
                            <span className="font-bold text-stone-900">{activeCount} / 3</span>
                        </p>

                        <ul className="mt-5 space-y-2.5 text-sm text-stone-700">
                            <li className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-emerald-600" />
                                Up to 3 active menu items
                            </li>
                            <li className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-emerald-600" />
                                Order & kitchen management
                            </li>
                        </ul>
                    </div>

                    <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-xs">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Crown className="h-5 w-5 text-amber-500" />
                                <h2 className="text-lg font-extrabold text-stone-900">
                                    Premium Plan
                                </h2>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
                                <Sparkles className="h-3.5 w-3.5" />
                                Unlimited
                            </span>
                        </div>

                        <p className="mt-2 text-3xl font-extrabold text-stone-900">
                            $19.99 <span className="text-xs font-medium text-stone-500">/ one-time</span>
                        </p>
                        <p className="mt-1 text-xs text-stone-600">
                            Active Menu Items:{" "}
                            <span className="font-bold text-stone-900">
                                {activeCount} / Unlimited
                            </span>
                        </p>

                        <ul className="mt-5 space-y-2.5 text-sm text-stone-700">
                            <li className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-emerald-600" />
                                <strong>Unlimited</strong> active menu items
                            </li>
                            <li className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-emerald-600" />
                                Hosted Stripe Checkout payment
                            </li>
                        </ul>

                        <div className="mt-6">
                            <form action={startPremiumCheckoutAction}>
                                <CheckoutSubmitButton />
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
