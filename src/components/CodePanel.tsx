import { useLayoutEffect, useRef } from 'react';
import { Terminal } from 'lucide-react';
import { arrive } from '@/lib/arrive';
import { useReducedMotion } from '@/lib/motion';
import { typeOut } from '@/lib/typing';

const codeLines = [
  [{ t: '// developer.js — Sainath Gandhe', c: '#98a1af' }],
  [],
  [{ t: 'const ', c: '#a9a6f0' }, { t: 'profile', c: '#d5dbe5' }, { t: ' = {', c: '#bcc5d3' }],
  [{ t: "  name", c: '#86a8ff' }, { t: ': ', c: '#bcc5d3' }, { t: "'Sainath Gandhe'", c: '#8fcfd8' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "  role", c: '#86a8ff' }, { t: ': ', c: '#bcc5d3' }, { t: "'Full Stack Engineer'", c: '#8fcfd8' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "  now", c: '#86a8ff' }, { t: ': ', c: '#bcc5d3' }, { t: "'Software Dev Engineer, Amazon'", c: '#8fcfd8' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "  location", c: '#86a8ff' }, { t: ': ', c: '#bcc5d3' }, { t: "'Boston, MA'", c: '#8fcfd8' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "  skills", c: '#86a8ff' }, { t: ': [', c: '#bcc5d3' }],
  [{ t: "    ", c: '#bcc5d3' }, { t: "'Java'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'Python'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'TypeScript'", c: '#8fcfd8' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "    ", c: '#bcc5d3' }, { t: "'React'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'Node.js'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'AWS'", c: '#8fcfd8' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "    ", c: '#bcc5d3' }, { t: "'Kotlin'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'Swift'", c: '#8fcfd8' }],
  [{ t: "  ]", c: '#bcc5d3' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "  attributes", c: '#86a8ff' }, { t: ': {', c: '#bcc5d3' }],
  [{ t: "    hardworker", c: '#86a8ff' }, { t: ': ', c: '#bcc5d3' }, { t: 'true', c: '#a9a6f0' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "    problemSolver", c: '#86a8ff' }, { t: ': ', c: '#bcc5d3' }, { t: 'true', c: '#a9a6f0' }, { t: ',', c: '#bcc5d3' }],
  [{ t: "    yearsExp", c: '#86a8ff' }, { t: ': ', c: '#bcc5d3' }, { t: "'2+'", c: '#8fcfd8' }],
  [{ t: "  }", c: '#bcc5d3' }],
  [{ t: '};', c: '#bcc5d3' }],
  [],
  [{ t: 'const ', c: '#a9a6f0' }, { t: 'stack', c: '#d5dbe5' }, { t: ' = {', c: '#bcc5d3' }],
  [{ t: "  frontend", c: '#86a8ff' }, { t: ': [', c: '#bcc5d3' }, { t: "'React'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'Next.js'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'Vue'", c: '#8fcfd8' }, { t: '],', c: '#bcc5d3' }],
  [{ t: "  backend", c: '#86a8ff' }, { t: ': [', c: '#bcc5d3' }, { t: "'FastAPI'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'Express'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'Spring'", c: '#8fcfd8' }, { t: '],', c: '#bcc5d3' }],
  [{ t: "  ai", c: '#86a8ff' }, { t: ': [', c: '#bcc5d3' }, { t: "'LangChain'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'OpenAI'", c: '#8fcfd8' }, { t: ', ', c: '#bcc5d3' }, { t: "'LangGraph'", c: '#8fcfd8' }, { t: '],', c: '#bcc5d3' }],
  [{ t: '};', c: '#bcc5d3' }],
  [],
  [{ t: 'const ', c: '#a9a6f0' }, { t: 'hire', c: '#d5dbe5' }, { t: ' = (', c: '#bcc5d3' }, { t: 'dev', c: '#d5dbe5' }, { t: ') => {', c: '#bcc5d3' }],
  [{ t: '  ', c: '#bcc5d3' }, { t: 'return ', c: '#a9a6f0' }, { t: 'dev', c: '#d5dbe5' }, { t: '.attributes.hardworker', c: '#bcc5d3' }],
  [{ t: '    ? ', c: '#bcc5d3' }, { t: '"hired"', c: '#8fcfd8' }, { t: ' : ', c: '#bcc5d3' }, { t: '"pass"', c: '#8fcfd8' }, { t: ';', c: '#bcc5d3' }],
  [{ t: '};', c: '#bcc5d3' }],
];

const source = codeLines.map(line => line.map(token => token.t).join('')).join('\n');

/** Types itself whenever it comes into view. The whole text is there for screen readers from the start. */
const CodePanel = () => {
  const ref = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();

  useLayoutEffect(() => {
    if (calm) return;
    const panel = ref.current!, lines = [...panel.querySelectorAll<HTMLElement>('.code-text')];
    let typing = typeOut(lines);
    const leave = arrive(panel, '-35%', () => typing.start(() => { panel.dataset.typed = ''; }), () => {
      typing.stop();
      delete panel.dataset.typed;
      typing = typeOut(lines);
    });
    return () => {
      leave();
      typing.stop();
    };
  }, [calm]);

  return (
    <div ref={ref} className="code">
      <div className="code-bar"><Terminal size={14} aria-hidden="true" />developer.js</div>
      <pre className="sr-only"><code>{source}</code></pre>
      <div className="code-lines" aria-hidden="true">
        {codeLines.map((line, i) => (
          <div key={i}>
            <span className="code-number">{i + 1}</span>
            <span className="code-text">
              {line.map((token, t) => <span key={t} style={{ color: token.c }}>{token.t}</span>)}
            </span>
          </div>
        ))}
        <p className="code-result"><span>&gt;</span> hire(profile) <b>"hired"</b></p>
      </div>
    </div>
  );
};

export default CodePanel;
