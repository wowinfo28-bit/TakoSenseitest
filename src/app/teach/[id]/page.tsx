"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tako } from "@/components/Tako";

type Message = {
  id: number;
  role: "user" | "tako";
  content: string;
  meta?: { gaps?: string[]; unlocked?: string[] } | null;
};

type Concept = {
  label: string;
  unlocked: boolean;
};

type SessionData = {
  id: number;
  topic: string;
  difficulty: string;
  understanding: number;
  concepts: Concept[];
};

export default function TeachPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [understanding, setUnderstanding] = useState(0);
  const [loading, setLoading] = useState(true);
  const [thinking, setThinking] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [sent, setSent] = useState(false);
  const [newQuestionKey, setNewQuestionKey] = useState(0);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch(`/api/sessions/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.session) {
          setSession(d.session);
          setMessages(d.messages ?? []);
          setUnderstanding(d.session.understanding ?? 0);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  function autosize() {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 112) + "px";
  }

  async function send() {
    const content = input.trim();
    if (!content || thinking || sent) return;

    setInput("");
    setThinking(true);
    setSent(true);
    setTimeout(autosize, 0);

    try {
      const res = await fetch(`/api/sessions/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (data?.takoMessage) {
        setMessages((m) => [...m, data.userMessage, data.takoMessage]);
        setUnderstanding(data.understanding ?? understanding);
        if (session) {
          setSession({
            ...session,
            concepts: data.concepts ?? session.concepts,
          });
        }
        setNewQuestionKey((k) => k + 1);
      }
    } catch {
      // silent
    } finally {
      setThinking(false);
      setTimeout(() => setSent(false), 450);
    }
  }

  async function finishLesson() {
    if (finishing) return;
    setFinishing(true);
    try {
      await fetch(`/api/sessions/${id}/report`, { method: "POST" });
    } catch {
      // still navigate
    }
    router.push(`/report/${id}`);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF9]">
        <Tako size={48} thinking />
      </div>
    );
  }

  if (notFound || !session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#FAFAF9] px-6 text-center">
        <Tako size={56} />
        <h2 className="text-xl font-medium tracking-tight text-neutral-900">
          Session not found
        </h2>
        <Link
          href="/"
          className="rounded-full bg-neutral-900 px-7 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
        >
          Teach something new
        </Link>
      </div>
    );
  }

  const currentTakoMsg = [...messages]
    .reverse()
    .find((m) => m.role === "tako");

  const progressText =
    understanding >= 90
      ? "Mastered"
      : understanding >= 75
      ? "Almost there"
      : understanding >= 50
      ? "Getting it"
      : understanding >= 25
      ? "Curious"
      : "Confused";

  const unlockedCount = (session.concepts || []).filter((c) => c.unlocked)
    .length;
  const totalConcepts = (session.concepts || []).length;

  return (
    <main className="flex h-[100dvh] flex-col overflow-hidden bg-[#FAFAF9] text-neutral-900 selection:bg-violet-100 selection:text-violet-900">
      {/* Header — same quiet language as landing + report */}
      <header className="relative z-20 shrink-0 border-b border-neutral-200/70 bg-white/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-neutral-900 transition hover:opacity-70"
            >
              <Tako size={24} />
              <span className="text-[15px] font-semibold tracking-tight">
                TakoSensei
              </span>
            </Link>
            <div className="hidden h-3.5 w-px bg-neutral-200 sm:block" />
            <span className="hidden max-w-[220px] truncate text-[13px] font-medium text-neutral-400 sm:inline">
              {session.topic}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={finishLesson}
              disabled={finishing}
              className="rounded-full bg-neutral-900 px-4 py-2 text-[13px] font-semibold text-white transition enabled:hover:bg-neutral-800 disabled:opacity-50"
            >
              {finishing ? "Finishing…" : "Finish"}
            </button>
            <Link
              href="/"
              className="rounded-full px-3.5 py-2 text-[13px] font-medium text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              Exit
            </Link>
          </div>
        </div>
      </header>

      {/* Single-screen body */}
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col overflow-hidden px-6 py-5 sm:py-6">
        {/* Progress — ring + segmented bar */}
        <div className="shrink-0 flex items-center gap-4">
          {/* Circular ring */}
          <div className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center">
            <svg viewBox="0 0 48 48" className="h-[52px] w-[52px] -rotate-90">
              {/* bg ring */}
              <circle
                cx="24" cy="24" r="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                className="text-neutral-100"
              />
              {/* progress ring */}
              <circle
                cx="24" cy="24" r="20"
                fill="none"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={`${(understanding / 100) * 125.66} 125.66`}
                className={`transition-[stroke-dasharray] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  understanding >= 85
                    ? "text-emerald-500"
                    : understanding >= 50
                    ? "text-violet-500"
                    : understanding >= 25
                    ? "text-amber-500"
                    : "text-neutral-400"
                }`}
                stroke="currentColor"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[14px] font-semibold tabular-nums tracking-tight text-neutral-900">
              {understanding}
            </span>
          </div>

          {/* Right side: text + segmented bar */}
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-[13px] font-medium text-neutral-800">
                {progressText}
              </span>
              <span className="text-[11px] text-neutral-300">
                {understanding}%
              </span>
            </div>
            {/* Segmented bar — 4 segments matching the readiness thresholds */}
            <div className="flex gap-[3px]">
              {[25, 50, 75, 100].map((threshold, i) => {
                const segStart = i * 25;
                const segFill = Math.max(0, Math.min(1, (understanding - segStart) / 25));
                return (
                  <div
                    key={threshold}
                    className="relative h-[4px] flex-1 overflow-hidden rounded-full bg-neutral-100"
                  >
                    <div
                      className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        understanding >= 85
                          ? "bg-emerald-500"
                          : understanding >= 50
                          ? "bg-violet-500"
                          : understanding >= 25
                          ? "bg-amber-500"
                          : "bg-neutral-400"
                      }`}
                      style={{ width: `${segFill * 100}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tako question — centered, quiet, no heavy card chrome */}
        <section className="flex min-h-0 flex-1 flex-col items-center justify-center py-6">
          <div className="mb-5">
            <Tako size={48} thinking={thinking} />
          </div>

          <div
            key={newQuestionKey}
            className={`w-full max-h-full overflow-y-auto text-center ${
              thinking ? "" : "tako-question"
            }`}
          >
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-violet-400">
              Tako asks
            </p>
            {thinking ? (
              <div className="flex items-center justify-center gap-2.5 py-2">
                <span className="tako-dots">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="text-[14px] font-normal text-neutral-400">
                  Thinking…
                </span>
              </div>
            ) : (
              <h2 className="mx-auto max-w-md text-[1.35rem] font-medium leading-[1.45] tracking-tight text-neutral-900 sm:text-[1.5rem]">
                {currentTakoMsg?.content || "Let's get started."}
              </h2>
            )}
          </div>
        </section>

        {/* Answer box — soft, quiet, always reachable */}
        <section className="shrink-0">
          <div className="rounded-[22px] border border-neutral-200/80 bg-white px-4 pb-3 pt-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition focus-within:border-neutral-300 focus-within:shadow-[0_8px_28px_-16px_rgba(0,0,0,0.18)]">
            <textarea
              ref={taRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                autosize();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Teach Tako in your own words…"
              className="block w-full resize-none border-none bg-transparent px-1 py-1 text-[15px] leading-relaxed text-neutral-900 placeholder:text-neutral-300 focus:outline-none focus:ring-0"
              rows={2}
            />
            <div className="mt-1 flex items-center justify-between gap-3 px-0.5">
              <span className="text-[11px] text-neutral-300">
                Enter to teach · ⇧⏎ new line
              </span>
              <button
                onClick={send}
                disabled={!input.trim() || thinking || sent}
                className={`send-btn flex h-9 min-w-[108px] items-center justify-center rounded-full px-5 text-[13px] font-semibold text-white transition disabled:opacity-35 ${
                  sent
                    ? "is-sent bg-emerald-600"
                    : "bg-neutral-900 hover:bg-neutral-800"
                }`}
              >
                <span className="send-label">
                  {thinking ? "Thinking…" : "Teach Tako"}
                </span>
                <span className="send-check" aria-hidden>
                  {thinking ? (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M20 6L9 17L4 12"
                        stroke="white"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Concepts — soft pills, same language as report */}
        <section className="mt-5 shrink-0">
          <div className="mb-2.5 flex items-baseline justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300">
              Concepts
            </span>
            <span className="text-[11px] font-medium tabular-nums text-neutral-300">
              {unlockedCount}/{totalConcepts}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(session.concepts || []).map((c, i) => (
              <span
                key={i}
                className={`chip inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium ${
                  c.unlocked
                    ? "unlocked border-emerald-200/60 bg-emerald-50 text-emerald-700"
                    : "locked border-neutral-200/70 bg-white text-neutral-300"
                }`}
              >
                {c.unlocked ? (
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6L9 17L4 12" />
                  </svg>
                ) : (
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <rect x="5" y="11" width="14" height="8" rx="1.5" />
                    <path d="M8 11V7c0-2.2 1.8-4 4-4s4 1.8 4 4v4" />
                  </svg>
                )}
                {c.label}
              </span>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
