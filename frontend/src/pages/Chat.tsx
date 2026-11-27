import AiButton from "@/components/design-system/ai-button";
import type { TravelResponse } from "@/types";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Info,
  Loader2,
  Plane,
  Plus,
  Sparkles,
} from "lucide-react";
import { useRef, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const REQUEST_TIMEOUT_MS = 180000; // 3 minutes for multi-agent runs

const QUICK_PROMPTS = [
  {
    label: "Japan Trip",
    prompt:
      "Plan a complete 7 days Japan trip from Bangladesh including flights, hotels and sightseeing under 2 lakhs.",
  },
  {
    label: "Dubai Trip",
    prompt:
      "Plan a 5 days Dubai trip from Dhaka with flights, hotels and sightseeing.",
  },
  {
    label: "Thailand Trip",
    prompt:
      "Plan a 7 days Thailand trip from Bangladesh with budget hotels and sightseeing.",
  },
  {
    label: "Global Flights",
    prompt: "Give me all country flight info.",
  },
];

const GRADIENT_TEXT =
  "bg-gradient-to-r from-primary via-accent-pink to-accent bg-clip-text text-transparent";

// ---------- Markdown styling (tokens only) ----------
// ReactMarkdown lets us say "render every <h2> with these classes".
const markdownComponents: Components = {
  h1: ({ node, ...props }) => (
    <h1
      className="mb-4 font-serif text-3xl font-bold text-foreground"
      {...props}
    />
  ),
  h2: ({ node, ...props }) => (
    <h2
      className="mb-3 mt-8 border-l-4 border-primary pl-3 text-xl font-bold text-foreground first:mt-0 md:text-2xl print:break-after-avoid"
      {...props}
    />
  ),
  h3: ({ node, ...props }) => (
    <h3
      className="mb-2 mt-6 text-lg font-bold text-primary print:break-after-avoid"
      {...props}
    />
  ),
  h4: ({ node, ...props }) => (
    <h4
      className="mb-1 mt-4 font-bold text-foreground print:break-after-avoid"
      {...props}
    />
  ),
  p: ({ node, ...props }) => (
    <p className="my-3 leading-relaxed text-foreground/90" {...props} />
  ),
  ul: ({ node, ...props }) => (
    <ul
      className="my-3 list-disc space-y-1 pl-6 text-foreground/90 marker:text-primary"
      {...props}
    />
  ),
  ol: ({ node, ...props }) => (
    <ol
      className="my-3 list-decimal space-y-1 pl-6 text-foreground/90 marker:text-primary"
      {...props}
    />
  ),
  li: ({ node, ...props }) => (
    <li className="leading-relaxed print:break-inside-avoid" {...props} />
  ),
  a: ({ node, ...props }) => (
    <a
      className="text-primary underline underline-offset-4 hover:text-primary-hover"
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    />
  ),
  strong: ({ node, ...props }) => (
    <strong className="font-bold text-foreground" {...props} />
  ),
  blockquote: ({ node, ...props }) => (
    <blockquote
      className="my-4 border-l-4 border-accent pl-4 italic text-muted-foreground"
      {...props}
    />
  ),
  hr: ({ node, ...props }) => (
    <hr className="my-6 border-border/40" {...props} />
  ),
  code: ({ node, ...props }) => (
    <code
      className="rounded bg-card/60 px-1.5 py-0.5 text-sm text-foreground"
      {...props}
    />
  ),
  table: ({ node, ...props }) => (
    <div className="my-4 overflow-x-auto rounded-xl border border-border/40">
      <table className="w-full border-collapse text-sm" {...props} />
    </div>
  ),
  th: ({ node, ...props }) => (
    <th
      className="border-b border-border/40 bg-card/60 px-3 py-2 text-left font-bold text-foreground"
      {...props}
    />
  ),
  td: ({ node, ...props }) => (
    <td
      className="border-b border-border/40 px-3 py-2 align-top text-foreground/90"
      {...props}
    />
  ),
  tr: ({ node, ...props }) => (
    <tr className="print:break-inside-avoid" {...props} />
  ),
};

// ---------- Notice (used twice: assumptions + warnings) ----------
type NoticeVariant = "info" | "warn";

const NOTICE_STYLES: Record<NoticeVariant, { box: string; icon: string }> = {
  info: { box: "border-primary/40 bg-primary/10", icon: "text-primary" },
  warn: { box: "border-accent/40 bg-accent/10", icon: "text-accent" },
};

function Notice({
  variant,
  title,
  items,
}: {
  variant: NoticeVariant;
  title: string;
  items: string[];
}) {
  if (items.length === 0) return null;
  const Icon = variant === "info" ? Info : AlertTriangle;
  const styles = NOTICE_STYLES[variant];

  return (
    <div
      className={`mb-4 rounded-2xl border p-4 backdrop-blur-md print:hidden ${styles.box}`}
    >
      <div className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Icon className={`h-4 w-4 shrink-0 ${styles.icon}`} />
        {title}
      </div>
      <ul className="ml-6 mt-2 list-disc space-y-1 text-sm text-muted-foreground marker:text-primary">
        {items.map((item, i) => (
          <li key={`${i}-${item}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Chat() {
  const [userInput, setUserInput] = useState("");
  const [threadId, setThreadId] = useState<string | null>(() =>
    localStorage.getItem("travel_thread_id"),
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [result, setResult] = useState<{
    markdown: string;
    destination: string;
    assumptions: string[];
    warnings: string[];
  } | null>(null);

  const resultRef = useRef<HTMLElement>(null);

  const handleSendMessage = async () => {
    if (isLoading) return;
    setError(null);

    const trimmed = userInput.trim();
    if (!trimmed) {
      setError("Please enter your travel request first.");
      return;
    }

    setIsLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch("/api/travel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, thread_id: threadId }),
        signal: controller.signal,
      });

      let data: TravelResponse;
      try {
        data = await response.json();
      } catch {
        throw new Error(`Server error (${response.status}). Please try again.`);
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Something went wrong.");
      }

      // Strip regional flag emojis that render as letters on Windows
      const cleanMarkdown = data.answer
        .replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, "")
        .trim();

      setThreadId(data.thread_id);
      localStorage.setItem("travel_thread_id", data.thread_id);

      setResult({
        markdown: cleanMarkdown,
        destination: data.trip?.destination || "trip",
        assumptions: data.assumptions || [],
        warnings: data.warnings || [],
      });

      setTimeout(() => {
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch (err) {
      if (err instanceof Error) {
        setError(
          err.name === "AbortError"
            ? "This is taking too long. Please try again."
            : err.message,
        );
      } else {
        setError("An unexpected error occurred.");
      }
    } finally {
      clearTimeout(timer);
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && e.key === "Enter") {
      handleSendMessage();
    }
  };

  const handleCopy = async () => {
    if (!result?.markdown) return;
    try {
      await navigator.clipboard.writeText(result.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setError("Could not copy result.");
    }
  };

  const handleDownloadPDF = () => {
    if (!result?.markdown) return;
    const slug = result.destination.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const originalTitle = document.title;
    document.title = `travel-plan-${slug}`;
    window.print();
    document.title = originalTitle;
  };

  const handleNewTrip = () => {
    setThreadId(null);
    localStorage.removeItem("travel_thread_id");
    setUserInput("");
    setResult(null);
    setError(null);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
      {/* Sunset glow (same treatment as the landing hero) */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[320px] h-[640px] w-[640px] max-w-[120vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sunset opacity-30 blur-[120px] print:hidden"
      />

      <main className="relative mx-auto w-[min(1120px,calc(100%-32px))] pb-8 pt-10 md:pt-14">
        {/* Hero */}
        <section className="mb-10 text-center print:hidden">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/40 bg-card/60 px-4 py-2 text-sm font-semibold text-muted-foreground backdrop-blur-md">
            <Plane className="h-4 w-4 text-primary" />
            PathWeaver AI — A Multi-Agent Travel Planner
          </div>

          <h1 className="mt-6 wrap-break-word text-5xl font-bold uppercase leading-[0.9] tracking-[-0.04em] sm:text-6xl md:text-7xl">
            Plan your
            <br />
            <span className={GRADIENT_TEXT}>perfect trip.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-3xl font-serif text-lg leading-relaxed text-muted-foreground md:text-xl">
            Autonomous agents search flights, discover hotels and build a
            complete itinerary from a single request.
          </p>
        </section>

        {/* Planner card */}
        <section className="rounded-3xl border border-border/40 bg-card/60 p-5 shadow-glow backdrop-blur-md md:p-7 print:hidden">
          <div className="mb-5">
            <h2 className="heading-md">Where do you want to go?</h2>
            <p className="mt-1.5 font-serif text-muted-foreground">
              Example: Plan a complete 7 days Japan trip from India under 2
              lakhs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
            <textarea
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Plan a complete 7 days Japan trip including flights, hotels and sightseeing under 2 lakhs..."
              className="min-h-[150px] w-full resize-y rounded-2xl border border-border/40 bg-background/60 p-5 font-sans text-base leading-relaxed text-foreground transition placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
            />

            <AiButton
              size="lg"
              onClick={handleSendMessage}
              disabled={isLoading}
              className="bg-sunset border-none hover:-translate-y-1 disabled:translate-y-0 disabled:opacity-60 md:h-auto md:min-w-[170px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" />
                  Planning…
                </>
              ) : (
                <>
                  Generate Plan
                  <Sparkles />
                </>
              )}
            </AiButton>
          </div>

          {/* Quick prompts */}
          <div className="mt-4 flex flex-wrap gap-2.5">
            {QUICK_PROMPTS.map((item) => (
              <AiButton
                key={item.label}
                type="button"
                variant="outline"
                onClick={() => setUserInput(item.prompt)}
                className="h-auto rounded-full px-3.5 py-2 text-sm"
              >
                {item.label}
              </AiButton>
            ))}
          </div>
        </section>

        {/* Error */}
        {error && (
          <section
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-2xl border border-accent-pink/40 bg-accent-pink/10 px-5 py-4 text-foreground backdrop-blur-md print:hidden"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent-pink" />
            {error}
          </section>
        )}

        {/* Result */}
        {result && (
          <section
            ref={resultRef}
            className="mt-6 rounded-3xl border border-border/40 bg-card/60 p-5 backdrop-blur-md md:p-7 print:mt-0 print:rounded-none print:border-0 print:bg-transparent print:p-0 print:backdrop-blur-none"
          >
            <div className="mb-5 flex flex-col items-start justify-between gap-4 md:flex-row print:hidden">
              <div>
                <h2 className="heading-md">
                  Your <span className={GRADIENT_TEXT}>travel plan</span>
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Thread ID: {threadId || "-"}
                </p>
              </div>

              <div className="flex w-full items-center gap-2.5 md:w-auto">
                <AiButton
                  variant="outline"
                  onClick={handleCopy}
                  className="flex-1 md:flex-initial"
                >
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied!" : "Copy"}
                </AiButton>

                <AiButton
                  onClick={handleDownloadPDF}
                  className="flex-1 md:flex-initial"
                >
                  <Download />
                  Download PDF
                </AiButton>
              </div>
            </div>

            <Notice
              variant="info"
              title="Assumptions I made. Reply above to change any:"
              items={result.assumptions}
            />
            <Notice
              variant="warn"
              title="Some live data could not be retrieved:"
              items={result.warnings}
            />

            {/* Printable plan */}
            <div
              id="pdfContent"
              className="rounded-2xl border border-border/40 bg-background/60 p-5 md:p-7 print:border-0 print:bg-transparent print:p-0"
            >
              <h1 className="mb-5 hidden font-serif text-3xl font-bold text-foreground print:block">
                AI Travel Plan
              </h1>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
              >
                {result.markdown}
              </ReactMarkdown>
            </div>

            <AiButton
              variant="outline"
              onClick={handleNewTrip}
              className="mt-5 print:hidden"
            >
              <Plus />
              New trip
            </AiButton>
          </section>
        )}
      </main>

      <footer className="relative px-4 pb-10 pt-7 text-center text-sm text-muted-foreground print:hidden">
        Built with FastAPI, LangGraph, Groq, PostgreSQL, Tavily and Ignav
      </footer>
    </div>
  );
}

export default Chat;
