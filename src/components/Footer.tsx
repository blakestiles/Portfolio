import { ArrowUp } from 'lucide-react';
import Reveal from '@/components/Reveal';
import Wordmark from '@/components/Wordmark';
import { profile } from '@/data/profile';

const Footer = () => (
  <footer className="footer">
    <div className="footer-name"><Wordmark text={profile.name} /></div>
    <div data-shore>
      <Reveal className="footer-foot" margin="0px">
        <div className="footer-end">
          <p>© {new Date().getFullYear()} {profile.name}. All rights reserved.</p>
          <p>{profile.location}</p>
          <a href="#hero" className="to-top">Back to top<ArrowUp size={16} aria-hidden="true" /></a>
        </div>
      </Reveal>
    </div>
  </footer>
);

export default Footer;
