ALTER TABLE creatorflow2_offers ADD COLUMN ai_decision TEXT;
ALTER TABLE creatorflow2_offers ADD COLUMN ai_reason TEXT;
ALTER TABLE creatorflow2_offers ADD COLUMN ai_decided_at TEXT;

CREATE TABLE creatorflow2_admin_challenges (
  id TEXT PRIMARY KEY,
  wallet TEXT NOT NULL,
  message TEXT NOT NULL,
  payload TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);
