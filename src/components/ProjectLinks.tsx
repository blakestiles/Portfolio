import { ExternalLink, FileText, Github } from 'lucide-react';
import type { Project } from '@/data/projects';

const KINDS = [
  { key: 'live', label: 'Live', text: 'Open live site', Icon: ExternalLink },
  { key: 'code', label: 'Code', text: 'View code', Icon: Github },
  { key: 'paper', label: 'Paper', text: 'Read paper', Icon: FileText },
] as const;

const ProjectLinks = ({ project }: { project: Project }) => (
  <>
    {KINDS.map(({ key, label, text, Icon }) => project.links[key] && (
      <a
        key={key}
        href={project.links[key]}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${text}, ${label}: ${project.title}`}
        className="btn btn-small"
      >
        <Icon size={16} aria-hidden="true" />{text}
      </a>
    ))}
  </>
);

export default ProjectLinks;
