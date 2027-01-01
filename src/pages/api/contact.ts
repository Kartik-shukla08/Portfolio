import type { APIRoute } from "astro";
import { classifyAndPickReply } from "../../data/contactReplies";

// Keep all HTML pages 100% static CDN; ONLY this endpoint runs as a Vercel Serverless Function
export const prerender = false;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  message?: unknown;
  website?: unknown; // anti-spam honeypot
  elapsedMs?: unknown;
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export const POST: APIRoute = async ({ request }) => {
  let payload: ContactPayload;
  try {
    payload = (await request.json()) as ContactPayload;
  } catch {
    return json({ ok: false, error: "Invalid request payload." }, 400);
  }

  // 1. Silent honeypot blackhole for automated bots
  const honeypot =
    typeof payload.website === "string" ? payload.website.trim() : "";
  if (honeypot.length > 0) {
    return json({ ok: true, mode: "live" }, 200);
  }

  // 2. Minimum human fill-time sanity check (1.2s)
  const elapsedMs =
    typeof payload.elapsedMs === "number" ? payload.elapsedMs : 5000;
  if (Number.isFinite(elapsedMs) && elapsedMs < 1200) {
    return json(
      { ok: false, error: "Please take a second before submitting." },
      400
    );
  }

  // 3. Strict server-side field validation
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  const message =
    typeof payload.message === "string" ? payload.message.trim() : "";

  if (name.length < 2 || name.length > 80) {
    return json(
      { ok: false, error: "Please enter a name between 2 and 80 characters." },
      400
    );
  }

  if (!EMAIL_RE.test(email) || email.length > 120) {
    return json(
      { ok: false, error: "Please enter a valid email address." },
      400
    );
  }

  if (message.length < 10 || message.length > 2000) {
    return json(
      {
        ok: false,
        error: "Please write a message between 10 and 2,000 characters.",
      },
      400
    );
  }

  const scriptUrl = (
    process.env.CONTACT_SCRIPT_URL ||
    import.meta.env.CONTACT_SCRIPT_URL ||
    ""
  ).trim();
  const sharedSecret = (
    process.env.CONTACT_SHARED_SECRET ||
    import.meta.env.CONTACT_SHARED_SECRET ||
    ""
  ).trim();
  const geminiApiKey = (
    process.env.GEMINI_API_KEY ||
    import.meta.env.GEMINI_API_KEY ||
    ""
  ).trim();

  // 4. Local dev preview fallback before CONTACT_SCRIPT_URL is wired up
  if (!scriptUrl) {
    if (import.meta.env.DEV) {
      console.log("[contact:dev-preview]", {
        timestamp: new Date().toISOString(),
        name,
        email,
        message,
      });
      const reply = await classifyAndPickReply({
        name,
        email,
        message,
        apiKey: geminiApiKey,
      });
      return json({ ok: true, mode: "dev-preview", reply }, 200);
    }

    return json(
      {
        ok: false,
        error:
          "Inbox endpoint is not configured yet. Please email kartiksshukla04@gmail.com directly.",
      },
      503
    );
  }

  // 5. Run Google Apps Script delivery and Gemini Decisions classification in parallel
  //    (0 ms extra wait time; delivery confirmation is still required before 200 OK)
  const originHeader = request.headers.get("origin") || "portfolio";

  const forwardToAppsScript = async (): Promise<{
    ok: boolean;
    status: number;
    error?: string;
  }> => {
    try {
      const upstream = await fetch(scriptUrl, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        redirect: "follow",
        body: JSON.stringify({
          name,
          email,
          message,
          source: originHeader,
          secret: sharedSecret,
        }),
      });

      const rawText = await upstream.text();
      let parsed: { ok?: boolean; error?: string } = {};
      try {
        parsed = JSON.parse(rawText) as { ok?: boolean; error?: string };
      } catch {
        parsed = {};
      }

      if (!upstream.ok || parsed.ok !== true) {
        console.error(
          "[contact:upstream-error]",
          upstream.status,
          rawText.slice(0, 300)
        );
        return {
          ok: false,
          status: 502,
          error:
            "Couldn’t deliver right now. Please email kartiksshukla04@gmail.com directly.",
        };
      }

      return { ok: true, status: 200 };
    } catch (err) {
      console.error("[contact:fetch-failed]", err);
      return {
        ok: false,
        status: 502,
        error:
          "Couldn’t reach the inbox right now. Please email kartiksshukla04@gmail.com directly.",
      };
    }
  };

  const [delivery, reply] = await Promise.all([
    forwardToAppsScript(),
    classifyAndPickReply({
      name,
      email,
      message,
      apiKey: geminiApiKey,
    }),
  ]);

  if (!delivery.ok) {
    return json({ ok: false, error: delivery.error }, delivery.status);
  }

  return json({ ok: true, mode: "live", reply }, 200);
};
