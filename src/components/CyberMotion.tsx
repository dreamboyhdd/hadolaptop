"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useScroll,
  useSpring,
  animate,
} from "framer-motion";

const EASE_CYBER = [0.22, 1, 0.36, 1] as const;

/**
 * Top-of-viewport neon scroll progress bar powered by Framer Motion useScroll + useSpring.
 */
export function CyberScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="fixed inset-x-0 top-0 z-50 h-[2.5px] pointer-events-none bg-gradient-to-r from-cyan-400 via-purple-500 to-[var(--amber)] shadow-[0_0_10px_rgba(37,244,238,0.6)]"
    />
  );
}

/**
 * Viewport-triggered cyber entrance wrapper for sections and panels.
 */
export function CyberReveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "left" | "right" | "scale";
}) {
  const initial =
    direction === "left"
      ? { opacity: 0, x: -24 }
      : direction === "right"
      ? { opacity: 0, x: 24 }
      : direction === "scale"
      ? { opacity: 0, scale: 0.96 }
      : { opacity: 0, y: 22 };

  return (
    <motion.div
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.45, delay, ease: EASE_CYBER }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered container for grids, trust bars, and rankings.
 */
export function CyberStaggerGrid({
  children,
  className = "",
  stagger = 0.055,
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  immediate?: boolean;
}) {
  return (
    <motion.div
      initial="hidden"
      {...(immediate
        ? { animate: "visible" }
        : { whileInView: "visible", viewport: { once: true, amount: 0.06 } })}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CyberStaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.98 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.4, ease: EASE_CYBER },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated numeric counter for HUD telemetry panels.
 */
export function CyberCounter({
  value,
  locale = "vi-VN",
  suffix = "",
}: {
  value: number;
  locale?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.05,
      ease: EASE_CYBER,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, value]);

  return (
    <span ref={ref}>
      {display.toLocaleString(locale)}
      {suffix}
    </span>
  );
}

/**
 * Pulsing radar beacon indicator for live HUD badges.
 */
export function NeonPulseBeacon({
  colorClass = "bg-[var(--teal)]",
}: {
  colorClass?: string;
}) {
  return (
    <span className="relative flex h-2 w-2 shrink-0">
      <span
        className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${colorClass}`}
      />
      <span className={`relative inline-flex h-2 w-2 rounded-full ${colorClass}`} />
    </span>
  );
}
