export default function Loading() {
    return (
        <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-base-100">
            <div className="flex flex-col items-center gap-4 text-center">
                <span className="loading loading-spinner loading-lg text-primary" />
                <div className="space-y-1">
                    <p className="text-sm font-medium text-base-content">
                        Loading PizzaHub...
                    </p>
                    <p className="text-xs text-base-content/60">
                        Please wait a moment
                    </p>
                </div>
            </div>
        </div>
    );
}