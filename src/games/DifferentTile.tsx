import { useRef, useState } from 'react';
import { CircleHelp as HelpCircle, Lightbulb } from 'lucide-react';
import { chime, say, type GamePlayProps } from './types';

type TileStyle = { kind: string; emoji: string; hue: string };
const styles: TileStyle[] = [
  { kind: 'apple', emoji: '🍎', hue: '#fff1eb' }, { kind: 'ball', emoji: '⚽', hue: '#eef4f5' },
  { kind: 'flower', emoji: '🌻', hue: '#fff8e4' }, { kind: 'leaf', emoji: '🍀', hue: '#ecf6ed' },
];

export default function DifferentTile({ difficulty, onStats, onFinish }: GamePlayProps) {
  const gridSize = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;
  const [round, setRound] = useState(0);
  const [oddIndex, setOddIndex] = useState(() => Math.floor(Math.random() * gridSize * gridSize));
  const [style] = useState(() => styles[Math.floor(Math.random() * styles.length)]);
  const [wrongPick, setWrongPick] = useState<number | null>(null);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });
  const total = gridSize === 2 ? 3 : gridSize === 3 ? 4 : 5;

  function pick(index: number) {
    stats.current.attempts++;
    if (index === oddIndex) {
      stats.current.correct++;
      chime(true);
      say('You found it');
      onStats(stats.current);
      if (round + 1 === total) { onFinish(total * 25); return; }
      setRound((value) => value + 1);
      setOddIndex(Math.floor(Math.random() * gridSize * gridSize));
    } else {
      chime(false);
      setWrongPick(index);
      setTimeout(() => setWrongPick(null), 700);
      onStats(stats.current);
    }
  }

  function hint() {
    stats.current.hints++;
    say('The different one is in row ' + (Math.floor(oddIndex / gridSize) + 1) + ', column ' + ((oddIndex % gridSize) + 1));
    onStats(stats.current);
  }

  return <div className="play-body">
    <p className="play-hint">One tile is a little different. Round {round + 1} of {total}. Tap it!</p>
    <div className={'tile-grid grid-' + gridSize}>
      {Array.from({ length: gridSize * gridSize }, (_, index) => (
        <button key={index} className={'odd-tile' + (wrongPick === index ? ' wrong' : '') + (index === oddIndex ? ' odd' : '')} style={{ background: style.hue }} onClick={() => pick(index)}>
          <span>{style.emoji}</span>
          {index === oddIndex && <em>✦</em>}
        </button>
      ))}
    </div>
    <div className="play-actions">
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Find the tile that is not the same.')}><HelpCircle size={15} /> Help</button>
    </div>
  </div>;
}
