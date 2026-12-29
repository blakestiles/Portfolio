import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Menu, X } from 'lucide-react';
import CommandMenu from '@/components/CommandMenu';
import { profile } from '@/data/profile';

const CHAPTERS = [
  { name: 'About', id: 'about', world: 'stair' },
  { name: 'Skills', id: 'skills', world: 'system' },
  { name: 'Experience', id: 'experience', world: 'passage' },
  { name: 'Projects', id: 'projects', world: 'gallery' },
  { name: 'Contact', id: 'contact', world: 'horizon' },
];
const ELSEWHERE = [
  { name: 'GitHub', href: profile.github },
  { name: 'LinkedIn', href: profile.linkedin },
];

/** a word that rolls over to a lit copy of itself under the mouse; the copy is only drawn, never read out */
const Roll = ({ text }: { text: string }) => <span className="roll" data-text={text}><span>{text}</span></span>;

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const toggle = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLElement>(null);
  const strip = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id || 'contact'); }),
      { rootMargin: '-45% 0px -54% 0px' },
    );
    ['hero', ...CHAPTERS.map(c => c.id)].forEach(id => observer.observe(document.getElementById(id)!));
    // the footer belongs to the last chapter
    observer.observe(document.querySelector('footer')!);
    return () => observer.disconnect();
  }, []);

  // the lines fill as their chapters are read
  useEffect(() => {
    const fills = CHAPTERS.map((_, i) => bar.current!.querySelector<HTMLElement>(`[data-chapter="${i}"]`)!);
    let stops: number[] = [], frame = 0;
    const draw = () => {
      frame = 0;
      let total = 0;
      fills.forEach((fill, i) => {
        const read = Math.max(0, Math.min(1, (window.scrollY - stops[i]) / (stops[i + 1] - stops[i])));
        fill.style.transform = `scaleX(${read.toFixed(2)})`;
        total += read / fills.length;
      });
      strip.current!.style.transform = `scaleX(${total.toFixed(2)})`;
    };
    const request = () => { frame ||= requestAnimationFrame(draw); };
    const layout = new ResizeObserver(() => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      stops = [...CHAPTERS.map(c => Math.min(end - 1, document.getElementById(c.id)!.getBoundingClientRect().top + window.scrollY - window.innerHeight / 2)), end];
      request();
    });
    layout.observe(document.body);
    window.addEventListener('scroll', request, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      layout.disconnect();
      window.removeEventListener('scroll', request);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggle.current!.focus();
    };
    const wide = window.matchMedia('(min-width: 768px)');
    const close = () => setOpen(false);
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', close);
    return () => {
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', close);
    };
  }, [open]);

  const chapters = (onClick?: () => void) => CHAPTERS.map(({ name, id, world }, i) => (
    <li key={id}>
      <a href={`#${id}`} aria-current={active === id ? 'location' : undefined} onClick={onClick}>
        <Roll text={name} />
        {!onClick && <i aria-hidden="true"><b className="rail-fill" data-chapter={i} /></i>}
      </a>
      {!onClick && <span className="rail-preview" style={{ '--world': `url('/images/world-${world}.webp')` } as CSSProperties} aria-hidden="true">{name}</span>}
    </li>
  ));
  const elsewhere = ELSEWHERE.map(({ name, href }) => (
    <li key={name}><a href={href} target="_blank" rel="noopener noreferrer"><Roll text={name} /></a></li>
  ));

  return (
    <header>
      <nav ref={bar} aria-label="Main" className={`nav${open ? ' is-open' : ''}`}>
        <a href="#hero" className="nav-name">{profile.name}</a>
        <ul className="nav-chapters">{chapters()}</ul>
        <ul className="nav-links">{elsewhere}</ul>
        <div className="rail-strip" aria-hidden="true">
          <b ref={strip} className="rail-fill" />
        </div>
        <CommandMenu />
        <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="btn btn-solid nav-resume">Résumé</a>
        <button
          ref={toggle}
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="nav-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(v => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        {open && (
          <div id="nav-menu" className="nav-menu">
            <ul>{chapters(() => setOpen(false))}</ul>
            <ul className="nav-menu-links">
              {elsewhere}
              <li><a href={`mailto:${profile.email}`}>Email</a></li>
            </ul>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
