import type { PointerEvent, ReactNode } from 'react';

/** Turns its surface toward the mouse. The stylesheet flattens it for touch and reduced motion. */
const Tilt = ({ children, className = '', max = 7 }: { children: ReactNode; className?: string; max?: number }) => {
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    const face = e.currentTarget.firstElementChild as HTMLElement;
    face.style.setProperty('--ry', `${x * max * 2}deg`);
    face.style.setProperty('--rx', `${-y * max * 2}deg`);
  };
  const onPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    const face = e.currentTarget.firstElementChild as HTMLElement;
    ['--rx', '--ry'].forEach(name => face.style.removeProperty(name));
  };
  return (
    <div className="tilt" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <div className={`tilt-face ${className}`}>{children}</div>
    </div>
  );
};

export default Tilt;
