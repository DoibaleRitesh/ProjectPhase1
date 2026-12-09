/*
# Create account-scoped game progress

1. New Tables
- user_game_progress
- id (uuid, primary key): Unique progress record identifier.
- user_id (uuid, required, defaults to the signed-in user): Links each record to its account.
- game_id (text, required): Stable identifier for one of the eight games.
- completed_rounds (integer): Number of completed rounds for this account and game.
- best_score (integer): Highest score recorded for this account and game.
- last_played_at (timestamptz): Most recent play activity.
- created_at and updated_at (timestamptz): Record timestamps.

2. Security
- Row level security is enabled.
- Only authenticated users can access this table.
- Separate read, create, update, and delete policies restrict every row to its owner.
- Data API access is granted only to authenticated users.

3. Important notes
- The existing shared demo progress table is preserved for data safety.
- The signed-in experience uses this new table so accounts cannot see one another's progress.
- A unique user and game pair supports safe upserts when a round is completed.
*/

CREATE TABLE IF NOT EXISTS public.user_game_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id text NOT NULL,
  completed_rounds integer NOT NULL DEFAULT 0,
  best_score integer NOT NULL DEFAULT 0,
  last_played_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, game_id)
);

CREATE INDEX IF NOT EXISTS user_game_progress_user_id_idx ON public.user_game_progress(user_id);

ALTER TABLE public.user_game_progress ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_game_progress TO authenticated;

DROP POLICY IF EXISTS "Users can read own game progress" ON public.user_game_progress;
CREATE POLICY "Users can read own game progress"
ON public.user_game_progress FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own game progress" ON public.user_game_progress;
CREATE POLICY "Users can create own game progress"
ON public.user_game_progress FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own game progress" ON public.user_game_progress;
CREATE POLICY "Users can update own game progress"
ON public.user_game_progress FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own game progress" ON public.user_game_progress;
CREATE POLICY "Users can delete own game progress"
ON public.user_game_progress FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
