import type { ReactNode } from 'react';
import Icon from '../HomepageFeatures/Icon';
import '../../css/homepage.css';

export type AreaLink = {
  label: string;
  href: string;
};

export type AreaCard = {
  key: string;
  href: string;
  title: string;
  description: string;
  art: ReactNode;
  badge?: ReactNode;
  links?: AreaLink[];
};

// Grid of large linked cards with an art panel, title, description, and optional link rows
export default function AreaCards({ cards }: { cards: AreaCard[] }) {
  return (
    <div data-dl-grid="areas" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
      {cards.map((card) => (
        <div key={card.key} className="dlCard" style={{ position: 'relative' }}>
          {card.badge && <span style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 1 }}>{card.badge}</span>}
          <a href={card.href} className="dlCardMain">
            {card.art}
            <span style={{ display: 'flex', flexDirection: 'column', gap: '9px', padding: card.links ? '20px 22px 0' : '20px 22px 22px' }}>
              <span style={{ fontFamily: '\'Outfit\', sans-serif', fontSize: '18px', fontWeight: '600', color: 'var(--dl-fg)' }}>{card.title}</span>
              <span style={{ fontSize: '14.5px', lineHeight: '1.5', color: 'var(--dl-fg2)', textWrap: 'pretty' }}>{card.description}</span>
            </span>
          </a>
          {card.links && (
            <span style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: 'auto', padding: '12px 22px 22px' }}>
              {card.links.map((link) => (
                <a key={link.label} href={link.href} className="dlLink">
                  <Icon n="chevron-right" style={{ color: 'currentColor', width: '14px', height: '14px' }} />
                  {link.label}
                </a>
              ))}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

// Art panel showing a single large icon, for cards without an illustration
export function IconArt({ children }: { children: ReactNode }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '120px', background: 'var(--dl-panel)', borderBottom: '1px solid var(--dl-line)', color: 'var(--dl-accent)' }}>
      {children}
    </span>
  );
}
