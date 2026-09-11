"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import toast from "react-hot-toast";

export function SubscriptionGuard({ subscription }: { subscription: any }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (subscription) {
      const { status, endDate } = subscription;
      if (status === 'TRIAL' && new Date(endDate) < new Date()) {
        if (!pathname.includes('/dashboard/settings/billing')) {
           toast.error("انتهت الفترة التجريبية، يرجى الترقية للاستمرار في استخدام المنصة.", {
             id: "trial_expired",
             duration: 5000
           });
           router.push('/dashboard/settings/billing');
        }
      }
    }
  }, [pathname, subscription, router]);

  return null;
}
