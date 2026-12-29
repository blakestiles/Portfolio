import type { CSSProperties } from 'react';

/** A sentence whose words light up one after another once it is reached. */
const Words = ({ text }: { text: string }) => (
  <p className="serif words">
    {text.split(' ').map((word, i, all) => <span key={i}><span className="word" style={{ '--w': i / all.length } as CSSProperties}>{word}</span>{i < all.length - 1 && ' '}</span>)}
  </p>
);

export default Words;
