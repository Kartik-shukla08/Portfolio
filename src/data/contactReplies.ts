/* ==========================================================================
   Server-Only Contact Reply Classifier (Gemini Decisions API)
   - Calls POST /v1beta/decisions with gemini-decision-2 (0 output tokens)
   - Classifies into 10 semantic intent buckets + 1 fake-email noul flag
   - Picks randomly from a 60-line Kartik-voice reply pool
   - Hard timeout + silent fallback so contact delivery never breaks
   ========================================================================== */

const DECISIONS_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/decisions";
const DECISIONS_MODEL = "gemini-decision-2";

export type ReplyBucket =
  | "job_opportunity"
  | "freelance_project"
  | "tech_discussion"
  | "portfolio_praise"
  | "casual_hello"
  | "joke_banter"
  | "suspicious_email"
  | "profanity_abuse"
  | "gibberish_test"
  | "spam_promo"
  | "other";

const DECISION_QUESTIONS = {
  intent: {
    type: "choice",
    instructions:
      "Classify this portfolio contact submission by the sender's intent.",
    criteria: {
      job_opportunity:
        "Recruiter, founder, or hiring manager asking about a job, role, or interview.",
      freelance_project:
        "Hiring for freelance work, consulting, or building a product together.",
      tech_discussion:
        "Technical question about Voice AI, latency, WebGPU, backends, or blog posts.",
      portfolio_praise:
        "Genuine compliment about the portfolio, chibi art, mini-games, or writing.",
      casual_hello: "Short friendly greeting, networking note, or coffee chat.",
      joke_banter: "Playful joke, meme, or lighthearted banter without abuse.",
      profanity_abuse: "Swearing, insults, slurs, or hostile/rude language.",
      gibberish_test:
        "Keyboard smash (asdfgh), nonsense, or a quick 'testing 123' check.",
      spam_promo: "Unsolicited SEO, backlink, crypto, or cold sales pitch.",
      other: "Genuine note that does not fit the categories above.",
    },
  },
  email_suspicious: {
    type: "noul",
    instructions:
      "Does the email look fake, joke-like, placeholder, or throwaway (e.g. asdf@asdf.com, test@test.com, batman@gotham.city) despite valid syntax?",
  },
} as const;

