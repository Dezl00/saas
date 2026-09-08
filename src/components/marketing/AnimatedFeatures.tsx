"use client";

import { useEffect, useState } from "react";
import { Plus, Edit2, BarChart3, TrendingUp, MessageCircle, Send, Check } from "lucide-react";

export function AnimatedProductFeature() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((s) => (s + 1) % 4);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full max-w-sm mx-auto bg-surface-50 rounded-[32px] border border-surface-200 p-6 overflow-hidden h-[300px] flex flex-col justify-center">
      <div className={`transition-all duration-500 ease-in-out transform ${step === 0 ? 'scale-100 opacity-100' : 'scale-95 opacity-50'} bg-white border border-surface-200 p-4 rounded-[24px] mb-4 flex items-center gap-4`}>
        <div className="w-16 h-16 bg-surface-100 rounded-[16px] flex items-center justify-center">
          <span className="text-2xl">🍔</span>
        </div>
        <div className="flex-1">
          <div className="h-4 w-24 bg-surface-200 rounded-full mb-2"></div>
          <div className="h-3 w-16 bg-surface-100 rounded-full"></div>
        </div>
        <div className="w-8 h-8 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
          <Edit2 className="w-4 h-4" />
        </div>
      </div>

      <div className={`transition-all duration-500 ease-in-out transform ${step === 1 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'} absolute inset-x-6 bottom-16 bg-white border border-primary-200 p-4 rounded-[24px] shadow-sm z-10`}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-bold text-surface-900">تعديل المنتج</span>
          <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-1 rounded-[8px]">تم الحفظ</span>
        </div>
        <div className="h-10 w-full bg-surface-50 rounded-[12px] border border-surface-200 mb-2 flex items-center px-3">
          <span className="text-sm font-medium text-surface-900">برجر لحم دبل</span>
        </div>
        <div className="h-10 w-32 bg-surface-50 rounded-[12px] border border-surface-200 flex items-center px-3">
          <span className="text-sm font-medium text-surface-900">150 ج.م</span>
        </div>
      </div>
      
      {step === 2 && (
         <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-20 transition-opacity duration-500">
           <div className="bg-primary-500 text-white p-4 rounded-full scale-in-center">
             <Check className="w-8 h-8" />
           </div>
         </div>
      )}
    </div>
  );
}

export function AnimatedDashboardFeature() {
  const [heights, setHeights] = useState([30, 45, 20, 60, 40, 80, 50]);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeights(heights.map(() => Math.floor(Math.random() * 60) + 20));
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="w-full max-w-sm mx-auto bg-surface-50 rounded-[32px] border border-surface-200 p-6 h-[300px] flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-sm font-bold text-surface-500 mb-1">مبيعات اليوم</p>
          <p className="text-2xl font-black text-surface-900">4,520 ج.م</p>
        </div>
        <div className="bg-success-50 text-success-600 px-3 py-1.5 rounded-[12px] flex items-center gap-1">
          <TrendingUp className="w-4 h-4" />
          <span className="text-sm font-bold">+12%</span>
        </div>
      </div>

      <div className="flex-1 flex items-end justify-between gap-2 mt-auto">
        {heights.map((h, i) => (
          <div key={i} className="w-full bg-primary-100 rounded-t-[8px] relative group overflow-hidden" style={{ height: '100%' }}>
            <div 
              className="absolute bottom-0 w-full bg-primary-500 rounded-t-[8px] transition-all duration-1000 ease-in-out"
              style={{ height: `${h}%` }}
            ></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnimatedWhatsAppFeature() {
  const [messages, setMessages] = useState<number[]>([0]);

  useEffect(() => {
    const timer = setInterval(() => {
      setMessages(prev => {
        if (prev.length >= 3) return [0];
        return [...prev, prev.length];
      });
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="w-full max-w-sm mx-auto bg-surface-50 rounded-[32px] border border-surface-200 p-6 h-[300px] flex flex-col relative overflow-hidden">
      <div className="flex items-center gap-3 border-b border-surface-200 pb-4 mb-4">
        <div className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
          <MessageCircle className="w-6 h-6" />
        </div>
        <div>
          <p className="font-bold text-surface-900 text-sm">طلب جديد #1024</p>
          <p className="text-xs text-surface-500 font-medium">الآن</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-3">
        {messages.includes(0) && (
          <div className="bg-white border border-surface-200 rounded-[16px] rounded-tr-none p-3 self-end max-w-[80%] animate-in fade-in slide-in-from-bottom-4 duration-500">
            <p className="text-sm font-bold text-surface-900 mb-1">مرحباً، أريد تأكيد طلبي:</p>
            <p className="text-xs font-medium text-surface-600">1x بيتزا مارجريتا كبير</p>
            <p className="text-xs font-medium text-surface-600">2x بيبسي</p>
          </div>
        )}
        {messages.includes(1) && (
          <div className="bg-primary-50 border border-primary-100 rounded-[16px] rounded-tl-none p-3 self-start max-w-[80%] animate-in fade-in slide-in-from-bottom-4 duration-500">
            <p className="text-sm font-bold text-primary-900">أهلاً بك! تم استلام طلبك وجاري تحضيره 🍕</p>
          </div>
        )}
        {messages.includes(2) && (
          <div className="flex items-center gap-2 self-start mt-2 animate-in fade-in duration-300">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-surface-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-1.5 h-1.5 bg-surface-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-1.5 h-1.5 bg-surface-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
