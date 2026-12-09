import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { ArrowRight, Brain, CalendarDays, Check, ChevronRight, CircleHelp, Clock3, Footprints, Gamepad2, HeartHandshake, Info, Lightbulb, LockKeyhole, LogIn, LogOut, Menu, Music2, Pause, Phone, Play, ShieldAlert, ShieldCheck, Sparkles, Star, Target, Trophy, UserPlus, Users, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { validateLogin, validateRegister, type AuthFieldErrors } from '@/lib/authValidation';
import { games, type Game } from '@/games/library';
import type { GameStats } from '@/games/types';
import PairMatch from '@/games/PairMatch';
import WordSearch from '@/games/WordSearch';
import ShapeSequence from '@/games/ShapeSequence';
import CategorySort from '@/games/CategorySort';
import DifferentTile from '@/games/DifferentTile';
import PhraseBuilder from '@/games/PhraseBuilder';
import NumberPath from '@/games/NumberPath';
import RoutineSequencer from '@/games/RoutineSequencer';

type Page = 'games' | 'profile' | 'support' | 'science';
type Progress = { game_id: string; completed_rounds: number; best_score: number; last_played_at: string | null };
type Round = { game_id: string; score: number; seconds: number; played_at: string; attempts: number | null; correct: number | null; hints: number | null };

const navItems: { id: Page; label: string; icon: typeof Gamepad2 }[] = [{ id: 'games', label: 'Play games', icon: Gamepad2 }, { id: 'profile', label: 'My progress', icon: Trophy }, { id: 'support', label: 'Support', icon: HeartHandshake }, { id: 'science', label: 'Why it helps', icon: Brain }];

const difficultyLabels: Record<Page extends never ? never : 1 | 2 | 3, string> = { 1: 'Gentle', 2: 'Steady', 3: 'Bright' };

function App() {
  const [page, setPage] = useState<Page>('games');
  const [progress, setProgress] = useState<Progress[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [activeGame, setActiveGame] = useState<Game | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [session, setSession] = useState<import('@supabase/supabase-js').Session | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  useEffect(() => { if (!isSupabaseConfigured) return; let mounted = true; void supabase.auth.getSession().then(({ data }) => { if (mounted) setSession(data.session); }); const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => { setSession(nextSession); }); return () => { mounted = false; subscription.unsubscribe(); }; }, []);
  useEffect(() => {
    if (!session || !isSupabaseConfigured) { setProgress([]); setRounds([]); return; }
    let cancelled = false;
    async function load() {
      const { data, error } = await supabase.from('user_game_progress').select('game_id, completed_rounds, best_score, last_played_at');
      if (cancelled) return;
      if (error) setSyncMessage('Progress will stay visible here until it reconnects.');
      if (data) setProgress(data as Progress[]);

      const pageSize = 1000;
      const allRounds: Round[] = [];
      for (let offset = 0; ; offset += pageSize) {
        const { data: roundPage, error: roundError } = await supabase
          .from('game_rounds')
          .select('game_id, score, seconds, played_at, attempts, correct, hints')
          .order('played_at', { ascending: false })
          .range(offset, offset + pageSize - 1);
        if (cancelled) return;
        if (roundError) {
          setSyncMessage('Progress details could not be loaded. Please try again later.');
          return;
        }
        const page = roundPage as Round[] | null;
        if (!page?.length) break;
        allRounds.push(...page);
        if (page.length < pageSize) break;
      }
      if (!cancelled) setRounds(allRounds);
    }
    void load();
    return () => { cancelled = true; };
  }, [session]);

  async function completeRound(game: Game, score: number, seconds: number, stats: GameStats) {
    const existing = progress.find((item) => item.game_id === game.id);
    const playedAt = new Date().toISOString();
    const next: Progress = { game_id: game.id, completed_rounds: (existing?.completed_rounds ?? 0) + 1, best_score: Math.max(existing?.best_score ?? 0, score), last_played_at: playedAt };
    setProgress((current) => [...current.filter((item) => item.game_id !== game.id), next]);
    setRounds((current) => [...current, { game_id: game.id, score, seconds, played_at: playedAt, attempts: stats.attempts, correct: stats.correct, hints: stats.hints }]);
    if (!session || !isSupabaseConfigured) return;
    const { error } = await supabase.from('user_game_progress').upsert({ ...next, updated_at: playedAt }, { onConflict: 'user_id,game_id' });
    if (error) {
      setSyncMessage('Your round is shown here, but could not be saved right now.');
      return;
    }
    const { error: roundError } = await supabase.from('game_rounds').insert({ game_id: game.id, score, seconds, attempts: stats.attempts, correct: stats.correct, hints: stats.hints, played_at: playedAt });
    if (roundError) setSyncMessage('Your round progress was saved, but its detailed statistics could not be saved.');
  }

  function navigate(nextPage: Page) { setPage(nextPage); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function playGame(game: Game) { setActiveGame(game); setPage('games'); setMenuOpen(false); }
  const accountName = session?.user.user_metadata.display_name || session?.user.email?.split('@')[0] || 'friend';
  return <div className="app-shell">
    <header className="topbar"><button className="brand" onClick={() => navigate('games')} aria-label="Go to games"><span className="brand-mark"><Sparkles size={20} strokeWidth={2.5} /></span><span className="brand-name"><strong>DementiaRem</strong><em>Memory Assistance System</em></span></button><button className="menu-button" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle navigation"><Menu size={23} /></button><nav className={menuOpen ? 'main-nav open' : 'main-nav'}>{navItems.filter(({ id }) => session || id !== 'profile').map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? 'nav-item active' : 'nav-item'} onClick={() => navigate(id)}><Icon size={18} />{label}</button>)}</nav>{session ? <div className="account-actions"><button className="profile-chip" onClick={() => navigate('profile')}><span className="avatar">{accountName.slice(0, 2).toUpperCase()}</span><span className="profile-copy"><strong>{accountName}</strong><small>Signed in</small></span><ChevronRight size={16} /></button><button className="sign-out" onClick={() => { setAuthOpen(false); setPage('games'); void supabase.auth.signOut(); }} aria-label="Sign out"><LogOut size={17} /></button></div> : isSupabaseConfigured ? <button className="sign-in-link" onClick={() => setAuthOpen(true)}><LogIn size={16} /> Sign in</button> : null}</header>
    <div className={syncMessage ? 'sync-banner visible' : 'sync-banner'} role="status">{syncMessage}</div>
    <main>{page === 'games' && <GamesPage progress={progress} accountName={accountName} isAuthenticated={Boolean(session)} activeGame={activeGame} onPlay={setActiveGame} onNavigate={navigate} onSignIn={() => setAuthOpen(true)} onComplete={completeRound} />}{page === 'profile' && session && <ProfilePage progress={progress} rounds={rounds} accountName={accountName} onPlay={playGame} />}{page === 'support' && <SupportPage />}{page === 'science' && <SciencePage />}</main>
    <footer className="footer"><span className="footer-brand"><span className="brand-mark small"><Sparkles size={14} /></span><strong>DementiaRem – A Smart Dementia Care and Memory Assistance System</strong></span><span>Small moments. Meaningful progress.</span><span className="footer-links"><button onClick={() => navigate('support')}>Need a hand?</button><span>·</span><button onClick={() => navigate('science')}>Our approach</button></span></footer>
    {authOpen && !session && isSupabaseConfigured && <AuthScreen onClose={() => setAuthOpen(false)} />}
  </div>;
}

function AuthScreen({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  function clearError(field: keyof AuthFieldErrors) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function validateField(field: keyof AuthFieldErrors) {
    const next = mode === 'login' ? validateLogin(email, password) : validateRegister(displayName, email, password);
    setErrors((current) => {
      const updated = { ...current };
      if (next[field]) updated[field] = next[field];
      else delete updated[field];
      return updated;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setMessage(null);
    const next = mode === 'login' ? validateLogin(email, password) : validateRegister(displayName, email, password);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setIsSubmitting(true);
    try {
      const result = mode === 'login'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: displayName.trim().normalize('NFC') } } });
      if (result.error) setMessage(getAuthMessage(result.error.message));
      else if (mode === 'register' && !result.data.session) setMessage('Your account was created. You can sign in now.');
    } catch {
      setMessage('We could not connect right now. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  }
  return <div className="auth-overlay" onClick={onClose} role="presentation">
    <div className="auth-panel" role="dialog" aria-modal="true" aria-label={mode === 'login' ? 'Sign in' : 'Create account'} onClick={(event) => event.stopPropagation()}>
      <button className="auth-close" onClick={onClose} aria-label="Close sign-in"><X size={19} /></button>
      <div className="auth-brand"><span className="brand-mark"><Sparkles size={18} /></span><strong>DementiaRem <em>Memory Assistance System</em></strong></div>
      <div className="auth-heading">
        <p className="eyebrow">A calmer way to play</p>
        <h1>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1>
        <p>{mode === 'login' ? 'Sign in to keep your games and progress together.' : 'Save your progress and make this space your own.'}</p>
      </div>
      <form className="auth-form" onSubmit={(event) => void submit(event)} noValidate>
        {mode === 'register' && <label>
          <span>Your name</span>
          <div className={errors.name ? 'input-wrap invalid' : 'input-wrap'}>
            <UserPlus size={17} />
            <input value={displayName} onChange={(event) => { setDisplayName(event.target.value); clearError('name'); }} onBlur={() => validateField('name')} placeholder="What should we call you?" autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'auth-name-error' : undefined} required />
          </div>
          {errors.name && <em className="field-error" id="auth-name-error">{errors.name}</em>}
        </label>}
        <label>
          <span>Email address</span>
          <div className={errors.email ? 'input-wrap invalid' : 'input-wrap'}>
            <LogIn size={17} />
            <input type="email" value={email} onChange={(event) => { setEmail(event.target.value); clearError('email'); }} onBlur={() => validateField('email')} placeholder="you@example.com" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'auth-email-error' : undefined} required />
          </div>
          {errors.email && <em className="field-error" id="auth-email-error">{errors.email}</em>}
        </label>
        <label>
          <span>Password</span>
          <div className={errors.password ? 'input-wrap invalid' : 'input-wrap'}>
            <LockKeyhole size={17} />
            <input type="password" value={password} onChange={(event) => { setPassword(event.target.value); clearError('password'); }} onBlur={() => validateField('password')} placeholder={mode === 'login' ? 'Your password' : '10+ characters with a letter, number, and symbol'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'auth-password-error' : mode === 'register' ? 'auth-password-help' : undefined} required />
          </div>
          {errors.password && <em className="field-error" id="auth-password-error">{errors.password}</em>}
          {mode === 'register' && <small className="auth-field-note" id="auth-password-help">Use at least 10 characters with a letter, number, and symbol; maximum 72 UTF-8 bytes.</small>}
        </label>
        {message && <p className="auth-message" role="alert">{message}</p>}
        <button className="button primary auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Please wait...' : mode === 'login' ? <><LogIn size={17} /> Sign in</> : <><UserPlus size={17} /> Create account</>}</button>
      </form>
      <div className="auth-switch">
        <span>{mode === 'login' ? 'New to DementiaRem?' : 'Already have an account?'}</span>
        <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErrors({}); setMessage(null); }}>{mode === 'login' ? 'Register here' : 'Sign in instead'}</button>
      </div>
      <p className="auth-note"><ShieldCheck size={14} /> Your progress is private to your account.</p>
    </div>
  </div>;
}

