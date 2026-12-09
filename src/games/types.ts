export interface GameStats {
  attempts: number;
  correct: number;
  hints: number;
}

export interface GamePlayProps {
  difficulty: 1 | 2 | 3;
  onStats: (stats: GameStats) => void;
  onFinish: (score: number, stats: GameStats) => void;
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function say(text: string) {
  if (!sound.enabled) return;
  try {
    window.speechSynthesis?.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85;
    utterance.pitch = 1.05;
    window.speechSynthesis.speak(utterance);
  } catch {
    /* speech unavailable */
  }
}

export function chime(good = true) {
  if (!sound.enabled) return;
  try {
    const ctx = new AudioContext();
    const notes = good ? [523.25, 659.25, 783.99] : [311.13, 277.18];
    notes.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.value = 0.07;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + index * 0.13;
      osc.start(start);
      gain.gain.setTargetAtTime(0, start + 0.12, 0.05);
      osc.stop(start + 0.4);
    });
  } catch {
    /* audio unavailable */
  }
}

export const sound = { enabled: true };
