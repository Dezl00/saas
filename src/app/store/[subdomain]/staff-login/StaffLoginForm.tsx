"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { User, Lock, LogIn, Loader2, Store } from "lucide-react";
import toast from "react-hot-toast";

export default function StaffLoginForm({ subdomain }: { subdomain: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const username = formData.get("username") as string;
    const password = formData.get("password") as string;
    const storeSubdomain = (formData.get("storeSubdomain") as string) || subdomain;

    if (!username || !password || !storeSubdomain) {
      toast.error("يرجى إدخال جميع البيانات المطلوبة");
      setLoading(false);
      return;
    }

    try {
      const res = await signIn("credentials", {
        redirect: false,
        loginType: "staff",
        username,
        password,
        storeSubdomain: storeSubdomain.trim(),
      });

      if (res?.error) {
        toast.error("بيانات الدخول غير صحيحة، تأكد من البيانات المدخلة");
        setLoading(false);
      } else {
        toast.success("تم تسجيل الدخول بنجاح");
        router.push("/dashboard");
        router.refresh();
      }
    } catch (error) {
      toast.error("حدث خطأ أثناء الاتصال");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!subdomain && (
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">
            رابط المتجر (Subdomain)
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-surface-400">
              <Store className="h-5 w-5" />
            </div>
            <input
              name="storeSubdomain"
              type="text"
              required
              dir="ltr"
              disabled={loading}
              className="block w-full pl-4 pr-11 py-3.5 bg-surface-50 border border-surface-200 rounded-[24px] text-surface-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all text-left font-medium"
              placeholder="store-name"
            />
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-surface-700 mb-1.5">
          اسم المستخدم
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-surface-400">
            <User className="h-5 w-5" />
          </div>
          <input
            name="username"
            type="text"
            required
            dir="ltr"
            disabled={loading}
            className="block w-full pl-4 pr-11 py-3.5 bg-surface-50 border border-surface-200 rounded-[24px] text-surface-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all text-left font-medium"
            placeholder="username"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-surface-700 mb-1.5">
          كلمة المرور
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-surface-400">
            <Lock className="h-5 w-5" />
          </div>
          <input
            name="password"
            type="password"
            required
            dir="ltr"
            disabled={loading}
            className="block w-full pl-4 pr-11 py-3.5 bg-surface-50 border border-surface-200 rounded-[24px] text-surface-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all text-left"
            placeholder="••••••••"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full flex justify-center items-center gap-2 py-4 px-4 border border-transparent rounded-[24px] text-base font-bold text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed mt-2"
      >
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <>
            <LogIn className="w-5 h-5" />
            دخول للوحة التحكم
          </>
        )}
      </button>
    </form>
  );
}
