import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "سياسة الخصوصية | Privacy Policy - Almenu",
  description: "سياسة الخصوصية وحماية البيانات لمنصة وتطبيق Almenu.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-surface-50 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-[24px] border border-surface-200 p-6 sm:p-10 space-y-8">
        <header className="border-b border-surface-100 pb-6 space-y-2">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold text-surface-950">
              سياسة الخصوصية (Privacy Policy)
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
          <h2 className="text-lg font-semibold text-surface-950">1. البيانات التي نجمعها</h2>
          <p>
            عند استخدامك لموقع أو تطبيق <strong>Almenu</strong> كصاحب متجر أو موظف أو مدير، قد نجمع
            البيانات التالية الضرورية لتشغيل الخدمة:
          </p>
          <ul className="list-disc ps-5 space-y-1.5">
            <li>بيانات الحساب: الاسم، البريد الإلكتروني، رقم الهاتف، واسم المستخدم للموظفين.</li>
            <li>بيانات المتجر: اسم المتجر، الشعار، الفروع، مناطق التوصيل، الأقسام، والمنتجات.</li>
            <li>بيانات الطلبات: تفاصيل الطلبات الواردة، أسماء العملاء، أرقام الهواتف، وعناوين التوصيل.</li>
            <li>بيانات تقنية: رموز الجلسة المشفرة والتخزين المحلي على الجهاز (SQLite) لدعم العمل بدون إنترنت.</li>
          </ul>
        </section>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">2. كيفية استخدام البيانات</h2>
          <ul className="list-disc ps-5 space-y-1.5">
            <li>إنشاء وإدارة المتاجر الإلكترونية والطلبات ومزامنتها بين الويب والتطبيق.</li>
            <li>التحقق من الهوية ومنح الصلاحيات لأصحاب المتاجر والموظفين.</li>
            <li>إرسال إشعارات الطلبات أو التنبيهات التشغيلية الخاصة بالمتجر.</li>
            <li>معالجة طلبات الاشتراك والدفع عبر بوابات الدفع المعتمدة.</li>
          </ul>
        </section>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">3. مشاركة البيانات والأطراف الثالثة</h2>
          <p>
            لا نبيع بياناتك لأي طرف ثالث. نعتمد فقط على مزودي بنية تحتية موثوقين لتشغيل الخدمة،
            مثل: استضافة الخوادم وقواعد البيانات، وخدمة تخزين الصور (Cloudinary)، وخدمات الإشعارات
            وبوابات الدفع، وجميع الاتصالات مشفرة عبر بروتوكول HTTPS/TLS.
          </p>
        </section>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">4. الاحتفاظ بالبيانات وحذف الحساب</h2>
          <p>
            نحتفظ ببيانات حسابك ومتجرك طالما حسابك نشط. يمكنك طلب حذف حسابك وجميع بيانات متجرك
            نهائياً في أي وقت عبر مراسلتنا على البريد الإلكتروني:{" "}
            <a href="mailto:info@menuegy.com" className="text-primary-600 underline" dir="ltr">
              info@menuegy.com
            </a>{" "}
            وسنقوم بتنفيذ الطلب خلال مدة أقصاها 7 أيام عمل.
          </p>
        </section>

        <section className="space-y-3 text-surface-700 leading-relaxed text-sm sm:text-base">
          <h2 className="text-lg font-semibold text-surface-950">5. التواصل معنا</h2>
          <p>
            لأي استفسار بخصوص الخصوصية أو البيانات، تواصل معنا عبر:{" "}
            <a href="mailto:info@menuegy.com" className="text-primary-600 underline" dir="ltr">
              info@menuegy.com
            </a>
          </p>
        </section>

        <footer className="pt-6 border-t border-surface-100 flex items-center justify-between text-xs text-surface-500">
          <span>© 2026 Almenu</span>
          <Link href="/terms" className="text-primary-600 hover:underline font-medium">
            الشروط والأحكام
          </Link>
        </footer>
      </div>
    </main>
  );
}
