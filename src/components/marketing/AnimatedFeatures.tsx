"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useScroll, useTransform } from "framer-motion";

/* ───────── Product Card Animation ───────── */
export function FeatureProducts() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });

  const products = [
    { name: "برجر كلاسيك", price: "45", emoji: "🍔" },
    { name: "بيتزا مارجريتا", price: "89", emoji: "🍕" },
    { name: "لاتيه كبير", price: "35", emoji: "☕" },
  ];

  return (
    <div ref={ref} className="w-full max-w-[380px] mx-auto perspective-[1000px]">
      <div className="space-y-4">
        {products.map((p, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: 80, rotateY: -15 }}
            animate={inView ? { opacity: 1, x: 0, rotateY: 0 } : {}}
            transition={{ delay: i * 0.2, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white border border-surface-200 rounded-[20px] p-5 flex items-center gap-4"
          >
            <motion.div
              initial={{ scale: 0, rotate: -90 }}
              animate={inView ? { scale: 1, rotate: 0 } : {}}
              transition={{ delay: 0.3 + i * 0.2, type: "spring", stiffness: 200, damping: 12 }}
              className="w-16 h-16 rounded-[16px] bg-surface-50 flex items-center justify-center text-3xl shrink-0"
            >
              {p.emoji}
            </motion.div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-surface-900 text-[16px] truncate">{p.name}</p>
              <p className="text-surface-500 text-sm font-medium mt-0.5">{p.price} ج.م</p>
            </div>
            <motion.div
              initial={{ scale: 0 }}
              animate={inView ? { scale: 1 } : {}}
              transition={{ delay: 0.8 + i * 0.2, type: "spring", stiffness: 400, damping: 10 }}
              whileHover={{ scale: 1.2, rotate: 90 }}
              className="w-10 h-10 rounded-full bg-primary-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            </motion.div>
          </motion.div>
        ))}
      </div>
      {/* Floating badge */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.8 }}
        animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
        transition={{ delay: 1.4, type: "spring", stiffness: 200 }}
        className="mt-5 flex justify-center"
      >
        <div className="inline-flex items-center gap-2 bg-primary-500 text-white px-5 py-2.5 rounded-full text-sm font-bold">
          <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 1.5 }}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
          </motion.div>
          تم إضافة 3 منتجات بنجاح
        </div>
      </motion.div>
    </div>
  );
}

/* ───────── Dashboard Stats Animation ───────── */
export function FeatureDashboard() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [counts, setCounts] = useState({ orders: 0, revenue: 0, customers: 0 });

  useEffect(() => {
    if (!inView) return;
    const targets = { orders: 128, revenue: 4520, customers: 56 };
    const duration = 2000;
    const steps = 60;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const t = step / steps;
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setCounts({
        orders: Math.round(targets.orders * eased),
        revenue: Math.round(targets.revenue * eased),
        customers: Math.round(targets.customers * eased),
      });
      if (step >= steps) clearInterval(timer);
    }, duration / steps);
    return () => clearInterval(timer);
  }, [inView]);

  const bars = [35, 52, 40, 68, 55, 80, 62];

  return (
    <div ref={ref} className="w-full max-w-[380px] mx-auto">
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: "طلب", value: counts.orders, color: "text-primary-600", bg: "bg-primary-50" },
          { label: "ج.م", value: counts.revenue.toLocaleString(), color: "text-blue-600", bg: "bg-blue-50" },
          { label: "عميل", value: counts.customers, color: "text-amber-600", bg: "bg-amber-50" },
        ].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 40, scale: 0.8 }}
            animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{ delay: i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white border border-surface-200 rounded-[18px] p-4 text-center"
          >
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-surface-500 text-xs font-bold mt-1">{s.label}</p>
          </motion.div>
        ))}
      </div>
      {/* Chart */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ delay: 0.5, duration: 0.6 }}
        className="bg-white border border-surface-200 rounded-[20px] p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-black text-surface-900">المبيعات الأسبوعية</span>
          <motion.span
            initial={{ opacity: 0, x: -10 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 1.5 }}
            className="text-xs font-bold text-primary-600 bg-primary-50 px-3 py-1 rounded-full"
          >
            +23% ↑
          </motion.span>
        </div>
        <div className="flex items-end justify-between gap-2.5 h-32">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 relative" style={{ height: "100%" }}>
              <motion.div
                className="absolute bottom-0 w-full bg-primary-500 rounded-t-[8px]"
                initial={{ height: 0 }}
                animate={inView ? { height: `${h}%` } : {}}
                transition={{ delay: 0.7 + i * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-3">
          {["سبت", "أحد", "اثن", "ثلاث", "أربع", "خمس", "جمعة"].map((d, i) => (
            <span key={i} className="text-[9px] text-surface-400 font-bold flex-1 text-center">{d}</span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

/* ───────── WhatsApp Order Animation ───────── */
export function FeatureWhatsApp() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [showTyping, setShowTyping] = useState(false);
  const [showReply, setShowReply] = useState(false);

  useEffect(() => {
    if (!inView) return;
    const t1 = setTimeout(() => setShowTyping(true), 1200);
    const t2 = setTimeout(() => { setShowTyping(false); setShowReply(true); }, 2400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [inView]);

  return (
    <div ref={ref} className="w-full max-w-[380px] mx-auto">
      <div className="bg-white border border-surface-200 rounded-[20px] overflow-hidden">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-3 p-5 border-b border-surface-100"
        >
          <div className="w-11 h-11 rounded-full bg-green-500 flex items-center justify-center">
            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z"/></svg>
          </div>
          <div>
            <p className="font-black text-surface-900 text-[15px]">طلب جديد #1024</p>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <p className="text-xs text-surface-500 font-bold">متصل الآن</p>
            </div>
          </div>
        </motion.div>
        {/* Messages */}
        <div className="p-5 space-y-4 min-h-[220px]">
          {/* Customer message */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{ delay: 0.4, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="bg-surface-50 border border-surface-100 rounded-[18px] rounded-tr-[4px] p-4 max-w-[90%] mr-auto"
          >
            <p className="text-[14px] font-bold text-surface-900 mb-2">🛒 طلب جديد من أحمد:</p>
            <div className="space-y-1.5 text-[13px] text-surface-600 leading-relaxed font-medium">
              <p>1x برجر كلاسيك — 45 ج.م</p>
              <p>2x بيبسي كبير — 30 ج.م</p>
              <div className="border-t border-surface-200 pt-1.5 mt-2">
                <p className="font-bold text-surface-900">الإجمالي: 75 ج.م ✅</p>
              </div>
            </div>
            <p className="text-[10px] text-surface-400 font-bold mt-2">10:32 م</p>
          </motion.div>

          {/* Typing indicator */}
          {showTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-1 px-4 py-3 bg-green-50 rounded-[18px] rounded-tl-[4px] w-fit ml-auto"
            >
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="w-2 h-2 bg-green-500 rounded-full"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
                />
              ))}
            </motion.div>
          )}

          {/* Reply */}
          {showReply && (
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="bg-green-50 border border-green-100 rounded-[18px] rounded-tl-[4px] p-4 max-w-[85%] ml-auto"
            >
              <p className="text-[14px] font-bold text-green-900">أهلاً أحمد! ✋ طلبك اتأكد وجاري التحضير 🍔🔥</p>
              <p className="text-[10px] text-green-600 font-bold mt-2">10:33 م ✓✓</p>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
