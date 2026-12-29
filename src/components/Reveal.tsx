import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { arrive } from '@/lib/arrive';

/** Brings in what is marked for it inside, whenever it comes into view: see "entrances" in the stylesheet. */
const Reveal = ({ children, className = '', margin = '-30%' }: { children: ReactNode; className?: string; margin?: string }) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => arrive(ref.current!, margin), [margin]);

  return <div ref={ref} className={`reveal ${className}`}>{children}</div>;
};

export default Reveal;
