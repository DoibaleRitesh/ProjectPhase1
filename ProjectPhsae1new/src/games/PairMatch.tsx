import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock3, Percent, Target } from 'lucide-react';
import { CircleHelp as HelpCircle, Lightbulb, Minus, Plus, Volume2 } from 'lucide-react';
import { chime, say, shuffle, type GamePlayProps } from './types';
import HintFeedback from './HintFeedback';

type PairDef = [id: string, emojiA: string, nameA: string, emojiB: string, nameB: string];

const pairBank: PairDef[] = [
  ['cat', '🐱', 'cat', '🐱', 'cat'], ['dog', '🐶', 'dog', '🐶', 'dog'],
  ['horse', '🐴', 'horse', '🐴', 'horse'], ['cow', '🐮', 'cow', '🐮', 'cow'],
  ['sheep', '🐑', 'sheep', '🐑', 'sheep'], ['duck', '🦆', 'duck', '🦆', 'duck'],
  ['chicken', '🐔', 'chicken', '🐔', 'chicken'], ['pig', '🐷', 'pig', '🐷', 'pig'],
  ['bear', '🐻', 'bear', '🐻', 'bear'], ['rabbit', '🐰', 'rabbit', '🐰', 'rabbit'],
  ['mouse', '🐭', 'mouse', '🐭', 'mouse'], ['monkey', '🐵', 'monkey', '🐵', 'monkey'],
  ['frog', '🐸', 'frog', '🐸', 'frog'], ['penguin', '🐧', 'penguin', '🐧', 'penguin'],
  ['owl', '🦉', 'owl', '🦉', 'owl'], ['turtle', '🐢', 'turtle', '🐢', 'turtle'],
  ['snail', '🐌', 'snail', '🐌', 'snail'], ['bee', '🐝', 'bee', '🐝', 'bee'],
  ['butterfly', '🦋', 'butterfly', '🦋', 'butterfly'], ['ladybug', '🐞', 'ladybug', '🐞', 'ladybug'],
  ['whale', '🐋', 'whale', '🐋', 'whale'], ['octopus', '🐙', 'octopus', '🐙', 'octopus'],
  ['shrimp', '🦐', 'shrimp', '🦐', 'shrimp'], ['crab', '🦀', 'crab', '🦀', 'crab'],
  ['dolphin', '🐬', 'dolphin', '🐬', 'dolphin'], ['lion', '🦁', 'lion', '🦁', 'lion'],
  ['elephant', '🐘', 'elephant', '🐘', 'elephant'], ['camel', '🐪', 'camel', '🐪', 'camel'],
  ['kangaroo', '🦘', 'kangaroo', '🦘', 'kangaroo'], ['bird', '🐦', 'bird', '🐦', 'bird'],
];

const MAX_LEVEL = 30;
const LEVEL_KEY = 'pairmatch-level';
type RoundDetail = { seconds: number; accuracy: number; score: number; moves: number; hints: number };
type RecordEntry = { bestTime: number; bestAccuracy: number; bestScore: number; rounds: number };
type RecordStore = Record<number, RecordEntry>;
const STATS_KEY = 'pairmatch-records';

function loadRecords(): RecordStore {
  try { return JSON.parse(localStorage.getItem(STATS_KEY) ?? '{}') as RecordStore; } catch { return {}; }
}

function saveRecord(level: number, detail: RoundDetail): RecordStore {
  const records = loadRecords();
  const current = records[level];
  records[level] = {
    bestTime: Math.min(current?.bestTime ?? Infinity, detail.seconds),
    bestAccuracy: Math.max(current?.bestAccuracy ?? 0, detail.accuracy),
    bestScore: Math.max(current?.bestScore ?? 0, detail.score),
    rounds: (current?.rounds ?? 0) + 1,
  };
  try { localStorage.setItem(STATS_KEY, JSON.stringify(records)); } catch { /* storage unavailable */ }
  return records;
}

function formatTime(seconds: number) { return seconds >= 60 ? Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's' : seconds + 's'; }

