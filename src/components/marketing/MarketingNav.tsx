"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Store, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  platformName: string;
  platformLogo: string | null;
}

export function MarketingNav({ platformName, platformLogo }: Props) {
  const [isOpen, setIsOpen] = useState(false);

  const links = [
    { name: "المميزات", href: "#features" },
    { name: "كيف تعمل المنصة", href: "#how-it-works" },
    { name: "الأسعار", href: "#pricing" },
  ];

  return (
    <>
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

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center gap-8">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className="text-sm font-bold text-surface-600 hover:text-primary-600 transition-colors">
                  {link.name}
                </Link>
              ))}
            </div>

            <div className="hidden md:flex items-center gap-3">
              <Link href="/login" className="px-5 py-2.5 text-sm font-bold text-surface-600 hover:text-surface-900 transition-colors">
                تسجيل الدخول
              </Link>
              <Link href="/register" className="px-5 py-2.5 text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-[14px] transition-colors">
                ابدأ مجاناً
              </Link>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setIsOpen(true)}
              className="md:hidden p-2 text-surface-600 hover:text-surface-900 bg-surface-50 rounded-lg"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-surface-950/60 backdrop-blur-sm z-[60] md:hidden"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-4/5 max-w-sm bg-white z-[70] shadow-2xl flex flex-col md:hidden"
            >
              <div className="p-5 border-b border-surface-100 flex items-center justify-between">
                <span className="font-black text-surface-950">{platformName}</span>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 bg-surface-50 text-surface-600 rounded-full hover:bg-surface-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto py-6 px-5 flex flex-col gap-5">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    className="text-base font-bold text-surface-700 hover:text-primary-600 border-b border-surface-50 pb-4"
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
              <div className="p-5 border-t border-surface-100 flex flex-col gap-3">
                <Link
                  href="/login"
                  onClick={() => setIsOpen(false)}
                  className="w-full py-3.5 text-center text-[15px] font-bold text-surface-700 bg-surface-50 hover:bg-surface-100 rounded-[14px] transition-colors"
                >
                  تسجيل الدخول
                </Link>
                <Link
                  href="/register"
                  onClick={() => setIsOpen(false)}
                  className="w-full py-3.5 text-center text-[15px] font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-[14px] transition-colors"
                >
                  ابدأ مجاناً
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
