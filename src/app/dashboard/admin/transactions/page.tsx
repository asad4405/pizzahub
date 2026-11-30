import { CreditCard, DollarSign, ShieldCheck } from "lucide-react";
import { requireRole } from "@/lib/core/server";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { getDb } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type TransactionItem = {
    _id?: string;
    stripeSessionId?: string;
    paymentIntentId?: string;
    vendorId?: string;
    vendorEmail?: string;
    vendorName?: string;
    plan?: string;
    amount?: number;
    currency?: string;
    status?: string;
    createdAt?: string;
};

async function getTransactionsData() {
    if (API_URL) {
        try {
            const res = await fetchWithAuth(`${API_URL}/api/admin/transactions`, {
                cache: "no-store",
            });

            if (res.ok) {
                const data = await res.json().catch(() => null);
                if (data && (Array.isArray(data.transactions) || typeof data.totalRevenue === "number")) {
                    return {
                        transactions: Array.isArray(data?.transactions)
                            ? (data.transactions as TransactionItem[])
                            : [],
                        totalRevenue: Number(data?.totalRevenue || 0),
                    };
                }
            }
        } catch {
            // Fallback to database
        }
    }

    try {
        const db = await getDb();
        const txs = await db.collection("transactions").find().sort({ createdAt: -1 }).toArray();
        const totalRevenue = txs.reduce((acc, t) => acc + Number(t.amount || 0), 0);
        return {
            transactions: txs.map((t) => ({
                ...t,
                _id: String(t._id),
                amount: Number(t.amount || 0),
            })) as TransactionItem[],
            totalRevenue,
        };
    } catch {
        return { transactions: [] as TransactionItem[], totalRevenue: 0 };
    }
}

export default async function AdminTransactionsPage() {
    await requireRole("admin");
    const { transactions, totalRevenue } = await getTransactionsData();

    return (
        <div className="mx-auto max-w-6xl space-y-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-stone-900">
                        Subscription Transactions
                    </h1>
                    <p className="mt-1 text-sm text-stone-600">
                        Verified Stripe payments recorded via webhook. Records are read-only.
                    </p>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3">
                    <DollarSign className="h-5 w-5 text-emerald-700" />
                    <div>
                        <p className="text-xs font-semibold text-emerald-700">Total Revenue</p>
                        <p className="text-lg font-extrabold text-stone-900">
                            ${totalRevenue.toFixed(2)} USD
                        </p>
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-xs">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-stone-200 bg-stone-50 text-xs font-bold uppercase text-stone-600">
                        <tr>
                            <th className="px-4 py-3.5">Vendor</th>
                            <th className="px-4 py-3.5">Plan</th>
                            <th className="px-4 py-3.5">Amount</th>
                            <th className="px-4 py-3.5">Status</th>
                            <th className="px-4 py-3.5">Session ID</th>
                            <th className="px-4 py-3.5">Date</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                        {transactions.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                                    No transactions found yet.
                                </td>
                            </tr>
                        ) : (
                            transactions.map((tx: TransactionItem, idx: number) => (
                                <tr
                                    key={tx._id || tx.stripeSessionId || idx}
                                    className="hover:bg-stone-50/70"
                                >
                                    <td className="px-4 py-3.5">
                                        <p className="font-bold text-stone-900">
                                            {tx.vendorName || "Vendor"}
                                        </p>
                                        <p className="text-xs text-stone-500">
                                            {tx.vendorEmail || "—"}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3.5 font-semibold capitalize text-stone-800">
                                        {tx.plan || "premium"}
                                    </td>
                                    <td className="px-4 py-3.5 font-bold text-stone-900">
                                        ${Number(tx.amount || 0).toFixed(2)} {tx.currency || "USD"}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold capitalize text-emerald-800">
                                            <ShieldCheck className="h-3.5 w-3.5" />
                                            {tx.status || "paid"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3.5 font-mono text-xs text-stone-600">
                                        <span className="inline-flex items-center gap-1">
                                            <CreditCard className="h-3.5 w-3.5 text-stone-400" />
                                            {tx.stripeSessionId || "—"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3.5 text-xs text-stone-600">
                                        {tx.createdAt
                                            ? new Date(tx.createdAt).toLocaleDateString("en-CA")
                                            : "—"}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}