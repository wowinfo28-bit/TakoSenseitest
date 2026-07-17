import { db } from "@/db";
import { sessions, messages, reports } from "@/db/schema";
import { evaluate, evaluateLLM, type ReportData } from "@/lib/evaluator";
import { takoThink, type Msg } from "@/lib/tako";
import { asc, desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// POST /api/sessions/[id]/report
// Marks the session as complete, runs the evaluator, persists the report,
// and asks Tako to write a final summary. Idempotent: returns the existing
// report on subsequent calls.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sessionId = Number(id);
    if (!Number.isFinite(sessionId)) {
      return Response.json({ error: "Invalid id" }, { status: 400 });
    }

    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.id, sessionId));
    if (!session) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    // Return existing report if we already finished.
    const [existing] = await db
      .select()
      .from(reports)
      .where(eq(reports.sessionId, sessionId))
      .orderBy(desc(reports.id))
      .limit(1);
    if (existing) {
      return Response.json({ report: existing });
    }

    // Pull the full transcript.
    const msgs = await db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(asc(messages.id));

    const hist: Msg[] = msgs.map((m) => ({
      role: m.role === "tako" ? "tako" : "user",
      content: m.content,
    }));

    // Prefer LLM evaluator if a key is configured.
    const llm = await evaluateLLM(session.topic, hist);
    const local = evaluate(session.topic, hist);
    const data: ReportData = llm ?? local;

    // Persist the report.
    const [report] = await db
      .insert(reports)
      .values({
        sessionId,
        score: data.score,
        readiness: data.readiness,
        breakdown: data.breakdown,
        strengths: data.strengths,
        misunderstandings: data.misunderstandings,
        conceptStatuses: data.conceptStatuses,
        bestExplanation: data.bestExplanation,
        takoSummary: data.takoSummary,
        nextSteps: data.nextSteps,
      })
      .returning();

    // Ask Tako for a closing message in-character.
    const closing = takoThink(session.topic, [
      ...hist,
      { role: "tako", content: "(silence — I am wrapping up what I learned)" },
      { role: "user", content: "I am done teaching. Please summarize what you learned." },
    ]);

    await db.insert(messages).values({
      sessionId,
      role: "tako",
      content: closing.reply,
      meta: { type: "closing" },
    });

    // Mark the session as completed.
    await db
      .update(sessions)
      .set({ status: "completed", updatedAt: new Date() })
      .where(eq(sessions.id, sessionId));

    return Response.json({ report });
  } catch (err) {
    return Response.json({ error: "Failed to evaluate", detail: String(err) }, { status: 500 });
  }
}

// GET: fetch the existing report (if any).
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sessionId = Number(id);
    const [report] = await db
      .select()
      .from(reports)
      .where(eq(reports.sessionId, sessionId))
      .orderBy(desc(reports.id))
      .limit(1);
    if (!report) return Response.json({ report: null });
    return Response.json({ report });
  } catch {
    return Response.json({ report: null });
  }
}
