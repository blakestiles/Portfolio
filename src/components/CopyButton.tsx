import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const CopyButton = ({ text, what }: { text: string; what: string }) => {
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(false), 2200);
    return () => window.clearTimeout(timer);
  }, [done]);

  return (
    <>
      <button type="button" className="copy-button" data-done={done} aria-label={`Copy ${what}`} onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true))}>
        <Copy size={18} aria-hidden="true" /><Check size={18} aria-hidden="true" />
      </button>
      <span className="copy-note" data-done={done} role="status">{done ? 'Copied' : ''}</span>
    </>
  );
};

export default CopyButton;
