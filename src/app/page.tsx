import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import {
  Store,
  ChevronLeft,
  Check,
  Star,
  QrCode,
  Palette,
  Globe,
  BarChart3,
  Shield,
  Smartphone,
  Zap,
  MessageSquare,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import Image from "next/image";
import {
  FeatureProducts,
  FeatureDashboard,
  FeatureWhatsApp,
} from "@/components/marketing/AnimatedFeatures";

export default async function HomePage() {
  let platformName = "منصتك";
  let platformLogo: string | null = null;
  let plans: any[] = [];
  let dashboardFont = "cairo";

  try {
    const settings = await prisma.platformSetting.findUnique({ where: { id: "1" } });
    if (settings?.name) platformName = settings.name;
    if (settings?.logo) platformLogo = settings.logo;
    if (settings?.dashboardFont) dashboardFont = settings.dashboardFont;

    plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
  } catch (e) {
    // Fallback
  }

  const features = [
    { icon: Store, title: "متجرك في دقائق", desc: "أنشئ متجرك الإلكتروني واستقبل أول طلب خلال 5 دقائق فقط.", color: "bg-primary-50 text-primary-600" },
    { icon: Zap, title: "ذكاء اصطناعي", desc: "صوّر المنيو واترك الذكاء الاصطناعي يستخرج الأصناف لك تلقائياً.", color: "bg-amber-50 text-amber-600" },
    { icon: MessageSquare, title: "طلبات واتساب", desc: "استقبل كل طلب مباشرة على واتساب بتفاصيله كاملة ومنظمة.", color: "bg-green-50 text-green-600" },
    { icon: Globe, title: "دومين خاص", desc: "اربط متجرك بدومينك الخاص لتبدو أكثر احترافية أمام عملائك.", color: "bg-blue-50 text-blue-600" },
    { icon: QrCode, title: "QR Code فوري", desc: "شارك QR Code مخصص لمتجرك واطبعه على طاولاتك وبطاقاتك.", color: "bg-purple-50 text-purple-600" },
    { icon: Palette, title: "تخصيص كامل", desc: "غيّر الألوان والخطوط والشعار ليعكس هوية مطعمك الحقيقية.", color: "bg-rose-50 text-rose-600" },
    { icon: BarChart3, title: "إحصائيات مفصلة", desc: "تابع مبيعاتك ومنتجاتك الأكثر طلباً لحظة بلحظة من لوحة التحكم.", color: "bg-cyan-50 text-cyan-600" },
    { icon: Shield, title: "آمن وموثوق", desc: "حماية كاملة لبيانات متجرك وعملائك بأحدث تقنيات التشفير.", color: "bg-emerald-50 text-emerald-600" },
    { icon: Smartphone, title: "يعمل على كل جهاز", desc: "تصميم متجاوب يعمل بنفس الكفاءة على الجوال والتابلت والكمبيوتر.", color: "bg-orange-50 text-orange-600" },
  ];

  return (
    <div className={`min-h-screen bg-white selection:bg-primary-100 selection:text-primary-900 overflow-x-hidden font-${dashboardFont}`}>
      {/* ─── Navbar ─── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/95 backdrop-blur-sm border-b border-surface-100">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex items-center justify-between h-[72px]">
            <Link href="/" className="flex items-center gap-2.5">
              {platformLogo ? (
                <Image src={platformLogo} alt={platformName} width={140} height={36} className="h-9 w-auto object-contain" />
              ) : (
                <>
                  <Store className="w-7 h-7 text-primary-600" />
                  <span className="font-black text-lg text-surface-950 tracking-tight">{platformName}</span>
                </>
              )}
            </Link>
            <div className="flex items-center gap-3">
              <Link href="/login" className="hidden sm:inline-flex px-5 py-2.5 text-sm font-bold text-surface-600 hover:text-surface-900 transition-colors">
                تسجيل الدخول
              </Link>
              <Link href="/register" className="px-5 py-2.5 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-[14px] transition-colors">
                ابدأ مجاناً
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* ─── Hero ─── */}
      <section className="pt-[140px] pb-20 sm:pt-[180px] sm:pb-28 px-5 sm:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-50 text-primary-700 text-xs sm:text-sm font-bold mb-8 border border-primary-100">
              <Star className="w-3.5 h-3.5" fill="currentColor" />
              {platformName} — المنصة الأسهل لإدارة متجرك
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <h1 className="text-[32px] sm:text-[52px] lg:text-[64px] font-black text-surface-950 leading-[1.15] tracking-tight mb-7">
              أنشئ متجرك الإلكتروني{" "}
              <span className="text-primary-600">واستقبل طلباتك</span>{" "}
              في دقائق
            </h1>
          </Reveal>

          <Reveal delay={0.14}>
            <p className="text-base sm:text-lg text-surface-500 max-w-xl mx-auto mb-10 leading-[1.8] font-medium">
              منصة متكاملة للمطاعم والمقاهي. ارفع منتجاتك، شارك رابطك، واستقبل الطلبات مباشرة على واتساب أو لوحة التحكم.
            </p>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/register"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-[16px] transition-colors"
              >
                ابدأ تجربتك المجانية
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </Link>
              <Link
                href="#features"
                className="w-full sm:w-auto flex items-center justify-center px-7 py-3.5 text-[15px] font-bold text-surface-700 bg-surface-50 hover:bg-surface-100 rounded-[16px] transition-colors border border-surface-200"
              >
                اكتشف المزايا
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ─── Features Grid ─── */}
      <section id="features" className="py-20 sm:py-28 bg-surface-50 border-y border-surface-100 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="text-center mb-16">
              <h2 className="text-2xl sm:text-4xl font-black text-surface-950 mb-4 tracking-tight">
                كل ما تحتاجه في مكان واحد
              </h2>
              <p className="text-surface-500 text-base sm:text-lg max-w-lg mx-auto font-medium">
                أدوات احترافية صُممت لتبسيط إدارة متجرك وزيادة مبيعاتك
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f, i) => (
              <Reveal key={i} delay={i * 0.05}>
                <div className="bg-white border border-surface-100 rounded-[20px] p-6 h-full hover:border-primary-200 transition-colors group">
                  <div className={`w-11 h-11 rounded-[14px] ${f.color} flex items-center justify-center mb-5`}>
                    <f.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-[17px] font-black text-surface-950 mb-2">{f.title}</h3>
                  <p className="text-surface-500 text-sm leading-[1.7] font-medium">{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Showcase: Products ─── */}
      <section className="py-20 sm:py-28 px-5 sm:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            <div className="flex-1 lg:order-2">
              <Reveal>
                <span className="text-sm font-bold text-primary-600 mb-3 block">إدارة المنتجات</span>
                <h3 className="text-2xl sm:text-[36px] font-black text-surface-950 leading-[1.2] mb-5 tracking-tight">
                  أضف منتجاتك وعدّلها بسهولة مطلقة
                </h3>
                <p className="text-surface-500 text-base leading-[1.8] font-medium mb-8">
                  أضف الأصناف والأسعار والصور والتصنيفات والإضافات من لوحة تحكم سهلة وسريعة. أي تعديل يظهر فوراً لعملائك.
                </p>
                <ul className="space-y-3">
                  {["رفع الصور وتعديلها بالذكاء الاصطناعي", "تصنيفات وأحجام وإضافات مرنة", "تحديث فوري للقائمة بدون انتظار"].map((t, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-surface-700 text-sm font-bold">
                      <div className="w-5 h-5 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </div>
                      {t}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
            <div className="flex-1 w-full lg:order-1">
              <FeatureProducts />
            </div>
          </div>
        </div>
      </section>

      {/* ─── Showcase: Dashboard ─── */}
      <section className="py-20 sm:py-28 px-5 sm:px-8 bg-surface-50 border-y border-surface-100">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            <div className="flex-1">
              <Reveal>
                <span className="text-sm font-bold text-blue-600 mb-3 block">لوحة التحكم</span>
                <h3 className="text-2xl sm:text-[36px] font-black text-surface-950 leading-[1.2] mb-5 tracking-tight">
                  تابع إحصائياتك ومبيعاتك لحظة بلحظة
                </h3>
                <p className="text-surface-500 text-base leading-[1.8] font-medium mb-8">
                  لوحة تحكم عصرية تعرض لك عدد الطلبات، الإيرادات، المنتجات الأكثر مبيعاً، وكل ما تحتاجه لاتخاذ قرارات أفضل.
                </p>
                <ul className="space-y-3">
                  {["إحصائيات يومية وأسبوعية وشهرية", "أكثر المنتجات مبيعاً", "واجهة سريعة ومتجاوبة مع الجوال"].map((t, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-surface-700 text-sm font-bold">
                      <div className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </div>
                      {t}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
            <div className="flex-1 w-full">
              <FeatureDashboard />
            </div>
          </div>
        </div>
      </section>

      {/* ─── Showcase: WhatsApp ─── */}
      <section className="py-20 sm:py-28 px-5 sm:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            <div className="flex-1 lg:order-2">
              <Reveal>
                <span className="text-sm font-bold text-green-600 mb-3 block">طلبات واتساب</span>
                <h3 className="text-2xl sm:text-[36px] font-black text-surface-950 leading-[1.2] mb-5 tracking-tight">
                  استقبل طلباتك مباشرة على واتساب
                </h3>
                <p className="text-surface-500 text-base leading-[1.8] font-medium mb-8">
                  عميلك يتصفح المنيو، يختار الأصناف، ويرسل الطلب كرسالة واتساب منسقة تحتوي على كل التفاصيل والمجموع الكلي. بدون أي تطبيقات إضافية.
                </p>
                <ul className="space-y-3">
                  {["رسائل طلبات منسقة تلقائياً", "تواصل مباشر مع العميل", "لا يحتاج العميل تحميل أي تطبيق"].map((t, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-surface-700 text-sm font-bold">
                      <div className="w-5 h-5 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </div>
                      {t}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
            <div className="flex-1 w-full lg:order-1">
              <FeatureWhatsApp />
            </div>
          </div>
        </div>
      </section>

      {/* ─── Pricing ─── */}
      <section id="pricing" className="py-20 sm:py-28 bg-surface-50 border-t border-surface-100 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="text-center mb-14">
              <h2 className="text-2xl sm:text-4xl font-black text-surface-950 mb-4 tracking-tight">
                باقات بسيطة وبأسعار مناسبة
              </h2>
              <p className="text-surface-500 text-base sm:text-lg max-w-md mx-auto font-medium">
                اختر الباقة المناسبة لحجم مشروعك وابدأ فوراً
              </p>
            </div>
          </Reveal>

          {plans.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
              {plans.map((plan: any, i: number) => {
                const isPopular = plan.sortOrder === 1;
                return (
                  <Reveal key={plan.id} delay={i * 0.08}>
                    <div className={`relative bg-white rounded-[24px] p-7 flex flex-col h-full border ${isPopular ? "border-primary-500" : "border-surface-200"}`}>
                      {isPopular && (
                        <div className="absolute -top-3 inset-x-0 flex justify-center">
                          <span className="bg-primary-600 text-white text-[11px] font-bold px-4 py-1 rounded-full">الأكثر طلباً</span>
                        </div>
                      )}

                      <h3 className="text-xl font-black text-surface-950 mb-1">{plan.name}</h3>
                      {plan.description && (
                        <p className="text-surface-500 text-sm font-medium mb-5">{plan.description}</p>
                      )}

                      <div className="mb-7">
                        <span className="text-[38px] font-black text-surface-950 leading-none">
                          {Number(plan.price) === 0 ? "مجاناً" : Number(plan.price)}
                        </span>
                        {Number(plan.price) > 0 && (
                          <span className="text-surface-500 font-bold text-sm mr-1">
                            ج.م / {plan.durationDays} يوم
                          </span>
                        )}
                      </div>

                      <div className="flex-1 mb-7">
                        <ul className="space-y-3">
                          {plan.features &&
                            typeof plan.features === "object" &&
                            Object.entries(plan.features).map(([key, val]: [string, any], j: number) => (
                              <li key={j} className="flex items-start gap-2.5">
                                <div className="w-[18px] h-[18px] rounded-full bg-primary-50 text-primary-600 flex items-center justify-center shrink-0 mt-0.5">
                                  <Check className="w-3 h-3" />
                                </div>
                                <span className="text-surface-600 text-sm font-medium">
                                  {typeof val === "boolean" && val
                                    ? key
                                    : typeof val !== "boolean"
                                    ? `${val} ${key}`
                                    : ""}
                                </span>
                              </li>
                            ))}
                        </ul>
                      </div>

                      <Link
                        href="/register"
                        className={`block w-full py-3.5 rounded-[16px] font-bold text-center text-[15px] transition-colors ${
                          isPopular
                            ? "bg-primary-600 text-white hover:bg-primary-700"
                            : "bg-surface-50 text-surface-900 hover:bg-surface-100 border border-surface-200"
                        }`}
                      >
                        {Number(plan.price) === 0 ? "ابدأ مجاناً" : "اشترك الآن"}
                      </Link>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <div className="text-center text-surface-500 font-medium bg-white border border-surface-200 rounded-[24px] p-12 max-w-lg mx-auto">
              جاري تحديث الباقات، يرجى المحاولة لاحقاً.
            </div>
          )}
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="bg-white border-t border-surface-100 py-10 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto text-center">
          {platformLogo ? (
            <Image src={platformLogo} alt={platformName} width={100} height={28} className="mx-auto h-7 w-auto object-contain opacity-40 grayscale mb-5" />
          ) : (
            <p className="text-surface-400 font-bold text-sm mb-5">{platformName}</p>
          )}
          <p className="text-surface-400 text-xs font-medium">
            © {new Date().getFullYear()} {platformName}. جميع الحقوق محفوظة.
          </p>
        </div>
      </footer>
    </div>
  );
}
