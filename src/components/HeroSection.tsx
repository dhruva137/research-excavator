export default function HeroSection() {
  return (
    <section className="relative mb-12 w-full max-w-3xl mx-auto">
      {/* Decorative crosshatch SVG top-right */}
      <div 
        className="absolute -top-4 -right-4 w-32 h-32 opacity-20 pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(45deg, var(--color-ink-faint) 25%, transparent 25%, transparent 75%, var(--color-ink-faint) 75%, var(--color-ink-faint)), linear-gradient(45deg, var(--color-ink-faint) 25%, transparent 25%, transparent 75%, var(--color-ink-faint) 75%, var(--color-ink-faint))",
          backgroundSize: "20px 20px",
          backgroundPosition: "0 0, 10px 10px"
        }}
        aria-hidden="true"
      />

      <div className="flex flex-col space-y-4 relative z-10">
        <span className="font-mono text-[10px] md:text-xs uppercase tracking-widest text-ink">
          Research Excavator · Field Edition
        </span>

        <h1 className="font-serif italic text-4xl md:text-[clamp(52px,8vw,96px)] leading-[1.1] text-ink tracking-tight">
          Paste a paper.<br />
          Unearth the <span className="text-[var(--color-amber)] italic">Gap.</span>
        </h1>

        <p className="font-sans text-ink-muted text-lg md:text-xl max-w-2xl mt-4">
          Drop any arXiv link. We score the implementation gap, name the repo, and write the build plan.
        </p>
      </div>

      <div className="hidden md:block w-32 font-mono text-ink-muted mt-8 opacity-50 select-none">
        — — — — — —
      </div>
    </section>
  );
}
