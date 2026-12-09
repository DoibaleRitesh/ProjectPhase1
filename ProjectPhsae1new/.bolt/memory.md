# Project memory

## Product intent & audience

- Web app "Dementia Care Brain Games" for people living with dementia (plus their caregivers/supporters).
- Core features: 8 games, profile dashboard with progress tracking, support resources section, scientific research documentation.
- Auth is optional, not a gate: anonymous visitors can play all games immediately; sign-in unlocks only private features (progress dashboard, saved progress).
- Game roster (all with real, distinct gameplay): Picture Pair Match (memory card flip, 30 levels, 3x3→9x9), Gentle Word Search (tap pictured word's letters in order, 3–7 letters), Color & Shape Sequence (watch pattern, rebuild it, 2–6 shapes), Everyday Category Sort (sort items into 2–4 baskets), Spot the Different Tile (odd-one-out in 4/9/16 grids), Familiar Phrase Builder (tap word tiles in order), Number Path Order (tap 1–5/1–10/1–15 ascending), Daily Routine Sequencer (order daily steps).

## Brand personality & voice

- Name applied consistently across header, footer, profile, research section, and browser tab title.
- Tone inferred: warm, accessible, trustworthy — blends playfulness with clinical credibility.

## Visual design & UX direction

- Built with Vite + React, Tailwind CSS, lucide-react icons, `@/` path alias (global instructions live in `.bolt/prompt`).
- Game library cards each carry distinct theme artwork matching their content; artwork is reused inside the play box so play mode stays visually connected to its library card.
- Games play inside a large in-page square play box overlaid with title and level indicator (old popup-panel pattern removed).
- Per-game shared UI: live stats bar (correct answers, attempts, hints), gentle sound effects, spoken instructions/hints, encouraging feedback animations, completion screen with round score.
- Touch-friendly choices and progress indicators throughout; emphasis on readability and simplicity.
- Auth flow: dedicated sign-in/registration screen; small loading animation during auth/state loads; sign-out control in header.
- Anonymous mode hides (rather than disables) private facilities: progress dashboard and saved-progress UI removed from navigation.
- When Supabase is unavailable: app runs in "guest mode" — sign-in hidden, games fully playable, round scores shown on screen for the session only.
- Picture Pair Match completion screen replaced with a detailed statistics screen: five large tiles (time, accuracy %, points, moves, hints used) with "New best!" badges on personal records, plus a "Your best at level X" record card (fastest time, best accuracy, best score, rounds played at that level) and a "Read my score" spoken-result button consistent with the game's spoken-guidance style.

## Decisions, constraints & rationale

- Game artwork is the source of truth for each game's visuals, reused from library card into the play box for continuity.
- Generic multiple-choice game engine replaced with bespoke gameplay per game; generic card artwork replaced with game-specific visuals.
- Three difficulty presets per game map into Picture Pair Match's level system (Gentle/Steady/Bright start at levels 1/11/21).
- Picture Pair Match redesigned as 30 levels: boards grow from 3x3 to 9x9; milestones at levels 1, 6, 12, 18, 24, 30. Odd-sized boards include one "sunshine" bonus card. Card bank expanded to 45 pairs so large boards never repeat pairs in a round. Level picker with minus/plus buttons shows "Level X of 30" + board size; last-played level is remembered. Peek-at-start preview, hints, spoken instructions preserved; cards scale down for dense boards and phone screens.
- Per-level best records (best time, best accuracy, best score, rounds played) are stored locally on the device and surfaced on the completion screen; "New best!" badges reward personal records per level.
- Detailed stats screen currently only applies to Picture Pair Match; other games keep their existing completion screens.
- Auth architecture: private per-account progress table; legacy shared demo progress preserved untouched. All progress reads/writes scoped to the signed-in account.
- Anonymous users must not trigger protected-data requests (no fetches to progress endpoints when signed out).
- Signing out explicitly closes the sign-in panel to prevent auto-reopening.
- Completed rounds auto-save to the signed-in player's account progress.
- Registration name shown throughout the profile experience (not just email handle).
- App must not crash on startup when Supabase env vars are absent: runtime detection degrades gracefully to guest mode.
- Avoid dependency additions for UI themes/icons unless necessary (per `.bolt/prompt`).

## Open questions & assumptions

- Assumed dashboard, resources, and research docs remain scaffolded; their design details are not yet in memory.
- Unconfirmed: dementia-specific accessibility requirements; whether spoken instructions cover all languages/voice quality needs.
- Unconfirmed: whether anonymous progress (including per-level best records, currently device-local) should sync to accounts or persist via localStorage; currently session-only in guest mode.
- No password-reset or account-recovery flow discussed yet.
- Unclear whether anonymous users should be prompted to sign in after an engagement threshold.
- Unconfirmed: whether difficulty levels should carry distinct themes/artwork, and whether sounds (Web Audio vs. files) need tuning.
- Whether other games should get expanded 30-level progressions and/or the same detailed statistics screen as Picture Pair Match, and how level progress/stats map to the dashboard.