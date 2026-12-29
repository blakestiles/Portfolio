import { useEffect } from 'react';
import About from '@/components/About';
import Contact from '@/components/Contact';
import EmailMenu from '@/components/EmailMenu';
import Experience from '@/components/Experience';
import Footer from '@/components/Footer';
import Hero from '@/components/Hero';
import Navbar from '@/components/Navbar';
import Projects from '@/components/Projects';
import Sculpture from '@/components/Sculpture';
import Skills from '@/components/Skills';
import { markNear } from '@/lib/near';
import { answerPress } from '@/lib/pointer';
import { focusSection, goTo, placeOf } from '@/lib/goTo';
import { TAKEOVER } from '@/lib/motion';

// Start at the top on every load, unless the address names a section. Asking the browser not to restore the old position is free;
// scrolling there by hand would force a layout of the whole page before the first paint.
window.history.scrollRestoration = 'manual';
window.addEventListener('load', () => window.setTimeout(() => { window.history.scrollRestoration = 'auto'; }), { once: true });

const followHashLink = (event: MouseEvent) => {
  const id = (event.target as Element).closest('a[href^="#"]')?.getAttribute('href')!.slice(1);
  if (!id || !document.getElementById(id)) return;
  event.preventDefault();
  goTo(id);
};

/** Opens the page at the section in its address. Fonts and the 3D change the layout, so it stays there until the visitor takes over. */
const openAtHash = () => {
  const target = document.getElementById(window.location.hash.slice(1));
  if (!target) return;
  focusSection(target);
  const layout = new ResizeObserver(() => window.scrollTo({ top: placeOf(target), behavior: 'instant' }));
  layout.observe(document.body);
  const stop = () => {
    layout.disconnect();
    TAKEOVER.forEach(type => window.removeEventListener(type, stop));
  };
  TAKEOVER.forEach(type => window.addEventListener(type, stop, { passive: true }));
  return stop;
};

const App = () => {
  useEffect(openAtHash, []);
  useEffect(answerPress, []);
  useEffect(markNear, []);
  useEffect(() => {
    document.addEventListener('click', followHashLink);
    return () => document.removeEventListener('click', followHashLink);
  }, []);

  return (
    <div className="page">
      <Sculpture />
      <Navbar />
      <main>
        <Hero />
        <About />
        <Skills />
        <Experience />
        <Projects />
        <div data-world="horizon">
          <Contact />
          <Footer />
        </div>
      </main>
      <EmailMenu />
    </div>
  );
};

export default App;
