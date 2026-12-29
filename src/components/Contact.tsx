import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowUpRight, Check, Send } from 'lucide-react';
import CopyButton from '@/components/CopyButton';
import ContactAsk from '@/components/ContactAsk';
import Reveal from '@/components/Reveal';
import { profile } from '@/data/profile';
import { dive, orbitView } from '@/scene/orbit';

const FACTS = [
  { label: 'Status', value: 'Currently working, excited for new opportunities' },
  { label: 'Open to', value: 'Full-time, internships, contracts' },
  { label: 'Response time', value: 'Within 24 hours' },
  { label: 'Preferred contact', value: 'Email or LinkedIn' },
];

const METHODS = [
  { label: 'Email', value: profile.email, href: `mailto:${profile.email}` },
  { label: 'Phone', value: '714-519-7072', href: 'tel:7145197072' },
  { label: 'Location', value: profile.location, href: 'https://maps.google.com/?q=Boston,MA' },
];

/** the label follows the season: EST or EDT */
const localTime = () => {
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).formatToParts().map(p => [p.type, p.value]));
  const hour = (Number(part.hour) % 12) + (part.dayPeriod === 'PM' ? 12 : 0);
  const text = `${part.hour}:${part.minute} ${part.dayPeriod} ${part.timeZoneName}, ${hour >= 9 && hour < 22 ? 'available' : 'away'}`;
  return { text, hour, minute: Number(part.minute) };
};

type Status = 'idle' | 'sending' | 'sent' | 'failed';
const NOTES: Record<Status, string> = {
  idle: 'Your information is never shared with third parties.',
  sending: 'Sending your message...',
  sent: "Message sent! Thank you, I'll get back to you soon.",
  failed: 'Something went wrong. Please try emailing me directly.',
};

/** a field that still needs something shakes its head; the browser says what is missing */
const shake = (e: FormEvent) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  (e.target as Element).closest('label')?.animate({ transform: ['none', 'translateX(-9px)', 'translateX(7px)', 'translateX(-4px)', 'none'] }, { duration: 420, easing: 'ease-out' });
};

const Contact = () => {
  const [time, setTime] = useState(localTime);
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => {
    const timer = window.setInterval(() => setTime(localTime()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      const response = await fetch('https://formspree.io/f/xqaqyovq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!response.ok) throw new Error(`Submission failed: ${response.status}`);
      form.reset();
      setStatus('sent');
      orbitView.cheer = true;
      dive.wake();
    } catch (error) {
      console.error(error);
      setStatus('failed');
    }
  };

  return (
    <section id="contact" className="contact">
      <ContactAsk />

      <div className="sheet">
        <Reveal className="column contact-grid">
          <div>
            <ul className="methods">
              {METHODS.map(({ label, value, href }, i) => (
                <li key={label} className="unfold" style={{ '--n': i } as CSSProperties}>
                  <a href={href} target={href.startsWith('https') ? '_blank' : undefined} rel="noopener noreferrer">
                    <span>{label}</span>
                    <strong>{value}</strong>
                    <i className="arrow" aria-hidden="true"><ArrowUpRight size={20} /><ArrowUpRight size={20} /></i>
                  </a>
                  {label === 'Email' && <CopyButton text={value} what="email address" />}
                </li>
              ))}
            </ul>
            <dl className="facts rise" style={{ '--n': 3 } as CSSProperties}>
              {[...FACTS, { label: 'Local time', value: time.text }].map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{label === 'Local time' && <span className="clock" style={{ '--h': `${(time.hour % 12) * 30 + time.minute / 2}deg`, '--m': `${time.minute * 6}deg` } as CSSProperties} aria-hidden="true"><i /><i /></span>}{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <form onSubmit={onSubmit} onInvalid={shake} className="message" data-status={status}>
            <h3 className="subtitle rise">Send me a message</h3>
            <label className="rise" style={{ '--n': 1 } as CSSProperties}>
              Full name
              <input name="name" autoComplete="name" placeholder="e.g. Jane Smith" required />
            </label>
            <label className="rise" style={{ '--n': 2 } as CSSProperties}>
              Email address
              <input name="email" type="email" autoComplete="email" placeholder="e.g. jane@company.com" required />
            </label>
            <label className="rise" style={{ '--n': 3 } as CSSProperties}>
              Message
              <textarea id="message" name="message" rows={4} placeholder="What's on your mind? A project idea, job opportunity, or just saying hi..." required />
            </label>
            <button type="submit" disabled={status === 'sending'} className="btn btn-solid rise" style={{ '--n': 4 } as CSSProperties}>
              <Send size={16} aria-hidden="true" />{status === 'sending' ? 'Sending...' : 'Send message'}
            </button>
            <p className="message-note" data-status={status} role="status">{status === 'sent' && <Check size={20} aria-hidden="true" />}{NOTES[status]}</p>
          </form>
        </Reveal>
      </div>
    </section>
  );
};

export default Contact;
