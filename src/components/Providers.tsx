"use client";
import { MotionConfig } from "motion/react";

export default function Providers({ children }: { children: React.ReactNode }) {
  // Animations switch off for visitors who ask their device to reduce motion.
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
