"use client";

import { useRef, useEffect, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

interface Props {
  children: React.ReactNode;
  index: number;
  total: number;
  className?: string;
  isDark?: boolean;
}

export function StackingSection({ children, index, total, className = "", isDark = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    // Enable effect only on desktop with decent height to prevent cropping
    const checkSize = () => setIsDesktop(window.innerWidth >= 1024 && window.innerHeight >= 700);
    checkSize();
    window.addEventListener("resize", checkSize);
    return () => window.removeEventListener("resize", checkSize);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  });

  const isLast = index === total - 1;
  
  // "ينطوي" effect: scale down, fade, and slight push down as it gets covered
  const scale = useTransform(scrollYProgress, [0, 1], [1, isLast ? 1 : 0.9]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, isLast ? 1 : 0.3]);
  const y = useTransform(scrollYProgress, [0, 1], [0, isLast ? 0 : 50]);

  if (!isDesktop) {
    // Normal rendering for mobile to allow native scrolling
    return <section className={className}>{children}</section>;
  }

  return (
    <div ref={containerRef} className={`relative w-full h-[100vh] ${isDark ? 'bg-black' : 'bg-[#FAFAFA]'}`}>
      <motion.section 
        style={{ scale, opacity, y }} 
        className={`sticky top-0 w-full h-[100vh] flex flex-col justify-center overflow-hidden origin-top shadow-[0_30px_60px_rgba(0,0,0,0.15)] rounded-b-[40px] ${className}`}
      >
        <div className="w-full max-h-[100vh] overflow-y-auto no-scrollbar">
          {children}
        </div>
      </motion.section>
    </div>
  );
}
