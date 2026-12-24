// A lightweight product-feedback prompt. No third-party payment links or donation requests.
import { useEffect, useRef, useState } from 'react';
import { Mail, Github, X } from 'lucide-react';
import { readAsk, writeAsk, askDue } from '../utils/weeklyAsk';
import { isPcPage } from '../utils/share';

const BUSY = '.modal-overlay, [role="dialog"], [aria-modal="true"], .app-lock-screen';
const REPO = 'https://github.com/BharcodeLabs/Lekhveda';
const EMAIL = 'Bharcodelabs@outlook.in';

export default function WeeklyAsk() {
  const [shown, setShown] = useState(false);
  const firstBtn = useRef(null);
  useEffect(() => {
    if (!isPcPage() || !askDue(readAsk())) return undefined;
    let timer;
    const tryShow = () => {
      if (!askDue(readAsk())) return;
      if (document.querySelector(BUSY)) { timer = setTimeout(tryShow, 2000); return; }
      writeAsk({ ...readAsk(), shownOn: new Date().toISOString().slice(0, 10) });
      setShown(true);
    };
    timer = setTimeout(tryShow, 3000);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => { if (shown) firstBtn.current?.focus(); }, [shown]);
  if (!shown) return null;
  const close = () => setShown(false);
  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <section className="modal-content weekly-ask lekhveda-feedback" role="dialog" aria-modal="true" aria-labelledby="lekhveda-feedback-title"
        onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } }} style={{ maxWidth: 470 }}>
        <div className="lekhveda-feedback-mark">L</div>
        <h2 id="lekhveda-feedback-title">How is Lekhveda working for you?</h2>
        <p>Share feedback, report an issue or follow product updates. Your feedback helps shape the next release.</p>
        <div className="lekhveda-feedback-actions">
          <a ref={firstBtn} className="btn btn-primary" href={`mailto:${EMAIL}?subject=Lekhveda%20Feedback`}><Mail size={15} /> Send feedback</a>
          <a className="btn btn-secondary" href={REPO} target="_blank" rel="noopener noreferrer"><Github size={15} /> View project</a>
        </div>
        <button type="button" className="btn btn-secondary" onClick={close}><X size={14} /> Later</button>
      </section>
    </div>
  );
}
