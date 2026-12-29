-- Payment and session tables per the backend contract (.shipsite/plan/backend-contract.md).
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  email TEXT,
  google_sub TEXT,
  created_at INTEGER,
  expires_at INTEGER
);
CREATE TABLE IF NOT EXISTS pay_orders (
  id TEXT PRIMARY KEY,
  user_email TEXT,
  plan_id TEXT,
  status TEXT,
  amount_usd REAL,
  waffo_ref TEXT,
  created_at INTEGER
);
CREATE TABLE IF NOT EXISTS pay_plans (
  id TEXT PRIMARY KEY,
  name TEXT,
  billing_period TEXT,
  price_usd REAL,
  limits_json TEXT,
  entitlements_json TEXT
);
CREATE INDEX IF NOT EXISTS idx_contact_created ON shipsite_contact_messages (created_at);
