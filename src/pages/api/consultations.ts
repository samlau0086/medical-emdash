import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST: APIRoute = async ({ request, locals }) => {
  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const plan = String(form.get("plan") ?? "").trim().slice(0, 120);
  const sourceUrl = String(form.get("source_url") ?? "").trim().slice(0, 2048);
  const honey = String(form.get("company") ?? "").trim();

  if (honey) return new Response(null, { status: 303, headers: { Location: "/thanks" } });
  if (!emailPattern.test(email) || !plan || !sourceUrl) {
    return new Response("Enter a valid email address and select a care plan.", { status: 400 });
  }
  let source: URL;
  try {
    source = new URL(sourceUrl);
  } catch {
    return new Response("A valid source page is required.", { status: 400 });
  }
  if (source.origin !== new URL(request.url).origin) {
    return new Response("A valid source page is required.", { status: 400 });
  }
  const sourcePage = `${source.origin}${source.pathname}`.slice(0, 2048);

  const db = env.DB;
  if (!db) return new Response("Inquiry service is temporarily unavailable. Please try again later.", { status: 503 });

  await db.prepare(`
    CREATE TABLE IF NOT EXISTS consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      plan_slug TEXT NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      source_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      status TEXT NOT NULL DEFAULT 'new'
    )
  `).run();
  await db.prepare(
    "INSERT INTO consultations (email, plan_slug, source_url) VALUES (?, ?, ?)"
  ).bind(email, plan, sourcePage).run();

  return new Response(null, { status: 303, headers: { Location: "/thanks" } });
};
