/*
# Create game progress table

1. New Tables
- game_progress
- game_id (text, primary key): Stable identifier for one of the eight games.
- completed_rounds (integer): Number of completed play rounds.
- best_score (integer): Highest score recorded for the game.
- last_played_at (timestamptz): Most recent play activity.
- created_at and updated_at (timestamptz): Record timestamps.

2. Security
- Row level security is enabled.
- The app has no sign-in flow, so the shared demo profile can read and update these rows as anon or authenticated.
- CRUD access is granted only to the roles used by the app.

3. Important notes
- Progress is intentionally shared for this single-device experience.
- Game rows are created on first play, so the table starts empty.
*/

CREATE TABLE IF NOT EXISTS public.game_progress (
  game_id text PRIMARY KEY,
  completed_rounds integer NOT NULL DEFAULT 0,
  best_score integer NOT NULL DEFAULT 0,
  last_played_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.game_progress ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_progress TO anon, authenticated;

DROP POLICY IF EXISTS "Shared users can read game progress" ON public.game_progress;
CREATE POLICY "Shared users can read game progress"
ON public.game_progress FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Shared users can create game progress" ON public.game_progress;
CREATE POLICY "Shared users can create game progress"
ON public.game_progress FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Shared users can update game progress" ON public.game_progress;
CREATE POLICY "Shared users can update game progress"
ON public.game_progress FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Shared users can delete game progress" ON public.game_progress;
CREATE POLICY "Shared users can delete game progress"
ON public.game_progress FOR DELETE
TO anon, authenticated
USING (true);
