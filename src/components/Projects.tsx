import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, LayoutGrid, Rows3 } from 'lucide-react';
import { featuredProjects } from '@/data/projects';
import { profile } from '@/data/profile';
import CaseStudy from '@/components/CaseStudy';
import Kinetic from '@/components/Kinetic';
import Reveal from '@/components/Reveal';
import ProjectShowcase, { ProjectGrid } from '@/components/ProjectShowcase';
import { withTransition } from '@/lib/transition';

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'AI / LLM', value: 'ai' },
  { label: 'Full Stack', value: 'fullstack' },
  { label: 'Research', value: 'research' },
] as const;
type FilterValue = typeof FILTERS[number]['value'];

const Projects = () => {
  const [filter, setFilter] = useState<FilterValue>('all');
  const [grid, setGrid] = useState(false);
  const shown = useMemo(() => (filter === 'all' ? featuredProjects : featuredProjects.filter(p => p.category === filter)), [filter]);

  // the lit pill glides to the filter that was chosen
  const filters = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const on = filters.current!.querySelector<HTMLElement>('[aria-pressed="true"]')!;
      filters.current!.style.setProperty('--at', `translate(${on.offsetLeft - 16}px, ${on.offsetTop}px)`);
      filters.current!.style.setProperty('--wide', `${on.offsetWidth + 32}px`);
    };
    place();
    const sizes = new ResizeObserver(place);
    sizes.observe(filters.current!);
    return () => sizes.disconnect();
  }, [filter]);

  return (
    <section id="projects" className="work" data-world="gallery" data-turn>
      <Reveal className="column opener">
        <h2 className="display"><Kinetic text="Featured Projects" /></h2>
        <div className="work-controls rise">
          <div ref={filters} role="group" aria-label="Filter projects" className="filters">
            {FILTERS.map(f => (
              <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => withTransition(() => setFilter(f.value))}>{f.label}{' '}<small>{f.value === 'all' ? featuredProjects.length : featuredProjects.filter(p => p.category === f.value).length}</small></button>
            ))}
          </div>
          <button type="button" className="btn btn-small" onClick={() => withTransition(() => setGrid(!grid))}>
            {grid ? <Rows3 size={16} aria-hidden="true" /> : <LayoutGrid size={16} aria-hidden="true" />}
            {grid ? 'Show in 3D' : 'Show as grid'}
          </button>
        </div>
      </Reveal>

      {grid ? <ProjectGrid projects={shown} /> : <ProjectShowcase key={filter} projects={shown} />}

      <CaseStudy />

      <div className="column work-more">
        <a href={profile.github} target="_blank" rel="noopener noreferrer" className="text-link">
          All repositories on GitHub<ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
};

export default Projects;
