import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import {
  Store,
  ChevronLeft,
  Check,
  Star
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import Image from "next/image";
import {
  AnimatedProductFeature,
  AnimatedDashboardFeature,
  AnimatedWhatsAppFeature
} from "@/components/marketing/AnimatedFeatures";

export default async function HomePage() {
  let platformName = "منصتك";
  let platformLogo: string | null = null;
  let plans: any[] = [];
  
  try {
    const settings = await prisma.platformSetting.findUnique({ where: { id: "1" } });
    if (settings?.name) platformName = settings.name;
    if (settings?.logo) platformLogo = settings.logo;

    plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' }
    });
  } catch (e) {
    // Fallback if DB is not migrated
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] selection:bg-primary-200 selection:text-primary-900 overflow-x-hidden font-sans text-surface-900">
      {/* Navigation - Flat & Soft */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/90 backdrop-blur-md border-b border-surface-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-3">
              {platformLogo ? (
                <div className="h-10 flex items-center justify-center">
                  <Image src={platformLogo} alt="Logo" width={150} height={40} className="h-full object-contain" />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Store className="w-8 h-8 text-primary-600" />
                  <span className="font-black text-xl tracking-tight">almenu <span className="text-primary-500">pro</span></span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <Link
                href="/login"
                className="px-4 py-2.5 text-sm font-bold text-surface-600 hover:text-primary-600 hover:bg-primary-50 rounded-[16px] transition-colors"
              >
                دخول
              </Link>
              <Link
                href="/register"
                className="px-5 sm:px-6 py-2.5 sm:py-3 text-sm font-bold text-white bg-primary-600 rounded-[16px] hover:bg-primary-700 transition-colors"
              >
                جرب مجاناً
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section - Ultra Flat */}
      <section className="relative pt-36 pb-20 sm:pt-48 sm:pb-32 overflow-hidden px-4">
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <Reveal>
            <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary-50 text-primary-700 text-sm font-bold mb-8 border border-primary-100">
              <Star className="w-4 h-4 text-primary-500" fill="currentColor" />
              المنصة رقم 1 لإدارة طلباتك
            </span>
          </Reveal>
          
          <Reveal delay={0.1}>
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-surface-950 leading-[1.1] mb-8 tracking-tight">
              أنشئ متجرك الإلكتروني <br className="hidden sm:block" />
              <span className="text-primary-600">واستقبل طلباتك بذكاء</span>
            </h1>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="text-lg sm:text-xl text-surface-600 max-w-2xl mx-auto mb-12 font-medium leading-relaxed">
              منصة متكاملة للمطاعم والمقاهي. أضف منتجاتك، شارك رابطك، واستقبل طلبات عملائك مباشرة على واتساب أو لوحة التحكم الخاصة بك في ثوانٍ.
            </p>
          </Reveal>

          <Reveal delay={0.3}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 text-base font-bold text-white bg-primary-600 rounded-[20px] hover:bg-primary-700 transition-colors"
              >
                ابدأ تجربتك المجانية
                <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
              </Link>
              <Link
                href="#features"
                className="w-full sm:w-auto flex items-center justify-center px-8 py-4 text-base font-bold text-surface-700 bg-white border border-surface-200 rounded-[20px] hover:bg-surface-50 transition-colors"
              >
                اكتشف المزايا
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Animated Features Section */}
      <section id="features" className="py-24 bg-white border-y border-surface-100 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-3xl sm:text-5xl font-black text-surface-950 mb-6">
              كل ما تحتاجه للنجاح
            </h2>
            <p className="text-lg text-surface-600 max-w-2xl mx-auto font-medium">
              أدوات احترافية بتصميم بسيط وسهل الاستخدام، صُممت خصيصاً لتسريع نمو أعمالك
            </p>
          </div>

          <div className="space-y-32">
            {/* Feature 1 */}
            <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-24">
              <div className="flex-1 lg:order-2">
                <Reveal>
                  <div className="w-14 h-14 bg-primary-50 text-primary-600 rounded-[20px] flex items-center justify-center mb-6">
                    <Store className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl sm:text-4xl font-black text-surface-950 mb-6 leading-tight">
                    إضافة المنتجات وتعديلها بسهولة فائقة
                  </h3>
                  <p className="text-lg text-surface-600 font-medium leading-relaxed mb-8">
                    تحكم كامل في قائمة طعامك. أضف المنتجات، حدد الأسعار، وارفع الصور بكل بساطة. يمكنك تعديل أي تفاصيل في أي وقت وتحديث متجرك فوراً للعملاء.
                  </p>
                  <ul className="space-y-4">
                    {['تحديث فوري للأسعار والمنتجات', 'إضافة إضافات وخيارات متعددة', 'تصنيفات غير محدودة'].map((item, i) => (
                      <li key={i} className="flex items-center gap-3 text-surface-700 font-bold">
                        <div className="w-6 h-6 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                        {item}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
              <div className="flex-1 w-full lg:order-1">
                <Reveal>
                  <AnimatedProductFeature />
                </Reveal>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-24">
              <div className="flex-1">
                <Reveal>
                  <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-[20px] flex items-center justify-center mb-6">
                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                  </div>
                  <h3 className="text-2xl sm:text-4xl font-black text-surface-950 mb-6 leading-tight">
                    لوحة تحكم وإحصائيات دقيقة
                  </h3>
                  <p className="text-lg text-surface-600 font-medium leading-relaxed mb-8">
                    راقب أداء مبيعاتك لحظة بلحظة. احصل على تقارير مفصلة عن المنتجات الأكثر مبيعاً، الإيرادات اليومية، وفهم سلوك عملائك لاتخاذ قرارات أفضل.
                  </p>
                  <ul className="space-y-4">
                    {['متابعة المبيعات اليومية والشهرية', 'تقارير المنتجات الأفضل أداءً', 'واجهة مستخدم عصرية وسريعة'].map((item, i) => (
                      <li key={i} className="flex items-center gap-3 text-surface-700 font-bold">
                        <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                        {item}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
              <div className="flex-1 w-full">
                <Reveal>
                  <AnimatedDashboardFeature />
                </Reveal>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-24">
              <div className="flex-1 lg:order-2">
                <Reveal>
                  <div className="w-14 h-14 bg-green-50 text-green-600 rounded-[20px] flex items-center justify-center mb-6">
                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z" /></svg>
                  </div>
                  <h3 className="text-2xl sm:text-4xl font-black text-surface-950 mb-6 leading-tight">
                    استقبال الطلبات على واتساب
                  </h3>
                  <p className="text-lg text-surface-600 font-medium leading-relaxed mb-8">
                    لا تضيع أي طلب! يستطيع عملاؤك تصفح المنيو وإرسال طلباتهم مباشرة إلى رقم الواتساب الخاص بك برسالة منظمة وواضحة تحتوي على التفاصيل والمجموع.
                  </p>
                  <ul className="space-y-4">
                    {['رسائل طلبات منسقة تلقائياً', 'سهولة التواصل المباشر مع العميل', 'عدم الحاجة لتطبيقات معقدة للعميل'].map((item, i) => (
                      <li key={i} className="flex items-center gap-3 text-surface-700 font-bold">
                        <div className="w-6 h-6 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                        {item}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
              <div className="flex-1 w-full lg:order-1">
                <Reveal>
                  <AnimatedWhatsAppFeature />
                </Reveal>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section - Flat Cards */}
      <section id="pricing" className="py-24 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-black text-surface-950 mb-4">
              باقات تناسب جميع أحجام المطاعم
            </h2>
            <p className="text-lg text-surface-600 max-w-xl mx-auto font-medium">
              اختر الباقة المناسبة لاحتياجاتك وابدأ في زيادة مبيعاتك اليوم
            </p>
          </div>

          {plans.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {plans.map((plan: any, i) => (
                <Reveal key={plan.id} delay={i * 0.1}>
                  <div className={`relative bg-white border ${plan.sortOrder === 1 ? 'border-primary-500' : 'border-surface-200'} rounded-[32px] p-8 flex flex-col h-full hover:-translate-y-1 transition-transform duration-300`}>
                    {plan.sortOrder === 1 && (
                      <div className="absolute top-0 inset-x-0 flex justify-center -mt-3">
                        <span className="bg-primary-500 text-white text-xs font-bold px-4 py-1 rounded-full uppercase tracking-wider">الأكثر طلباً</span>
                      </div>
                    )}
                    <h3 className="text-2xl font-black text-surface-950 mb-2">{plan.name}</h3>
                    {plan.description && <p className="text-surface-500 text-sm font-medium mb-6">{plan.description}</p>}
                    
                    <div className="mb-8">
                      <span className="text-4xl font-black text-surface-950">{Number(plan.price) === 0 ? 'مجاناً' : Number(plan.price)}</span>
                      {Number(plan.price) > 0 && <span className="text-surface-500 font-bold ml-1">ج.م / {plan.durationDays} يوم</span>}
                    </div>

                    <div className="flex-1 mb-8">
                      <ul className="space-y-4">
                        {plan.features && typeof plan.features === 'object' && Object.entries(plan.features).map(([key, val]: [string, any], j) => (
                          <li key={j} className="flex items-start gap-3">
                            <div className="w-5 h-5 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="w-3 h-3" />
                            </div>
                            <span className="text-surface-700 font-medium text-sm">
                              {typeof val === 'boolean' && val ? key : typeof val !== 'boolean' ? `${val} ${key}` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      href="/register"
                      className={`w-full py-4 rounded-[20px] font-bold text-center transition-colors ${
                        plan.sortOrder === 1 
                          ? 'bg-primary-600 text-white hover:bg-primary-700' 
                          : 'bg-surface-50 text-surface-900 hover:bg-surface-100'
                      }`}
                    >
                      اشترك الآن
                    </Link>
                  </div>
                </Reveal>
              ))}
            </div>
          ) : (
             <div className="text-center text-surface-500 font-medium bg-white border border-surface-200 rounded-[32px] p-12 max-w-2xl mx-auto">
               جاري تحديث الباقات، يرجى التحقق لاحقاً.
             </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-surface-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {platformLogo ? (
            <Image src={platformLogo} alt="Logo" width={120} height={32} className="mx-auto opacity-50 grayscale mb-6 object-contain" />
          ) : (
            <div className="flex items-center justify-center gap-2 mb-6 opacity-50 grayscale">
              <Store className="w-6 h-6" />
              <span className="font-black text-lg tracking-tight">almenu pro</span>
            </div>
          )}
          <p className="text-surface-500 font-medium text-sm">
            © {new Date().getFullYear()} {platformName}. جميع الحقوق محفوظة.
          </p>
        </div>
      </footer>
    </div>
  );
}
