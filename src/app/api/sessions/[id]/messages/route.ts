import { db } from "@/db";
import { sessions, messages } from "@/db/schema";
import { takoThink, takoThinkLLM, type Msg } from "@/lib/tako";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// The user teaches Tako something; Tako responds with a question.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sessionId = Number(id);
    if (!Number.isFinite(sessionId)) {
      return Response.json({ error: "Invalid id" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const content = String(body?.content ?? "").trim();
    if (!content) {
      return Response.json({ error: "Message is required" }, { status: 400 });
    }

    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.id, sessionId));
    if (!session) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    // Store the user's teaching turn.
    const [userMsg] = await db
      .insert(messages)
      .values({ sessionId, role: "user", content })
      .returning();

    // Build history for Tako.
    const history = await db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(asc(messages.id));

    const hist: Msg[] = history.map((m) => ({
      role: m.role === "tako" ? "tako" : "user",
      content: m.content,
    }));

    // Prefer the LLM if configured, otherwise the local Socratic engine.
    const llm = await takoThinkLLM(session.topic, hist);
    const think = llm ?? takoThink(session.topic, hist);

    const newUnderstanding = Math.max(
      0,
      Math.min(100, session.understanding + think.understandingDelta)
    );

    const [takoMsg] = await db
      .insert(messages)
      .values({
        sessionId,
        role: "tako",
        content: think.reply,
        meta: { gaps: think.gaps, unlocked: think.unlockedConcepts },
      })
      .returning();

    // Update concepts list in session
    const currentConcepts = (session.concepts as any[]) || [];
    const updatedConcepts = currentConcepts.map((c: any) => {
      // Simple heuristic: if one of the thinking concepts matches the label roughly
      const isUnlocked = think.unlockedConcepts.some((uc) =>
        uc.toLowerCase().includes(c.label.toLowerCase().split(" ")[0])
      );
      if (isUnlocked) return { ...c, unlocked: true };
      // Also unlock by progress
      if (newUnderstanding > 25 && c.label === "Core Concept") return { ...c, unlocked: true };
      if (newUnderstanding > 50 && c.label === "Mechanism") return { ...c, unlocked: true };
      if (newUnderstanding > 75 && c.label === "Examples") return { ...c, unlocked: true };
      if (newUnderstanding >= 90) return { ...c, unlocked: true };
      return c;
    });

    await db
      .update(sessions)
      .set({
        understanding: newUnderstanding,
        concepts: updatedConcepts,
        updatedAt: new Date(),
      })
      .where(eq(sessions.id, sessionId));

    return Response.json({
      userMessage: userMsg,
      takoMessage: takoMsg,
      understanding: newUnderstanding,
      gaps: think.gaps,
      concepts: updatedConcepts,
    });
  } catch {
    return Response.json({ error: "Failed to reply" }, { status: 500 });
  }
}
