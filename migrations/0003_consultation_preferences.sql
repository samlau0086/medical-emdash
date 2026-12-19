ALTER TABLE consultations ADD COLUMN service TEXT NOT NULL DEFAULT '';
ALTER TABLE consultations ADD COLUMN stay TEXT NOT NULL DEFAULT '';
ALTER TABLE consultations ADD COLUMN purpose TEXT NOT NULL DEFAULT '';
ALTER TABLE consultations ADD COLUMN email_consent_at TEXT;
