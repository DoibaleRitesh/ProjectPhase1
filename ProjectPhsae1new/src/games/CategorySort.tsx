import { useRef, useState } from 'react';
import { CircleHelp as HelpCircle, Lightbulb } from 'lucide-react';
import { chime, say, shuffle, type GamePlayProps } from './types';
import HintFeedback from './HintFeedback';

type Item = { name: string; emoji: string; category: string };
const items: Item[] = [
  { name: 'Apple', emoji: '🍎', category: 'Fruit' }, { name: 'Banana', emoji: '🍌', category: 'Fruit' }, { name: 'Pear', emoji: '🍐', category: 'Fruit' },
  { name: 'Dog', emoji: '🐶', category: 'Animals' }, { name: 'Cat', emoji: '🐱', category: 'Animals' }, { name: 'Rabbit', emoji: '🐰', category: 'Animals' },
  { name: 'Socks', emoji: '🧦', category: 'Clothing' }, { name: 'Hat', emoji: '👒', category: 'Clothing' }, { name: 'Mitten', emoji: '🧤', category: 'Clothing' },
  { name: 'Cup', emoji: '🍵', category: 'Kitchen' }, { name: 'Plate', emoji: '🍽️', category: 'Kitchen' }, { name: 'Spoon', emoji: '🥄', category: 'Kitchen' },
];
const categoryClues: Record<string, string> = {
  Fruit: 'Think about foods that grow on plants.',
  Animals: 'Think about living creatures that move and make sounds.',
  Clothing: 'Think about things people wear.',
  Kitchen: 'Think about things used to prepare or serve food.',
};

export default function CategorySort({ difficulty, onStats, onFinish }: GamePlayProps) {
  const categoryCount = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;
  const categories = ['Fruit', 'Animals', 'Clothing', 'Kitchen'].slice(0, categoryCount);
  const [deck] = useState(() => shuffle(items.filter((item) => categories.includes(item.category))));
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState(0);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });
  const item = deck[current];

  function place(category: string) {
    if (!item) return;
    setHintMessage(null);
    stats.current.attempts++;
    if (item.category === category) {
      stats.current.correct++;
      const next = { ...placed, [item.name]: category };
      setPlaced(next);
      chime(true);
      say(item.name + ' goes with the ' + category.toLowerCase());
      onStats(stats.current);
      if (Object.keys(next).length === deck.length) { onFinish(deck.length * 15, stats.current); return; }
      setCurrent((value) => value + 1);
    } else {
      chime(false);
      setWrongFlash(category);
      setTimeout(() => setWrongFlash(null), 700);
      onStats(stats.current);
    }
  }

  function hint() {
    stats.current.hints++;
    if (item) {
      const message = `${item.name}: ${categoryClues[item.category]}`;
      setHintMessage(message);
      say(message);
    }
    onStats(stats.current);
  }

  return <div className="play-body">
    {item ? <div className="sort-current">
      <span className="sort-item">{item.emoji}</span>
      <strong>{item.name}</strong>
      <small>Where does it belong?</small>
    </div> : <p className="play-hint">Everything is sorted. Wonderful!</p>}
    <div className={'sort-bins bins-' + categoryCount}>
      {categories.map((category) => <button key={category} className={'sort-bin' + (wrongFlash === category ? ' wrong' : '')} onClick={() => place(category)}>
        <span>{category}</span>
        <div className="bin-items">{deck.filter((entry) => placed[entry.name] === category).map((entry) => <em key={entry.name}>{entry.emoji}</em>)}</div>
      </button>)}
    </div>
    <div className="play-actions">
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Tap the basket where this thing belongs.')}><HelpCircle size={15} /> Help</button>
    </div>
    <HintFeedback message={hintMessage} />
  </div>;
}
