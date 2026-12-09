import { useRef, useState } from 'react';
import { CircleHelp as HelpCircle, Lightbulb } from 'lucide-react';
import { chime, say, shuffle, type GamePlayProps } from './types';
import HintFeedback from './HintFeedback';

type Word = { word: string; emoji: string };
type Placed = { word: Word; row: number; col: number; across: boolean; cells: string[] };

const wordSets: Word[][] = [
  [{ word: 'CAT', emoji: '🐱' }, { word: 'SUN', emoji: '☀️' }, { word: 'TEA', emoji: '🍵' }],
  [{ word: 'HOME', emoji: '🏡' }, { word: 'TREE', emoji: '🌳' }, { word: 'CAKE', emoji: '🎂' }, { word: 'BOOK', emoji: '📖' }],
  [{ word: 'GARDEN', emoji: '🌻' }, { word: 'FAMILY', emoji: '👨‍👩‍👧' }, { word: 'MORNING', emoji: '🌅' }],
];

const size = 8;
const letters = 'ABCDEFGHIJKLMNOPRSTUW';

function buildGrid(words: Word[]): { grid: (string | null)[]; placed: Placed[] } {
  const grid: (string | null)[] = Array(size * size).fill(null);
  const placed: Placed[] = [];
  for (const word of shuffle(words)) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const across = Math.random() < 0.5;
      const row = Math.floor(Math.random() * (across ? size : size - word.word.length + 1));
      const col = Math.floor(Math.random() * (across ? size - word.word.length + 1 : size));
      const cells: string[] = [];
      let fits = true;
      for (let i = 0; i < word.word.length; i++) {
        const index = (row + (across ? 0 : i)) * size + col + (across ? i : 0);
        if (grid[index] && grid[index] !== word.word[i]) { fits = false; break; }
        cells.push(String(index));
      }
      if (!fits) continue;
      cells.forEach((cell, i) => { grid[Number(cell)] = word.word[i]; });
      placed.push({ word, row, col, across, cells });
      break;
    }
  }
  return { grid: grid.map((letter) => letter ?? letters[Math.floor(Math.random() * letters.length)]), placed };
}

export default function WordSearch({ difficulty, onStats, onFinish }: GamePlayProps) {
  const [targetIndex, setTargetIndex] = useState(0);
  const [data] = useState(() => buildGrid(wordSets[difficulty - 1]));
  const [selected, setSelected] = useState<string[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });
  const target = data.placed[targetIndex];

  function toggle(key: string) {
    setHintMessage(null);
    setSelected((current) => current.includes(key) ? current.filter((cell) => cell !== key) : [...current, key]);
  }

  function check() {
    if (!target || selected.length === 0) return;
    setHintMessage(null);
    stats.current.attempts++;
    const guess = [...selected].sort((a, b) => Number(a) - Number(b)).join(',');
    const answer = [...target.cells].sort((a, b) => Number(a) - Number(b)).join(',');
    if (guess === answer) {
      stats.current.correct++;
      const nextFound = [...found, target.word.word];
      setFound(nextFound);
      chime(true);
      say(target.word.word);
      onStats(stats.current);
      if (nextFound.length === data.placed.length) { onFinish(data.placed.length * 25, stats.current); return; }
      setTargetIndex((current) => current + 1);
      setSelected([]);
    } else {
      chime(false);
      onStats(stats.current);
      setSelected([]);
    }
  }

  function hint() {
    stats.current.hints++;
    if (target) {
      const direction = target.across ? 'across the row' : 'down the column';
      const message = `The word starts at row ${target.row + 1}, column ${target.col + 1}. Look ${direction}.`;
      setHintMessage(message);
      setSelected([target.cells[0]]);
      say(message);
    }
    onStats(stats.current);
  }

  const foundWords = data.placed.filter((placed) => found.includes(placed.word.word));

  return <div className="play-body">
    {target ? <div className="word-target">
      <span className="word-target-emoji">{target.word.emoji}</span>
      <div><p className="eyebrow">Find this word</p><strong>{target.word.word}</strong></div>
      <button className="chip-button ghost" onClick={() => say(target.word.word)}>Say it</button>
    </div> : <p className="play-hint">You found every word. Lovely work!</p>}
    <div className="word-grid">
      {data.grid.map((letter, index) => {
        const key = String(index);
        const isFound = foundWords.some((placed) => placed.cells.includes(key));
        const isSelected = selected.includes(key);
        return <button key={key} className={'word-cell' + (isFound ? ' found' : '') + (isSelected ? ' selected' : '')} onClick={() => toggle(key)}>{letter}</button>;
      })}
    </div>
    <div className="play-actions">
      <button className="chip-button" onClick={check}>Check word</button>
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Drag from the first letter to the last.')}><HelpCircle size={15} /> Help</button>
    </div>
    <p className="play-hint">Tap the letters of the word in order, then press Check word.</p>
    <HintFeedback message={hintMessage} />
  </div>;
}