function levelToSize(level: number) { return 3 + Math.floor(((level - 1) * 6) / 29); }

type Card = { pair: string; label: string; match: string; key: string };

function buildDeck(level: number): Card[] {
  const size = levelToSize(level);
  const cells = size * size;
  const chosen = shuffle(pairBank).slice(0, Math.floor(cells / 2));
  const cards: Card[] = chosen.flatMap((pair) => [
    { pair: pair[0], label: pair[1], match: pair[4], key: pair[0] + '-a' },
    { pair: pair[0], label: pair[3], match: pair[2], key: pair[0] + '-b' },
  ]);
  if (cells % 2 === 1) cards.push({ pair: 'sunshine', label: '☀️', match: 'a free smile', key: 'sunshine' });
  return shuffle(cards);
}

function storedLevel(fallback: number) {
  try {
    const stored = Number(localStorage.getItem(LEVEL_KEY));
    if (stored >= 1 && stored <= MAX_LEVEL) return stored;
  } catch { /* storage unavailable */ }
  return fallback;
}

export default function PairMatch({ difficulty, onStats, onFinish }: GamePlayProps) {
  const [level, setLevel] = useState(() => storedLevel(difficulty === 2 ? 11 : difficulty === 3 ? 21 : 1));
  const [deckSeed, setDeckSeed] = useState(0);
  const size = levelToSize(level);
  const pairCount = Math.floor((size * size) / 2);
  const cards = useMemo(() => buildDeck(level), [level, deckSeed]);
  const [open, setOpen] = useState<string[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });
  const [peeking, setPeeking] = useState(true);
  const [roundDetail, setRoundDetail] = useState<RoundDetail | null>(null);
  const [records, setRecords] = useState<RecordStore>(() => loadRecords());
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    setPeeking(true);
    const timer = setTimeout(() => setPeeking(false), Math.min(4200, 1800 + pairCount * 130));
    return () => clearTimeout(timer);
  }, [pairCount, deckSeed]);

  function goToLevel(next: number) {
    const clamped = Math.max(1, Math.min(MAX_LEVEL, next));
    try { localStorage.setItem(LEVEL_KEY, String(clamped)); } catch { /* storage unavailable */ }
    setLevel(clamped);
    setDeckSeed((seed) => seed + 1);
    setOpen([]); setDone([]); setWrong([]);
    setRoundDetail(null);
    startedAt.current = Date.now();
    stats.current = { attempts: 0, correct: 0, hints: 0 };
    onStats(stats.current);
  }

  function pick(cardKey: string, pair: string) {
    if (peeking || roundDetail || open.includes(cardKey) || done.includes(pair) || open.length === 2) return;
    setHintMessage(null);
    if (pair === 'sunshine') { setDone((current) => [...current, 'sunshine']); chime(true); say('Sunshine!'); return; }
    const next = [...open, cardKey];
    setOpen(next);
    if (next.length === 2) {
      stats.current.attempts++;
      const [first, second] = next;
      if (first.split('-')[0] === second.split('-')[0]) {
        stats.current.correct++;
        setDone((current) => {
          const updated = [...current, pair];
          const matched = updated.filter((item) => item !== 'sunshine').length;
          if (matched === pairCount) {
            onStats(stats.current);
            const score = pairCount * 20 + (updated.includes('sunshine') ? 10 : 0);
            const seconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
            const accuracy = Math.round((stats.current.correct / Math.max(1, stats.current.attempts)) * 100);
            const detail: RoundDetail = { seconds, accuracy, score, moves: stats.current.attempts, hints: stats.current.hints };
            setRoundDetail(detail);
            setRecords(saveRecord(level, detail));
            onFinish(score, stats.current);
          }
          return updated;
        });
        setOpen([]);
        chime(true);
      } else {
        chime(false);
        setWrong(next);
        setTimeout(() => { setOpen([]); setWrong([]); }, 900);
      }
      onStats(stats.current);
    }
  }

  function hint() {
    stats.current.hints++;
    const remaining = cards.filter((card) => !done.includes(card.pair));
    const match = remaining.find((card) => card.pair !== 'sunshine' && remaining.some((other) => other !== card && other.pair === card.pair));
    if (match) {
      const message = `A matching ${match.match} card is still on the board.`;
      setHintMessage(message);
      setPeeking(false);
      setOpen([match.key]);
      say(message);
    } else {
      setHintMessage('All the animal pairs have been found.');
    }
    onStats(stats.current);
  }

  if (roundDetail) {
    const record = records[level];
    const isNewBestTime = !!record && record.bestTime === roundDetail.seconds;
    const isNewBestAccuracy = !!record && record.bestAccuracy === roundDetail.accuracy;
    return <div className='play-body detail-finish'>
      <div className='detail-grid'>
        <div className='detail-tile'><span className='detail-icon'><Clock3 size={17} /></span><strong>{formatTime(roundDetail.seconds)}</strong><small>time this round</small>{isNewBestTime && <em className='best-tag'>New best!</em>}</div>
        <div className='detail-tile'><span className='detail-icon'><Percent size={17} /></span><strong>{roundDetail.accuracy}%</strong><small>accuracy</small>{isNewBestAccuracy && <em className='best-tag'>New best!</em>}</div>
        <div className='detail-tile'><span className='detail-icon'><Target size={17} /></span><strong>{roundDetail.score}</strong><small>points earned</small></div>
        <div className='detail-tile'><strong>{roundDetail.moves}</strong><small>moves taken</small></div>
        <div className='detail-tile'><strong>{roundDetail.hints}</strong><small>hints used</small></div>
      </div>
      {record && <div className='record-card'>
        <p className='eyebrow'>Your best at level {level}</p>
        <div className='record-row'><span>Fastest time</span><strong>{formatTime(record.bestTime)}</strong></div>
        <div className='record-row'><span>Best accuracy</span><strong>{record.bestAccuracy}%</strong></div>
        <div className='record-row'><span>Best score</span><strong>{record.bestScore}</strong></div>
        <div className='record-row'><span>Rounds played</span><strong>{record.rounds}</strong></div>
      </div>}
      <p className='play-hint'>Beat your best time or replay this level any time you like.</p>
      <button className='chip-button' onClick={() => say('You finished in ' + formatTime(roundDetail.seconds) + ' with ' + roundDetail.accuracy + ' percent accuracy. Wonderful!')}><Volume2 size={15} /> Read my score</button>
    </div>;
  }
  return <div className="play-body">
    <div className="level-picker">
      <button onClick={() => goToLevel(level - 1)} disabled={level === 1} aria-label="Previous level"><Minus size={15} /></button>
      <strong>Level {level} of {MAX_LEVEL}<small>· {size}×{size} board</small></strong>
      <button onClick={() => goToLevel(level + 1)} disabled={level === MAX_LEVEL} aria-label="Next level"><Plus size={15} /></button>
    </div>
    <p className="play-hint">Tap two cards that belong together{peeking ? ' — remember where they are!' : ''}.</p>
    <div className={'pair-grid' + (size >= 7 ? ' dense' : size >= 5 ? ' mid' : '')} style={{ gridTemplateColumns: 'repeat(' + size + ',1fr)' }}>
      {cards.map((card) => {
        const shown = peeking || open.includes(card.key) || done.includes(card.pair);
        return <button key={card.key} className={'flip-card' + (card.pair === 'sunshine' ? ' sun-card' : '') + (shown ? ' shown' : '') + (wrong.includes(card.key) ? ' wrong' : '') + (done.includes(card.pair) ? ' matched' : '')} onClick={() => pick(card.key, card.pair)}>
          <span className="flip-inner">
            <span className="flip-front">?</span>
            <span className="flip-back"><big>{card.label}</big><small>{card.label === card.match ? card.pair : card.match}</small></span>
          </span>
        </button>;
      })}
    </div>
    <div className="play-actions">
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Match each picture with the one that belongs together.')}><HelpCircle size={15} /> Read instructions</button>
    </div>
    <HintFeedback message={hintMessage} />
  </div>;
}
