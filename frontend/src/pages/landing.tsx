import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import AiButton from "@/components/design-system/ai-button";
import {
  companyLogos,
  faqColumns,
  featureTabs,
  heroCyclerLines,
  pricingTiers,
  testimonials,
} from "@/data/seed";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Accordion } from "@radix-ui/react-accordion";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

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
  const [activeTab, setActiveTab] = useState(featureTabs[0].id);
  const [active, setActive] = useState(0);
  const currentTab =
    featureTabs.find((tab) => tab.id === activeTab) || featureTabs[0];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-background border-b border-foreground/5">
        <div className="px-5 md:px-20 py-5 md:py-6 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="font-serif text-2xl md:text-3xl font-bold italic"
          >
            PathWeaver
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <a
              href="#features"
              className="nav-text hover:opacity-70 transition-opacity"
            >
              FEATURES
            </a>
            <a
              href="#pricing"
              className="nav-text hover:opacity-70 transition-opacity"
            >
              PRICING
            </a>
            <a
              href="#faq"
              className="nav-text hover:opacity-70 transition-opacity"
            >
              FAQ
            </a>
          </nav>
          <Link to="/sign-in">
            <AiButton size="sm">
              Sign In
              <ArrowRight />
            </AiButton>
          </Link>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="min-h-[80vh] flex flex-col items-center justify-center text-center px-5 md:px-20 py-16">
          <div className="max-w-4xl mx-auto">
            <HeroCycler />
            <h1 className="mt-8 text-5xl sm:text-6xl md:text-8xl lg:text-[120px] font-extrabold uppercase tracking-[-2px] leading-[0.85] wrap-break-word">
              WEAVE
              <br />
              EVERY
              <br />
              JOURNEY.
            </h1>
            <p className="text-lg md:text-xl font-serif text-muted-foreground leading-relaxed max-w-3xl mx-auto mt-8">
              Autonomous AI agents working in parallel to track live flight
              fares, curate local stays, and build end-to-end itineraries — all
              in one conversation.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-10">
              <Link to="/sign-in">
                <AiButton size="lg">
                  Start Planning
                  <ArrowRight />
                </AiButton>
              </Link>
              <a href="#agents">
                <AiButton variant="outline" size="lg">
                  How It Works
                </AiButton>
              </a>
            </div>
          </div>
        </section>

        {/* Feature Showcase — tabs, heading, and mockup all inside the wallpaper */}
        <section id="features" className="relative w-full scroll-mt-24">
          <img
            src="https://images.pexels.com/photos/1271619/pexels-photo-1271619.jpeg?auto=compress&cs=tinysrgb&w=2400"
            alt="Mountain landscape"
            className="absolute inset-0 w-full h-full object-cover"
          />
          {/* Optional dark overlay so white text is easier to read against the bright sky */}
          <div className="absolute inset-0 bg-black/30" />

          <div className="relative pt-12 lg:pt-16 pb-12 md:pb-20">
            <div className="text-center px-5 md:px-20 mb-10">
              {/* Simple Tab Buttons */}
              <div className="inline-flex flex-wrap justify-center gap-2 rounded-full bg-black/40 p-1.5 backdrop-blur-md">
                {featureTabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? "bg-white text-black shadow-sm"
                        : "text-white/80 hover:text-white"
                    }`}
                  >
                    {tab.title}
                  </button>
                ))}
              </div>

              <h2 className="heading-lg mt-8 text-white drop-shadow-lg">
                {currentTab.heading.line1}
                <br />
                {currentTab.heading.line2}
              </h2>
            </div>

            {/* Display either your existing mockup or a clean placeholder/screenshot */}
            <div className="max-w-4xl mx-auto px-5">
              {/* {mockMap[currentTab.id]} */}
              <img
                src="https://images.pexels.com/photos/34492458/pexels-photo-34492458.jpeg"
                alt=""
              />
            </div>
          </div>
        </section>

        {/* Social Proof */}
        <section className="py-16 overflow-hidden">
          <h2 className="heading-md text-center mb-8">LOVED BY TRAVELERS</h2>

          {/* Sliding Track */}
          <div className="relative overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{
                gap: "8px",
                transform: `translateX(calc(50% - 160px - ${active * 328}px))`,
              }}
            >
              {testimonials.map((t, i) => (
                <article
                  key={t.name}
                  onClick={() => setActive(i)}
                  className={cn(
                    "shrink-0 flex flex-col rounded-3xl p-6 cursor-pointer transition-all duration-500 w-[320px]",
                    i === active
                      ? "bg-card border-2 border-foreground shadow-sm"
                      : "bg-muted/50 border-2 border-transparent opacity-60 hover:opacity-80",
                  )}
                >
                  <blockquote className="text-sm leading-relaxed text-foreground text-center flex-1 font-serif">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <div className="flex flex-col items-center text-center mt-5">
                    <img
                      src={t.avatar}
                      alt={t.name}
                      className="w-12 h-12 rounded-full object-cover mb-3 grayscale"
                    />
                    <span className="text-sm font-bold">{t.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {t.title}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Simple 1, 2, 3 Number Buttons */}
          <div className="mt-8 flex justify-center gap-2">
            {testimonials.map((t, i) => (
              <button
                key={t.name}
                onClick={() => setActive(i)}
                aria-label={`View testimonial ${i + 1}`}
                className={cn(
                  "w-9 h-9 rounded-full text-sm font-medium transition-colors",
                  i === active
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </section>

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
                className="h-6 md:h-7 object-contain brightness-0"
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
                    ? "ring-2 ring-primary shadow-lg md:-translate-y-2 border-2 border-foreground"
                    : "border-2 border-foreground",
                )}
              >
                {tier.highlighted && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-foreground text-xs font-bold uppercase px-3 py-1 rounded-full whitespace-nowrap border-2 border-foreground">
                    Most popular
                  </span>
                )}
                <h3 className="text-lg font-bold uppercase">{tier.name}</h3>
                <p className="text-sm text-muted-foreground font-serif mt-1">
                  {tier.description}
                </p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold tracking-tight">
                    ${tier.price}
                  </span>
                  <span className="text-sm text-muted-foreground">/month</span>
                </div>
                <Link to="/sign-in" className="mt-8">
                  <AiButton
                    variant={tier.highlighted ? "default" : "outline"}
                    className="w-full"
                  >
                    Get Started
                    <ArrowRight />
                  </AiButton>
                </Link>
                <div className="border-t-2 border-foreground mt-8 pt-8">
                  <ul className="flex flex-col gap-3">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-3">
                        <Check className="h-4 w-4 text-foreground mt-0.5 shrink-0" />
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
                      className="border-b-2 border-foreground"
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
        <section className="py-20 text-center relative">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-0 bg-[radial-gradient(ellipse_at_center,var(--color-primary)/0.18,transparent_60%)]"
          />
          <div className="relative">
            <h2 className="heading-lg">READY TO EXPLORE?</h2>
            <p className="font-serif text-lg text-muted-foreground mt-4">
              Your next trip starts with a question.
            </p>
            <Link to="/sign-in">
              <AiButton size="lg" className="mt-8">
                Get Started Free
                <ArrowRight />
              </AiButton>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Landing;
