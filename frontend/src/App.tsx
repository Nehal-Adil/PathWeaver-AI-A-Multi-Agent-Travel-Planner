import React, { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { TravelResponse } from "./types";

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

export function App() {
  const [userInput, setUserInput] = useState("");
  const [threadId, setThreadId] = useState<string | null>(() =>
    localStorage.getItem("travel_thread_id")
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
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      if (err instanceof Error) {
        setError(
          err.name === "AbortError"
            ? "This is taking too long. Please try again."
            : err.message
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
    <div className="relative min-h-screen">
      {/* Ambient Background & Blurred Orbs */}
      <div className="page-bg fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[8%] left-[5%] h-[300px] w-[300px] rounded-full bg-blue-600 opacity-45 blur-[60px]" />
        <div className="absolute top-[20%] right-[8%] h-[260px] w-[260px] rounded-full bg-purple-600 opacity-45 blur-[60px]" />
        <div className="absolute bottom-[8%] left-[35%] h-[220px] w-[220px] rounded-full bg-teal-500 opacity-45 blur-[60px]" />
      </div>

      <main className="mx-auto w-[min(1120px,calc(100%-32px))] pt-10 pb-8 md:pt-14">
        {/* Hero Section */}
        <section className="mb-9 text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-400/35 bg-slate-900/70 px-4 py-2.5 text-sm font-semibold text-violet-300 backdrop-blur-md">
            ✈️ PathWeaver AI — A Multi-Agent Travel Planner with LangGraph
          </div>

          <h1 className="mb-4 bg-gradient-to-br from-white via-blue-300 to-purple-400 bg-clip-text text-4xl font-extrabold leading-none tracking-tight text-transparent sm:text-6xl md:text-7xl">
            Plan Your Perfect Trip with AI
          </h1>

          <p className="mx-auto max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Search flights, discover hotels, and generate a complete travel
            itinerary using a multi-agent LangGraph system.
          </p>
        </section>

        {/* Planner Card */}
        <section className="rounded-3xl border border-slate-400/25 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl md:p-7">
          <div className="mb-5 flex flex-col items-start justify-between gap-4 md:flex-row">
            <div>
              <h2 className="mb-1.5 text-2xl font-bold text-white">
                Where do you want to go?
              </h2>
              <p className="text-slate-400">
                Example: Plan a complete 7 days Japan trip from Bangladesh under
                2 lakhs.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-green-500/25 bg-green-500/10 px-3.5 py-2 text-xs font-bold text-green-300">
              <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_14px_#22c55e]" />
              Online
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
            <textarea
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Plan a complete 7 days Japan trip including flights, hotels and sightseeing under 2 lakhs..."
              className="min-h-[150px] w-full resize-y rounded-2xl border border-slate-400/25 bg-slate-950/65 p-5 text-base leading-relaxed text-white placeholder-slate-500 transition focus:border-blue-400/85 focus:ring-4 focus:ring-blue-500/20 focus:outline-none"
            />

            <button
              onClick={handleSendMessage}
              disabled={isLoading}
              className="flex min-h-[56px] min-w-[170px] cursor-pointer items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 px-6 text-base font-extrabold text-white shadow-lg shadow-blue-600/35 transition hover:-translate-y-0.5 hover:shadow-violet-600/40 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <span className="h-5 w-5 animate-spin rounded-full border-3 border-white/35 border-t-white" />
              ) : (
                "Generate Plan"
              )}
            </button>
          </div>

          {/* Quick Prompts */}
          <div className="mt-4 flex flex-wrap gap-2.5">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setUserInput(item.prompt)}
                className="cursor-pointer rounded-full border border-slate-400/25 bg-slate-800/70 px-3.5 py-2 text-sm text-blue-100 transition hover:border-blue-400/50 hover:bg-blue-500/20"
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* Error Box */}
        {error && (
          <section className="mt-5 rounded-2xl border border-red-500/35 bg-red-500/15 px-5 py-4 text-red-200">
            {error}
          </section>
        )}

        {/* Result Section */}
        {result && (
          <section
            ref={resultRef}
            className="mt-6 rounded-3xl border border-slate-400/25 bg-slate-900/75 p-5 shadow-2xl backdrop-blur-xl md:p-7"
          >
            <div className="mb-5 flex flex-col items-start justify-between gap-4 md:flex-row">
              <div>
                <h2 className="mb-1 text-2xl font-bold text-white">
                  Your AI Travel Plan
                </h2>
                <p className="text-sm text-slate-400">
                  Thread ID: {threadId || "-"}
                </p>
              </div>

              <div className="flex w-full items-center gap-2.5 md:w-auto">
                <button
                  onClick={handleCopy}
                  className="flex-1 cursor-pointer rounded-xl border border-slate-400/30 bg-slate-900/90 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-blue-500/20 md:flex-initial"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>

                <button
                  onClick={handleDownloadPDF}
                  className="flex-1 cursor-pointer rounded-xl bg-gradient-to-br from-green-600 to-green-500 px-4 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-green-500/25 transition hover:-translate-y-0.5 md:flex-initial"
                >
                  Download PDF
                </button>
              </div>
            </div>

            {/* Printable White Card */}
            <div
              id="pdfContent"
              className="rounded-2xl bg-white p-5 text-gray-900 md:p-7"
            >
              <h1 className="mb-5 hidden text-3xl font-bold text-gray-900 print:block">
                AI Travel Plan
              </h1>
              <div className="markdown-body overflow-x-auto">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    a: ({ node, ...props }) => (
                      <a {...props} target="_blank" rel="noopener noreferrer" />
                    ),
                  }}
                >
                  {result.markdown}
                </ReactMarkdown>
              </div>
            </div>

            {/* Assumptions & Warnings Notices */}
            {result.assumptions.length > 0 && (
              <div className="mt-4 rounded-xl border border-blue-400/30 bg-blue-500/10 p-4 text-sm text-blue-100">
                <strong className="mb-1 block font-bold">
                  Assumptions I made. Reply below to change any:
                </strong>
                <ul className="ml-5 list-disc space-y-1">
                  {result.assumptions.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.warnings.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                <strong className="mb-1 block font-bold">
                  Some live data could not be retrieved:
                </strong>
                <ul className="ml-5 list-disc space-y-1">
                  {result.warnings.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <button
              onClick={handleNewTrip}
              className="mt-5 cursor-pointer rounded-xl border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              New trip
            </button>
          </section>
        )}
      </main>

      <footer className="px-4 pt-7 pb-10 text-center text-sm text-slate-500">
        Built with FastAPI, LangGraph, Groq, PostgreSQL, Tavily and
        AviationStack
      </footer>
    </div>
  );
}

export default App;