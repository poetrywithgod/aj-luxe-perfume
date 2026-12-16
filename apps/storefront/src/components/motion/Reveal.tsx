"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;
const VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const;

type Direction = "up" | "down" | "left" | "right";

function offset(direction: Direction, distance: number) {
  switch (direction) {
    case "up":
      return { y: distance };
    case "down":
      return { y: -distance };
    case "left":
      return { x: distance };
    case "right":
      return { x: -distance };
  }
}

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: Direction;
  distance?: number;
};

/** Fades, blurs and slides content into place the first time it scrolls into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  direction = "up",
  distance = 56,
}: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{
        opacity: 0,
        filter: "blur(10px)",
        ...offset(direction, distance),
      }}
      whileInView={{ opacity: 1, filter: "blur(0px)", x: 0, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.95, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

const staggerContainer = (gap: number, delay: number): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});

const staggerItem = (direction: Direction, distance: number): Variants => ({
  hidden: {
    opacity: 0,
    scale: 0.94,
    filter: "blur(8px)",
    ...offset(direction, distance),
  },
  show: {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    x: 0,
    y: 0,
    transition: { duration: 0.85, ease: EASE },
  },
});

type StaggerProps = {
  children: ReactNode;
  className?: string;
  gap?: number;
  delay?: number;
};

/** Reveals its <StaggerItem> children one after another when scrolled into view. */
export function Stagger({
  children,
  className,
  gap = 0.12,
  delay = 0,
}: StaggerProps) {
  return (
    <motion.div
      className={className}
      variants={staggerContainer(gap, delay)}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  direction = "up",
  distance = 56,
}: {
  children: ReactNode;
  className?: string;
  direction?: Direction;
  distance?: number;
}) {
  return (
    <motion.div className={className} variants={staggerItem(direction, distance)}>
      {children}
    </motion.div>
  );
}

/**
 * Curtain-style reveal: the box is wiped open from one edge while its
 * contents settle from a slight zoom. Use it around photos.
 */
export function Wipe({
  children,
  className,
  delay = 0,
  from = "left",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  from?: "left" | "right" | "bottom";
}) {
  const hidden =
    from === "left"
      ? "inset(0 100% 0 0 round 2rem)"
      : from === "right"
        ? "inset(0 0 0 100% round 2rem)"
        : "inset(100% 0 0 0 round 2rem)";

  return (
    <motion.div
      className={className}
      initial={{ clipPath: hidden }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0% round 2rem)" }}
      viewport={VIEWPORT}
      transition={{ duration: 1.3, ease: EASE, delay }}
    >
      <motion.div
        className="h-full w-full"
        initial={{ scale: 1.35 }}
        whileInView={{ scale: 1 }}
        viewport={VIEWPORT}
        transition={{ duration: 1.6, ease: EASE, delay }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
