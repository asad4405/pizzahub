import Link from "next/link";
import { ShieldAlert, ArrowLeft, LayoutDashboard, Pizza } from "lucide-react";
import { getSession } from "@/lib/core/server";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const getDashboardByRole = (role?: string) => {
    const normalized = String(role || "").toLowerCase();
    if (normalized === "admin") return "/dashboard/admin";
    if (normalized === "vendor") return "/dashboard/vendor";
    if (normalized === "customer") return "/dashboard/customer";
    return "/";
};

export default async function UnauthorizedPage() {
    const session = await getSession();
    const user = session?.user as
        | { name?: string; role?: string; isBlocked?: boolean }
        | undefined;

    const dashboardHref = getDashboardByRole(user?.role);

    return (
        <div className="mx-auto flex min-h-[70vh] w-full max-w-6xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
            <div className="w-full max-w-lg rounded-2xl border border-orange-200/90 bg-white p-8 text-center shadow-xs">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                    <ShieldAlert className="h-7 w-7" />
                </div>

                <h1 className="text-2xl font-extrabold text-stone-900">
                    Access Denied
                </h1>

                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                    {user?.isBlocked
                        ? "Your account has been blocked by an administrator. You cannot access protected features right now."
                        : "You do not have permission to view this page or perform this action with your current account role."}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {user && !user.isBlocked && (
                        <Link
                            href={dashboardHref}
                            className={cn(
                                buttonVariants({ variant: "default" }),
                                "h-10 rounded-xl bg-red-600 px-5 text-sm font-bold text-white hover:bg-red-700"
                            )}
                        >
                            <LayoutDashboard className="mr-1.5 h-4 w-4" />
                            Go to My Dashboard
                        </Link>
                    )}

                    <Link
                        href="/menu"
                        className={cn(
                            buttonVariants({ variant: "outline" }),
                            "h-10 rounded-xl border-orange-200 bg-amber-50/60 px-4 text-sm font-bold text-stone-800 hover:bg-amber-100/70"
                        )}
                    >
                        <Pizza className="mr-1.5 h-4 w-4 text-red-600" />
                        Browse Menu
                    </Link>

                    <Link
                        href="/"
                        className={cn(
                            buttonVariants({ variant: "ghost" }),
                            "h-10 rounded-xl px-4 text-sm font-semibold text-stone-600 hover:bg-orange-50 hover:text-red-600"
                        )}
                    >
                        <ArrowLeft className="mr-1.5 h-4 w-4" />
                        Home
                    </Link>
                </div>
            </div>
        </div>
    );
}