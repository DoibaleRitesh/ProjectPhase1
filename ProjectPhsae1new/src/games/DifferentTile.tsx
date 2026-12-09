import { useEffect, useRef, useState } from 'react';
import { CircleHelp as HelpCircle, Clock3, Lightbulb } from 'lucide-react';
import { chime, say, type GamePlayProps } from './types';
import HintFeedback from './HintFeedback';

type Animal = { name: string; emoji: string };
const animals: Animal[] = [
  { name: 'cat', emoji: '🐱' }, { name: 'dog', emoji: '🐶' },
  { name: 'rabbit', emoji: '🐰' }, { name: 'bear', emoji: '🐻' },
  { name: 'lion', emoji: '🦁' }, { name: 'elephant', emoji: '🐘' },
  { name: 'owl', emoji: '🦉' }, { name: 'turtle', emoji: '🐢' },
];

function chooseAnimals(): [Animal, Animal] {
  const commonIndex = Math.floor(Math.random() * animals.length);
  let differentIndex = Math.floor(Math.random() * (animals.length - 1));
  if (differentIndex >= commonIndex) differentIndex += 1;
  return [animals[commonIndex], animals[differentIndex]];
}

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const tileColor = '#fff8e4';

export default function DifferentTile({ difficulty, onStats, onFinish }: GamePlayProps) {
  const gridSize = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;
  const [round, setRound] = useState(0);
  const [oddIndex, setOddIndex] = useState(() => Math.floor(Math.random() * gridSize * gridSize));
  const [animalPair, setAnimalPair] = useState(chooseAnimals);
  const [wrongPick, setWrongPick] = useState<number | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [hintedRow, setHintedRow] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [findTimes, setFindTimes] = useState<number[]>([]);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });
  const roundStartedAt = useRef(Date.now());
  const total = gridSize === 2 ? 3 : gridSize === 3 ? 4 : 5;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - roundStartedAt.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [round]);

  function pick(index: number) {
    stats.current.attempts++;
    if (index === oddIndex) {
      stats.current.correct++;
      const foundSeconds = Math.max(1, Math.round((Date.now() - roundStartedAt.current) / 1000));
      const nextFindTimes = [...findTimes, foundSeconds];
      setFindTimes(nextFindTimes);
      setElapsedSeconds(0);
      chime(true);
      say('You found the ' + animalPair[1].name);
      onStats(stats.current);
      if (round + 1 === total) { onFinish(total * 25, stats.current); return; }
      roundStartedAt.current = Date.now();
      setRound((value) => value + 1);
      setOddIndex(Math.floor(Math.random() * gridSize * gridSize));
      setAnimalPair(chooseAnimals());
      setHintMessage(null);
      setHintedRow(null);
    } else {
      chime(false);
      setWrongPick(index);
      setTimeout(() => setWrongPick(null), 700);
      onStats(stats.current);
    }
  }

  function hint() {
    stats.current.hints++;
    const row = Math.floor(oddIndex / gridSize);
    const message = `Compare the animals across row ${row + 1}. One is different.`;
    setHintedRow(row);
    setHintMessage(message);
    say(message);
    onStats(stats.current);
  }

  const averageFindTime = findTimes.length
    ? Math.round(findTimes.reduce((sum, seconds) => sum + seconds, 0) / findTimes.length)
    : null;

  return <div className="play-body">
    <p className="play-hint">Find the animal that is different. Round {round + 1} of {total}.</p>
    <div className="tile-timer">
      <span><Clock3 size={15} /> This find: {formatTime(elapsedSeconds)}</span>
      {averageFindTime !== null && <span>Average so far: {formatTime(averageFindTime)}</span>}
    </div>
    <div className={'tile-grid grid-' + gridSize}>
      {Array.from({ length: gridSize * gridSize }, (_, index) => {
        const isDifferent = index === oddIndex;
        const animal = isDifferent ? animalPair[1] : animalPair[0];
        const row = Math.floor(index / gridSize);
        return <button
          key={index}
          className={'odd-tile' + (wrongPick === index ? ' wrong' : '') + (hintedRow === row ? ' hint-row' : '')}
          style={{ background: tileColor }}
          onClick={() => pick(index)}
          aria-label={`Animal tile, row ${Math.floor(index / gridSize) + 1}, column ${(index % gridSize) + 1}`}
        >
          <span>{animal.emoji}</span>
        </button>;
      })}
    </div>
    <div className="play-actions">
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Find the animal that is different.')}><HelpCircle size={15} /> Help</button>
    </div>
    <HintFeedback message={hintMessage} />
  </div>;
}
