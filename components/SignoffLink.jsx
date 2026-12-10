import { useEffect, useRef, useState } from 'react';
import { SIGNOFFS } from '../lib/signoffs';

// Any index other than `current`, so shuffling always changes the link.
function pickOther(current) {
  if (SIGNOFFS.length < 2) return 0;
  const next = Math.floor(Math.random() * (SIGNOFFS.length - 1));
  return next >= current ? next + 1 : next;
}

export function SignoffLink({ className = '' }) {
  // Server render uses the first entry; randomize after mount to avoid a
  // hydration mismatch.
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [shuffles, setShuffles] = useState(0); // keys the enter animation
  const [turns, setTurns] = useState(0); // icon keeps turning the same way
  const timer = useRef(null);

  useEffect(() => {
    setIndex(Math.floor(Math.random() * SIGNOFFS.length));
    return () => clearTimeout(timer.current);
  }, []);

  function shuffle() {
    setTurns((t) => t + 1);
    if (leaving) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setIndex((i) => pickOther(i));
      return;
    }
    // Old text slides out, then the new one is swapped in and slides in.
    setLeaving(true);
    timer.current = setTimeout(() => {
      setIndex((i) => pickOther(i));
      setShuffles((n) => n + 1);
      setLeaving(false);
    }, 160);
  }

  const { text, url } = SIGNOFFS[index];

  return (
    <p className={className} aria-live="polite">
      <a
        key={shuffles}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={leaving ? 'signoff-leave' : shuffles > 0 ? 'signoff-enter' : undefined}
      >
        {text}
      </a>
      {SIGNOFFS.length > 1 && (
        <button
          type="button"
          onClick={shuffle}
          className="ml-2 p-0.5 align-[-3px] bg-transparent border-0 cursor-pointer text-ink-muted hover:text-ink transition-colors"
          aria-label="Shuffle to another story"
          title="Shuffle"
        >
          <svg
            className="transition-transform duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none"
            style={{ transform: `rotate(${turns * 180}deg)` }}
            width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m18 14 4 4-4 4" />
            <path d="m18 2 4 4-4 4" />
            <path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-7.6a4 4 0 0 1 3.3-1.7H22" />
            <path d="M2 6h1.972a4 4 0 0 1 3.296 1.735l.359.524" />
            <path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />
          </svg>
        </button>
      )}
    </p>
  );
}
