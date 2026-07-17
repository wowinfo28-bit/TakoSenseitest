"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Tako } from "@/components/Tako";

type Breakdown = {
  accuracy: number;
  coverage: number;
  clarity: number;
  misconceptions: number;
  questionResponse: number;
};

type Report = {
  id: number;
  sessionId: number;
  score: number;
  readiness: string;
  breakdown: Breakdown;
  strengths: string[];
  misunderstandings: { issue: string; better: string }[];
  conceptStatuses: { name: string; status: "mastered" | "needs_review" | "missed" }[];
  bestExplanation: string;
  takoSummary: string;
  nextSteps: string[];
  createdAt: string;
};

type SessionData = {
  id: number;
  topic: string;
  status: string;
};

const READINESS_META: Record<string, { label: string; message: string; tone: string; bar: string; bg: string; text: string; accent: string }> = {
  "Not Ready": {
    label: "Not Ready",
    message: "Major gaps remain. Start by reviewing the core concepts.",
    tone: "text-red-500",
    bar: "bg-red-500",
    bg: "bg-red-50",
    text: "text-red-600",
    accent: "text-red-400",
  },
  Building: {
    label: "Building",
    message: "You understand the basics, but your explanation needs more accuracy and detail.",
    tone: "text-amber-500",
    bar: "bg-amber-500",
    bg: "bg-amber-50",
    text: "text-amber-600",
    accent: "text-amber-400",
  },
  "Almost Ready": {
    label: "Almost Ready",
    message: "You understand the main idea. A few gaps remain before mastery.",
    tone: "text-violet-500",
    bar: "bg-violet-500",
    bg: "bg-violet-50",
    text: "text-violet-600",
    accent: "text-violet-400",
  },
  Ready: {
    label: "Ready",
    message: "You explained the topic clearly and covered the key concepts well.",
    tone: "text-emerald-500",
    bar: "bg-emerald-500",
    bg: "bg-emerald-50",
    text: "text-emerald-600",
    accent: "text-emerald-400",
  },
};

const SUB_LABELS: Record<string, string> = {
  accuracy: "Accuracy",
  coverage: "Concept Coverage",
  clarity: "Clarity",
  misconceptions: "Misconception Fix",
  questionResponse: "Question Response",
};

