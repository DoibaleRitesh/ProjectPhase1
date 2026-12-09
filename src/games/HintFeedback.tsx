export default function HintFeedback({ message }: { message: string | null }) {
  if (!message) return null;
  return <p className="game-hint-feedback" role="status">{message}</p>;
}
