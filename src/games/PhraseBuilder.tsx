import { useEffect, useRef, useState } from 'react';
import { CircleHelp as HelpCircle, Lightbulb, Volume2 } from 'lucide-react';
import { chime, say, shuffle, type GamePlayProps } from './types';
import HintFeedback from './HintFeedback';

const phrases = [
  ['Good', 'Morning'], ['Thank', 'You'], ['How', 'Are', 'You'],
  ['Happy', 'Birthday'], ['Have', 'a', 'Nice', 'Day'],
  ['Good', 'Night', 'Sweet', 'Dreams'], ['Peace', 'Be', 'With', 'You'],
  ['It', 'Is', 'A', 'Beautiful', 'Day'], ['You', 'Make', 'My', 'Heart', 'Smile'],
];

export default function PhraseBuilder({ difficulty, onStats, onFinish }: GamePlayProps) {
  const pool = phrases.slice(0, difficulty === 1 ? 3 : difficulty === 2 ? 6 : 9);
  const [round, setRound] = useState(0);
  const [tiles, setTiles] = useState<string[]>(() => shuffle(pool[0]));
  const [built, setBuilt] = useState<string[]>([]);
  const [wrongTile, setWrongTile] = useState<string | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const stats = useRef({ attempts: 0, correct: 0, hints: 0 });
  const target = pool[round];

  function pick(tile: string) {
    setHintMessage(null);
    stats.current.attempts++;
    if (tile === target[built.length]) {
      stats.current.correct++;
      const next = [...built, tile];
      setBuilt(next);
      setTiles((current) => current.filter((entry) => entry !== tile));
      chime(true);
      if (next.length === target.length) {
        say(target.join(' '));
        onStats(stats.current);
        setTimeout(() => {
          if (round + 1 === pool.length) { onFinish(pool.length * 15, stats.current); return; }
          setRound((value) => value + 1);
          setBuilt([]);
          setTiles(shuffle(pool[round + 1]));
        }, 1500);
      } else {
        onStats(stats.current);
      }
    } else {
      chime(false);
      setWrongTile(tile);
      setTimeout(() => setWrongTile(null), 700);
      onStats(stats.current);
    }
  }

  function hint() {
    stats.current.hints++;
    const nextWord = target[built.length];
    if (nextWord) {
      const message = `The next word is “${nextWord}”. Tap it to continue the phrase.`;
      setHintMessage(message);
      say(message);
    }
    onStats(stats.current);
  }

  return <div className="play-body">
    <p className="eyebrow">Phrase {round + 1} of {pool.length}</p>
    <div className="phrase-line">
      {built.length ? built.map((word, index) => <span key={index} className="phrase-word">{word}</span>) : <em>Build the phrase...</em>}
    </div>
    {built.length === target.length ? <p className="play-hint">“{target.join(' ')}” — lovely!</p> : <div className="word-tiles">
      {tiles.map((word, index) => <button key={word + index} className={'word-tile' + (wrongTile === word ? ' wrong' : '')} onClick={() => pick(word)}>{word}</button>)}
    </div>}
    <div className="play-actions">
      <button className="chip-button ghost" onClick={() => say(target.slice(0, built.length).join(' '))}><Volume2 size={15} /> Read it</button>
      <button className="chip-button" onClick={hint}><Lightbulb size={15} /> Hint</button>
      <button className="chip-button ghost" onClick={() => say('Tap the words in the right order.')}><HelpCircle size={15} /> Help</button>
    </div>
    <HintFeedback message={hintMessage} />
  </div>;
}
