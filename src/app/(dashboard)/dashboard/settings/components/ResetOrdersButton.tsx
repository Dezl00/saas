"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { resetOrdersAction } from "../actions/reset-orders";
import { useRouter } from "next/navigation";

export function ResetOrdersButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleReset = () => {
    startTransition(async () => {
      const res = await resetOrdersAction();
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(res.success || "تم تصفية جميع الطلبات بنجاح");
        setIsOpen(false);
        router.refresh();
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-6 py-3 bg-error-50 text-error-600 hover:bg-error-100 font-bold rounded-2xl transition-colors w-fit"
      >
        <Trash2 className="w-5 h-5" />
        تصفية وحذف جميع الطلبات
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          <div 
            className="absolute inset-0 bg-black/40"
            onClick={() => !isPending && setIsOpen(false)}
          />
          <div className="relative bg-white rounded-[32px] p-8 w-[90%] max-w-md shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-2xl font-extrabold text-surface-950 mb-4">
              تحذير هام جداً!
            </h3>
            <p className="text-surface-600 font-medium mb-8">
              هل أنت متأكد أنك تريد حذف <strong className="text-error-600">جميع الطلبات</strong> نهائياً؟
              هذا الإجراء لا يمكن التراجع عنه، وسيبدأ عداد أرقام الطلبات من جديد.
            </p>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isPending}
                className="flex-1 px-6 py-3 bg-surface-100 text-surface-700 hover:bg-surface-200 font-bold rounded-2xl transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={isPending}
                className="flex-1 px-6 py-3 bg-error-600 text-white hover:bg-error-700 font-bold rounded-2xl transition-colors disabled:opacity-50"
              >
                {isPending ? "جاري الحذف..." : "تأكيد الحذف"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
