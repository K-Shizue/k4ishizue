-- ============================================================
-- SuaraNada - Supabase SQL Schema
-- Jalankan di: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

CREATE TABLE IF NOT EXISTS songs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  artist      TEXT NOT NULL,
  genre       TEXT NOT NULL DEFAULT 'Lainnya',
  audio_url   TEXT NOT NULL,
  filename    TEXT NOT NULL,
  plays       INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_songs_genre   ON songs (genre);
CREATE INDEX IF NOT EXISTS idx_songs_plays   ON songs (plays DESC);
CREATE INDEX IF NOT EXISTS idx_songs_created ON songs (created_at DESC);

-- Function increment play count (atomic)
CREATE OR REPLACE FUNCTION increment_plays(song_id UUID)
RETURNS VOID AS $$
  UPDATE songs SET plays = plays + 1 WHERE id = song_id;
$$ LANGUAGE SQL;

-- ============================================================
-- STORAGE: buat bucket "audio" di Supabase Dashboard > Storage
--   Name: audio | Public bucket: ON (wajib centang)
-- ============================================================
