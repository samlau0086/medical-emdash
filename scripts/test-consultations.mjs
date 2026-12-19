import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { validateInquiry } from "../src/lib/consultation.ts";

function form(overrides = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    email: " Visitor@Example.com ",
    email_consent: "yes",
    ...overrides
  })) data.set(key, value);
  return data;
}

test("邮箱与授权必填，服务偏好可留空", () => {
  const result = validateInquiry(form());
  assert.equal(result.value.email, "visitor@example.com");
  assert.equal(result.value.service, "");
  assert.ok(validateInquiry(form({ email: "" })).error);
  assert.ok(validateInquiry(form({ email: "invalid" })).error);
  assert.ok(validateInquiry(form({ email_consent: "" })).error);
  assert.ok(validateInquiry(form({ email_consent: "no" })).error);
});

test("有效偏好和需求被保留，拒绝非法选项和超长内容", () => {
  const result = validateInquiry(form({
    service: "Dental & Oral Care", stay: "1–3 days",
    purpose: "Medical Trip", message: " Interested in a checkup. "
  }));
  assert.equal(result.value.message, "Interested in a checkup.");
  assert.equal(result.value.stay, "1–3 days");
  for (const key of ["service", "stay", "purpose"]) {
    assert.ok(validateInquiry(form({ [key]: "unknown" })).error);
  }
  assert.ok(validateInquiry(form({ message: "a".repeat(2001) })).error);
  assert.ok(validateInquiry(form({ email: `${"a".repeat(250)}@example.com` })).error);
});

test("顺序应用迁移保留旧询盘，新记录保存偏好及联系授权", () => {
  const db = new DatabaseSync(":memory:");
  try {
    const migration = (name) => readFileSync(new URL(`../migrations/${name}`, import.meta.url), "utf8");
    db.exec(migration("0001_consultations.sql"));
    db.exec("INSERT INTO consultations (email, plan_slug) VALUES ('old@example.com', 'old-plan')");
    db.exec(migration("0002_consultation_source_url.sql"));
    db.exec(migration("0003_consultation_preferences.sql"));
    const old = db.prepare("SELECT * FROM consultations WHERE id = 1").get();
    assert.equal(old.email, "old@example.com");
    assert.equal(old.service, "");
    assert.equal(old.email_consent_at, null);
    const sql = readFileSync(new URL("../src/pages/api/consultations.ts", import.meta.url), "utf8");
    const insert = sql.match(/`(INSERT INTO consultations[\s\S]*?)`/)[1];
    db.prepare(insert).run(
      "new@example.com", "general-inquiry", "https://example.com/",
      "Health Checkup", "Not decided yet", "Medical Trip", "General inquiry",
      "2026-12-19T00:00:00.000Z"
    );
    const saved = db.prepare("SELECT * FROM consultations WHERE id = 2").get();
    assert.equal(saved.message, "General inquiry");
    assert.equal(saved.purpose, "Medical Trip");
    assert.equal(saved.email_consent_at, "2026-12-19T00:00:00.000Z");
  } finally {
    db.close();
  }
});
