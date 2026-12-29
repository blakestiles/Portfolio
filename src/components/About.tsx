import type { CSSProperties } from 'react';
import CodePanel from '@/components/CodePanel';
import Kinetic from '@/components/Kinetic';
import Reel from '@/components/Reel';
import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import { profile } from '@/data/profile';

const stats = [
  { value: '2+', label: 'Years of experience' },
  { value: '5+', label: 'Projects built' },
  { value: '5', label: 'Companies' },
  { value: '2×', label: 'YC projects' },
];

const education = [
  {
    degree: 'Master of Science in Computer Science',
    institution: 'California State University, Fullerton',
    period: 'Aug 2024 - Aug 2026',
    gpa: '3.9/4.0',
    coursework: ['Artificial Intelligence', 'Database Management Systems', 'Algorithms', 'Advanced Computer Networking'],
  },
  {
    degree: 'Bachelor of Engineering in Computer Science',
    institution: 'The National Institute of Engineering, Mysuru',
    period: 'Aug 2019 - Aug 2023',
    gpa: '3.5/4.0',
    coursework: ['Operating Systems', 'Cloud Computing', 'Computer Networks', 'System Design', 'Software Engineering'],
  },
];

const order = (n: number) => ({ '--n': n }) as CSSProperties;

/** the photo is covered by blocks that turn away one after another, from the lower left */
const COLUMNS = 3, ROWS = 4;
const shutters = Array.from({ length: COLUMNS * ROWS }, (_, i) => (i % COLUMNS) + ROWS - 1 - Math.floor(i / COLUMNS));

const About = () => (
  <section id="about" data-world="stair">
    <Reveal className="column opener">
      <h2 className="display"><Kinetic text="About me" /></h2>
      <Words text="A passionate software engineer focused on creating impactful solutions" />
    </Reveal>

    <div className="sheet about-sheet">
      <Reveal className="column about-me">
        <div className="portrait">
          <div className="portrait-glass">
            <img src={profile.photo} alt={`Portrait of ${profile.name}`} width={800} height={1231} decoding="async" />
            <div className="shutters" aria-hidden="true">{shutters.map((n, i) => <i key={i} style={order(n)} />)}</div>
          </div>
        </div>
        <div className="about-info">
          <div className="rise">
            <h3 className="about-name">{profile.name}</h3>
            <p className="about-role">{profile.role}<span>Now at Amazon</span><span>{profile.location}</span></p>
          </div>
          <p className="copy rise" style={order(1)}>
            My passion lies in contributing to large-scale, real-time systems by solving scalability bottlenecks, optimizing services, and deploying impactful features. I thrive in dynamic environments where collaboration and continuous learning are emphasized.
          </p>
          <dl className="stats rise" style={order(2)}>
            {stats.map(({ value, label }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd><Reel value={value} /></dd>
              </div>
            ))}
          </dl>
          <div className="schools">
            <h3 className="sr-only">Education</h3>
            {education.map((edu, i) => (
              <article key={edu.degree} className="unfold" style={order(4 + i * 2)}>
                <h4>{edu.degree}</h4>
                <p>{edu.institution}</p>
                <p className="school-facts"><span>{edu.period}</span><span>GPA {edu.gpa}</span></p>
              </article>
            ))}
          </div>
        </div>
      </Reveal>

      <div className="column about-more">
        <Reveal>
          <h3 className="subtitle">Relevant coursework</h3>
          {education.map((edu, e) => (
            <article key={edu.degree} className="courses">
              <h4 className="rise" style={order(e * 4)}>{edu.institution}</h4>
              <ul>{edu.coursework.map((course, i) => <li key={course} className="deal" style={order(e * 4 + i + 1)}>{course}</li>)}</ul>
            </article>
          ))}
        </Reveal>
        <CodePanel />
      </div>
    </div>
  </section>
);

export default About;
