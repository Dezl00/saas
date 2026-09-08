import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import {
  Store,
  ChevronLeft,
  Check,
  QrCode,
  Globe,
  BarChart3,
  Smartphone,
  Zap,
  MessageSquare,
  Layers,
  Infinity as InfinityIcon,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import Image from "next/image";
import {
  FeatureProducts,
  FeatureDashboard,
  FeatureWhatsApp,
} from "@/components/marketing/AnimatedFeatures";
import { MarketingNav } from "@/components/marketing/MarketingNav";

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
    { icon: InfinityIcon, title: "منتجات غير محدودة", desc: "أضف عدداً لا نهائياً من المنتجات، والأقسام، والإضافات بدون أي قيود.", color: "bg-white/5 text-white" },
    { icon: Zap, title: "ذكاء اصطناعي", desc: "صوّر المنيو واترك الذكاء الاصطناعي يستخرج الأصناف لك تلقائياً.", color: "bg-white/5 text-white" },
    { icon: MessageSquare, title: "طلبات واتساب", desc: "استقبل كل طلب مباشرة على واتساب بتفاصيله كاملة ومنظمة.", color: "bg-white/5 text-white" },
    { icon: QrCode, title: "QR Code فوري", desc: "شارك QR Code مخصص لمتجرك واطبعه على طاولاتك وبطاقاتك.", color: "bg-white/5 text-white" },
    { icon: BarChart3, title: "إحصائيات مفصلة", desc: "تابع مبيعاتك ومنتجاتك الأكثر طلباً لحظة بلحظة من لوحة التحكم.", color: "bg-white/5 text-white" },
    { icon: Smartphone, title: "يعمل على كل جهاز", desc: "تصميم متجاوب يعمل بنفس الكفاءة على الجوال والتابلت والكمبيوتر.", color: "bg-white/5 text-white" },
  ];

  const planFeatureTranslations: Record<string, string> = {
    products: "منتجات",
    orders: "طلبات",
    staff: "حسابات موظفين",
    customDomain: "دومين خاص",
    support: "دعم فني",
    ai: "تعديل الصور بالذكاء الاصطناعي",
    qr: "قائمة طعام QR",
    reports: "إحصائيات متقدمة",
    branches: "فروع",
    removeBranding: "إزالة حقوق المنصة",
  };

  return (
    <div className={`min-h-screen bg-white selection:bg-primary-100 selection:text-primary-900 font-${dashboardFont}`}>
      {/* ─── Navbar ─── */}
      <MarketingNav platformName={platformName} platformLogo={platformLogo} />

      {/* ─── Hero ─── */}
      <section className="relative lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center bg-white lg:z-[1] overflow-hidden">
        <div className="py-16 sm:pt-[140px] sm:pb-20 px-5 sm:px-8 max-w-7xl mx-auto w-full">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
            
            {/* Text Side (Right in RTL) */}
            <div className="flex-1 text-center lg:text-start lg:order-1 z-10 w-full">
              <Reveal delay={0.08}>
                <h1 className="text-[32px] sm:text-[46px] lg:text-[56px] font-black text-surface-950 leading-[1.2] tracking-tight mb-5 sm:mb-7">
                  أنشئ متجرك الإلكتروني{" "}
                  <span className="text-primary-600">واستقبل طلباتك</span>{" "}
                  في دقائق
                </h1>
              </Reveal>

              <Reveal delay={0.14}>
                <p className="text-base sm:text-lg text-surface-500 max-w-xl mx-auto lg:mx-0 mb-8 sm:mb-10 leading-[1.8] font-medium">
                  منصة متكاملة للمطاعم والمقاهي. ارفع منتجاتك، شارك رابطك، واستقبل الطلبات مباشرة على واتساب أو لوحة التحكم.
                </p>
              </Reveal>

              <Reveal delay={0.2}>
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                  <Link
                    href="/register"
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 text-[15px] font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-[16px] transition-colors shadow-md shadow-primary-600/20"
                  >
                    ابدأ تجربتك المجانية
                    <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                  </Link>
                  <Link
                    href="#features"
                    className="w-full sm:w-auto flex items-center justify-center px-8 py-3.5 text-[15px] font-bold text-surface-700 bg-surface-50 hover:bg-surface-100 rounded-[16px] transition-colors border border-surface-200"
                  >
                    اكتشف المزايا
                  </Link>
                </div>
              </Reveal>
            </div>

            {/* Image Side (Left in RTL, Bottom on Mobile) */}
            <div className="flex-1 w-full lg:order-2 relative z-0 mt-8 lg:mt-0">
              <Reveal delay={0.3}>
                <Image 
                  src="/hero-mockup.png" 
                  alt="Platform Mockup" 
                  width={1000} 
                  height={800} 
                  className="w-full h-auto object-contain transform lg:scale-[1.15] lg:-translate-x-8 origin-center drop-shadow-2xl"
                  priority
                />
              </Reveal>
            </div>

          </div>
        </div>
      </section>

      {/* ─── Features Grid ─── */}
      <section className="relative lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center bg-[#0A0A0B] lg:z-[2]">
        <div id="features" className="py-16 sm:py-28 px-5 sm:px-8 w-full overflow-hidden">
          <div className="max-w-6xl mx-auto w-full">
            <Reveal>
              <div className="text-center mb-8 sm:mb-16">
                <h2 className="text-2xl sm:text-4xl font-black text-white mb-3 sm:mb-4 tracking-tight">
                  كل ما تحتاجه في مكان واحد
                </h2>
                <p className="text-[#A1A1AA] text-sm sm:text-lg max-w-lg mx-auto font-medium">
                  أدوات احترافية صُممت لتبسيط إدارة متجرك وزيادة مبيعاتك
                </p>
              </div>
            </Reveal>

            <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-6 sm:pb-0 no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0">
              {features.map((f, i) => (
                <Reveal key={i} delay={i * 0.05} className="min-w-[85vw] sm:min-w-0 snap-center shrink-0">
                  <div className="bg-[#18181B] border border-[#27272A] rounded-[20px] p-6 h-full hover:border-primary-500/50 transition-colors group">
                    <div className={`w-11 h-11 rounded-[14px] ${f.color} flex items-center justify-center mb-5 group-hover:bg-primary-500 group-hover:text-white transition-colors`}>
                      <f.icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-[17px] font-black text-white mb-2">{f.title}</h3>
                    <p className="text-[#A1A1AA] text-sm leading-[1.7] font-medium">{f.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Showcase: Products ─── */}
      <section className="relative lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center bg-white lg:z-[3]">
        <div id="how-it-works" className="py-16 sm:py-28 px-5 sm:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-20">
              <div className="flex-1 lg:order-2">
                <Reveal>
                  <span className="text-sm font-bold text-primary-600 mb-2 block">إدارة المنتجات</span>
                  <h3 className="text-2xl sm:text-[36px] font-black text-surface-950 leading-[1.2] mb-4 tracking-tight">
                    أضف منتجاتك وعدّلها بسهولة مطلقة
                  </h3>
                  <p className="text-surface-500 text-sm sm:text-base leading-[1.6] sm:leading-[1.8] font-medium mb-6">
                    أضف الأصناف والأسعار والصور والتصنيفات والإضافات من لوحة تحكم سهلة وسريعة. أي تعديل يظهر فوراً لعملائك.
                  </p>
                  <ul className="space-y-2 sm:space-y-3">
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
              <div className="flex-1 w-full lg:order-1 scale-90 sm:scale-100 origin-center">
                <FeatureProducts />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Showcase: Dashboard ─── */}
      <section className="relative lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center bg-[#0A0A0B] lg:z-[4]">
        <div className="py-16 sm:py-28 px-5 sm:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-20">
              <div className="flex-1">
                <Reveal>
                  <span className="text-sm font-bold text-primary-500 mb-2 block">لوحة التحكم</span>
                  <h3 className="text-2xl sm:text-[36px] font-black text-white leading-[1.2] mb-4 tracking-tight">
                    تابع إحصائياتك ومبيعاتك لحظة بلحظة
                  </h3>
                  <p className="text-[#A1A1AA] text-sm sm:text-base leading-[1.6] sm:leading-[1.8] font-medium mb-6">
                    لوحة تحكم عصرية تعرض لك عدد الطلبات، الإيرادات، المنتجات الأكثر مبيعاً، وكل ما تحتاجه لاتخاذ قرارات أفضل.
                  </p>
                  <ul className="space-y-2 sm:space-y-3">
                    {["إحصائيات يومية وأسبوعية وشهرية", "أكثر المنتجات مبيعاً", "واجهة سريعة ومتجاوبة مع الجوال"].map((t, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-[#D4D4D8] text-sm font-bold">
                        <div className="w-5 h-5 rounded-full bg-primary-500/20 text-primary-400 flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </div>
                        {t}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
              <div className="flex-1 w-full scale-90 sm:scale-100 origin-center">
                <FeatureDashboard />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Showcase: WhatsApp ─── */}
      <section className="relative lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center bg-white lg:z-[5]">
        <div className="py-16 sm:py-28 px-5 sm:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-20">
              <div className="flex-1 lg:order-2">
                <Reveal>
                  <span className="text-sm font-bold text-green-600 mb-2 block">طلبات واتساب</span>
                  <h3 className="text-2xl sm:text-[36px] font-black text-surface-950 leading-[1.2] mb-4 tracking-tight">
                    استقبل طلباتك مباشرة على واتساب
                  </h3>
                  <p className="text-surface-500 text-sm sm:text-base leading-[1.6] sm:leading-[1.8] font-medium mb-6">
                    عميلك يتصفح المنيو، يختار الأصناف، ويرسل الطلب كرسالة واتساب منسقة تحتوي على كل التفاصيل والمجموع الكلي. بدون أي تطبيقات إضافية.
                  </p>
                  <ul className="space-y-2 sm:space-y-3">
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
              <div className="flex-1 w-full lg:order-1 scale-90 sm:scale-100 origin-center">
                <FeatureWhatsApp />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Pricing ─── */}
      <section className="relative lg:sticky lg:top-0 lg:h-screen flex flex-col justify-center bg-surface-50 border-t border-surface-100 lg:z-[6]">
        <div id="pricing" className="py-16 sm:py-28 px-5 sm:px-8 w-full overflow-hidden">
          <div className="max-w-6xl mx-auto w-full">
            <Reveal>
              <div className="text-center mb-8 sm:mb-14">
                <h2 className="text-2xl sm:text-4xl font-black text-surface-950 mb-3 sm:mb-4 tracking-tight">
                  باقات بسيطة وبأسعار مناسبة
                </h2>
                <p className="text-surface-500 text-sm sm:text-lg max-w-md mx-auto font-medium">
                  اختر الباقة المناسبة لحجم مشروعك وابدأ فوراً
                </p>
              </div>
            </Reveal>

            {plans.length > 0 ? (
              <div className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-6 sm:pb-0 no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 items-stretch">
                {plans.map((plan: any, i: number) => {
                  const isPopular = plan.sortOrder === 1;
                  return (
                    <Reveal key={plan.id} delay={i * 0.08} className="min-w-[85vw] sm:min-w-[60vw] md:min-w-0 snap-center shrink-0 flex">
                      <div className={`relative bg-white rounded-[28px] p-6 sm:p-8 flex flex-col w-full h-full border-2 ${isPopular ? "border-primary-500 shadow-xl shadow-primary-500/10" : "border-surface-100"}`}>
                        {isPopular && (
                          <div className="absolute -top-3 inset-x-0 flex justify-center">
                            <span className="bg-primary-600 text-white text-[11px] sm:text-[12px] font-bold px-4 py-1 sm:py-1.5 rounded-full tracking-wide">الأكثر طلباً</span>
                          </div>
                        )}

                        <h3 className="text-xl sm:text-[22px] font-black text-surface-950 mb-2">{plan.name}</h3>
                        {plan.description && (
                          <p className="text-surface-500 text-xs sm:text-sm font-medium mb-4 sm:mb-6">{plan.description}</p>
                        )}

                        <div className="mb-6 sm:mb-8">
                          <span className="text-3xl sm:text-[44px] font-black text-surface-950 leading-none">
                            {Number(plan.price) === 0 ? "مجاناً" : Number(plan.price)}
                          </span>
                          {Number(plan.price) > 0 && (
                            <span className="text-surface-500 font-bold text-xs sm:text-sm mr-1">
                              ج.م / {plan.durationDays} يوم
                            </span>
                          )}
                        </div>

                        <div className="flex-1 mb-6 sm:mb-8">
                          <ul className="space-y-3 sm:space-y-4">
                            {plan.features &&
                              typeof plan.features === "object" &&
                              Object.entries(plan.features).map(([key, val]: [string, any], j: number) => {
                                const translatedKey = planFeatureTranslations[key] || key;
                                const isIncluded = val === true || (typeof val === 'number' && val > 0) || typeof val === 'string';
                                
                                if (!isIncluded && val !== false && val !== 0) return null;

                                return (
                                  <li key={j} className="flex items-start gap-2.5 sm:gap-3">
                                    <div className={`w-5 h-5 sm:w-[22px] sm:h-[22px] rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isIncluded ? 'bg-primary-50 text-primary-600' : 'bg-surface-100 text-surface-400'}`}>
                                      <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                    </div>
                                    <span className={`text-xs sm:text-[15px] font-medium ${isIncluded ? 'text-surface-700' : 'text-surface-400 line-through'}`}>
                                      {typeof val === "boolean"
                                        ? translatedKey
                                        : `${val === -1 ? 'غير محدود' : val} ${translatedKey}`}
                                    </span>
                                  </li>
                                )
                              })}
                          </ul>
                        </div>

                        <Link
                          href="/register"
                          className={`block w-full py-3 sm:py-4 rounded-[16px] sm:rounded-[18px] font-bold text-center text-sm sm:text-[16px] transition-all hover:scale-[1.02] ${
                            isPopular
                              ? "bg-primary-600 text-white hover:bg-primary-700 shadow-md shadow-primary-600/20"
                              : "bg-surface-50 text-primary-600 hover:bg-primary-50 hover:text-primary-700 border border-surface-200"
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
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="relative bg-[#0A0A0B] py-12 px-5 sm:px-8 border-t border-[#18181B] z-[7]">
        <div className="max-w-6xl mx-auto text-center flex flex-col items-center">
          {platformLogo ? (
            <Image src={platformLogo} alt={platformName} width={120} height={32} className="h-8 w-auto object-contain brightness-0 invert opacity-40 mb-6 hover:opacity-100 transition-opacity" />
          ) : (
            <p className="text-[#A1A1AA] font-bold text-lg mb-6">{platformName}</p>
          )}
          <div className="flex gap-6 mb-8">
            <Link href="#features" className="text-[#71717A] hover:text-white transition-colors text-sm font-medium">المميزات</Link>
            <Link href="#pricing" className="text-[#71717A] hover:text-white transition-colors text-sm font-medium">الأسعار</Link>
            <Link href="/login" className="text-[#71717A] hover:text-white transition-colors text-sm font-medium">دخول المنصة</Link>
          </div>
          <p className="text-[#52525B] text-xs font-medium">
            © {new Date().getFullYear()} {platformName}. جميع الحقوق محفوظة.
          </p>
        </div>
      </footer>
    </div>
  );
}
