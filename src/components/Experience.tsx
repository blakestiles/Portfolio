import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronDown } from 'lucide-react';
import Kinetic from '@/components/Kinetic';
import Reel from '@/components/Reel';
import { experiences, type Role } from '@/data/experience';
import { arrive, watch } from '@/lib/arrive';
import { glideTo, useMedia, useReducedMotion } from '@/lib/motion';

const clamp = (v: number) => Math.max(0, Math.min(1, v));

const LAST = experiences.length - 1;
/** the most cards that change in a second */
const SWAPS = 0.9;

/** Scroll progress to a place in the queue. It rests on every role, so each can be read standing still. */
const toPlace = (progress: number) => {
  const p = progress * LAST, i = Math.min(Math.floor(p), LAST - 1);
  const t = clamp((p - i - 0.28) / 0.44);
  return i + t * t * (3 - 2 * t);
};

/** a deck of cards: the one that has been read tips over backwards as it leaves, the next is already lying under it */
const cardStyle = (d: number) => (d < 0
  ? { transform: `perspective(1500px) translate3d(0, ${d * 100}vh, 0) rotateX(${d * -50}deg)`, opacity: d > -1 ? 1 : 0 }
  : { transform: `translate3d(0, ${d * 26}px, 0) scale(${1 - d * 0.045})`, opacity: clamp((1.9 - d) * 2.5) });

