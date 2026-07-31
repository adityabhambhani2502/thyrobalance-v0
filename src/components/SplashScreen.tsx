"use client";

import { useState, useEffect } from "react";
import Logo from "@/components/Logo";

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const [phase, setPhase] = useState<"enter" | "hold" | "exit">("enter");

  useEffect(() => {
    const holdTimer = setTimeout(() => setPhase("hold"), 600);
    const exitTimer = setTimeout(() => setPhase("exit"), 2200);
    const finishTimer = setTimeout(() => onFinish(), 2800);
    return () => {
      clearTimeout(holdTimer);
      clearTimeout(exitTimer);
      clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{
        background: "radial-gradient(ellipse at 50% 30%, #2e1065 0%, #150a29 70%)",
        opacity: phase === "exit" ? 0 : 1,
        transition: "opacity 0.6s ease-out",
      }}
    >
      <div
        style={{
          transform: phase === "enter" ? "scale(0.8) translateY(20px)" : "scale(1) translateY(0)",
          opacity: phase === "enter" ? 0 : 1,
          transition: "all 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <Logo className="w-[160px] h-[160px]" />
      </div>
      <h1
        className="mt-6 text-2xl font-bold tracking-widest"
        style={{
          color: "#c4b5fd",
          opacity: phase === "enter" ? 0 : 1,
          transform: phase === "enter" ? "translateY(10px)" : "translateY(0)",
          transition: "all 0.5s ease 0.2s",
        }}
      >
        ThyroBalance
      </h1>
      <p
        className="mt-2 text-sm tracking-wide"
        style={{
          color: "#a78bfa",
          opacity: phase === "enter" ? 0 : 1,
          transition: "opacity 0.5s ease 0.4s",
        }}
      >
        Evidence-based levothyroxine dosing
      </p>
      <div className="mt-8 flex gap-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="block h-2 w-2 rounded-full"
            style={{
              background: "linear-gradient(135deg, #c4b5fd, #7c3aed)",
              animationName: phase !== "exit" ? "splashBounce" : "none",
              animationDuration: "1.2s",
              animationTimingFunction: "ease-in-out",
              animationIterationCount: "infinite",
              animationDelay: `${i * 200}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
