import { useEffect, useRef, useState } from 'react';
import { Copy, ExternalLink, Mail } from 'lucide-react';
import { profile } from '@/data/profile';

const GMAIL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(profile.email)}`;
const ROOM = 12;

/**
 * Ways to write an email, beside whichever email link was pressed. A mailto link alone does nothing at all
 * on a computer without a mail program, so every one of them on the page opens this.
 */
const EmailMenu = () => {
  const box = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    const menu = box.current!;
    // browsers without popovers keep the plain links
    if (!('popover' in menu)) return;
    menu.popover = 'auto';
    let opener: HTMLElement | null = null;
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest<HTMLElement>('a[href^="mailto:"]');
      if (!link || menu.contains(link) || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      opener = link;
      setNote('');
      menu.showPopover();
      const at = link.getBoundingClientRect(), { offsetWidth: width, offsetHeight: height } = menu;
      const below = at.bottom + 8 + height < window.innerHeight - ROOM;
      menu.style.left = `${Math.max(ROOM, Math.min(at.left, window.innerWidth - width - ROOM))}px`;
      menu.style.top = `${below ? at.bottom + 8 : Math.max(ROOM, at.top - 8 - height)}px`;
      menu.querySelector('a')!.focus({ preventScroll: true });
    };
    const onScroll = () => { if (menu.matches(':popover-open')) menu.hidePopover(); };
    // leaving it with Tab goes on from the link that opened it, and not from the end of the page where it stands
    const onKey = (e: KeyboardEvent) => {
      const stops = menu.querySelectorAll('a, button');
      if (e.key !== 'Tab' || document.activeElement !== stops[e.shiftKey ? 0 : stops.length - 1]) return;
      if (e.shiftKey) e.preventDefault();
      menu.hidePopover();
      opener!.focus({ preventScroll: true });
    };
    menu.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      menu.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const copy = () => navigator.clipboard.writeText(profile.email).then(() => setNote('Address copied'), () => setNote('Could not copy. Please select the address above.'));

  return (
    <div ref={box} className="email-menu" role="dialog" aria-label="Send an email">
      <p>{profile.email}</p>
      <a href={GMAIL} target="_blank" rel="noopener noreferrer" onClick={() => box.current!.hidePopover()}><ExternalLink size={16} aria-hidden="true" />Write in Gmail</a>
      <a href={`mailto:${profile.email}`} onClick={() => setNote('If no mail app opens, use Gmail or copy the address.')}><Mail size={16} aria-hidden="true" />Open mail app</a>
      <button type="button" onClick={copy}><Copy size={16} aria-hidden="true" />Copy address</button>
      <p className="email-note" role="status">{note}</p>
    </div>
  );
};

export default EmailMenu;
