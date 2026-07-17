"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Tako } from "@/components/Tako";

const EXAMPLES = [
  "Photosynthesis",
  "Fractions",
  "Newton's Laws of Motion",
  "How the stock market works",
  "The water cycle",
  "Supply and demand",
  "How vaccines work",
  "Binary numbers",
  "The French Revolution",
  "How neural networks learn",
  "Compound interest",
  "Plate tectonics",
  "How the internet works",
  "Natural selection",
];

const DIFFICULTIES = ["Curious", "Balanced", "Skeptical"] as const;
type Difficulty = (typeof DIFFICULTIES)[number];

type RecentSession = {
  id: number;
  topic: string;
  understanding: number;
};

export default function Home() {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("Balanced");
  const [showDiff, setShowDiff] = useState(false);
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<RecentSession[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((d) => setRecent(d.sessions ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setFocused(false);
        setShowDiff(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const suggestions = useMemo(() => {
    const q = topic.trim().toLowerCase();
    if (!q) return EXAMPLES.slice(0, 6);
    return EXAMPLES.filter((e) => e.toLowerCase().includes(q)).slice(0, 6);
  }, [topic]);

  const showDrop = focused && suggestions.length > 0;

  async function start(chosen?: string) {
    const t = (chosen ?? topic).trim();
    if (!t || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: t, difficulty }),
      });
      const data = await res.json();
      if (data?.id) {
        router.push(`/teach/${data.id}`);
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!showDrop) {
      if (e.key === "Enter") start();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0) {
        setTopic(suggestions[active]);
        start(suggestions[active]);
      } else {
        start();
      }
    } else if (e.key === "Escape") {
      setFocused(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#FAFAF9] text-neutral-900">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_-10%,rgba(124,58,237,0.08),transparent)]" />

      {/* top bar */}
      <header className="relative z-10 flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-2">
          <Tako size={28} />
          <span className="text-base font-bold tracking-tight">
            TakoSensei
          </span>
        </div>
        <a
          href="https://en.wikipedia.org/wiki/Learning_by_teaching"
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-neutral-400 transition hover:text-neutral-900"
        >
          Why teaching works ↗
        </a>
      </header>

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-100px)] w-full max-w-2xl flex-col items-center justify-center px-6 pb-32">
        {/* Logo / greeting */}
        <div className="mb-14 flex flex-col items-center text-center">
          <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-[2.5rem] bg-white shadow-xl shadow-violet-500/10 ring-1 ring-neutral-100">
            <Tako size={52} thinking />
          </div>
          <h1 className="text-5xl font-bold tracking-tight text-neutral-900 sm:text-6xl">
            TakoSensei
          </h1>
          <p className="mt-4 text-xl font-medium text-neutral-400">Teach it to learn it.</p>
        </div>

        {/* Search box */}
        <div ref={boxRef} className="relative w-full">
          <div
            className={`ios-lift flex items-center gap-4 rounded-[2rem] border bg-white px-6 py-5 ${
              focused
                ? "border-neutral-300 shadow-[0_20px_60px_-20px_rgba(17,24,39,0.18)]"
                : "border-neutral-200 shadow-sm"
            } ${showDrop ? "rounded-b-none" : ""}`}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              className="shrink-0 text-neutral-500"
            >
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <input
              ref={inputRef}
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setActive(-1);
              }}
              onFocus={() => setFocused(true)}
              onKeyDown={onKeyDown}
              placeholder="What do you want to teach Tako today?"
              className="w-full bg-transparent text-lg text-neutral-900 placeholder:text-neutral-300 focus:outline-none"
              autoFocus
            />

            {/* difficulty selector */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowDiff((s) => !s)}
                className="flex items-center gap-1 rounded-full bg-neutral-50 px-3 py-1.5 text-sm font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
              >
                {difficulty}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {showDiff && (
                <div className="absolute right-0 top-11 z-30 w-44 overflow-hidden rounded-2xl border border-neutral-100 bg-white py-1.5 shadow-2xl ring-1 ring-black/5">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        setDifficulty(d);
                        setShowDiff(false);
                        inputRef.current?.focus();
                      }}
                      className={`flex w-full items-center justify-between px-4 py-2 text-left text-sm font-medium transition hover:bg-neutral-50 ${
                        d === difficulty ? "text-violet-600" : "text-neutral-600"
                      }`}
                    >
                      {d}
                      {d === difficulty && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => start()}
              disabled={!topic.trim() || loading}
              className="btn-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white enabled:hover:bg-neutral-800 disabled:opacity-30"
              aria-label="Start teaching"
            >
              {loading ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 19V5M5 12l7-7 7 7"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>

          {/* autocomplete dropdown */}
          {showDrop && (suggestions.length > 0) && (
            <div className="absolute left-0 right-0 z-20 overflow-hidden rounded-b-[2rem] border border-t-0 border-neutral-300 bg-white pb-3 shadow-2xl shadow-neutral-200/50">
              {suggestions.map((s, i) => {
                const q = topic.trim().toLowerCase();
                const idx = q ? s.toLowerCase().indexOf(q) : -1;
                return (
                  <button
                    key={s}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setTopic(s);
                      start(s);
                    }}
                    className={`flex w-full items-center gap-4 px-6 py-3.5 text-left text-base transition ${
                      active === i ? "bg-neutral-50" : ""
                    }`}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      className="shrink-0 text-neutral-300"
                    >
                      <circle
                        cx="11"
                        cy="11"
                        r="7"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M20 20l-3-3"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                    {idx >= 0 ? (
                      <span className="font-medium text-neutral-400">
                        {s.slice(0, idx)}
                        <span className="text-neutral-900">
                          {s.slice(idx, idx + q.length)}
                        </span>
                        {s.slice(idx + q.length)}
                      </span>
                    ) : (
                      <span className="font-medium text-neutral-600">{s}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* example chips */}
        {!showDrop && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <span className="text-sm font-semibold text-neutral-300">Try:</span>
            {["Photosynthesis", "Fractions", "Newton's Laws"].map((ex) => (
              <button
                key={ex}
                onClick={() => start(ex)}
                className="btn-primary rounded-full border border-neutral-200 bg-white px-5 py-2 text-sm font-semibold text-neutral-500 shadow-sm transition hover:border-neutral-900 hover:text-neutral-900 hover:shadow"
              >
                {ex}
              </button>
            ))}
          </div>
        )}

        {/* recent sessions */}
        {recent.length > 0 && !showDrop && (
          <div className="mt-16 w-full">
            <p className="mb-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300">
              Recently taught
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {recent.slice(0, 5).map((s) => (
                <button
                  key={s.id}
                  onClick={() => router.push(`/teach/${s.id}`)}
                  className="group flex items-center gap-3 rounded-2xl border border-neutral-100 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-500 shadow-sm transition hover:border-neutral-900 hover:text-neutral-900"
                >
                  <span className="truncate max-w-[140px]">{s.topic}</span>
                  <span className="rounded-lg bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-400 group-hover:bg-neutral-900 group-hover:text-white">
                    {s.understanding}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
