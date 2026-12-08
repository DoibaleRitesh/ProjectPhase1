/*
# Create per-round history table

1. New Tables
- `game_rounds`
  - `id` (uuid, primary key): Unique round record.
  - `user_id` (uuid, required, defaults to the signed-in user): Account that played the round.
  - `game_id` (text, required): Identifier of the game played.
  - `score` (integer, default 0): Round score.
  - `seconds` (integer, default 0): How long the round took.
  - `played_at` (timestamptz, defaults to now): When the round finished.

2. Security
- Row level security is enabled; only the owning account can read or insert its rounds.
- Deletion and update are intentionally not granted: round history is append-only.
- SELECT and INSERT granted to authenticated only.

3. Important notes
- Supports the "My progress" dashboard: real weekly minutes, recent rounds, and streaks.
- Index on (user_id, played_at) keeps recent-round queries fast.
*/

CREATE TABLE IF NOT EXISTS public.game_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  seconds integer NOT NULL DEFAULT 0,
  played_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS game_rounds_user_played_idx ON public.game_rounds(user_id, played_at DESC);

ALTER TABLE public.game_rounds ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.game_rounds TO authenticated;

DROP POLICY IF EXISTS "Users can read own rounds" ON public.game_rounds;
CREATE POLICY "Users can read own rounds"
ON public.game_rounds FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own rounds" ON public.game_rounds;
CREATE POLICY "Users can insert own rounds"
ON public.game_rounds FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);
