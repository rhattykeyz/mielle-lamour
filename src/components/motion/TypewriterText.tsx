import { useEffect, useState } from "react";

type Props = {
  phrases: readonly string[];
};

/** Rotates complete phrases without leaving the hero heading partially rendered. */
export function TypewriterText({ phrases }: Props) {
  const list = phrases.map((phrase) => phrase.trim()).filter(Boolean);
  const first = list[0] ?? "";
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    if (list.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setPhraseIndex((current) => (current + 1) % list.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [list.join("\n")]);

  return (
    <span className="hero-typewriter">
      {list.map((phrase) => (
        <span key={phrase} className="hero-typewriter-sizer" aria-hidden="true">{phrase}</span>
      ))}
      <span key={phraseIndex} className="hero-typewriter-live">
        {list[phraseIndex] ?? first}
      </span>
    </span>
  );
}