const SUB_DESCRIPTIONS: Record<string, string> = {
  accuracy: "Were the facts stated correct?",
  coverage: "How many core ideas were covered?",
  clarity: "Could Tako follow the explanation?",
  misconceptions: "Did you fix earlier mistakes?",
  questionResponse: "Did you answer Tako directly?",
};

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [session, setSession] = useState<SessionData | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const sRes = await fetch(`/api/sessions/${id}`);
        const sData = await sRes.json();
        if (cancelled) return;
        if (sData?.session) setSession(sData.session);

        const rRes = await fetch(`/api/sessions/${id}/report`);
        const rData = await rRes.json();
        if (cancelled) return;
        if (rData?.report) {
          setReport(rData.report);
          setLoading(false);
          return;
        }

        setGenerating(true);
        const gen = await fetch(`/api/sessions/${id}/report`, { method: "POST" });
        const genData = await gen.json();
        if (cancelled) return;
        if (genData?.report) setReport(genData.report);
      } catch {
        // fall through silently
      } finally {
        if (!cancelled) {
          setLoading(false);
          setGenerating(false);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#FAFAF9]">
        <Tako size={52} thinking />
        <p className="text-sm text-neutral-400 tracking-tight">
          {generating ? "Grading your lesson…" : "Loading report"}
        </p>
      </div>
    );
  }

  if (!session || !report) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#FAFAF9] px-6 text-center">
        <Tako size={60} />
        <h2 className="text-xl font-medium tracking-tight text-neutral-900">Report unavailable</h2>
        <p className="text-sm text-neutral-400">We couldn&apos;t generate a score for this session.</p>
        <Link href="/" className="rounded-full bg-neutral-900 px-7 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800">
          Start a new session
        </Link>
      </div>
    );
  }

  const meta = READINESS_META[report.readiness] ?? READINESS_META.Building;
  const breakdownKeys: (keyof Report["breakdown"])[] = ["accuracy", "coverage", "clarity", "misconceptions", "questionResponse"];

  const mastered = report.conceptStatuses.filter((c) => c.status === "mastered").length;
  const needsReview = report.conceptStatuses.filter((c) => c.status === "needs_review").length;
  const missedCount = report.conceptStatuses.filter((c) => c.status === "missed").length;

  return (
    <main className="min-h-screen bg-[#FAFAF9] text-neutral-900 selection:bg-violet-100 selection:text-violet-900">
      {/* Minimal header — same style as landing page */}
      <header className="sticky top-0 z-20 border-b border-neutral-200/70 bg-white/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 text-neutral-900 transition hover:opacity-70">
            <Tako size={24} />
            <span className="text-[15px] font-semibold tracking-tight">TakoSensei</span>
          </Link>
          <Link href="/" className="text-sm font-medium text-neutral-400 hover:text-neutral-900 transition-colors">
            New Topic
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-xl px-6 pt-14 sm:px-8 sm:pt-16">
        {/* Hero: Topic + Score */}
        <section className="text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-neutral-300">Learning Report</p>
          <h1 className="mt-3 text-[2.75rem] font-semibold tracking-tighter text-neutral-900 sm:text-[3.5rem] leading-[1.05]">
            {session.topic}
          </h1>

          <div className="mt-10">
            <div className="inline-flex items-baseline gap-2">
              <span className="text-[6.5rem] font-extrabold tracking-tighter text-neutral-900 leading-none tabular-nums sm:text-[8rem]">
                {report.score}
              </span>
              <span className="text-2xl font-medium text-neutral-300">/100</span>
            </div>

            <div className="mt-5 flex items-center justify-center gap-3">
              <span className={`inline-block rounded-full px-4 py-1 text-[13px] font-semibold tracking-tight ${meta.bg} ${meta.text}`}>
                {meta.label}
              </span>
            </div>

            <p className="mt-6 text-[15px] leading-relaxed text-neutral-400 font-normal">
              {meta.message}
            </p>
          </div>

          {/* Elegant thin progress bar */}
          <div className="mt-8 mx-auto max-w-xs">
            <div className="h-[3px] overflow-hidden rounded-full bg-neutral-100">
              <div
                className={`h-full rounded-full ${meta.bar} transition-[width] duration-900 ease-[cubic-bezier(0.22,1,0.36,1)]`}
                style={{ width: `${report.score}%` }}
              />
            </div>
          </div>
        </section>

        {/* Divider */}
        <div className="mt-14 mb-2 h-px bg-neutral-200/60 mx-auto max-w-xs" />

        {/* Score Breakdown */}
        <section className="mt-12">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300 mb-7">Score Breakdown</h2>

          <div className="space-y-6">
            {breakdownKeys.map((k) => {
              const value = report.breakdown[k];
              return (
                <div key={k} className="group">
                  <div className="flex items-baseline justify-between mb-1.5">
                    <div>
                      <h3 className="text-[14px] font-medium text-neutral-800 leading-tight">
                        {SUB_LABELS[k]}
                      </h3>
                      <p className="text-[11px] text-neutral-300 mt-0.5">{SUB_DESCRIPTIONS[k]}</p>
                    </div>
                    <span className="text-[13px] font-semibold text-neutral-500 tabular-nums tracking-tight">{value}</span>
                  </div>
                  <div className="h-[2px] overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className={`h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        value >= 75 ? meta.bar : value >= 55 ? "bg-violet-400" : "bg-amber-400"
                      }`}
                      style={{ width: `${value}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="mt-12 mb-2 h-px bg-neutral-200/60" />

        {/* Strengths */}
        <section className="mt-10">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300 mb-5">What went well</h2>
          <ul className="space-y-2.5">
            {report.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-3 group">
                <span className="mt-[3px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6L9 17L4 12" />
                  </svg>
                </span>
                <p className="text-[14.5px] leading-[1.55] text-neutral-600 font-normal">{s}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-10 mb-2 h-px bg-neutral-200/60" />

        {/* Gaps */}
        <section className="mt-10">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300 mb-5">Gaps to address</h2>
          <ul className="space-y-4">
            {report.misunderstandings.map((m, i) => (
              <li key={i} className="rounded-[20px] bg-neutral-50/70 border border-neutral-100 px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-[2px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600 text-[10px] font-bold leading-none">!</span>
                  <div>
                    <p className="text-[14px] font-medium text-neutral-800 leading-snug">{m.issue}</p>
                    <p className="mt-1.5 text-[13px] text-neutral-400 leading-relaxed">
                      <span className="font-medium text-neutral-500">Better:</span> {m.better}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-10 mb-2 h-px bg-neutral-200/60" />

        {/* Concepts — Apple-like clean pills */}
        <section className="mt-10">
          <div className="flex items-baseline justify-between mb-5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300">Concepts</h2>
            <div className="flex items-center gap-3 text-[11px] text-neutral-300 font-medium">
              <span className="text-emerald-600">{mastered} mastered</span>
              <span className="text-amber-600">{needsReview} review</span>
              <span className="text-red-400">{missedCount} missed</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {report.conceptStatuses.map((c, i) => {
              const tone = c.status === "mastered" ? "bg-emerald-50 text-emerald-700 border-emerald-200/50" :
                         c.status === "needs_review" ? "bg-amber-50 text-amber-600 border-amber-200/50" :
                         "bg-neutral-50 text-neutral-300 border-neutral-200/50";
              const icon = c.status === "mastered" ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17L4 12" /></svg>
              ) : c.status === "needs_review" ? (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 9v4M12 17h.01" /><circle cx="12" cy="12" r="9" /></svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="11" width="14" height="8" rx="1.5" /><path d="M8 11V7c0-2.2 1.8-4 4-4s4 1.8 4 4v4" /></svg>
              );
              return (
                <span key={i} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium ${tone}`}>
                  <span className="opacity-70">{icon}</span>
                  <span>{c.name}</span>
                </span>
              );
            })}
          </div>
        </section>

        <div className="my-10 h-px bg-neutral-200/60" />

        {/* Tako's Understanding — elegant quote */}
        <section className="text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300">Tako&apos;s Final Understanding</p>
          <blockquote className="mt-5 rounded-[28px] bg-neutral-50 border border-neutral-100 px-8 py-7 text-[16px] leading-[1.7] text-neutral-700 font-normal tracking-tight">
            <span className="text-violet-300 text-3xl leading-none">“</span>
            {report.takoSummary}
            <span className="text-violet-300 text-3xl leading-none">”</span>
          </blockquote>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <Tako size={28} />
            <span className="text-[11px] font-medium text-neutral-300">Tako</span>
          </div>
        </section>

        <div className="my-10 h-px bg-neutral-200/60" />

        {/* Best Explanation */}
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300 mb-5">Your Clearest Explanation</h2>
          <div className="rounded-[20px] border border-neutral-100 bg-white/60 px-7 py-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <blockquote className="text-[15.5px] leading-[1.7] text-neutral-800 font-normal">
              “{report.bestExplanation}”
            </blockquote>
            <p className="mt-3 text-[11px] text-neutral-300">Keep this phrasing for next time.</p>
          </div>
        </section>

        <div className="my-10 h-px bg-neutral-200/60" />

        {/* Next Step — Apple-style action */}
        <section>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-300 mb-5">Next Step</h2>
          <ul className="space-y-2.5 mb-8">
            {report.nextSteps.map((s, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-violet-400" />
                <span className="text-[14.5px] leading-[1.5] text-neutral-600 font-normal">{s}</span>
              </li>
            ))}
          </ul>
          <div className="flex gap-3 sm:gap-4">
            <Link href={`/teach/${session.id}`} className="flex-1 rounded-[18px] bg-neutral-900 px-6 py-3.5 text-center text-sm font-semibold text-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] hover:bg-neutral-800 transition hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] active:scale-[0.99]">
              Practice Again
            </Link>
            <Link href="/" className="flex-1 rounded-[18px] border border-neutral-200 bg-white px-6 py-3.5 text-center text-sm font-semibold text-neutral-600 transition hover:border-neutral-300 hover:text-neutral-900 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] active:scale-[0.99]">
              Teach Another Topic
            </Link>
          </div>
        </section>

        <footer className="mt-16 flex items-center justify-between text-[11px] text-neutral-300 font-normal tracking-tight">
          <span>TakoSensei</span>
          <span>{new Date(report.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</span>
        </footer>
      </div>
    </main>
  );
}
