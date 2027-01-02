import { Eyes } from "@/components/eyes";
import { LIVE_URL } from "@/koda/site";

export function Hero() {
  return (
    <section id="top" className="hero relative px-[clamp(20px,6vw,88px)]">
      <h1 tabIndex={-1} className="outline-none max-w-[13.5em] text-[clamp(36px,min(6.3vw,11.5svh),92px)] font-normal leading-[1] tracking-[-0.055em]">
        One calm window for a whole team of agents
      </h1>
      <p className="mt-[clamp(14px,2.7svh,24px)] max-w-[34em] text-[clamp(17px,1.4vw,20px)] leading-normal text-fg-secondary">
        Every AI agent gets a name, a face, a job and a cost you can see.
      </p>
      <div className="mt-[clamp(18px,3.6svh,32px)] flex flex-wrap items-center gap-2.5">
        <a href={LIVE_URL} target="_blank" rel="noopener" className="btn btn-primary">
          Try it in your browser
          <Eyes />
        </a>
        <a href="#run" className="btn btn-plain">
          Run it from source
        </a>
      </div>
      <p className="mt-[clamp(12px,2.2svh,20px)] max-w-[36em] text-sm text-fg-muted">
        Free and open source, for macOS, Windows and Linux.
      </p>
    </section>
  );
}