function getAuthMessage(message: string) { const lower = message.toLowerCase(); if (lower.includes('invalid login') || lower.includes('invalid credentials')) return 'That email or password is not correct. Please try again.'; if (lower.includes('already registered') || lower.includes('already exists')) return 'An account with this email already exists. Try signing in instead.'; if (lower.includes('rate limit')) return 'Too many tries just now. Please wait a moment and try again.'; if (lower.includes('weak') || lower.includes('password')) return 'That password is too easy to guess. Please use 10 or more characters with a letter, a number, and a symbol.'; if (lower.includes('email')) return 'Please check the email address and try again.'; return 'We could not complete that request. Please check your details and try again.'; }

function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) { return <div className="page-intro"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="intro-copy">{description}</p></div>{action}</div>; }

function GamesPage({ progress, accountName, isAuthenticated, activeGame, onPlay, onNavigate, onSignIn, onComplete }: { progress: Progress[]; accountName: string; isAuthenticated: boolean; activeGame: Game | null; onPlay: (game: Game | null) => void; onNavigate: (page: Page) => void; onSignIn: () => void; onComplete: (game: Game, score: number, seconds: number, stats: GameStats) => void }) {
  const [category, setCategory] = useState('All games');
  const playBox = useRef<HTMLDivElement>(null);
  useEffect(() => { if (activeGame) playBox.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [activeGame]);
  const playedToday = progress.some((item) => item.last_played_at?.slice(0, 10) === new Date().toISOString().slice(0, 10));
  const visibleGames = category === 'All games' ? games : games.filter((game) => game.category === category);

  function open(game: Game) { onPlay(game); setTimeout(() => playBox.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }

  return <>
    <section className="hero-band"><div className="hero-copy"><span className="hello-pill"><span className="pulse-dot" /> A gentle place to play</span><h1>Hello,<br /><span>{accountName}.</span></h1><p>Pick a game that feels right today. There is no rush, no wrong way to play, and always time for one more smile.</p><div className="hero-actions"><button className="button primary" onClick={() => open(games[0])}><Play size={17} fill="currentColor" /> Start a gentle game</button>{isAuthenticated ? <button className="text-button" onClick={() => onNavigate('profile')}>See my progress <ArrowRight size={16} /></button> : <button className="text-button" onClick={onSignIn}>Sign in to save progress <ArrowRight size={16} /></button>}</div></div><div className="hero-art"><div className="sun-disc" /><div className="art-card back"><Music2 size={36} /></div><div className="art-card front"><span className="art-spark">✦</span><strong>Make room<br />for joy</strong><small>one moment at a time</small></div><div className="leaf leaf-one" /><div className="leaf leaf-two" /><span className="art-note note-one">✦</span><span className="art-note note-two">•</span></div></section>
    <section className="content-section games-section"><div className="section-heading"><div><p className="eyebrow">Your game shelf</p><h2>Choose how you want to feel</h2></div><div className="today-note"><Clock3 size={17} /><span>{playedToday ? 'You played today' : 'A few minutes is plenty'}<small>Play at your own pace</small></span></div></div><div className="filter-row">{['All games', 'Memory', 'Focus', 'Language', 'Thinking'].map((item) => <button key={item} className={category === item ? 'filter active' : 'filter'} onClick={() => setCategory(item)}>{item}{item === 'All games' && <span>8</span>}</button>)}</div><div className="game-grid">{visibleGames.map((game, index) => <GameCard key={game.id} game={game} progress={progress.find((item) => item.game_id === game.id)} index={index} onPlay={open} />)}</div></section>
    <section className="playbox-anchor" ref={playBox}>{activeGame && <PlayBox game={activeGame} progress={progress.find((item) => item.game_id === activeGame.id)} onClose={() => onPlay(null)} onComplete={onComplete} />}</section>
    <section className="small-callout"><div className="callout-icon"><ShieldCheck size={23} /></div><div><strong>Made for a calmer kind of practice</strong><p>Every game is designed with large touch targets, familiar ideas, and plenty of encouragement.</p></div><button className="text-button" onClick={() => onNavigate('science')}>Learn why <ArrowRight size={16} /></button></section>
  </>;
}

function GameCard({ game, progress, index, onPlay }: { game: Game; progress?: Progress; index: number; onPlay: (game: Game) => void }) { const Icon = game.icon; return <article className={'game-card color-' + game.color} style={{ '--delay': (index * 45) + 'ms' } as CSSProperties}><div className="game-image"><img src={game.image} alt="" /><div className="image-wash" /><span className="game-icon"><Icon size={22} /></span><span className="game-category">{game.category}</span>{progress && <span className="completed-mark"><Check size={13} strokeWidth={3} /></span>}</div><div className="game-card-body"><div className="game-title-row"><div><h3>{game.title}</h3><p>{game.description}</p></div><button className="round-play" onClick={() => onPlay(game)} aria-label={'Play ' + game.title}><Play size={15} fill="currentColor" /></button></div><div className="game-meta"><span><Clock3 size={14} />{game.duration}</span><span className={'difficulty ' + game.difficulty.toLowerCase()}><span />{game.difficulty}</span>{progress && <span className="round-count">{progress.completed_rounds} round{progress.completed_rounds === 1 ? '' : 's'}</span>}</div></div></article>; }

function PlayBox({ game, progress, onClose, onComplete }: { game: Game; progress?: Progress; onClose: () => void; onComplete: (game: Game, score: number, seconds: number, stats: GameStats) => void }) {
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(1);
  const [stats, setStats] = useState<GameStats>({ attempts: 0, correct: 0, hints: 0 });
  const [finishedScore, setFinishedScore] = useState<number | null>(null);
  const [finishedSeconds, setFinishedSeconds] = useState<number | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const Icon = game.icon;
  const startedAt = useRef(Date.now());
  function finish(score: number, roundStats: GameStats) { const seconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)); setStats(roundStats); setFinishedSeconds(seconds); setFinishedScore(score); void onComplete(game, score, seconds, roundStats); }
  function replay(nextDifficulty?: 1 | 2 | 3) { startedAt.current = Date.now(); setDifficulty(nextDifficulty ?? difficulty); setStats({ attempts: 0, correct: 0, hints: 0 }); setFinishedSeconds(null); setFinishedScore(null); setRoundKey((key) => key + 1); }

  const body = { attempts: stats.attempts, correct: stats.correct, hints: stats.hints };
  const accuracy = stats.attempts ? Math.round((stats.correct / stats.attempts) * 100) : null;
  const durationLabel = finishedSeconds === null ? '—' : finishedSeconds >= 60 ? `${Math.floor(finishedSeconds / 60)}m ${finishedSeconds % 60}s` : `${finishedSeconds}s`;
  const playProps = { difficulty, onStats: setStats, onFinish: finish };

  return <div className="playbox-wrap"><div className={'playbox playbox-' + game.color}>
    <div className="playbox-header">
      <span className="playbox-art"><img src={game.image} alt="" /><div className="playbox-art-badge"><Icon size={22} /></div></span>
      <div className="playbox-title"><p className="eyebrow">{game.category} · {game.duration}</p><h2>{game.title}</h2><span>{progress?.completed_rounds ?? 0} round{(progress?.completed_rounds ?? 0) === 1 ? '' : 's'} played{progress ? ' · best ' + progress.best_score : ''}</span></div>
      <button className="close-button" onClick={onClose} aria-label="Close game"><X size={20} /></button>
    </div>
    <div className="playbox-difficulty"><span>Level:</span>{([1, 2, 3] as const).map((level) => <button key={level} className={difficulty === level ? 'active' : ''} onClick={() => replay(level)}>{difficultyLabels[level]}</button>)}</div>
    {finishedScore === null ? <>
      <div className="playbox-stats"><span><Target size={14} /> {body.correct} right</span><span><Gamepad2 size={14} /> {body.attempts} tries</span><span><Lightbulb size={14} /> {body.hints} hints</span></div>
      {game.id === 'animal-pairs' && <PairMatch key={'p' + roundKey + difficulty} {...playProps} />}
      {game.id === 'gentle-word-search' && <WordSearch key={'w' + roundKey + difficulty} {...playProps} />}
      {game.id === 'color-shape-sequence' && <ShapeSequence key={'s' + roundKey + difficulty} {...playProps} />}
      {game.id === 'category-sort' && <CategorySort key={'c' + roundKey + difficulty} {...playProps} />}
      {game.id === 'different-tile' && <DifferentTile key={'d' + roundKey + difficulty} {...playProps} />}
      {game.id === 'phrase-builder' && <PhraseBuilder key={'f' + roundKey + difficulty} {...playProps} />}
      {game.id === 'number-path' && <NumberPath key={'n' + roundKey + difficulty} {...playProps} />}
      {game.id === 'routine-sequencer' && <RoutineSequencer key={'r' + roundKey + difficulty} {...playProps} />}
    </> : <div className="playbox-complete"><span className="success-icon"><Check size={27} /></span><p className="eyebrow">A wonderful finish</p><h2>You did it!</h2><p>You finished this round with {body.correct} correct out of {body.attempts} tries.{progress ? ' Your progress has been saved.' : ' Sign in anytime if you would like to keep your progress.'}</p><div className="round-performance"><span><Target size={15} />{accuracy === null ? 'Accuracy unavailable' : `${accuracy}% accuracy`}</span><span><Clock3 size={15} />{durationLabel}</span><span><Lightbulb size={15} />{body.hints} hint{body.hints === 1 ? '' : 's'}</span></div><div className="completion-score"><strong>{finishedScore}<small> pts</small></strong><span>round score</span></div><div className="play-actions center"><button className="button primary" onClick={() => replay()}>Play again</button><button className="text-button" onClick={onClose}>Back to games <ArrowRight size={16} /></button></div></div>}
  </div></div>;
}

