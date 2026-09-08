import { Metadata } from "next";
import StaffLoginForm from "../store/[subdomain]/staff-login/StaffLoginForm";

export const metadata: Metadata = {
  title: "تسجيل دخول فريق العمل",
};

export default function GlobalStaffLoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 p-4" dir="rtl">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-[32px] p-8 border border-surface-200 shadow-sm">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto bg-primary-100 text-primary-600 rounded-[20px] flex items-center justify-center text-2xl font-bold mb-4">
              👨‍💼
            </div>
            <h1 className="text-2xl font-bold text-surface-950 mb-2">تسجيل دخول الموظفين</h1>
            <p className="text-surface-500">قم بتسجيل الدخول للوصول إلى لوحة تحكم المتجر</p>
          </div>

          <StaffLoginForm subdomain="" />
        </div>
        
        <p className="text-center text-sm text-surface-400 mt-6 font-medium">
          نظام إدارة الموظفين
        </p>
      </div>
    </div>
  );
}
