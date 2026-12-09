import { CircleHelp, Clock3, Footprints, HeartHandshake, Lightbulb, Sparkles, Target } from 'lucide-react';

export type Game = {
  id: string;
  title: string;
  description: string;
  category: string;
  duration: string;
  difficulty: 'Gentle' | 'Steady' | 'Brisk';
  color: string;
  image: string;
  icon: typeof Sparkles;
};

export const games: Game[] = [
  { id: 'animal-pairs', title: 'Picture Pair Match', description: 'Match familiar animals with their little friends.', category: 'Memory', duration: '5 min', difficulty: 'Gentle', color: 'coral', image: 'https://images.pexels.com/photos/4309155/pexels-photo-4309155.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', icon: HeartHandshake },
  { id: 'gentle-word-search', title: 'Gentle Word Search', description: 'Find friendly words hiding in a calm letter garden.', category: 'Language', duration: '7 min', difficulty: 'Gentle', color: 'mint', image: 'https://images.pexels.com/photos/33491314/pexels-photo-33491314.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', icon: Lightbulb },
  { id: 'color-shape-sequence', title: 'Color & Shape Sequence', description: 'Watch a pattern, then place the shapes in order.', category: 'Focus', duration: '6 min', difficulty: 'Steady', color: 'sun', image: 'https://images.pexels.com/photos/18069241/pexels-photo-18069241.png?auto=compress&cs=tinysrgb&h=650&w=940', icon: Sparkles },
  { id: 'category-sort', title: 'Everyday Category Sort', description: 'Place familiar things in the right everyday group.', category: 'Thinking', duration: '6 min', difficulty: 'Gentle', color: 'sky', image: 'https://images.pexels.com/photos/30559968/pexels-photo-30559968.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', icon: Target },
  { id: 'different-tile', title: 'Spot the Different Tile', description: 'Find the one tile that is a little different.', category: 'Focus', duration: '5 min', difficulty: 'Steady', color: 'peach', image: 'https://images.pexels.com/photos/2158533/pexels-photo-2158533.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', icon: CircleHelp },
  { id: 'phrase-builder', title: 'Familiar Phrase Builder', description: 'Build comforting phrases one word at a time.', category: 'Language', duration: '7 min', difficulty: 'Gentle', color: 'blue', image: 'https://images.pexels.com/photos/33413163/pexels-photo-33413163.png?auto=compress&cs=tinysrgb&h=650&w=940', icon: HeartHandshake },
  { id: 'number-path', title: 'Number Path Order', description: 'Follow a friendly number path at your own pace.', category: 'Thinking', duration: '5 min', difficulty: 'Brisk', color: 'lime', image: 'https://images.pexels.com/photos/5504162/pexels-photo-5504162.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', icon: Footprints },
  { id: 'routine-sequencer', title: 'Daily Routine Sequencer', description: 'Put familiar daily moments in a comfortable order.', category: 'Thinking', duration: '6 min', difficulty: 'Steady', color: 'teal', image: 'https://images.pexels.com/photos/14682727/pexels-photo-14682727.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', icon: Clock3 },
];
