import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "الشروط والأحكام | Terms & Conditions - Almenu",
  description: "الشروط والأحكام الخاصة باستخدام منصة وتطبيق Almenu.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-surface-50 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-[24px] border border-surface-200 p-6 sm:p-10 space-y-8">
        <header className="border-b border-surface-100 pb-6 space-y-2">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold text-surface-950">
              الشروط والأحكام (Terms & Conditions)
            </h1>
            <Link
              href="/"
              className="text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              العودة للرئيسية
            </Link>
          </div>
          <p className="text-sm text-surface-500">
            آخر تحديث: 2026-12-01 • منصة وتطبيق Almenu (almenu.pro)
          </p>
        </header>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">1. القبول بالشروط</h2>
          <p>
            باستخدامك لموقع أو تطبيق <strong>Almenu</strong> فإنك توافق على الالتزام بهذه الشروط
            والأحكام وسياسة الخصوصية المعمول بها على المنصة.
          </p>
        </section>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">2. الحسابات ومسؤولية المتاجر</h2>
          <ul className="list-disc ps-5 space-y-1.5">
            <li>أنت مسؤول عن سرية بيانات دخولك وحسابات الموظفين المرتبطة بمتجرك.</li>
            <li>يتحمل صاحب المتجر المسؤولية الكاملة عن دقة المنتجات والأسعار والمحتوى المنشور في متجره.</li>
            <li>يُحظر استخدام المنصة في أي أنشطة مخالفة للقانون أو لبيع منتجات محظورة.</li>
          </ul>
        </section>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">3. الاشتراكات والدفع</h2>
          <ul className="list-disc ps-5 space-y-1.5">
            <li>تخضع الباقات المدفوعة للأسعار والمدد الموضحة داخل لوحة التحكم.</li>
            <li>في حال انتهاء الاشتراك أو الفترة التجريبية، قد تتوقف بعض المزايا أو استقبال الطلبات لحين التجديد.</li>
          </ul>
        </section>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">4. إيقاف الحساب والتعديلات</h2>
          <p>
            يحق لإدارة المنصة إيقاف أو تعليق أي حساب يخالف هذه الشروط. كما يجوز تحديث هذه الشروط
            عند الحاجة وسيتم نشر أي تحديث في هذه الصفحة.
          </p>
        </section>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">5. التواصل</h2>
          <p>
            للاستفسارات والدعم الفني:{" "}
            <a href="mailto:info@menuegy.com" className="text-primary-600 underline" dir="ltr">
              info@menuegy.com
            </a>
          </p>
        </section>

        <footer className="pt-6 border-t border-surface-100 flex items-center justify-between text-xs text-surface-500">
          <span>© 2026 Almenu</span>
          <Link href="/privacy" className="text-primary-600 hover:underline font-medium">
            سياسة الخصوصية
          </Link>
        </footer>
      </div>
    </main>
  );
}
