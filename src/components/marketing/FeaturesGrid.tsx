"use client";
import { useState, useEffect, useRef } from "react";
import { Reveal } from "@/components/ui/Reveal";
import {
  Store,
  QrCode,
  BarChart3,
  Smartphone,
  Zap,
  Layers,
} from "lucide-react";

const features = [
  { icon: Store, title: "متجر متكامل", desc: "واجهة تسوق احترافية مصممة خصيصاً للمطاعم، تضمن تجربة طلب سريعة ومريحة لعملائك على أي جهاز.", color: "bg-white/5 text-white" },
  { icon: QrCode, title: "QR Code رقمي", desc: "اصنع قائمة QR Code ذكية لمتجرك ليقوم العملاء بمسحها من طاولتهم والطلب مباشرة.", color: "bg-white/5 text-white" },
  { icon: BarChart3, title: "إحصائيات دقيقة", desc: "راقب مبيعاتك ومنتجاتك الأكثر طلباً عبر لوحة تحكم مفصلة تساعدك في اتخاذ قرارات أفضل.", color: "bg-white/5 text-white" },
  { icon: Smartphone, title: "رسائل طلبات واتساب", desc: "تلقى الطلبات عبر واتساب برسالة منسقة وجاهزة تحتوي على كافة التفاصيل والمجموع الكلي.", color: "bg-white/5 text-white" },
  { icon: Zap, title: "سريع وخفيف", desc: "تم بناء المنصة بأحدث التقنيات لضمان سرعة فائقة في تحميل المنيو حتى مع ضعف الإنترنت.", color: "bg-white/5 text-white" },
  { icon: Layers, title: "خيارات وإضافات", desc: "أضف أحجاماً مختلفة للوجبات مع خيارات وإضافات غير محدودة لكل منتج بسهولة تامة.", color: "bg-white/5 text-white" },
];

export function FeaturesGrid() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Auto scroll on mobile
  useEffect(() => {
    const isMobile = window.innerWidth < 640;
    if (!isMobile) return;

    const interval = setInterval(() => {
      setActiveIndex((current) => {
        const next = (current + 1) % features.length;
        if (scrollContainerRef.current) {
          const container = scrollContainerRef.current;
          const cardWidth = container.clientWidth;
          
          if (next === 0) {
            container.scrollTo({ left: 0, behavior: "smooth" });
          } else {
            // For cross-browser RTL, scrollBy negative width moves to the visual left
            container.scrollBy({ left: -cardWidth, behavior: "smooth" });
          }
        }
        return next;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const cardWidth = container.clientWidth;
      const scrollPos = Math.abs(container.scrollLeft);
      const index = Math.round(scrollPos / cardWidth);
      if (index !== activeIndex && index >= 0 && index < features.length) {
        setActiveIndex(index);
      }
    }
  };

  return (
    <div className="w-full">
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-6 sm:pb-0 no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 scroll-smooth"
        dir="rtl"
      >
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
      
      {/* Pagination Dots (Mobile Only) */}
      <div className="flex sm:hidden justify-center items-center gap-2 mt-2">
        {features.map((_, i) => (
          <div 
            key={i} 
            className={`h-1.5 rounded-full transition-all duration-300 ${activeIndex === i ? "w-6 bg-primary-500" : "w-1.5 bg-surface-700"}`}
          />
        ))}
      </div>
    </div>
  );
}
