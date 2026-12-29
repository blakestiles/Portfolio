import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Copy, ExternalLink, FileText, Search, type LucideIcon } from 'lucide-react';
import { featuredProjects } from '@/data/projects';
import { profile } from '@/data/profile';
import { openCase } from '@/lib/caseStudy';
import { goTo } from '@/lib/goTo';

interface Command { label: string; group: string; Icon: LucideIcon; run: (from: HTMLElement) => string | void | Promise<string> }

const CHAPTERS = ['About', 'Skills', 'Experience', 'Projects', 'Contact'];
const COMMANDS: Command[] = [
  ...CHAPTERS.map(name => ({ label: name, group: 'Go to', Icon: ArrowRight, run: () => goTo(name.toLowerCase()) })),
  ...featuredProjects.map(p => ({ label: p.title.split(' – ')[0], group: 'Open project', Icon: ArrowRight, run: (from: HTMLElement) => openCase(p.id, from) })),
  { label: 'Copy email address', group: 'Do', Icon: Copy, run: () => navigator.clipboard.writeText(profile.email).then(() => `Copied ${profile.email}`, () => `Could not copy. The address is ${profile.email}`) },
  { label: 'Open résumé', group: 'Do', Icon: FileText, run: () => { window.open(profile.resume, '_blank', 'noopener'); } },
  { label: 'LinkedIn', group: 'Do', Icon: ExternalLink, run: () => { window.open(profile.linkedin, '_blank', 'noopener'); } },
  { label: 'GitHub', group: 'Do', Icon: ExternalLink, run: () => { window.open(profile.github, '_blank', 'noopener'); } },
];
const KEYS = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K';

/** "resume" has to find "résumé" */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Everything the page can do, by name. Opened from the bar or with Ctrl+K; costs nothing while it is closed. */
const CommandMenu = () => {
  const box = useRef<HTMLDialogElement>(null), button = useRef<HTMLButtonElement>(null), id = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const [note, setNote] = useState('');
  const words = plain(text).split(/\s+/).filter(Boolean);
  const found = COMMANDS.filter(c => words.every(word => plain(`${c.group} ${c.label}`).includes(word)));

  const show = () => {
    setText('');
    setAt(0);
    setNote('');
    setOpen(true);
    box.current!.showModal();
  };

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if (box.current!.open) box.current!.close();
      // a case study is a room of its own, with its own way out
      else if (!document.documentElement.dataset.case) show();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) document.getElementById(`${id}-${at}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, at, id]);

  // the page behind stays where it is; only a list too long for the window scrolls
  useEffect(() => {
    if (!open) return;
    const dialog = box.current!;
    const keep = (e: Event) => {
      const list = (e.target as Element).closest('ul');
      if (!list || list.scrollHeight <= list.clientHeight) e.preventDefault();
    };
    dialog.addEventListener('wheel', keep, { passive: false });
    dialog.addEventListener('touchmove', keep, { passive: false });
    return () => {
      dialog.removeEventListener('wheel', keep);
      dialog.removeEventListener('touchmove', keep);
    };
  }, [open]);

  const choose = async (command: Command | undefined) => {
    if (!command) return;
    if (command.group !== 'Do') box.current!.close();
    const said = await command.run(button.current!);
    if (said) setNote(said);
    else box.current?.close();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: found.length - 1, PageUp: 0, PageDown: found.length - 1 }[e.key];
    if (to !== undefined && found.length) {
      e.preventDefault();
      setAt((to + found.length) % found.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(found[at]);
    }
  };

  return (
    <>
      <button ref={button} type="button" className="command-open" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" aria-label="Search and commands" title={`Search and commands (${KEYS})`} onClick={show}>
        <Search size={18} aria-hidden="true" />
      </button>
      <dialog ref={box} className="command" aria-label="Search and commands" onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {open && (
          <div className="command-body">
            <label className="command-field">
              <Search size={18} aria-hidden="true" />
              <input
                autoFocus
                role="combobox"
                aria-label="Find a chapter, a project or an action"
                aria-expanded="true"
                aria-controls={`${id}-list`}
                aria-activedescendant={found.length ? `${id}-${at}` : undefined}
                aria-autocomplete="list"
                autoComplete="off"
                spellCheck={false}
                placeholder="Where to?"
                value={text}
                onChange={e => { setText(e.target.value); setAt(0); setNote(''); }}
                onKeyDown={onKeyDown}
              />
              <kbd aria-hidden="true">Esc</kbd>
            </label>
            {/* the field keeps the focus: the arrows and Enter work from there */}
            <ul id={`${id}-list`} role="listbox" aria-label="Results" tabIndex={-1} onMouseDown={e => e.preventDefault()}>
              {found.map((command, i) => (
                <li key={command.label} id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => choose(command)}>
                  <command.Icon size={16} aria-hidden="true" /><span>{command.label}</span><small>{command.group}</small>
                </li>
              ))}
            </ul>
            <p className="command-note" role="status">{note || (found.length ? '' : 'Nothing by that name.')}</p>
          </div>
        )}
      </dialog>
    </>
  );
};

export default CommandMenu;