const RoleCard = ({ job, index, shown, cardRef }: { job: Role; index: number; shown: boolean; cardRef: (el: HTMLElement | null) => void }) => {
  const [open, setOpen] = useState(false);
  const extra = job.highlights.length - 2;

  return (
    <li className="role" style={{ zIndex: experiences.length - index }}>
      <article ref={cardRef} className="role-card reveal">
        <i className="role-edge" data-on={shown} aria-hidden="true" />
        <div className="role-side">
          <p className="role-period rise">
            {job.period}
            {job.current && <span className="role-now">Current</span>}
          </p>
          <h3 className="rise">{job.company}</h3>
          <p className="role-name rise" style={{ '--n': 1 } as CSSProperties}>{job.role}</p>
          {job.logo.show && (
            <div className="logo-plate" data-plate={job.logo.plate}>
              <img src={job.logo.src} alt={job.logo.alt} width={job.logo.width} height={job.logo.height} loading="lazy" />
              <i aria-hidden="true" /><i aria-hidden="true" />
            </div>
          )}
          <dl className="role-metrics rise" style={{ '--n': 3 } as CSSProperties}>
            {job.metrics.map(m => (
              <div key={m.label}>
                <dt>{m.label}</dt>
                <dd>{typeof m.value === 'string' ? <Reel value={m.value} /> : m.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <ul id={`role-${index}`} className="role-points" data-open={open}>
            {job.highlights.map((h, i) => <li key={h} className="rise" style={{ '--n': i + 1 } as CSSProperties}>{h}</li>)}
          </ul>
          <button type="button" className="role-more rise" style={{ '--n': 4 } as CSSProperties} aria-expanded={open} aria-controls={`role-${index}`} onClick={() => setOpen(v => !v)}>
            <ChevronDown size={16} aria-hidden="true" />{open ? 'Show less' : `Show ${extra} more`}
          </button>
          <ul className="chips">
            {job.technologies.map((t, i) => <li key={t} className="pop" style={{ '--n': i + 6 } as CSSProperties}>{t}</li>)}
          </ul>
        </div>
      </article>
    </li>
  );
};

/** room for the tallest card above the role bar; cards are taller when the window is narrower */
const ROOMY = '(min-width: 1280px) and (min-height: 700px), (min-width: 1024px) and (min-height: 800px)';

const Experience = () => {
  const track = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const calm = useReducedMotion(), roomy = useMedia(ROOMY), deep = roomy && !calm;
  const [current, setCurrent] = useState(0);

  useLayoutEffect(() => {
    if (!deep) return;
    const all = cards.current, plates = all.map(card => card!.querySelector<HTMLElement>('.logo-plate'));
    all.forEach(card => { card!.dataset.wait = ''; });
    plates.forEach(plate => plate?.setAttribute('data-shut', ''));
    let frame = 0, place = -1, last = 0, before = 0, was = 0, resting = false;
    const paint = (now: number) => {
      frame = 0;
      const { top, height } = track.current!.getBoundingClientRect();
      const arrived = top < window.innerHeight * (resting ? 1 : 0.55), away = top > window.innerHeight || top + height < 0;
      // the cards change no faster than this, however fast the page goes by: swapped any quicker they would flash. A jump is taken at once
      const goal = toPlace(clamp(-top / (height - window.innerHeight))), step = Math.min(now - last, 34) / 1000 * SWAPS;
      // far behind and on its way out of the window, the deck holds still until the page does
      const leaving = top + height < window.innerHeight - 4 && top !== was && goal - place > 1;
      place = place < 0 || Math.abs(goal - before) > 0.9 ? goal : leaving ? place : place + Math.max(-step, Math.min(step, goal - place));
      was = top;
      last = now;
      before = goal;
      if (place !== goal) request();
      // a page that rushes through does not light every card on its way
      const ready = arrived && Math.abs(goal - place) < 0.7;
      all.forEach((card, i) => {
        const style = cardStyle(i - place);
        if (away || !style.opacity) {
          // out of sight it is made ready to come in again
          delete card!.dataset.in;
          plates[i]?.toggleAttribute('data-shut', true);
        } else if (ready) {
          // what is on a card comes in while the one above it leaves
          if (place > i - 0.65) card!.dataset.in = '';
          // the doors on its logo open as the card is uncovered, and stay open while it is in view
          if (place > i - 0.5) plates[i]?.removeAttribute('data-shut');
        }
        // faded roles stay in the page for screen readers, but must not catch the mouse
        Object.assign(card!.style, style, { pointerEvents: style.opacity ? 'auto' : 'none' });
      });
      rail.current!.style.setProperty('--place', place.toFixed(3));
      setCurrent(Math.round(place));
    };
    const request = () => { frame ||= requestAnimationFrame(paint); };
    request();
    const onScroll = () => {
      resting = false;
      request();
    };
    // where the page comes to rest with the deck only just in view, its card is not left empty
    const onRest = () => {
      resting = true;
      request();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', onRest);
    window.addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', onRest);
      window.removeEventListener('resize', request);
      all.forEach(card => {
        card?.removeAttribute('style');
        card?.removeAttribute('data-wait');
      });
      plates.forEach(plate => plate?.removeAttribute('data-shut'));
    };
  }, [deep]);

  // without the deck every card comes in by itself
  useLayoutEffect(() => {
    if (deep) return;
    const leave = cards.current.map(card => arrive(card!, '-8%'));
    if (calm) return () => leave.forEach(run => run());
    const plates = cards.current.flatMap(card => card!.querySelector<HTMLElement>('.logo-plate') ?? []);
    const doors = plates.map(plate => {
      plate.setAttribute('data-shut', '');
      return watch(plate, '-14%', () => plate.removeAttribute('data-shut'), () => plate.setAttribute('data-shut', ''));
    });
    return () => {
      leave.forEach(run => run());
      doors.forEach(run => run());
      plates.forEach(plate => plate.removeAttribute('data-shut'));
    };
  }, [deep, calm]);

  const goTo = (i: number) => {
    const { height } = track.current!.getBoundingClientRect();
    const placeOf = () => track.current!.getBoundingClientRect().top + window.scrollY + (i / LAST) * (height - window.innerHeight);
    // a step is a glide; further along, the cards between are not leafed through
    if (Math.abs(i - current) > 1) window.scrollTo({ top: placeOf(), behavior: 'instant' });
    else glideTo(placeOf);
  };

  return (
    <section id="experience" className={`experience${deep ? ' is-deep' : ''}`} data-world="passage">
      <div className="column opener">
        <h2 className="display"><Kinetic text="Work experience" /></h2>
      </div>
      <div ref={track} className="time-track" data-track>
        <div className="time-view">
          <ol className="column roles">
            {experiences.map((job, i) => <RoleCard key={job.company} job={job} index={i} shown={deep && current === i} cardRef={el => { cards.current[i] = el; }} />)}
          </ol>
          {deep && (
            <div ref={rail} role="group" aria-label="Jump to a role" className="time-rail">
              {experiences.map((job, i) => (
                <button key={job.company} type="button" aria-current={current === i ? 'step' : undefined} style={{ '--i': i } as CSSProperties} onClick={() => goTo(i)}>
                  <strong>{job.company}</strong>
                  <span>{job.period}</span>
                </button>
              ))}
              <span className="time-spark" aria-hidden="true" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Experience;
