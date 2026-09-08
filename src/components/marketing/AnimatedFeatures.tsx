"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, AnimatePresence, animate } from "framer-motion";
import { UtensilsCrossed, Coffee, Pizza, Plus, Check, TrendingUp, ShoppingCart, Users, DollarSign, ArrowUpRight } from "lucide-react";

/* ───────── Product Card Animation (Loop) ───────── */
export function FeatureProducts() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: false, margin: "-40px" });
  const [cycle, setCycle] = useState(0);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [showSuccess, setShowSuccess] = useState(false);

  const products = [
    { name: "برجر كلاسيك", price: "45", icon: UtensilsCrossed, color: "text-orange-500 bg-orange-50" },
    { name: "بيتزا مارجريتا", price: "89", icon: Pizza, color: "text-red-500 bg-red-50" },
    { name: "لاتيه كبير", price: "35", icon: Coffee, color: "text-amber-600 bg-amber-50" },
  ];

  useEffect(() => {
    if (!inView) return;
    let step = -1;
    const interval = setInterval(() => {
      step++;
      if (step < 3) {
        setActiveIndex(step);
        setShowSuccess(false);
      } else if (step === 3) {
        setShowSuccess(true);
      } else {
        step = -1;
        setActiveIndex(-1);
        setShowSuccess(false);
        setCycle(c => c + 1);
      }
    }, 1100);
    return () => clearInterval(interval);
  }, [inView, cycle]);

  return (
    <div ref={ref} className="w-full max-w-[380px] mx-auto">
      <div className="space-y-3">
        {products.map((p, i) => {
          const Icon = p.icon;
          const isActive = activeIndex >= i;
          return (
            <motion.div
              key={`${i}-${cycle}`}
              initial={{ opacity: 0, x: 60 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: i * 0.15, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white border border-surface-200 rounded-[20px] p-5 flex items-center gap-4"
            >
              <div className={`w-14 h-14 rounded-[16px] ${p.color} flex items-center justify-center shrink-0`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-surface-900 text-[15px] truncate">{p.name}</p>
                <p className="text-surface-500 text-sm font-medium mt-0.5">{p.price} ج.م</p>
              </div>
              <motion.div
                animate={isActive ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                transition={{ duration: 0.3 }}
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isActive ? "bg-green-500" : "bg-primary-500"}`}
              >
                {isActive ? (
                  <Check className="w-5 h-5 text-white" />
                ) : (
                  <Plus className="w-5 h-5 text-white" />
                )}
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      <div className="h-[60px] mt-4 flex justify-center items-center">
        <AnimatePresence>
          {showSuccess && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="inline-flex items-center gap-2 bg-primary-500 text-white px-5 py-3 rounded-full text-sm font-bold"
            >
              <Check className="w-4 h-4" />
              تم إضافة 3 منتجات بنجاح
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function AnimatedCounter({ value, inView }: { value: number; inView: boolean }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (inView) {
      const controls = animate(0, value, {
        duration: 1.5,
        ease: "easeOut",
        onUpdate: (latest) => setCount(Math.round(latest))
      });
      return controls.stop;
    } else {
      setCount(0);
    }
  }, [inView, value]);
  return <>{count.toLocaleString()}</>;
}

/* ───────── Dashboard Line Chart Animation (Loop) ───────── */
export function FeatureDashboard() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: false, margin: "-40px" });
  const [dataset, setDataset] = useState(0);

  const dataSets = [
    [30, 45, 38, 62, 55, 78, 65],
    [40, 35, 55, 48, 70, 60, 85],
    [25, 50, 42, 58, 45, 72, 80],
  ];

  useEffect(() => {
    if (!inView) return;
    const interval = setInterval(() => {
      setDataset(d => (d + 1) % dataSets.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [inView]);

  const currentData = dataSets[dataset];
  const maxVal = 100;
  const width = 320;
  const height = 120;
  const padding = 4;
  const stepX = (width - padding * 2) / (currentData.length - 1);

  const points = currentData.map((v, i) => ({
    x: padding + i * stepX,
    y: height - padding - (v / maxVal) * (height - padding * 2),
  }));

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  const days = ["سبت", "أحد", "اثن", "ثلاث", "أربع", "خمس", "جمعة"];

  const stats = [
    { label: "الطلبات", value: 128, change: "+18%", icon: ShoppingCart, color: "text-primary-400" },
    { label: "الإيرادات", value: 4520, change: "+23%", icon: DollarSign, color: "text-primary-400" },
    { label: "العملاء", value: 56, change: "+9%", icon: Users, color: "text-primary-400" },
  ];

  return (
    <div ref={ref} className="w-full max-w-[400px] mx-auto space-y-3">
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="bg-[#18181B] border border-[#27272A] rounded-[18px] p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <Icon className={`w-4 h-4 ${s.color}`} />
                <span className="text-[10px] font-bold text-primary-400 flex items-center gap-0.5">
                  <ArrowUpRight className="w-3 h-3" />
                  {s.change}
                </span>
              </div>
              <p className="text-xl font-black text-white">
                <AnimatedCounter value={s.value} inView={inView} />
              </p>
              <p className="text-[#8E8E93] text-[10px] font-bold mt-0.5">{s.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Line Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 0.4, duration: 0.5 }}
        className="bg-[#18181B] border border-[#27272A] rounded-[20px] p-5 text-primary-500"
      >
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-black text-white">المبيعات الأسبوعية</span>
          <motion.span
            key={dataset}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[11px] font-bold text-primary-400 bg-primary-500/10 px-3 py-1 rounded-full"
          >
            <TrendingUp className="w-3 h-3 inline ml-1" />
            +23%
          </motion.span>
        </div>

        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-32 overflow-visible">
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path
            key={`area-${dataset}`}
            d={areaPath}
            fill="url(#areaGrad)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
          />
          <motion.path
            key={`line-${dataset}`}
            d={linePath}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
          />
          {points.map((p, i) => (
            <motion.circle
              key={`dot-${dataset}-${i}`}
              cx={p.x}
              cy={p.y}
              r="4"
              fill="#18181B"
              stroke="currentColor"
              strokeWidth="2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2 + i * 0.1, type: "spring", stiffness: 300 }}
            />
          ))}
        </svg>

        <div className="flex justify-between mt-3 px-1">
          {days.map((d, i) => (
            <span key={i} className="text-[9px] text-[#8E8E93] font-bold flex-1 text-center">{d}</span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

/* ─── WhatsApp Order Animation (Loop) ─── */
export function FeatureWhatsApp() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: false, margin: "-40px" });
  const [phase, setPhase] = useState(0); 

  useEffect(() => {
    if (!inView) { setPhase(0); return; }
    // Phase 0: Blank (500ms)
    // Phase 1: Customer message (1500ms)
    // Phase 2: Typing (1200ms)
    // Phase 3: Reply (3000ms)
    const durations = [500, 1500, 1200, 3000];
    const timeout = setTimeout(() => {
      setPhase(p => (p + 1) % 4);
    }, durations[phase]);
    return () => clearTimeout(timeout);
  }, [inView, phase]);

  return (
    <div ref={ref} className="w-full max-w-[380px] mx-auto">
      <div className="bg-white border border-surface-200 rounded-[20px] overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 p-5 border-b border-surface-100">
          <div className="w-11 h-11 rounded-full bg-green-500 flex items-center justify-center shrink-0">
            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z"/></svg>
          </div>
          <div className="flex-1">
            <p className="font-black text-surface-900 text-[15px]">طلب أونلاين #1024</p>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <p className="text-xs text-surface-500 font-bold">متصل الآن</p>
            </div>
          </div>
        </div>
        {/* Messages */}
        <div className="p-5 min-h-[260px] relative flex flex-col">
          {/* Customer message */}
          <AnimatePresence>
            {phase >= 1 && (
              <motion.div
                key={`order-${Math.floor(phase / 4)}`}
                initial={{ opacity: 0, y: 24, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4 }}
                className="bg-surface-50 border border-surface-100 rounded-[18px] rounded-tr-[4px] p-4 max-w-[90%] w-full mr-auto mb-4"
              >
                <p className="text-[13px] font-bold text-surface-900 mb-2 flex items-center gap-1.5">
                  <ShoppingCart className="w-3.5 h-3.5 text-surface-500" />
                  طلب جديد من أحمد:
                </p>
                <div className="space-y-1 text-[12px] text-surface-600 leading-relaxed font-medium">
                  <p>1x برجر كلاسيك — 45 ج.م</p>
                  <p>2x بيبسي كبير — 30 ج.م</p>
                  <div className="border-t border-surface-200 pt-1.5 mt-2">
                    <p className="font-bold text-surface-900 flex items-center gap-1">
                      <Check className="w-3 h-3 text-green-500" />
                      الإجمالي: 75 ج.م
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative flex-1">
            {/* Typing indicator - Absolute to prevent jumping */}
            <AnimatePresence>
              {phase === 2 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="absolute top-0 left-0 flex gap-1.5 px-5 py-3 bg-green-50 rounded-[18px] rounded-tl-[4px] w-fit"
                >
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="w-2 h-2 bg-green-500 rounded-full"
                      animate={{ y: [0, -8, 0] }}
                      transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Reply - Absolute to replace typing smoothly */}
            <AnimatePresence>
              {phase === 3 && (
                <motion.div
                  initial={{ opacity: 0, y: 16, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4 }}
                  className="absolute top-0 left-0 bg-green-50 border border-green-100 rounded-[18px] rounded-tl-[4px] p-4 max-w-[85%] w-full"
                >
                  <p className="text-[13px] font-bold text-green-900 flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-green-600 shrink-0" />
                    تم تأكيد الطلب وجاري التحضير
                  </p>
                  <p className="text-[10px] text-green-600 font-bold mt-2 flex items-center gap-1">
                    10:33 م
                    <Check className="w-3 h-3" />
                    <Check className="w-3 h-3 -mr-2" />
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
