import Link from "next/link";

export default function NotFound() {
    return (
        <main className="min-h-[80vh] flex items-center justify-center bg-[#FAF8F5] px-4 py-14">
            <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 sm:p-10 text-center shadow-sm">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#DC2626] mb-2">
                    Error 404
                </p>

                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900 mb-3">
                    Page Not Found
                </h1>

                <p className="text-sm sm:text-base text-stone-600 leading-relaxed mb-8">
                    The page or link you are looking for may have been moved, renamed, or no longer exists.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <Link
                        href="/"
                        className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-[#DC2626] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] transition-colors"
                    >
                        Back to Home
                    </Link>

                    <Link
                        href="/menu"
                        className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white px-6 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-50 transition-colors"
                    >
                        Browse Menu
                    </Link>
                </div>
            </div>
        </main>
    );
}