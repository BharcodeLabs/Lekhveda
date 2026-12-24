import { Mail, ArrowRight } from 'lucide-react';

export default function SupportNudge({ invoiceCount = 0, onOpen }) {
  if (!invoiceCount) return null;
  return (
    <section className="glass-panel lekhveda-help-nudge" aria-label="Lekhveda help">
      <span className="lekhveda-help-nudge-mark">L</span>
      <div className="lekhveda-help-nudge-copy">
        <strong>Need a hand with Lekhveda?</strong>
        <span>Get product help from Bharcode Labs or explore the Support & About page.</span>
      </div>
      <a className="btn btn-secondary" href="mailto:Bharcodelabs@outlook.in?subject=Lekhveda%20Support"><Mail size={14} /> Email support</a>
      {onOpen && <button type="button" className="btn btn-primary" onClick={onOpen}>Support & About <ArrowRight size={14} /></button>}
    </section>
  );
}
