import { requireRole } from "@/lib/core/server";
import { Receipt, DollarSign, CheckCircle2 } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface TransactionItem {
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
}

async function getTransactionsList() {
    if (!API_URL) {
        return { transactions: [] as TransactionItem[], totalRevenue: 0 };
    }

    const res = await fetch(`${API_URL}/api/admin/transactions`, {
        cache: "no-store",
    });

    if (!res.ok) {
        return { transactions: [] as TransactionItem[], totalRevenue: 0 };
    }

    const data = await res.json().catch(() => null);

    return {
        transactions: Array.isArray(data?.transactions)
            ? (data.transactions as TransactionItem[])
            : [],
        totalRevenue: Number(data?.totalRevenue || 0),
    };
}

export default async function AdminTransactionsPage() {
    await requireRole("admin");
    const { transactions, totalRevenue } = await getTransactionsList();

    return (
        <div className="mx-auto max-w-6xl space-y-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-stone-900">
                        Transactions List
                    </h1>
                    <p className="mt-1 text-sm text-stone-600">
                        Vendor Premium subscription payments recorded in MongoDB.
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-2xs">
                        <span className="block text-xs font-semibold text-stone-500">
                            Total Transactions
                        </span>
                        <span className="text-xl font-extrabold text-stone-900">
                            {transactions.length}
                        </span>
                    </div>

                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 shadow-2xs">
                        <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 uppercase">
                            <DollarSign className="h-3.5 w-3.5" />
                            Total Revenue
                        </span>
                        <span className="text-xl font-extrabold text-emerald-900">
                            ${totalRevenue.toFixed(2)}
                        </span>
                    </div>
                </div>
            </div>

            {transactions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
                    <Receipt className="mx-auto h-8 w-8 text-stone-400" />
                    <p className="mt-2 text-sm font-semibold text-stone-700">
                        No transactions recorded yet.
                    </p>
                    <p className="mt-1 text-xs text-stone-500">
                        Once a vendor completes a $19.99 Premium upgrade, it will appear here.
                    </p>
                </div>
            ) : (
                <ul className="space-y-3">
                    {transactions.map((tx, index) => {
                        const formattedDate = tx.createdAt
                            ? new Date(tx.createdAt).toLocaleDateString("en-CA")
                            : "—";

                        return (
                            <li
                                key={tx._id || tx.stripeSessionId || index}
                                className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs transition hover:border-stone-300 sm:flex-row sm:items-center"
                            >
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-base font-extrabold text-stone-900">
                                            {tx.vendorName || "Vendor"}
                                        </span>
                                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 uppercase">
                                            {tx.plan || "premium"}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 uppercase">
                                            <CheckCircle2 className="h-3 w-3" />
                                            {tx.status || "paid"}
                                        </span>
                                    </div>

                                    <p className="text-xs text-stone-600">
                                        {tx.vendorEmail || "No email"} • Date:{" "}
                                        <span className="font-semibold text-stone-800">
                                            {formattedDate}
                                        </span>
                                    </p>

                                    {tx.stripeSessionId && (
                                        <p className="font-mono text-[11px] text-stone-400 truncate max-w-md">
                                            Session: {tx.stripeSessionId}
                                        </p>
                                    )}
                                </div>

                                <div className="text-left sm:text-right">
                                    <span className="text-xl font-extrabold text-stone-900">
                                        ${Number(tx.amount || 0).toFixed(2)}
                                    </span>
                                    <span className="block text-xs font-semibold text-stone-500 uppercase">
                                        {tx.currency || "USD"}
                                    </span>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}