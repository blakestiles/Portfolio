import type { Project } from '@/data/projects';

/** "Name – what it is" set on two levels */
export const ProjectTitle = ({ project }: { project: Project }) => {
  const [name, kind] = project.title.split(' – ');
  return (
    <h3 className="project-title">
      <span className="project-name">{name}</span> {project.badge && <span className="project-badge">{project.badge}</span>}{' '}
      {kind && <small>{kind}</small>}
    </h3>
  );
};

export const Chips = ({ project }: { project: Project }) => (
  <ul className="chips">
    {project.tags.map(tag => <li key={tag}>{tag}</li>)}
  </ul>
);
