import { useEffect, useRef } from 'react';
import type { Project } from '@/data/projects';

/** The project's own film or picture when the data file has one, or else a still of its drawing. */
const ProjectPicture = ({ project: { id, media } }: { project: Project }) => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const seen = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      const { paintPicture } = await import('@/scene/pictures');
      paintPicture(el, id, 3);
    }, { rootMargin: '300px' });
    seen.observe(el);
    return () => seen.disconnect();
  }, [id]);

  if (media?.kind === 'image') return <img className="project-picture" src={media.src} alt={media.alt} loading="lazy" />;
  if (media) return <video className="project-picture" src={media.src} aria-label={media.alt} controls muted loop playsInline preload="metadata" />;
  return <canvas ref={canvas} className="project-picture" width={960} height={600} aria-hidden="true" />;
};

export default ProjectPicture;
