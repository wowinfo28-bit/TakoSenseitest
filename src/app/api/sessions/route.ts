import { db } from "@/db";
import { sessions, messages } from "@/db/schema";
import { takoThink } from "@/lib/tako";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

// List recent sessions (for the "recent" list on the home page).
export async function GET() {
  try {
    const rows = await db
      .select()
      .from(sessions)
      .orderBy(desc(sessions.updatedAt))
      .limit(8);
    return Response.json({ sessions: rows });
  } catch {
    return Response.json({ sessions: [] });
  }
}

// Create a new teaching session and seed Tako's opening question.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const topic = String(body?.topic ?? "").trim();
    const difficulty = String(body?.difficulty ?? "Balanced").trim();

    if (!topic) {
      return Response.json({ error: "Topic is required" }, { status: 400 });
    }

    const [session] = await db
      .insert(sessions)
      .values({
        topic,
        difficulty,
        concepts: [
          { label: "Core Concept", unlocked: false },
          { label: "Mechanism", unlocked: false },
          { label: "Examples", unlocked: false },
          { label: "Real-world Impact", unlocked: false },
        ],
      })
      .returning();

    const opening = takoThink(topic, []);

    await db.insert(messages).values({
      sessionId: session.id,
      role: "tako",
      content: opening.reply,
      meta: { gaps: opening.gaps },
    });

    return Response.json({ id: session.id });
  } catch {
    return Response.json({ error: "Failed to create session" }, { status: 500 });
  }
}
