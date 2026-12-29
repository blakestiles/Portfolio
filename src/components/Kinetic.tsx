import { useLayoutEffect, useRef, type AnimationEvent, type CSSProperties } from 'react';
import { arrive } from '@/lib/arrive';
import { useMedia } from '@/lib/motion';

/**
 * Text whose letters rise through a mask, one after another, whenever it comes into view.
 * Phones move whole words, which costs a fraction as much while scrolling.
 * Screen readers get the plain text; the split letters are only for the eye.
 */
const Kinetic = ({ text, className = '', onLoad = false }: { text: string; className?: string; onLoad?: boolean }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const whole = useMedia('(max-width: 767px)') && !onLoad;

  useLayoutEffect(() => arrive(ref.current!, '-12%'), []);

  // the mask is only worth its cost while something moves behind it
  const onAnimationEnd = (e: AnimationEvent) => {
    if (e.target === ref.current!.querySelector(':scope > span:last-child .kinetic-letter:last-child')) ref.current!.dataset.done = '';
  };

  let index = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} className={`kinetic ${className}`} data-in={onLoad ? '' : undefined} aria-hidden="true" onAnimationEnd={onAnimationEnd}>
        {text.split(' ').map((word, w) => (
          <span key={w}>
            {w > 0 && ' '}
            <span className="kinetic-word">
              {(whole ? [word] : [...word]).map((piece, i) => <span key={i} className="kinetic-letter" style={{ '--i': index++ * (whole ? 3 : 1) } as CSSProperties}>{piece}</span>)}
            </span>
          </span>
        ))}
      </span>
    </>
  );
};

export default Kinetic;
