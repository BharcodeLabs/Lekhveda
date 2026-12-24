import { Mail, Github, BookOpen, ShieldCheck, Sparkles, ExternalLink } from 'lucide-react';
import PageHeader from './PageHeader';

const REPO = 'https://github.com/BharcodeLabs/Lekhveda';
const SUPPORT_EMAIL = 'Bharcodelabs@outlook.in';

function SupportTile({ icon: Icon, title, description, href, action }) {
  const external = !href.startsWith('mailto:');
  return (
    <a className="glass-panel lekhveda-support-tile" href={href} target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}>
      <span className="lekhveda-support-icon"><Icon size={20} /></span>
      <span className="lekhveda-support-copy">
        <strong>{title}</strong>
        <span>{description}</span>
        <small>{action} <ExternalLink size={12} /></small>
      </span>
    </a>
  );
}

export default function SupportView() {
  return (
    <div className="dashboard-container lekhveda-about">
      <PageHeader title="Support & About" subtitle="Help, product information and contact details for your Lekhveda workspace."
        help={{ title: 'Support & About', doc: 'support' }} />
      <section className="glass-panel lekhveda-about-hero">
        <div className="lekhveda-about-brand">
          <img className="lekhveda-about-mark" src="/favicon.svg" alt="" />
          <span><strong>Lekhveda</strong><small>BY BHARCODE LABS</small></span>
        </div>
        <div className="lekhveda-about-copy">
          <span className="lekhveda-eyebrow"><Sparkles size={13} /> BUSINESS WORKSPACE</span>
          <h2>Clarity for every part of your business.</h2>
          <p>Lekhveda brings billing, GST workflows, inventory, purchases, expenses and business reporting into one organised workspace.</p>
        </div>
        <div className="lekhveda-about-foot"><ShieldCheck size={15} /> Product and platform support by Bharcode Labs</div>
      </section>
      <div className="lekhveda-support-grid">
        <SupportTile icon={Mail} title="Email support" description="Send a question, report a problem or request help with your workspace." href={`mailto:${SUPPORT_EMAIL}?subject=Lekhveda%20Support`} action={SUPPORT_EMAIL} />
        <SupportTile icon={Github} title="Source code & updates" description="Explore the project, review releases and follow development." href={REPO} action="Open GitHub repository" />
        <SupportTile icon={BookOpen} title="Documentation" description="Read setup guidance and learn how to use Lekhveda features." href={`${REPO}#readme`} action="Read project guide" />
      </div>
      <p className="lekhveda-about-note">Lekhveda is developed by Bharcode Labs. For security, never share your password, session secret or data token over email or in a public issue.</p>
    </div>
  );
}
