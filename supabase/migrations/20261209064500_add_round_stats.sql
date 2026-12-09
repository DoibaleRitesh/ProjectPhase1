-- Keep these fields nullable so older rounds remain distinguishable from rounds with recorded stats.
CREATE TABLE IF NOT EXISTS public.game_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  seconds integer NOT NULL DEFAULT 0,
  played_at timestamptz NOT NULL DEFAULT now(),
  attempts integer CHECK (attempts IS NULL OR attempts >= 0),
  correct integer CHECK (correct IS NULL OR correct >= 0),
  hints integer CHECK (hints IS NULL OR hints >= 0)
);

ALTER TABLE public.game_rounds
  ADD COLUMN IF NOT EXISTS attempts integer CHECK (attempts IS NULL OR attempts >= 0),
  ADD COLUMN IF NOT EXISTS correct integer CHECK (correct IS NULL OR correct >= 0),
  ADD COLUMN IF NOT EXISTS hints integer CHECK (hints IS NULL OR hints >= 0);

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
