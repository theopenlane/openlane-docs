import type { BookOpenIcon } from '@theopenlane/animated-icons';
import Icon from '../HomepageFeatures/Icon';
import '../../css/homepage.css';

export type QuickLink = {
  icon: typeof BookOpenIcon;
  title: string;
  description: string;
  href: string;
};

// Row of linked cards with an animated icon that plays on hover
export default function QuickLinks({ links }: { links: QuickLink[] }) {
  return (
    <div data-dl-grid="quick" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
      {links.map((q) => (
        <a key={q.title} href={q.href} className="dlQuick" style={{ color: 'inherit', textDecoration: 'none' }}>
          <span style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'var(--dl-accent-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
            <q.icon size={17} trigger="a" className="dlQuickIcon" />
          </span>
          <span style={{ flex: '1', minWidth: '0' }}>
            <span style={{ display: 'block', fontFamily: '\'Outfit\', sans-serif', fontSize: '15.5px', fontWeight: '600', color: 'var(--dl-fg)' }}>{q.title}</span>
            <span style={{ display: 'block', fontSize: '13.5px', color: 'var(--dl-fg2)' }}>{q.description}</span>
          </span>
          <Icon n="arrow-right" style={{ color: 'var(--dl-accent)' }} />
        </a>
      ))}
    </div>
  );
}
