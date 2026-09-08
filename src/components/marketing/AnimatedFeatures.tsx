"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

/* ───────── Product Card Animation ───────── */
export function FeatureProducts() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  const products = [
    { name: "برجر كلاسيك", price: "45", emoji: "🍔" },
    { name: "بيتزا مارجريتا", price: "89", emoji: "🍕" },
    { name: "لاتيه كبير", price: "35", emoji: "☕" },
  ];

  return (
    <div ref={ref} className="w-full max-w-[360px] mx-auto">
      <div className="space-y-3">
        {products.map((p, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: i * 0.18, duration: 0.5, ease: "easeOut" }}
            className="bg-white border border-surface-200 rounded-[20px] p-4 flex items-center gap-4"
          >
            <div className="w-14 h-14 rounded-[16px] bg-surface-50 flex items-center justify-center text-2xl shrink-0">
              {p.emoji}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-surface-900 text-[15px] truncate">{p.name}</p>
              <p className="text-surface-500 text-sm font-medium">{p.price} ج.م</p>
            </div>
            <motion.div
              initial={{ scale: 0 }}
              animate={inView ? { scale: 1 } : {}}
              transition={{ delay: 0.6 + i * 0.15, type: "spring", stiffness: 300 }}
              className="w-9 h-9 rounded-full bg-primary-500 text-white flex items-center justify-center shrink-0"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            </motion.div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ───────── Dashboard Stats Animation ───────── */
export function FeatureDashboard() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [counts, setCounts] = useState({ orders: 0, revenue: 0, customers: 0 });

  useEffect(() => {
    if (!inView) return;
    const targets = { orders: 128, revenue: 4520, customers: 56 };
    const duration = 1500;
    const steps = 40;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      setCounts({
        orders: Math.round(targets.orders * progress),
        revenue: Math.round(targets.revenue * progress),
        customers: Math.round(targets.customers * progress),
      });
      if (step >= steps) clearInterval(timer);
    }, duration / steps);
    return () => clearInterval(timer);
  }, [inView]);

  const bars = [35, 52, 40, 68, 55, 80, 62];

  return (
    <div ref={ref} className="w-full max-w-[360px] mx-auto">
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: "طلب", value: counts.orders, color: "text-primary-600" },
          { label: "ج.م", value: counts.revenue.toLocaleString(), color: "text-blue-600" },
          { label: "عميل", value: counts.customers, color: "text-amber-600" },
        ].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: i * 0.12, duration: 0.4 }}
            className="bg-white border border-surface-200 rounded-[16px] p-3 text-center"
          >
            <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-surface-500 text-xs font-bold mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </div>
      {/* Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 0.4, duration: 0.5 }}
        className="bg-white border border-surface-200 rounded-[20px] p-5"
      >
        <div className="flex items-end justify-between gap-2 h-28">
          {bars.map((h, i) => (
            <motion.div
              key={i}
              className="flex-1 bg-primary-100 rounded-t-[6px] relative overflow-hidden"
              style={{ height: "100%" }}
            >
              <motion.div
                className="absolute bottom-0 w-full bg-primary-500 rounded-t-[6px]"
                initial={{ height: 0 }}
                animate={inView ? { height: `${h}%` } : {}}
                transition={{ delay: 0.6 + i * 0.08, duration: 0.6, ease: "easeOut" }}
              />
            </motion.div>
          ))}
        </div>
        <div className="flex justify-between mt-3">
          <span className="text-[10px] text-surface-400 font-bold">السبت</span>
          <span className="text-[10px] text-surface-400 font-bold">الجمعة</span>
        </div>
      </motion.div>
    </div>
  );
}

/* ───────── WhatsApp Order Animation ───────── */
export function FeatureWhatsApp() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <div ref={ref} className="w-full max-w-[360px] mx-auto">
      <div className="bg-white border border-surface-200 rounded-[20px] overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-surface-100">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
            <svg className="w-5 h-5 text-green-600" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z"/></svg>
          </div>
          <div>
            <p className="font-bold text-surface-900 text-sm">طلب جديد #1024</p>
            <p className="text-xs text-surface-500 font-medium">الآن</p>
          </div>
        </div>
        {/* Messages */}
        <div className="p-4 space-y-3 min-h-[180px]">
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="bg-surface-50 border border-surface-100 rounded-[16px] rounded-tr-[4px] p-3 max-w-[85%] mr-auto"
          >
            <p className="text-sm font-bold text-surface-900 mb-1">طلب جديد من أحمد:</p>
            <p className="text-xs text-surface-600 leading-relaxed">1x برجر كلاسيك — 45 ج.م{"\n"}2x بيبسي كبير — 30 ج.م{"\n"}────────{"\n"}الإجمالي: 75 ج.م ✅</p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{ delay: 0.8, duration: 0.4 }}
            className="bg-green-50 border border-green-100 rounded-[16px] rounded-tl-[4px] p-3 max-w-[75%] ml-auto"
          >
            <p className="text-sm font-bold text-green-800">أهلاً أحمد! ✋ طلبك اتأكد وجاري تحضيره 🍔</p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
