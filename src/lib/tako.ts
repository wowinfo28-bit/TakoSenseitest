// Tako's brain: turns a user's explanation into thoughtful, Socratic follow-up
// questions that reveal gaps in understanding. Works fully offline with a
// heuristic engine, and upgrades to an LLM automatically when a key exists.

export type Msg = { role: "user" | "tako"; content: string };

export type TakoReply = {
  reply: string;
  understandingDelta: number;
  gaps: string[];
  unlockedConcepts: string[];
};

const STOP = new Set([
  "the", "a", "an", "and", "or", "but", "if", "then", "of", "to", "in", "on",
  "for", "with", "as", "at", "by", "is", "are", "was", "were", "be", "been",
  "it", "its", "this", "that", "these", "those", "you", "your", "i", "we",
  "they", "he", "she", "them", "so", "can", "will", "would", "could", "should",
  "do", "does", "did", "has", "have", "had", "not", "no", "yes", "into",
  "about", "from", "which", "what", "when", "where", "how", "why", "who",
  "there", "their", "our", "us", "me", "my", "also", "just", "like", "get",
  "very", "more", "most", "some", "any", "all", "one", "two", "up", "out",
]);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function keyTerms(text: string): string[] {
  const counts = new Map<string, number>();
  for (const w of words(text)) {
    if (w.length < 4 || STOP.has(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w)
    .slice(0, 6);
}

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

// Analyze the explanation for the presence of good-teaching signals.
function analyze(text: string) {
  const lower = text.toLowerCase();
  const wc = words(text).length;
  return {
    wordCount: wc,
    hasExample: /\b(example|for instance|such as|e\.g\.|imagine|like when|think of)\b/.test(lower),
    hasCause: /\b(because|since|due to|as a result|therefore|so that|leads to|causes|results in)\b/.test(lower),
    hasDefinition: /\b(is|are|means|refers to|defined as|is when|is a|is the)\b/.test(lower),
    hasComparison: /\b(unlike|whereas|compared to|different from|similar to|versus|vs\.?|more than|less than)\b/.test(lower),
    hasProcess: /\b(first|then|next|after|before|finally|step|process|stage)\b/.test(lower),
    hasNumbers: /\d/.test(lower),
    terms: keyTerms(text),
  };
}

// A curated Socratic question bank organized by the gap it probes.
const QUESTION_BANK = {
  example: [
    (t: string) => `Ooh, could you give me a real-world example of ${t}? I learn best from stories.`,
    (t: string) => `Can you show me ${t} in action with a concrete example?`,
    () => `Where would I actually run into this in everyday life?`,
  ],
  cause: [
    (t: string) => `But *why* does ${t} happen? What's the underlying reason?`,
    (t: string) => `What causes ${t}? I want to understand the "because" behind it.`,
    () => `If I changed one thing, what would happen and why?`,
  ],
  definition: [
    (t: string) => `Wait — how would you define ${t} in one simple sentence?`,
    (t: string) => `If a 10-year-old asked "what is ${t}?", what would you say?`,
    () => `What are the most important words I need to know here?`,
  ],
  mechanism: [
    (t: string) => `How does ${t} actually work, step by step?`,
    () => `What's happening behind the scenes that makes this work?`,
    (t: string) => `Walk me through the process of ${t} from start to finish.`,
  ],
  comparison: [
    (t: string) => `How is ${t} different from something similar? That comparison would help me a lot.`,
    () => `What is this NOT? Knowing the opposite helps me draw the boundary.`,
    (t: string) => `Is ${t} always true, or are there exceptions?`,
  ],
  edge: [
    (t: string) => `When would ${t} break down or stop working?`,
    () => `What's a common mistake people make about this?`,
    (t: string) => `What's the trickiest part of ${t} to get right?`,
  ],
  connect: [
    (t: string) => `How does ${t} connect to something bigger? Why does it matter?`,
    () => `What could I build or do once I understand this?`,
    (t: string) => `If ${t} didn't exist, what would change?`,
  ],
  deepen: [
    () => `That's clearer now! Can you go one level deeper?`,
    (t: string) => `What's the most surprising thing about ${t}?`,
    () => `You explained the "what" — now tell me the "so what?"`,
  ],
};

type Bank = keyof typeof QUESTION_BANK;

function ask(kind: Bank, term: string, seed: number): string {
  const fn = pick(QUESTION_BANK[kind], seed);
  return fn(term);
}

// The offline Socratic engine.
export function takoThink(topic: string, history: Msg[]): TakoReply {
  const userTurns = history.filter((m) => m.role === "user");
  const last = userTurns[userTurns.length - 1]?.content ?? "";
  const turnCount = userTurns.length;

  // Opening turn — Tako greets and asks the big first question.
  if (turnCount === 0) {
    return {
      reply: `Hi! I'm Tako. I don't know much about ${topic} yet.\n\nCan you teach me what it is and why it matters?`,
      understandingDelta: 0,
      gaps: ["definition", "motivation"],
      unlockedConcepts: [],
    };
  }

  const a = analyze(last);
  const term = a.terms[0] ?? topic;
  const seed = last.length + turnCount * 7;

  // Score the quality of this explanation (0-100 contribution).
  let quality = 0;
  quality += Math.min(a.wordCount, 60) / 60 * 30; // depth
  if (a.hasExample) quality += 15;
  if (a.hasCause) quality += 15;
  if (a.hasDefinition) quality += 10;
  if (a.hasComparison) quality += 10;
  if (a.hasProcess) quality += 10;
  if (a.terms.length >= 3) quality += 10;
  const understandingDelta = Math.round(Math.max(4, Math.min(22, quality / 4)));

  // Simple heuristic for "unlocking" concepts based on terms used.
  const unlockedConcepts = a.terms
    .filter((t) => t.length > 5)
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1));

  // Identify the biggest missing pieces and probe them.
  const gaps: Bank[] = [];
  if (!a.hasExample) gaps.push("example");
  if (!a.hasCause) gaps.push("cause");
  if (!a.hasProcess) gaps.push("mechanism");
  if (!a.hasComparison) gaps.push("comparison");
  if (a.wordCount < 12) gaps.push("definition");
  gaps.push("edge", "connect", "deepen");

  // Too short? Nudge for more.
  if (a.wordCount < 6) {
    return {
      reply:
        `I'm still a bit fuzzy. 🐙 ` +
        `Could you explain ${topic} a little more fully? ` +
        ask(pick(["definition", "example"] as Bank[], seed), term, seed),
      understandingDelta: Math.max(2, understandingDelta - 4),
      gaps: gaps.slice(0, 3),
      unlockedConcepts: [],
    };
  }

  // Choose a probe, rotating so questions feel fresh.
  const chosen = gaps[turnCount % Math.min(gaps.length, 4)];

  // A warm reaction that acknowledges what they said, then the question.
  const reactions = [
    `Okay, I think I'm following! `,
    `Ooh, interesting. `,
    `That helps! `,
    `Got it — I can picture that. `,
    `Nice, that's clicking for me. `,
  ];
  const reaction = pick(reactions, seed);

  const question = ask(chosen, term, seed);

  return {
    reply: `${reaction}\n\n${question}`,
    understandingDelta,
    gaps: gaps.slice(0, 3),
    unlockedConcepts,
  };
}