export const CONTACT_REPLY_POOLS: Record<ReplyBucket, readonly string[]> = {
  job_opportunity: [
    "Got it! Appreciate you reaching out about the role, I'll reply soon.",
    "On my radar. Thanks for the note, I'll get back to you shortly.",
    "Received! Always happy to talk engineering roles, expect a reply soon.",
    "Message landed safely. Looking forward to chatting about the team.",
    "Thanks for reaching out! I'll follow up from my inbox soon.",
    "Got your note about the opening. I'll read through it and write back shortly.",
  ],
  freelance_project: [
    "Sounds interesting! I got your note and will follow up soon.",
    "Message received. Let's talk scope, I'll reply from Gmail shortly.",
    "Got it! Always down to hear about a new build, I'll get back to you soon.",
    "Landed in my inbox. I'll read the details and reply shortly.",
    "Thanks for reaching out about the project, I'll write back soon.",
    "Received! Sounds like a fun build, expect a reply from me shortly.",
  ],
  tech_discussion: [
    "Love nerding out on this stuff. Got your note, I'll reply soon!",
    "Good question! Saved to my inbox, expect a proper reply shortly.",
    "Always happy to trade war stories on systems and AI. I'll write back soon.",
    "Got it! Appreciate you reading the deep dive, I'll reply shortly.",
    "Message received. Love talking architecture, I'll get back to you soon.",
    "Great question, landed safely in my inbox. I'll send a proper reply soon.",
  ],
  portfolio_praise: [
    "Appreciate the kind words! The 1-bit chibi is blushing right now.",
    "Thanks, that genuinely made my day. I'll reply soon!",
    "Glad you liked it! Got your note safely.",
    "Thank you! Spent way too long tweaking those pixels, glad it showed.",
    "Really appreciate that. Got your message and I'll write back soon!",
    "Kind words received! Thanks for taking the time to look around.",
  ],
  casual_hello: [
    "Hey! Got your note, I'll say hi back from my inbox soon.",
    "Message received! Always happy to connect, talk soon.",
    "Got it! Thanks for stopping by, I'll write back shortly.",
    "Hey there, landed safely. I'll get back to you soon.",
    "Received! Nice meeting you, I'll reply shortly.",
    "Always glad to hear from folks online. I'll write back soon!",
  ],
  joke_banter: [
    "Haha fair play. Logged it anyway, respect the effort.",
    "10/10 delivery. Saved to the Sheet for posterity.",
    "Chibi approves the banter. Got your note!",
    "Okay, that actually got a laugh out of me. Message logged.",
    "Noted and mildly judged. Thanks for stopping by!",
    "Solid bit. Logged safely in my inbox anyway.",
  ],
  suspicious_email: [
    "Bold move using that email address, but I got your note anyway.",
    "Totally real-looking email you got there. Message logged regardless.",
    "If that inbox actually exists, I'll reply there. Otherwise, hello!",
    "100% legit email detected (definitely). Saved your note anyway.",
    "Nice burner email. Message received!",
    "Not sure that inbox is real, but your note still made it through.",
  ],
  profanity_abuse: [
    "Spicy vocabulary! Logged safely, hope your day gets better.",
    "Whoa, deep breaths. Message received anyway.",
    "Colorful feedback noted. The chibi is keeping his cool.",
    "Bold words for a contact form. Hope things turn around for you today.",
    "Spicy! Appreciate the passion, even if it's a bit loud.",
  ],
  gibberish_test: [
    "Test received! Yes, the form actually works.",
    "Beep boop. Your keyboard mash made it safely to the backend.",
    "Can confirm: buttons work, API works, chibi works.",
    "Ah yes, classic QA engineering. Everything's alive!",
    "QA check passed. Next time try beating 380 ms in the mini-game too.",
    "Yep, it's wired up for real. Thanks for stress-testing!",
  ],
  spam_promo: [
    "Nice pitch! Filed neatly under 'probably not buying backlinks today'.",
    "Appreciate the hustle, though my SEO is doing fine on static HTML.",
    "Logged! Probably passing on the promo, thanks for stopping by.",
    "Bold cold pitch. Filed safely in the archive.",
    "Thanks for the offer, though I'll pass for now.",
  ],
  other: [
    "Sent! Thanks, I'll get back to you soon.",
    "Got your note! I'll reply shortly.",
    "Message received safely. Talk soon!",
    "Landed in my inbox, I'll get back to you soon.",
    "Thanks for writing! I'll follow up shortly.",
  ],
};

interface DecisionsApiResponse {
  answers?: {
    intent?: { choice?: string; confidence?: number };
    email_suspicious?: { noul?: number; confidence?: number };
  };
}

function isReplyBucket(value: string): value is ReplyBucket {
  return Object.prototype.hasOwnProperty.call(CONTACT_REPLY_POOLS, value);
}

export async function classifyAndPickReply(params: {
  name: string;
  email: string;
  message: string;
  apiKey: string;
  timeoutMs?: number;
}): Promise<string | null> {
  const { name, email, message, apiKey, timeoutMs = 1200 } = params;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const input = `Name: ${name}\nEmail: ${email}\nMessage: ${message}`;
    const res = await fetch(DECISIONS_ENDPOINT, {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: DECISIONS_MODEL,
        input,
        questions: DECISION_QUESTIONS,
      }),
      signal: controller.signal,
    });

    if (!res.ok) return null;

    const data = (await res.json()) as DecisionsApiResponse;
    const rawIntent = data.answers?.intent?.choice ?? "other";
    const intent: ReplyBucket = isReplyBucket(rawIntent) ? rawIntent : "other";
    const emailSus = (data.answers?.email_suspicious?.noul ?? 0) >= 0.72;

    let bucket: ReplyBucket = intent;
    if (
      emailSus &&
      (intent === "casual_hello" ||
        intent === "gibberish_test" ||
        intent === "other")
    ) {
      bucket = "suspicious_email";
    }

    const pool = CONTACT_REPLY_POOLS[bucket] ?? CONTACT_REPLY_POOLS.other;
    return pool[Math.floor(Math.random() * pool.length)];
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
