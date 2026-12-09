import { useRef, useState } from 'react';
import { CircleHelp as HelpCircle, Lightbulb, Volume2 } from 'lucide-react';
import { chime, say, shuffle, type GamePlayProps } from './types';
import HintFeedback from './HintFeedback';

export default function NumberPath({ difficulty, onStats, onFinish }: GamePlayProps) {
  const total = difficulty === 1 ? 5 : difficulty === 2 ? 10 : 15;
  const [nodes] = useState(() => shuffle(Array.from({ length: total }, (_, index) => index + 1)));
  const [next, setNext] = useState(1);
  const [wrongPick, setWrongPick] = useState<number | null>(null);
  const [hintedNumber, setHintedNumber] = useState<number | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(0);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });
  const cols = total <= 5 ? 5 : 5;

  function pick(value: number) {
    setHintedNumber(null);
    setHintMessage(null);
    stats.current.attempts++;
    if (value === next) {
      stats.current.correct++;
      setNext(value + 1);
      chime(true);
      say(String(value));
      onStats(stats.current);
      if (value === total) { onFinish(total * 12, stats.current); return; }
    } else {
      chime(false);
      if (value > next) setSkipped((current) => current + 1);
      setWrongPick(value);
      setTimeout(() => setWrongPick(null), 700);
      onStats(stats.current);
    }
  }

  function hint() {
    stats.current.hints++;
    const message = next === 1 ? 'Start with number 1.' : `Find ${next}; it comes after ${next - 1}.`;
    setHintedNumber(next);
    setHintMessage(message);
    say(message);
    onStats(stats.current);
  }

  return <div className="play-body">
    <p className="play-hint">Tap the numbers in order, from 1 up to {total}.{skipped > 0 ? ' Skipped: ' + skipped : ''}</p>
    <div className="number-path" style={{ gridTemplateColumns: 'repeat(' + cols + ',1fr)' }}>
      {nodes.map((value) => <button key={value} className={'number-node' + (value < next ? ' done' : '') + (wrongPick === value ? ' wrong' : '') + (hintedNumber === value ? ' hinted' : '')} onClick={() => pick(value)}>{value}</button>)}
    </div>
    <div className="play-actions">
      <button className="chip-button ghost" onClick={() => say('Now find number ' + next)}><Volume2 size={15} /> Say it</button>
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Start at one and count upward.')}><HelpCircle size={15} /> Help</button>
    </div>
    <HintFeedback message={hintMessage} />
  </div>;
}
