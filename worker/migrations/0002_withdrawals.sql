CREATE TABLE IF NOT EXISTS withdrawals (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  reference TEXT NOT NULL,
  email TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  customer_sent_at TEXT,
  merchant_sent_at TEXT
);
