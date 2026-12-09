import { useEffect, useRef, useState } from 'react';
import { CircleHelp as HelpCircle, Lightbulb, Volume2 } from 'lucide-react';
import { chime, say, shuffle, type GamePlayProps } from './types';
import HintFeedback from './HintFeedback';

type Shape = { name: string; color: string; shape: string };

const shapes: Shape[] = [
  { name: 'yellow circle', color: '#e7b85d', shape: 'circle' },
  { name: 'blue square', color: '#74a9b2', shape: 'square' },
  { name: 'green triangle', color: '#76ad82', shape: 'triangle' },
  { name: 'red star', color: '#e8755c', shape: 'star' },
  { name: 'pink heart', color: '#d98ca4', shape: 'heart' },
  { name: 'purple diamond', color: '#9a8fb8', shape: 'diamond' },
];

export default function ShapeSequence({ difficulty, onStats, onFinish }: GamePlayProps) {
  const length = difficulty === 1 ? 2 : difficulty === 2 ? 4 : 6;
  const [sequence] = useState(() => shuffle(shapes).slice(0, length));
  const [demonstrating, setDemonstrating] = useState(true);
  const [shownIndex, setShownIndex] = useState(-1);
  const [placed, setPlaced] = useState<Shape[]>([]);
  const [pool] = useState(() => shuffle(sequence));
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });

  function demonstrate() {
    setDemonstrating(true);
    setHintMessage(null);
    sequence.forEach((shape, index) => {
      setTimeout(() => { setShownIndex(index); say(shape.name); chime(true); }, index * 1100);
    });
    setTimeout(() => { setShownIndex(-1); setDemonstrating(false); }, sequence.length * 1100 + 600);
  }

  useEffect(() => { demonstrate(); }, []);

  function place(shape: Shape) {
    if (demonstrating) return;
    setHintMessage(null);
    stats.current.attempts++;
    const expected = sequence[placed.length];
    if (expected.name === shape.name) {
      stats.current.correct++;
      const next = [...placed, shape];
      setPlaced(next);
      chime(true);
      say(shape.name);
      onStats(stats.current);
      if (next.length === sequence.length) { onStats(stats.current); onFinish(sequence.length * 20, stats.current); }
    } else {
      chime(false);
      onStats(stats.current);
    }
  }

  function hint() {
    stats.current.hints++;
    const expected = sequence[placed.length];
    if (expected) {
      const message = `The next shape in the sequence is the ${expected.name}.`;
      setHintMessage(message);
      say(message);
    }
    onStats(stats.current);
  }

  return <div className="play-body">
    <div className="sequence-strip">
      {sequence.map((shape, index) => (
        <span key={index} className={'sequence-slot' + (demonstrating && index <= shownIndex ? ' lit' : '') + (placed[index] ? ' placed' : '')}>
          {placed[index] ? <ShapeTile shape={placed[index]} /> : demonstrating && index <= shownIndex ? <ShapeTile shape={shape} /> : index + 1}
        </span>
      ))}
    </div>
    <p className="play-hint">{demonstrating ? 'Watch and listen...' : 'Now place the shapes in the same order.'}</p>
    {!demonstrating && <div className="shape-pool">
      {pool.map((shape) => <button key={shape.name} onClick={() => place(shape)}><ShapeTile shape={shape} /></button>)}
    </div>}
    <div className="play-actions">
      <button className="chip-button ghost" onClick={demonstrate}><Volume2 size={15} /> Show again</button>
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Watch the shapes, then tap them in the same order.')}><HelpCircle size={15} /> Help</button>
    </div>
    <HintFeedback message={hintMessage} />
  </div>;
}

function ShapeTile({ shape }: { shape: Shape }) {
  return <span className="shape-tile" style={{ background: shape.color, clipPath: shape.shape === 'triangle' ? 'polygon(50% 0,100% 100%,0 100%)' : shape.shape === 'star' ? 'polygon(50% 0,61% 35%,98% 36%,69% 57%,79% 93%,50% 71%,21% 93%,31% 57%,2% 36%,39% 35%)' : shape.shape === 'diamond' ? 'polygon(50% 0,100% 50%,50% 100%,0 50%)' : undefined, borderRadius: shape.shape === 'circle' ? '50%' : shape.shape === 'square' ? '8px' : shape.shape === 'heart' ? '50% 50% 0 0' : undefined }} />;
}
