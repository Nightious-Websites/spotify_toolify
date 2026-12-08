-- Restore drill seed (scripts/restore-drill.sh): fake rows only, ids and addresses are obviously not real.
-- One row in every table the drill compares that 1B added, plus the 1A tables a restore must carry.
INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) VALUES
  ('drill-user-a', '', 'drill-a@example.invalid', 1, '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z'),
  ('drill-user-b', '', 'drill-b@example.invalid', 1, '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z');
INSERT INTO account_state (user_id, banned_at, last_seen_day, locale) VALUES
  ('drill-user-a', NULL, '2026-12-06', 'es'),
  ('drill-user-b', NULL, '2026-12-06', NULL);
INSERT INTO posts (id, user_id, season, clue_schema_version, handle, created_at, published_at, expires_at, own_cc, own_city_text, own_city_norm, twin_cc, twin_city_text, twin_city_norm, playlist_id) VALUES
  ('drill-post-a', 'drill-user-a', '2026', 1, 'drill-handle-a', '2026-12-02T00:00:00.000Z', '2026-12-02T00:10:00.000Z', '2027-01-31T00:00:00.000Z', 'ES', 'Madrid', 'madrid', 'PT', 'Lisboa', 'lisboa', 'FAKEPLAYLIST0000000001'),
  ('drill-post-b', 'drill-user-b', '2026', 1, 'drill-handle-b', '2026-12-02T00:00:00.000Z', '2026-12-02T00:10:00.000Z', '2027-01-31T00:00:00.000Z', 'PT', 'Lisboa', 'lisboa', 'ES', 'Madrid', 'madrid', NULL);
INSERT INTO post_contacts (post_id, share_email, instagram) VALUES ('drill-post-a', 0, 'drill_insta');
INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, created_at, decided_at) VALUES
  ('drill-conn', 'drill-user-a', 'drill-user-b', 'drill-user-a', 'drill-user-b', 'accepted', '2026-12-03T00:00:00.000Z', '2026-12-03T01:00:00.000Z');
INSERT INTO reaction (post_id, user_id, kind, created_at) VALUES ('drill-post-b', 'drill-user-a', 'heart', '2026-12-04T00:00:00.000Z');
INSERT INTO notification (id, user_id, kind, ref_id, created_at, read_at) VALUES
  ('drill-notif', 'drill-user-b', 'accepted', 'drill-user-a', '2026-12-04T00:00:00.000Z', NULL);
INSERT INTO notification_prefs (user_id, digest_opt_in, consented_at, consent_version, opted_out_at, last_eval_day, last_digest_at) VALUES
  ('drill-user-a', 1, '2026-12-04T00:00:00.000Z', 'v1', NULL, '2026-12-06', NULL);
INSERT INTO email_outbox (id, kind, to_role, recipient_id, ref_id, dedupe_key, created_at) VALUES
  ('drill-out-digest', 'digest', 'user', 'drill-user-a', '3', 'drill:digest:1', '2026-12-06T00:00:00.000Z'),
  ('drill-out-request', 'request', 'user', 'drill-user-b', NULL, 'drill:request:1', '2026-12-06T00:00:00.000Z');
INSERT INTO reports (id, reporter_id, reported_user_id, post_id, reason, created_at) VALUES
  ('drill-report', 'drill-user-b', 'drill-user-a', 'drill-post-a', 'spam', '2026-12-05T00:00:00.000Z');
INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) VALUES
  ('drill-audit', 'drill-report', 'drill-mod@example.invalid', 'dismissed', 'drill-user-a', '2026-12-05T01:00:00.000Z');
INSERT INTO tombstone (email_hmac, banned, created_at) VALUES
  ('0000000000000000000000000000000000000000000000000000000000000000', 0, '2026-12-05T00:00:00.000Z');
