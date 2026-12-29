import type { CSSProperties } from 'react';

/** few enough that the figures roll instead of flicker */
const TURNS = 4;

/** A figure whose digits spin like a counter and stop on their value. Read out as plain text. */
const Reel = ({ value }: { value: string }) => (
  <>
    <span className="sr-only">{value}</span>
    <span className="reel" aria-hidden="true">
      {[...value].map((char, i) => (/\d/.test(char) ? (
        <span key={i} className="reel-digit" data-strip={Array.from({ length: TURNS }, (_, k) => (Number(char) + k + 11 - TURNS + 10) % 10).join('\n')} style={{ '--i': i } as CSSProperties}>
          <i>{char}</i>
        </span>
      ) : char))}
    </span>
  </>
);

export default Reel;
