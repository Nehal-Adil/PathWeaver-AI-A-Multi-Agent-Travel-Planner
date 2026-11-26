import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import AiButton from "@/components/design-system/ai-button";
import {
  companyLogos,
  faqColumns,
  heroCyclerLines,
  pricingTiers,
} from "@/data/seed";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Accordion } from "@radix-ui/react-accordion";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { UserMenu } from "@/components/UserMenu";

import { TestimonialCarousel } from "@/components/TestimonialCarousel";
import Navbar from "@/components/Navbar";
import { FeatureShowcase } from "@/components/FeatureShowcase";

/* --- Hero Text Cycler ------------------------- */
function HeroCycler() {
  const [index, setIndex] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setIndex((i) => (i + 1) % heroCyclerLines.length);
        setFade(true);
      }, 300);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <p
      className={cn(
        "text-lg md:text-xl font-serif text-muted-foreground transition-opacity duration-300 min-h-[2em]",
        fade ? "opacity-100" : "opacity-0",
      )}
    >
      "{heroCyclerLines[index]}"
    </p>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Navbar */}
      <Navbar />

      <main>
        {/* Hero */}
        <section className="relative min-h-[80vh] flex flex-col items-center justify-center text-center px-5 md:px-20 py-16">
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] max-w-[120vw] rounded-full bg-sunset opacity-30 blur-[120px]"
          />
          <div className="relative max-w-4xl mx-auto">
            <HeroCycler />
            <h1 className="mt-8 text-5xl sm:text-6xl md:text-8xl lg:text-[120px] font-bold uppercase tracking-[-0.04em] leading-[0.85] wrap-break-word">
              WEAVE
              <br />
              EVERY
              <br />
              <span className="text-sunset">JOURNEY.</span>
            </h1>
            <p className="text-lg md:text-xl font-serif text-muted-foreground leading-relaxed max-w-3xl mx-auto mt-8">
              Autonomous AI agents working in parallel to track live flight
              fares, curate local stays, and build end-to-end itineraries — all
              in one conversation.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-10">
              <Link to="/chat">
                <AiButton
                  size="lg"
                  className="bg-sunset border-none hover:-translate-y-2"
                >
                  Start Planning
                  <ArrowRight />
                </AiButton>
              </Link>
              <a href="#features">
                <AiButton variant="outline" size="lg">
                  How It Works
                </AiButton>
              </a>
            </div>
          </div>
        </section>

        <FeatureShowcase />

        <TestimonialCarousel />

        {/* Trusted By */}
        <section className="py-16 px-5 md:px-20">
          <h2 className="heading-md text-center mb-10">TRUSTED WORLDWIDE</h2>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
            {companyLogos.map((logo) => (
              <img
                key={logo.name}
                src={`https://thesvg.org/icons/${logo.slug}/wordmark.svg`}
                alt={logo.name}
                loading="lazy"
                className="h-6 md:h-7 object-contain brightness-0 invert opacity-60"
              />
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-16 px-5 md:px-20 scroll-mt-24">
          <h2 className="heading-md text-center">SIMPLE PRICING</h2>
          <p className="text-muted-foreground font-serif text-center mt-2 mb-10">
            Start free. Upgrade when you're ready.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            {pricingTiers.map((tier) => (
              <div
                key={tier.name}
                className={cn(
                  "bg-card rounded-3xl p-8 flex flex-col relative transition-shadow duration-200",
                  tier.highlighted
                    ? "border border-primary-hover/70 shadow-glow md:-translate-y-2"
                    : "border border-border",
                )}
              >
                {tier.highlighted && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-sunset text-primary-foreground text-xs font-bold uppercase px-3 py-1 rounded-full whitespace-nowrap">
                    Most popular
                  </span>
                )}
                <h3 className="text-lg font-bold uppercase">{tier.name}</h3>
                <p className="text-sm text-muted-foreground font-serif mt-1">
                  {tier.description}
                </p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-5xl font-bold tracking-tight text-sunset">
                    ${tier.price}
                  </span>
                  <span className="text-sm text-muted-foreground">/month</span>
                </div>
                <Link to="/auth" className="mt-8">
                  <AiButton
                    variant={tier.highlighted ? "default" : "outline"}
                    className="w-full"
                  >
                    Get Started
                    <ArrowRight />
                  </AiButton>
                </Link>
                <div className="border-t border-border mt-8 pt-8">
                  <ul className="flex flex-col gap-3">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-3">
                        <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span className="text-sm text-muted-foreground font-serif">
                          {f}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-16 px-5 md:px-20 scroll-mt-24">
          <h2 className="heading-md text-center mb-10">
            FREQUENTLY ASKED
            <br />
            QUESTIONS
          </h2>
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 md:gap-x-8 items-start">
            {faqColumns.map((column, colIndex) => (
              <div key={colIndex}>
                {column.map((item, i) => (
                  <Accordion key={i} type="single" collapsible>
                    <AccordionItem
                      value={`faq-${colIndex}-${i}`}
                      className="border-b border-border"
                    >
                      <AccordionTrigger className="text-sm font-bold text-left py-4 hover:no-underline uppercase">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground pb-4 leading-relaxed font-serif">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-10 px-5 md:px-20">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-sunset text-primary-foreground text-center py-20 px-6 shadow-glow">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-background/20 blur-3xl"
            />
            <div className="relative">
              <h2 className="heading-lg">READY TO EXPLORE?</h2>
              <p className="font-serif text-lg text-primary-foreground/80 mt-4">
                Your next trip starts with a question.
              </p>
              <Link to="/auth">
                <AiButton
                  size="lg"
                  className="mt-8 bg-none bg-background text-foreground shadow-none"
                >
                  Get Started Free
                  <ArrowRight />
                </AiButton>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Landing;
