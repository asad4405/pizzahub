"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CheckoutSubmitButton() {
    const { pending } = useFormStatus();

    return (
        <Button
            type="submit"
            disabled={pending}
            className="h-11 w-full cursor-pointer rounded-xl bg-red-600 font-bold text-white hover:bg-red-700"
        >
            {pending ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Redirecting to Checkout...
                </>
            ) : (
                "Checkout ($19.99)"
            )}
        </Button>
    );
}