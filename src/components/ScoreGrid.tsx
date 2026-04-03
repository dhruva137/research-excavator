"use client";

import { useEffect, useState } from "react";

interface ScoreProps {
  label: string;
  value: number;
  delay: number;
}

function AnimatedScoreItem({ label, value, delay }: ScoreProps) {
  const [currentValue, setCurrentValue] = useState(0);

  useEffect(() => {
    const duration = 800;
    const steps = 20;
    const stepTime = duration / steps;
    const increment = value / steps;
    let currentStep = 0;

    const timerId = setTimeout(() => {
      const intervalId = setInterval(() => {
        currentStep++;
        setCurrentValue((prev) => {
          const next = prev + increment;
          return currentStep >= steps ? value : Number(next.toFixed(1));
        });
        if (currentStep >= steps) clearInterval(intervalId);
      }, stepTime);
    }, delay);

    return () => clearTimeout(timerId);
  }, [value, delay]);

  // Use the actual value for the bar width but animate it via CSS
  const [barWidth, setBarWidth] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setBarWidth(value), delay + 100);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return (
    <div className="flex flex-col items-center dashed-border p-4 h-full relative overflow-hidden group">
      {/* Number */}
      <div className="font-serif text-4xl font-tabular-nums text-ink mb-1 group-hover:scale-105 transition-transform">
        {Math.round(currentValue)}
      </div>
      {/* Label */}
      <div className="font-mono text-[10px] uppercase text-ink-muted text-center leading-tight">
        {label}
      </div>
      {/* Animated Bar underneath label */}
      <div className="w-full h-1 bg-ink-faint mt-3 opacity-20 relative overflow-hidden">
        <div 
          className="absolute left-0 top-0 h-full bg-[var(--color-amber)] transition-all duration-1000 ease-out"
          style={{ width: `${barWidth * 10}%` }}
        />
      </div>
    </div>
  );
}

export default function ScoreGrid({ scores }: { scores: { proofStrength: number; practicalValue: number; toolingQuality: number; confidence: number } }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <AnimatedScoreItem label="Proof Strength" value={scores?.proofStrength || 0} delay={100} />
      <AnimatedScoreItem label="Practical Value" value={scores?.practicalValue || 0} delay={300} />
      <AnimatedScoreItem label="Existing Tooling" value={scores?.toolingQuality || 0} delay={500} />
      <AnimatedScoreItem label="Confidence" value={scores?.confidence || 0} delay={700} />
    </div>
  );
}
