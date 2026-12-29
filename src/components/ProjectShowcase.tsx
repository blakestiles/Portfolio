import { useEffect, useRef, useState, type FocusEvent } from 'react';
import { featuredProjects, type Project } from '@/data/projects';
import Reveal from '@/components/Reveal';
import Tilt from '@/components/Tilt';
import { Chips, ProjectTitle } from '@/components/ProjectTitle';
import ProjectPicture from '@/components/ProjectPicture';
import { openCase } from '@/lib/caseStudy';
import { orbitView } from '@/scene/orbit';

const caseLabel = (project: Project) => `${project.caseStudy ? 'Case study' : 'Details'}: ${project.title}`;

export const ProjectGrid = ({ projects }: { projects: Project[] }) => (
  <div className="sheet">
    <ul className="column project-grid">
      {projects.map(p => (
        <li key={p.id}><Reveal margin="-12%"><div className="unfold">
          <button type="button" className="case-open" aria-haspopup="dialog" aria-label={caseLabel(p)} onClick={e => openCase(p.id, e.currentTarget)}>
            <Tilt className="project-art"><ProjectPicture project={p} /></Tilt>
          </button>
          <ProjectTitle project={p} />
          <p>{p.summary}</p>
          <Chips project={p} />
        </div></Reveal></li>
      ))}
    </ul>
  </div>
);

/** Tab can land on a project whose text is still away; bring the page to where it stands. */
const showFocused = ({ currentTarget: door }: FocusEvent<HTMLElement>) => {
  if (door.matches(':focus-visible')) window.scrollTo({ top: door.parentElement!.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
};

/** One stretch of the page per project; the camera walks to its exhibit while the text holds still. */
const ProjectShowcase = ({ projects }: { projects: Project[] }) => {
  const [active, setActive] = useState('');
  const pressed = useRef(0);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => entries.forEach(e => {
        const id = e.target.id.replace('project-', '');
        setActive(now => (e.isIntersecting ? id : now === id ? '' : now));
      }),
      { rootMargin: '-75% 0px -25% 0px' },
    );
    // its text is pinned while a chapter reaches over both of these lines
    const pinned = (['top', 'bottom'] as const).map(edge => new IntersectionObserver(
      entries => entries.forEach(e => e.target.toggleAttribute(`data-${edge}`, e.isIntersecting)),
      { rootMargin: edge === 'top' ? '-42% 0px -57% 0px' : '-80% 0px -19% 0px' },
    ));
    const all = [observer, ...pinned];
    projects.forEach(p => all.forEach(o => o.observe(document.getElementById(`project-${p.id}`)!)));
    return () => all.forEach(o => o.disconnect());
  }, [projects]);

  return (
    <>
      <ol>
        {projects.map(p => (
          <li key={p.id} id={`project-${p.id}`} className="chapter" data-exhibit={featuredProjects.indexOf(p)}>
            <div className="chapter-stage" aria-hidden="true"><ProjectPicture project={p} /></div>
            <button
              type="button"
              className="chapter-door case-open"
              aria-haspopup="dialog"
              aria-label={caseLabel(p)}
              onFocus={showFocused}
              onPointerEnter={e => { orbitView.eager = e.pointerType === 'mouse'; }}
              onPointerLeave={() => { orbitView.eager = false; }}
              onPointerDown={e => { pressed.current = e.clientX; }}
              onClick={e => {
                // turning the model is not opening it
                if (!e.detail || Math.abs(e.clientX - pressed.current) < 6) openCase(p.id, e.currentTarget);
              }}
            />
            <div className="column chapter-text">
              <ProjectTitle project={p} />
              <p className="serif">{p.summary}</p>
              <Chips project={p} />
            </div>
          </li>
        ))}
      </ol>
      {projects.length > 1 && (
        <nav aria-label="Projects" className="exhibits" data-on={active !== ''}>
          {projects.map(p => (
            <a key={p.id} href={`#project-${p.id}`} aria-current={active === p.id ? 'true' : undefined}>{p.title.split(' – ')[0]}</a>
          ))}
        </nav>
      )}
    </>
  );
};

export default ProjectShowcase;
