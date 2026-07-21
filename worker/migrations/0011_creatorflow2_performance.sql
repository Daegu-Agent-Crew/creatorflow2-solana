ALTER TABLE creatorflow2_offers ADD COLUMN minimum_views INTEGER NOT NULL DEFAULT 1;
ALTER TABLE creatorflow2_offers ADD COLUMN submitted_view_count INTEGER;
ALTER TABLE creatorflow2_offers ADD COLUMN latest_view_count INTEGER;
ALTER TABLE creatorflow2_offers ADD COLUMN performance_source TEXT;
ALTER TABLE creatorflow2_offers ADD COLUMN performance_checked_at TEXT;
ALTER TABLE creatorflow2_challenges ADD COLUMN view_count INTEGER;
ALTER TABLE creatorflow2_challenges ADD COLUMN performance_source TEXT;
