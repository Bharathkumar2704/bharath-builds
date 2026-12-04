"use client";
import { motion, useScroll, useSpring } from "motion/react";

export default function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return <motion.div style={{ scaleX }} className="progress-bar fixed top-16 left-0 right-0 h-[3px] z-50 bg-gradient-to-r from-cyan-400 to-emerald-400" />;
}
