"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  targetIso: string;
  label?: string;
}

export function CountdownTimer({ targetIso, label }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  useEffect(() => {
    const compute = () => {
      const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setRemaining({ days, hours, minutes, seconds });
    };
    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="inline-flex flex-col gap-1.5">
      {label && (
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          {label}
        </span>
      )}
      <div className="flex items-center gap-2 font-mono text-sm sm:text-base">
        {[
          { val: remaining ? pad(remaining.days) : "--", unit: "D" },
          { val: remaining ? pad(remaining.hours) : "--", unit: "H" },
          { val: remaining ? pad(remaining.minutes) : "--", unit: "M" },
          { val: remaining ? pad(remaining.seconds) : "--", unit: "S" },
        ].map((seg, idx) => (
          <div key={seg.unit} className="flex items-center gap-2">
            <div className="flex items-baseline gap-1 border border-white/10 bg-[#101014]/90 px-2.5 py-1.5 backdrop-blur-sm">
              <span className="font-bold text-white">{seg.val}</span>
              <span className="text-[10px] text-[#c8ff00]">{seg.unit}</span>
            </div>
            {idx < 3 && <span className="text-zinc-600">:</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
