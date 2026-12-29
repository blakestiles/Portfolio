import { useState } from 'react';
import Kinetic from '@/components/Kinetic';
import Reveal from '@/components/Reveal';
import SkillSphere from '@/components/SkillSphere';
import { skillGroups } from '@/data/skills';

const Skills = () => {
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <section id="skills" className="skills" data-world="system">
      <Reveal className="skills-view">
        <SkillSphere active={picked} />
        <h2 className="display display-small"><Kinetic text="Technical skills" /></h2>
        <ul className="skill-groups">
          {skillGroups.map((group, i) => (
            <li
              key={group.title}
              className="draw"
              data-active={picked === i}
              style={{ '--tone': group.color, '--n': i } as React.CSSProperties}
            >
              <button type="button" aria-pressed={picked === i} onClick={() => setPicked(picked === i ? null : i)}>{group.title}</button>
              <ul className="skill-names">
                {group.skills.map(name => <li key={name}>{name}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
};

export default Skills;
