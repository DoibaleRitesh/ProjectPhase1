import { useRef, useState } from 'react';
import { CircleHelp as HelpCircle, Lightbulb, Volume2 } from 'lucide-react';
import { chime, say, shuffle, type GamePlayProps } from './types';
import HintFeedback from './HintFeedback';

type Step = { label: string; emoji: string };
const routines: Step[][] = [
  [{ label: 'Wake up', emoji: '🌅' }, { label: 'Brush teeth', emoji: '🪥' }],
  [{ label: 'Wake up', emoji: '🌅' }, { label: 'Brush teeth', emoji: '🪥' }, { label: 'Get dressed', emoji: '👕' }, { label: 'Eat breakfast', emoji: '🥣' }],
  [{ label: 'Wake up', emoji: '🌅' }, { label: 'Brush teeth', emoji: '🪥' }, { label: 'Get dressed', emoji: '👕' }, { label: 'Eat breakfast', emoji: '🥣' }, { label: 'Go for a walk', emoji: '🚶' }, { label: 'Read a book', emoji: '📖' }],
];

export default function RoutineSequencer({ difficulty, onStats, onFinish }: GamePlayProps) {
  const steps = routines[difficulty - 1];
  const [pool, setPool] = useState(() => shuffle(steps));
  const [order, setOrder] = useState<Step[]>([]);
  const [wrongStep, setWrongStep] = useState<string | null>(null);
  const [hintedStep, setHintedStep] = useState<string | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });

  function pick(step: Step) {
    setHintedStep(null);
    setHintMessage(null);
    stats.current.attempts++;
    if (step.label === steps[order.length].label) {
      stats.current.correct++;
      const next = [...order, step];
      setOrder(next);
      setPool((current) => current.filter((entry) => entry.label !== step.label));
      chime(true);
      say(step.label);
      onStats(stats.current);
      if (next.length === steps.length) setTimeout(() => onFinish(steps.length * 20, stats.current), 800);
    } else {
      chime(false);
      setWrongStep(step.label);
      setTimeout(() => setWrongStep(null), 700);
      onStats(stats.current);
    }
  }

  function hint() {
    stats.current.hints++;
    const expected = steps[order.length];
    if (expected) {
      const previous = order[order.length - 1]?.label;
      const message = previous
        ? `After ${previous}, look for the next familiar part of the morning.`
        : 'Start with the first thing you do in the morning.';
      setHintedStep(expected.label);
      setHintMessage(message);
      say(message);
    }
    onStats(stats.current);
  }

  return <div className="play-body">
    <p className="play-hint">Tap the pictures in the order they happen.</p>
    <div className="routine-line">
      {steps.map((step, index) => <div key={step.label} className="routine-slot">
        <span className={'routine-step' + (order[index] ? ' filled' : '')}>{order[index] ? order[index].emoji : index + 1}</span>
        {index < steps.length - 1 && <em>→</em>}
        {order[index] && <small>{order[index].label}</small>}
      </div>)}
    </div>
    {pool.length > 0 && <div className="routine-pool">
      {pool.map((step) => <button key={step.label} className={'routine-card' + (wrongStep === step.label ? ' wrong' : '') + (hintedStep === step.label ? ' hinted' : '')} onClick={() => pick(step)}>
        <big>{step.emoji}</big><small>{step.label}</small>
      </button>)}
    </div>}
    <div className="play-actions">
      <button className="chip-button ghost" onClick={() => say(order.length ? 'What comes after ' + order[order.length - 1].label + '?' : 'What do you do first in the morning?')}><Volume2 size={15} /> Say it</button>
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Tap what happens first, then next, and so on.')}><HelpCircle size={15} /> Help</button>
    </div>
    <HintFeedback message={hintMessage} />
  </div>;
}
