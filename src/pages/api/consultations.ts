import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { validateInquiry } from "../../lib/consultation";

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData();
  const plan = String(form.get("plan") ?? "").trim().slice(0, 120);
  const sourceUrl = String(form.get("source_url") ?? "").trim().slice(0, 2048);
  const honey = String(form.get("company") ?? "").trim();

  if (honey) return new Response(null, { status: 303, headers: { Location: "/thanks" } });
  const result = validateInquiry(form);
  if (result.error) return new Response(result.error, { status: 400 });
  const { email, service, stay, purpose, message } = result.value!;
  if (!plan || !sourceUrl) {
    return new Response("A care plan or inquiry source is required.", { status: 400 });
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

  await db.prepare(
    `INSERT INTO consultations
     (email, plan_slug, source_url, service, stay, purpose, message, email_consent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(email, plan, sourcePage, service, stay, purpose, message, new Date().toISOString()).run();

  return new Response(null, { status: 303, headers: { Location: "/thanks" } });
};
