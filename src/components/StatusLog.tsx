"use client";

interface StatusLogProps {
  logs: string[];
}

export default function StatusLog({ logs }: StatusLogProps) {
  if (logs.length === 0) return null;

  return (
    <div className="w-full max-w-3xl mx-auto mt-6 bg-transparent text-left animate-slide-up-fade">
      <div className="font-mono text-xs text-ink-muted flex flex-col space-y-1.5 p-4 dashed-border">
        {logs.map((log, i) => (
          <div key={i} className="flex gap-2 items-start">
            <span className="text-[var(--color-amber)] shrink-0">→</span>
            <span>{log}</span>
          </div>
        ))}
        {/* Blinking cursor on the final line to show it's "thinking" */}
        <div className="flex gap-2 items-start mt-1">
          <span className="text-[var(--color-amber)] shrink-0 opacity-0">→</span>
          <span className="w-2 h-3 bg-ink-muted animate-blink inline-block mt-0.5" />
        </div>
      </div>
    </div>
  );
}
