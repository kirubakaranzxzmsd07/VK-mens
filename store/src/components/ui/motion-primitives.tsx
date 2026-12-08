"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;

export function EditorialReveal({
  children,
  className = "",
  delay = 0,
  y = 24,
  duration = 0.65,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ImageCurtainReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.88, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.65, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MarqueeTicker({ items }: { items: string[] }) {
  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div
      className="overflow-hidden border-y border-[#CE936D]/40 bg-[#0D0A0C] py-3.5 text-[#EAE1D5] select-none"
      aria-hidden="true"
    >
      <div className="animate-vk-marquee">
        {repeated.map((item, idx) => (
          <div
            key={`${item}-${idx}`}
            className="flex items-center gap-6 pr-6 shrink-0"
          >
            <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.28em] font-medium whitespace-nowrap">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#D44725]" />
          </div>
        ))}
      </div>
    </div>
  );
}
