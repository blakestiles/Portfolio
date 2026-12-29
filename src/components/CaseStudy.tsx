import { useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { featuredProjects } from '@/data/projects';
import ProjectLinks from '@/components/ProjectLinks';
import ProjectPicture from '@/components/ProjectPicture';
import { Chips } from '@/components/ProjectTitle';
import { caseOpener, closeCase, openCase, useOpenCase } from '@/lib/caseStudy';
import { lastSeen, morphHome, morphIn } from '@/lib/morph';
import { dive } from '@/scene/orbit';

/** The inside of a project. The scene flies into its screen while this opens over it. */
const CaseStudy = () => {
  const id = useOpenCase();
  const box = useRef<HTMLDialogElement>(null), turning = useRef<Animation | null>(null);
  const place = featuredProjects.findIndex(p => p.id === id);
  // the last one stays drawn while the dialog fades, and tells the title where to fly home from
  const shown = useRef(0);
  if (place >= 0) shown.current = place;
  const project = featuredProjects[shown.current];

  useLayoutEffect(() => {
    const dialog = box.current!, root = document.documentElement;
    dive.at = id ? place : null;
    dive.wake();
    if (!id) return;
    root.dataset.case = 'open';
    const title = dialog.querySelector('h2')!;
    if (dialog.open) delete dialog.dataset.morph;
    else {
      delete dialog.dataset.turn;
      const card = caseOpener(id)?.closest('li');
      dialog.showModal();
      dialog.toggleAttribute('data-morph', morphIn(card?.querySelector('.project-name'), title));
      morphIn(card?.querySelector('.project-picture'), dialog.querySelector<HTMLElement>('.case-window')!, 'box');
    }
    dialog.scrollTop = 0;
    title.focus({ preventScroll: true });
    return () => {
      delete root.dataset.case;
    };
  }, [id, place]);

  useEffect(() => {
    if (!id) return;
    const dialog = box.current!;
    return () => {
      // a turned page would stay blank if this case is opened again
      turning.current?.cancel();
      // runs when the last case closes, and between two cases, where the dialog stays up
      window.setTimeout(() => {
        if (document.documentElement.dataset.case) return;
        const seen = lastSeen(dialog.querySelector('h2')!);
        dialog.close();
        const from = caseOpener(id);
        // opened from a link, or browsed on to another project: come out where that project stands
        const top = from?.getBoundingClientRect().top ?? 0;
        if (top < 0 || top > window.innerHeight) from?.scrollIntoView({ block: 'center', behavior: 'instant' });
        from?.focus({ preventScroll: true });
        morphHome(seen, from?.closest('li')?.querySelector<HTMLElement>('.project-name'));
      });
    };
  }, [id]);

  /** the text is turned over like a page, with the next case on the back of it */
  const turnTo = async (to: string) => {
    const page = box.current!.querySelector<HTMLElement>('.case-text')!;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      box.current!.dataset.turn = '';
      turning.current = page.animate({ opacity: [1, 0], transform: ['perspective(1600px)', 'perspective(1600px) rotateY(-78deg)'] }, { duration: 420, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)', fill: 'forwards' });
      try {
        await turning.current.finished;
      } catch {
        // called off: the case was closed while its page was turning
        return;
      }
    }
    openCase(to, null);
  };

  const next = featuredProjects[(shown.current + 1) % featuredProjects.length];

  return (
    <dialog
      ref={box}
      className="case"
      aria-labelledby="case-title"
      onCancel={e => { e.preventDefault(); closeCase(); }}
    >
      <div className="case-bars" aria-hidden="true"><i /><i /></div>
      <div key={project.id} className="case-body">
        <div className="case-window" aria-hidden={!project.media}><ProjectPicture project={project} /></div>
        <button type="button" className="btn btn-small case-back" onClick={closeCase}>
          <ArrowLeft size={16} aria-hidden="true" />Back to all work
        </button>
        <article className="case-text">
          <h2 id="case-title" className="project-title" tabIndex={-1}>{project.title.split(' – ')[0]}</h2>
          <p className="serif">{project.summary}</p>
          {!project.caseStudy?.result && <p className="copy">{project.detail}</p>}
          {project.caseStudy && (
            <>
              <section>
                <h3>The problem</h3>
                <p>{project.caseStudy.problem}</p>
              </section>
              <section>
                <h3>What was built</h3>
                <ul className="case-built">{project.caseStudy.built.map(line => <li key={line}>{line}</li>)}</ul>
              </section>
              {project.caseStudy.result && (
                <section>
                  <h3>The result</h3>
                  <p>{project.caseStudy.result}</p>
                </section>
              )}
            </>
          )}
          <Chips project={project} />
          <div className="project-links">
            <ProjectLinks project={project} />
            <button type="button" className="btn btn-small" onClick={() => turnTo(next.id)}>
              Next: {next.title.split(' – ')[0]}<ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="case-note">{project.media ? `On the screen: ${project.media.alt}` : 'The picture is an illustration, not a view of the product.'}</p>
        </article>
      </div>
    </dialog>
  );
};

export default CaseStudy;
