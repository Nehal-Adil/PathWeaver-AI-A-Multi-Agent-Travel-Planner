import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import AiButton from "@/components/design-system/ai-button";
import { testimonials } from "@/data/seed";
import { cn } from "@/lib/utils";

const CARD = 320;
const GAP = 16;
const n = testimonials.length;
// Three copies so there's always a card on each side; we stay in the middle copy.
const loop = [...testimonials, ...testimonials, ...testimonials];

export function TestimonialCarousel() {
  const [pos, setPos] = useState(n + Math.floor(n / 2));
  const [animate, setAnimate] = useState(true);

  // After sliding out of the middle copy, jump back invisibly.
  const onEnd = () => {
    if (pos < n || pos >= 2 * n) {
      setAnimate(false);
      setPos(((pos % n) + n) % n + n);
    }
  };
  useEffect(() => {
    if (!animate) {
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
      return () => cancelAnimationFrame(id);
    }
  }, [animate]);

  const go = (d: number) => animate && setPos((p) => p + d);

  return (
    <section className="py-16 overflow-hidden">
      <h2 className="heading-md text-center mb-10">
        LOVED BY <span className="text-sunset">TRAVELERS</span>
      </h2>
      <div className="relative">
        <div
          onTransitionEnd={onEnd}
          className={cn("flex", animate && "transition-transform duration-500 ease-out")}
          style={{ gap: GAP, transform: `translateX(calc(50% - ${CARD / 2}px - ${pos * (CARD + GAP)}px))` }}
        >
          {loop.map((t, i) => (
            <article
              key={i}
              onClick={() => setPos(i)}
              className={cn(
                "shrink-0 flex flex-col rounded-3xl p-6 cursor-pointer transition-all duration-500",
                i === pos
                  ? "bg-card border border-primary-hover/60 shadow-glow scale-100"
                  : "bg-card/50 border border-border opacity-50 scale-95 hover:opacity-80",
              )}
              style={{ width: CARD }}
            >
              <blockquote className="text-sm leading-relaxed text-center flex-1 font-serif">&ldquo;{t.quote}&rdquo;</blockquote>
              <div className="flex flex-col items-center text-center mt-5">
                <img src={t.avatar} alt={t.name} className="w-12 h-12 rounded-full object-cover mb-3 ring-2 ring-primary-hover/60" />
                <span className="text-sm font-bold">{t.name}</span>
                <span className="text-xs text-muted-foreground">{t.title}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="mt-8 flex justify-center gap-3">
        <AiButton variant="outline" size="icon" aria-label="Previous review" onClick={() => go(-1)}>
          <ChevronLeft />
        </AiButton>
        <AiButton size="icon" aria-label="Next review" onClick={() => go(1)}>
          <ChevronRight />
        </AiButton>
      </div>
    </section>
  );
}