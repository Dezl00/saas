"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";

export function AlreadySubscribedToast() {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("already") === "true") {
      toast("أنت مشترك بالفعل في هذه الباقة", {
        icon: "ℹ️",
        duration: 4000,
      });
      window.history.replaceState({}, "", "/dashboard/settings/billing");
    }

    if (searchParams.get("success") === "true") {
      toast.success("تم الدفع والاشتراك بنجاح! شكراً لك.", { duration: 5000 });
      window.history.replaceState({}, "", "/dashboard/settings/billing");
    }

    if (searchParams.get("error") === "payment_failed") {
      toast.error("فشلت عملية الدفع. يرجى المحاولة مرة أخرى.", { duration: 5000 });
      window.history.replaceState({}, "", "/dashboard/settings/billing");
    }

    if (searchParams.get("error") === "verification_failed") {
      toast.error("حدث خطأ أثناء التحقق من الدفع.", { duration: 5000 });
      window.history.replaceState({}, "", "/dashboard/settings/billing");
    }
  }, [searchParams]);

  return null;
}
