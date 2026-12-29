import { FileText, Mail } from 'lucide-react';
import Kinetic from '@/components/Kinetic';
import Reveal from '@/components/Reveal';
import { profile } from '@/data/profile';

const ContactAsk = () => (
  <Reveal className="column opener">
    <h2 className="display"><Kinetic text="Got something to build?" /></h2>
    <div className="ask-actions rise">
      <a href={`mailto:${profile.email}`} className="btn btn-solid">
        <Mail size={16} aria-hidden="true" />Email me
      </a>
      <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="btn">
        <FileText size={16} aria-hidden="true" />Get résumé
      </a>
    </div>
  </Reveal>
);

export default ContactAsk;
