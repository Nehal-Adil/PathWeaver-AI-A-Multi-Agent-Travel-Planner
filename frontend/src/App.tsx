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
    <div className="relative min-h-screen">
      {/* Ambient Background & Blurred Orbs */}
      <div className="page-bg fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[8%] left-[5%] h-[300px] w-[300px] rounded-full bg-blue-600 opacity-45 blur-[60px]" />
        <div className="absolute top-[20%] right-[8%] h-[260px] w-[260px] rounded-full bg-purple-600 opacity-45 blur-[60px]" />
        <div className="absolute bottom-[8%] left-[35%] h-[220px] w-[220px] rounded-full bg-teal-500 opacity-45 blur-[60px]" />
      </div>

      <main className="mx-auto w-[min(1120px,calc(100%-32px))] pt-10 pb-8 md:pt-14"></main>

      <footer className="px-4 pt-7 pb-10 text-center text-sm text-slate-500">
        Built with FastAPI, LangGraph, Groq, PostgreSQL, Tavily and
        AviationStack
      </footer>
    </div>
  );
}

export default App;
