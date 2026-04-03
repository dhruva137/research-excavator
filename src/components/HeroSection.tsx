import NetworkBackground from "./NetworkBackground";

export default function HeroSection() {
  return (
    <>
      {/* Dynamic Background */}
      <div className="absolute inset-0 z-0">
        <NetworkBackground />
      </div>

      <div className="relative z-10 w-full flex flex-col items-center">
        {/* Brand */}
        <div className="hero-label mb-8 flex flex-col items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs uppercase tracking-[0.4em] text-ink-muted font-light">
              EXCAVATOR
            </span>
            <span className="bg-[var(--color-amber)] text-black text-[7px] font-black font-mono px-2 py-0.5 rounded-sm uppercase tracking-wider">
              V6 BETA
            </span>
          </div>
        </div>
        
        <h1 className="hero-heading font-serif italic text-5xl md:text-[clamp(60px,9vw,110px)] leading-[1.05] text-ink tracking-tight mb-6 max-w-5xl px-4">
          <span className="hero-word">Turn </span>
          <span className="hero-word">Research </span>
          <span className="hero-word">Into</span>
          <br />
          <span className="hero-word hero-word--gold">Products.</span>
        </h1>

        <p className="font-sans text-ink-muted text-base md:text-lg max-w-xl mt-4 hero-subtitle leading-relaxed text-center px-6">
          AI-powered intelligence that reads research papers, identifies what hasn't been built yet, and gives you the build plan.
        </p>

        <div className="hero-dashes mt-6 flex items-center gap-4 text-[10px] font-mono text-ink-muted uppercase tracking-wider opacity-40">
          <span>Semantic Scholar</span>
          <span className="text-[var(--color-amber)]">×</span>
          <span>OpenRouter</span>
          <span className="text-[var(--color-amber)]">×</span>
          <span>GitHub</span>
        </div>
      </div>
    </>
  );
}
