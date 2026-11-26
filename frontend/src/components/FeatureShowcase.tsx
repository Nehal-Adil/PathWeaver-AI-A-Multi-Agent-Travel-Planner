import { featureTabs } from "@/data/seed";
import { cn } from "@/lib/utils";
import { MapPin, Sparkles, Star } from "lucide-react";
import { useEffect, useState } from "react";

type Pick = { name: string; meta: string; tag: string };

const showcase: Record<string, { prompt: string; reply: string; picks: Pick[] }> = {
  restaurants: {
    prompt: "Dinner in Shibuya tonight, something cozy?",
    reply: "Here are three spots locals love — all under 10 minutes on foot.",
    picks: [
      { name: "Uobei Sushi", meta: "Conveyor sushi · $", tag: "Fun" },
      { name: "Ichiran Ramen", meta: "Tonkotsu ramen · $$", tag: "Late night" },
      { name: "Gonpachi", meta: "Izakaya · $$$", tag: "Cozy" },
    ],
  },
  activities: {
    prompt: "Free afternoon in Paris, I like art and views.",
    reply: "A walkable mix of art and skyline for your mood.",
    picks: [
      { name: "Musée d'Orsay", meta: "Museum · 2h", tag: "Art" },
      { name: "Montmartre stroll", meta: "Walk · 1h", tag: "Views" },
      { name: "Seine sunset cruise", meta: "Boat · 1h", tag: "Golden hour" },
    ],
  },
  itineraries: {
    prompt: "I have 3 hours in Le Marais, plan it.",
    reply: "Your afternoon, time-boxed and all within a 15-minute loop.",
    picks: [
      { name: "2:00 · L'As du Fallafel", meta: "Lunch · 40 min", tag: "Start" },
      { name: "2:45 · Place des Vosges", meta: "Stroll · 30 min", tag: "Chill" },
      { name: "3:30 · Musée Picasso", meta: "Museum · 90 min", tag: "Highlight" },
    ],
  },
  "local-tips": {
    prompt: "Anything I should know before Tokyo?",
    reply: "A few things locals wish every visitor knew.",
    picks: [
      { name: "Get a Suica card", meta: "Transit · tap everywhere", tag: "Must" },
      { name: "No tipping", meta: "Etiquette · it can offend", tag: "Culture" },
      { name: "Konbini breakfast", meta: "Food · cheap and great", tag: "Hidden gem" },
    ],
  },
};

export function FeatureShowcase() {
    const [activeTab, setActiveTab] = useState(featureTabs[0].id);
    const [typed, setTyped] = useState(0);
    const tab = featureTabs.find((t) => t.id === activeTab) ?? featureTabs[0];
    const data = showcase[tab.id];
  
    useEffect(() => {
      setTyped(0);
      const id = setInterval(() => setTyped((n) => (n >= data.prompt.length ? n : n + 1)), 28);
      return () => clearInterval(id);
    }, [data.prompt]);
  
    const done = typed >= data.prompt.length;
  
    return (
      <section id="features" className="relative py-20 px-5 md:px-20 scroll-mt-24 overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -left-40 top-20 w-[420px] h-[420px] rounded-full bg-primary opacity-20 blur-[120px]" />
        <div aria-hidden className="pointer-events-none absolute -right-40 bottom-0 w-[420px] h-[420px] rounded-full bg-primary-hover opacity-20 blur-[120px]" />
  
        <div className="relative text-center">
          <div className="inline-flex flex-wrap justify-center gap-1 rounded-full bg-card/60 border border-border p-1.5 backdrop-blur-md">
            {featureTabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={cn(
                  "px-5 py-2 rounded-full text-sm font-medium transition-all",
                  activeTab === t.id ? "bg-sunset text-primary-foreground shadow-glow" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t.title}
              </button>
            ))}
          </div>
          <h2 key={tab.id} className="heading-lg mt-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {tab.heading.line1}
            <br />
            <span className="text-sunset">{tab.heading.line2}</span>
          </h2>
        </div>
  
        <div className="relative max-w-4xl mx-auto mt-12 rounded-[2rem] p-px bg-sunset shadow-glow">
          <div className="rounded-[calc(2rem-1px)] bg-card/95 backdrop-blur p-5 md:p-8 grid md:grid-cols-[1fr_1.1fr] gap-6">
            <div className="flex flex-col gap-4">
              <div className="self-end max-w-[90%] rounded-2xl rounded-br-md bg-muted px-4 py-3 text-sm">
                {data.prompt.slice(0, typed)}
                {!done && <span className="inline-block w-0.5 h-4 align-middle bg-foreground ml-0.5 animate-pulse" />}
              </div>
              {done && (
                <div className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <div className="h-8 w-8 shrink-0 rounded-full bg-sunset flex items-center justify-center">
                    <Sparkles className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <p className="font-serif text-base leading-relaxed">{data.reply}</p>
                </div>
              )}
            </div>
            <div className="flex flex-col gap-3">
              {data.picks.map((p, i) => (
                <div
                  key={tab.id + p.name}
                  style={{ animationDelay: `${done ? i * 150 : 0}ms` }}
                  className={cn(
                    "group flex items-center gap-3 rounded-2xl border border-border bg-background/60 p-3 transition-all hover:border-primary-hover/60 hover:shadow-glow hover:-translate-y-0.5",
                    done ? "animate-in fade-in slide-in-from-right-4 duration-500 fill-mode-both" : "opacity-0",
                  )}
                >
                  <div className="h-11 w-11 shrink-0 rounded-xl bg-muted flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{p.meta}</div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold uppercase rounded-full bg-muted px-2.5 py-1">
                    <Star className="h-3 w-3 text-primary" />
                    {p.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }
  