function ProfilePage({ progress, rounds, accountName, onPlay }: { progress: Progress[]; rounds: Round[]; accountName: string; onPlay: (game: Game) => void }) {
  const totalGamesPlayed = progress.reduce((sum, item) => sum + item.completed_rounds, 0);
  const gamesCompleted = progress.filter((item) => item.completed_rounds > 0).length;
  const dayKey = (iso: string) => iso.slice(0, 10);
  const practiceDays = new Set(rounds.map((round) => dayKey(round.played_at))).size;
  const trackedRounds = rounds.filter((round) => round.attempts !== null && round.correct !== null);
  const totalAttempts = trackedRounds.reduce((sum, round) => sum + (round.attempts ?? 0), 0);
  const totalCorrect = trackedRounds.reduce((sum, round) => sum + (round.correct ?? 0), 0);
  const averageAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
  const averageSeconds = rounds.length ? Math.round(rounds.reduce((sum, round) => sum + round.seconds, 0) / rounds.length) : null;
  const totalHints = rounds.reduce((sum, round) => sum + (round.hints ?? 0), 0);
  const today = new Date().toISOString().slice(0, 10);
  const weekStart = new Date(Date.now() - 6 * 864e5);
  const weekRounds = rounds.filter((round) => new Date(round.played_at) >= weekStart);
  const weeklyMinutes = Math.round(weekRounds.reduce((sum, round) => sum + round.seconds, 0) / 60);
  const favorite = [...progress].sort((a, b) => b.completed_rounds - a.completed_rounds)[0];
  const favoriteGame = games.find((game) => game.id === favorite?.game_id);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart.getTime() + index * 864e5);
    const key = dayKey(date.toISOString());
    const dayRounds = weekRounds.filter((round) => dayKey(round.played_at) === key);
    return { label: days[date.getDay()], minutes: Math.round(dayRounds.reduce((sum, round) => sum + round.seconds, 0) / 60), today: key === today };
  });
  const maxMinutes = Math.max(10, ...weekData.map((day) => day.minutes));
  const recentRounds = [...rounds].sort((a, b) => b.played_at.localeCompare(a.played_at)).slice(0, 5);
  const streak = (() => {
    const keys = new Set(rounds.map((round) => dayKey(round.played_at)));
    let count = 0;
    const cursor = new Date();
    while (keys.has(dayKey(cursor.toISOString()))) { count += 1; cursor.setDate(cursor.getDate() - 1); }
    return count;
  })();
  const formatDuration = (seconds: number | null) => seconds === null ? '—' : seconds >= 60 ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : `${seconds}s`;
  const empty = totalGamesPlayed === 0;
  const metrics = [
    { title: 'Total Games Played', value: totalGamesPlayed, detail: 'completed rounds', icon: Trophy, color: 'stat-coral' },
    { title: 'Games Completed', value: `${gamesCompleted}/8`, detail: 'different games finished', icon: Gamepad2, color: 'stat-mint' },
    { title: 'Average Accuracy', value: averageAccuracy === null ? '—' : `${averageAccuracy}%`, detail: 'correct answers per attempt', icon: Target, color: 'stat-sun' },
    { title: 'Average Completion Time', value: formatDuration(averageSeconds), detail: 'per completed round', icon: Clock3, color: 'stat-sky' },
    { title: 'Total Practice Days', value: practiceDays, detail: 'days with a completed round', icon: CalendarDays, color: 'stat-lime' },
    { title: 'Total Hints Used', value: totalHints, detail: 'hints across tracked rounds', icon: Lightbulb, color: 'stat-blue' },
  ];

  return <section className="page-wrap">
    <PageIntro eyebrow="Your little wins" title="A good day is made of moments." description="See the games you have completed, the time you have spent, and the helpful hints you have used." action={<button className="button primary" onClick={() => onPlay(games[0])}><Play size={17} fill="currentColor" /> Play a round</button>} />
    <div className="welcome-card profile-welcome">
      <div className="profile-avatar large">{accountName.slice(0, 2).toUpperCase()}</div>
      <div><p className="eyebrow">Your DementiaRem profile</p><h2>{accountName}</h2><p>Playing gently, one round at a time</p></div>
      <button className="icon-button" aria-label="Profile information"><Info size={18} /></button>
    </div>
    <div className="progress-metrics">
      {metrics.map(({ title, value, detail, icon: Icon, color }) => <article className={`stat-card metric-card ${color}`} key={title}>
        <span className="stat-icon"><Icon size={20} /></span><strong>{value}</strong><span>{title}</span><small>{detail}</small>
      </article>)}
    </div>
    <p className="metric-note">Accuracy and hint totals include rounds recorded since detailed tracking was enabled. Older rounds still count toward games played, completion time, and practice days.</p>
    {empty ? <div className="empty-progress"><Sparkles size={22} /><strong>Your story starts with one round</strong><p>Play any game and your progress will appear here.</p><button className="button primary" onClick={() => onPlay(games[0])}><Play size={16} fill="currentColor" /> Play your first game</button></div> : <>
      <div className="dashboard-columns">
        <div className="chart-card">
          <div className="card-heading"><div><p className="eyebrow">Your rhythm</p><h2>Time for yourself</h2></div><span className="select-pill">Last 7 days <ChevronRight size={15} /></span></div>
          <div className="chart-area">
            <div className="chart-y"><span>{maxMinutes}m</span><span>{Math.round(maxMinutes * 2 / 3)}m</span><span>{Math.round(maxMinutes / 3)}m</span><span>0</span></div>
            <div className="bars">{weekData.map((day, index) => <div className="bar-column" key={index}><div className="bar-track"><div className={'bar-fill ' + (day.today ? 'today' : '')} style={{ height: Math.max(day.minutes > 0 ? 6 : 0, (day.minutes / maxMinutes) * 100) + '%' }} title={day.minutes + ' min'} /></div><span>{day.label.slice(0, 1)}</span></div>)}</div>
          </div>
          <div className="chart-footer"><span className="chart-legend"><i /> minutes played</span><span><strong>{weeklyMinutes} min</strong> across {weekRounds.length} round{weekRounds.length === 1 ? '' : 's'} this week</span></div>
        </div>
        <div className="side-stack">
          <div className="focus-card"><span className="focus-label"><Star size={15} fill="currentColor" /> Your favorite</span><h3>{favoriteGame?.title ?? 'Still to discover'}</h3><p>{favorite ? `${favorite.completed_rounds} round${favorite.completed_rounds === 1 ? '' : 's'} completed, best score ${favorite.best_score}.` : 'Start any game to discover your favorite.'}</p><button className="text-button" onClick={() => onPlay(favoriteGame ?? games[0])}>Play again <ArrowRight size={16} /></button></div>
          <div className="encouragement-card"><Sparkles size={19} /><div><strong>{streak > 0 ? `${streak}-day playing streak` : 'Keep it light'}</strong><p>{streak > 0 ? 'You have played something every day recently. Lovely consistency.' : 'Short, happy sessions are a wonderful way to build a routine.'}</p></div></div>
        </div>
      </div>
      {recentRounds.length > 0 && <div className="recent-section">
        <div className="card-heading"><div><p className="eyebrow">Recent rounds</p><h2>Your last few plays</h2></div></div>
        <div className="round-list">{recentRounds.map((round, index) => {
          const game = games.find((item) => item.id === round.game_id);
          const accuracy = round.attempts && round.correct !== null ? `${Math.round((round.correct / round.attempts) * 100)}% accuracy` : 'Accuracy not recorded';
          const hints = round.hints === null ? 'hints not recorded' : `${round.hints} hint${round.hints === 1 ? '' : 's'}`;
          return <div className="round-row" key={`${round.game_id}-${round.played_at}-${index}`}>
            <img src={game?.image} alt="" /><div><strong>{game?.title ?? round.game_id}</strong><small>{new Date(round.played_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {formatDuration(round.seconds)} · {accuracy} · {hints}</small></div><span className="round-score">{round.score} pts</span>
          </div>;
        })}</div>
      </div>}
    </>}
  </section>;
}

function SupportPage() {
  const [open, setOpen] = useState<string | null>(null);
  const tips = [
    ['01', 'Speak calmly, one step at a time', 'Use short, familiar words and give the person time to respond. Offer simple choices rather than rushing or correcting.'],
    ['02', 'Keep familiar routines', 'A quiet, well-lit space, familiar objects, regular breaks, and a comfortable pace can make activities easier. Stop if the person seems tired or distressed.'],
    ['03', 'Support independence', 'Invite the person to do what they can safely do for themselves. Focus on connection and effort, not getting every answer right.'],
    ['04', 'Share the caregiving', 'Keep notes about changes, questions, medicines, and appointments. Ask trusted family or friends to share practical tasks and give caregivers time to rest.'],
  ] as const;
  const faqs: [string, string][] = [
    ['What if a game feels difficult?', 'Try another game or take a break. These activities are invitations, not tests. You can always come back later.'],
    ['What should I do about a sudden change?', 'A sudden change in alertness, speech, movement, breathing, or behavior needs prompt medical attention. Call 112 for an emergency in India or contact the person’s clinician.'],
    ['Can these games treat dementia?', 'No. The games are for enjoyable engagement and are not a diagnosis, treatment, or replacement for advice from a qualified healthcare professional.'],
    ['Where can caregivers find dementia support?', 'ARDSI provides dementia-related information and support through its national office and local chapters. Contact details and services can change, so check its official website.'],
  ];

  return <section className="page-wrap support-page">
    <PageIntro eyebrow="Support for patients and care partners" title="You do not have to do this alone." description="Practical guidance, important contacts, and emergency information for people living with dementia and those who care for them." />
    <div className="support-hero">
      <div className="support-hero-icon"><HeartHandshake size={29} /></div>
      <div><p className="eyebrow">Care with patience and dignity</p><h2>Make room for calm moments</h2><p>Choose a familiar time, keep the volume comfortable, and celebrate effort rather than results. The best session is the one that feels safe and comfortable for the person.</p></div>
      <div className="support-illustration"><div className="support-circle"><Users size={36} /></div><span className="support-star">✦</span></div>
    </div>
    <div className="support-grid">
      <div className="support-list">
        <div className="section-heading compact"><div><p className="eyebrow">Patient and caregiver guidance</p><h2>Small ways to make care easier</h2></div></div>
        {tips.map(([number, title, copy]) => <div className="tip-row" key={number}><span className="tip-number">{number}</span><div><h3>{title}</h3><p>{copy}</p></div><Check size={18} /></div>)}
      </div>
      <div className="faq-card">
        <p className="eyebrow">Helpful answers</p><h2>When you need a little guidance</h2>
        {faqs.map(([question, answer]) => <div className="faq-item" key={question}><button onClick={() => setOpen(open === question ? null : question)} aria-expanded={open === question}><span>{question}</span><ChevronRight size={17} className={open === question ? 'rotate' : ''} /></button>{open === question && <p>{answer}</p>}</div>)}
      </div>
    </div>
    <section className="support-contacts" aria-labelledby="support-contacts-title">
      <div className="section-heading compact"><div><p className="eyebrow">Keep these details close</p><h2 id="support-contacts-title">Important contacts in India</h2></div></div>
      <div className="support-contact-grid">
        <article className="support-contact-card support-contact-emergency">
          <span className="support-contact-icon"><ShieldAlert size={20} /></span>
          <p className="eyebrow">Emergency support</p><h3>112 — Emergency Response</h3>
          <p>For immediate danger or a medical emergency in India, call 112 or go to the nearest emergency department. This app is not an emergency service.</p>
          <a className="support-contact-link" href="tel:112"><Phone size={16} /> Call 112</a>
          <a className="support-source" href="https://112.gov.in/" target="_blank" rel="noreferrer">Official 112 portal <ArrowRight size={14} /></a>
        </article>
        <article className="support-contact-card">
          <span className="support-contact-icon"><HeartHandshake size={20} /></span>
          <p className="eyebrow">Dementia support</p><h3>ARDSI National Office</h3>
          <p>Alzheimer’s and Related Disorders Society of India offers dementia information, services, and local chapter connections. This is an office contact, not an emergency helpline.</p>
          <a className="support-contact-link" href="tel:+914885223801"><Phone size={16} /> +91 4885 223 801</a>
          <a className="support-contact-link" href="mailto:ardsinationaloffice@gmail.com">ardsinationaloffice@gmail.com</a>
          <a className="support-source" href="https://ardsi.org/" target="_blank" rel="noreferrer">ARDSI website and chapters <ArrowRight size={14} /></a>
        </article>
        <article className="support-contact-card">
          <span className="support-contact-icon"><Phone size={20} /></span>
          <p className="eyebrow">Personal care contacts</p><h3>Prepare a care contact list</h3>
          <p>Keep an up-to-date copy somewhere easy to find. Add names and numbers for:</p>
          <ul className="support-checklist">
            <li>Primary caregiver and backup</li>
            <li>Treating doctor and nearby hospital</li>
            <li>Current medicines, allergies, and emergency contact</li>
          </ul>
        </article>
      </div>
    </section>
    <div className="help-banner">
      <div className="help-icon"><CircleHelp size={22} /></div>
      <div><strong>Need more help?</strong><p>Speak with the person’s healthcare professional about care needs, safety, and any new or worsening symptoms.</p></div>
    </div>
  </section>;
}

function SciencePage() { return <section className="page-wrap science-page"><PageIntro eyebrow="The thoughtful side of play" title="Small games. Real reasons." description="Our activities are shaped by research into cognitive stimulation, joyful routines, and the power of connection." action={<div className="research-badge"><ShieldCheck size={18} /><span>Designed with care<small>Research-informed</small></span></div>} /><div className="science-intro"><div className="science-quote"><span className="quote-mark">“</span><blockquote>Keeping the brain active in enjoyable ways can support confidence, connection, and quality of life.</blockquote><cite>Our guiding principle</cite></div><div className="science-copy"><p>There is no single game that can prevent or treat dementia. But meaningful activity can be part of a wider care plan, especially when it is enjoyable, social, and matched to a person’s abilities.</p><p>DementiaRem focuses on the experience of playing: noticing, remembering, choosing, and sharing a moment without pressure.</p></div></div><div className="research-cards"><ResearchCard number="01" icon={Brain} title="Cognitive stimulation" copy="Activities that ask us to remember, match, sort, and notice can give different thinking skills a gentle workout." /><ResearchCard number="02" icon={HeartHandshake} title="Positive emotion" copy="Enjoyment matters. A warm, encouraging experience can make it easier to return to an activity again." /><ResearchCard number="03" icon={Users} title="Social connection" copy="Playing together creates opportunities for conversation, shared attention, and a sense of belonging." /></div><div className="sources-card"><div><p className="eyebrow">Learn more</p><h2>Explore the thinking behind the games</h2></div><div className="source-list"><span><span className="source-dot" />WHO dementia action plan</span><span><span className="source-dot" />Alzheimer's Society activity guide</span><span><span className="source-dot" />Cochrane cognitive stimulation review</span></div></div></section>; }
function ResearchCard({ number, icon: Icon, title, copy }: { number: string; icon: typeof Brain; title: string; copy: string }) { return <article className="research-card"><div className="research-top"><span>{number}</span><Icon size={22} /></div><h3>{title}</h3><p>{copy}</p><ArrowRight size={17} /></article>; }

export default App;
