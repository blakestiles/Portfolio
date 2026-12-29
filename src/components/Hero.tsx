import { useLayoutEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import Kinetic from '@/components/Kinetic';
import { profile } from '@/data/profile';
import { arrive } from '@/lib/arrive';

const Hero = () => {
  const [first, last] = profile.name.split(' ');
  const body = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => arrive(body.current!, '0px'), []);

  return (
    <section id="hero" className="hero" data-world="gate">
      <div ref={body} className="hero-body" data-in="">
        <h1 className="display">
          <Kinetic text={first} className="line" onLoad /> <Kinetic text={last} className="line" onLoad />
        </h1>
        <div className="hero-foot">
          <p className="serif">{profile.tagline}</p>
          <p className="hero-role">{profile.role}</p>
          <div className="hero-actions">
            <a href="#projects" className="btn btn-solid">See the work<ArrowDown size={16} aria-hidden="true" /></a>
            <a href="#contact" className="btn">Get in touch</a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