// Optional LLM upgrade (OpenAI-compatible). Falls back silently on any error.
export async function takoThinkLLM(
  topic: string,
  history: Msg[]
): Promise<TakoReply | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  const sys =
    `You are Tako, a friendly, curious octopus who is an AI STUDENT (not a teacher). ` +
    `The human is teaching you about "${topic}". Your job is to learn by asking short, ` +
    `thoughtful, Socratic questions that reveal gaps in the human's understanding. ` +
    `Stay warm, playful and concise (1-3 sentences). Occasionally use a 🐙. ` +
    `Never lecture; always respond as an eager student who wants to understand deeper. ` +
    `Ask about causes, examples, mechanisms, edge cases, and why it matters.`;

  const msgs = [
    { role: "system", content: sys },
    ...history.map((m) => ({
      role: m.role === "tako" ? "assistant" : "user",
      content: m.content,
    })),
  ];

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: msgs,
        temperature: 0.8,
        max_tokens: 220,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const reply: string | undefined = data?.choices?.[0]?.message?.content;
    if (!reply) return null;

    // Reuse heuristic scoring for the understanding meter.
    const local = takoThink(topic, history);
    return {
      reply: reply.trim(),
      understandingDelta: local.understandingDelta,
      gaps: local.gaps,
      unlockedConcepts: local.unlockedConcepts,
    };
  } catch {
    return null;
  }
}
