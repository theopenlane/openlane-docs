import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import {ArrowRight, Mail} from 'lucide-react';
import styles from './styles.module.css';

// Promotional callout for a feature in closed beta, with a request-access CTA:
//
//   <BetaCallout
//     title="Ask your program questions from Claude or Cursor"
//     icon={<McpIcon size={26} />}
//     email="support@theopenlane.io"
//     subject="MCP server beta access"
//     secondary={{label: 'Connect Your Assistant', to: '/docs/api/mcp-server/connect'}}>
//     Body copy.
//   </BetaCallout>
type Props = {
  title: string;
  children: ReactNode;
  email: string;
  subject?: string;
  eyebrow?: string;
  ctaLabel?: string;
  icon?: ReactNode;
  secondary?: {label: string; to: string};
};

export default function BetaCallout({
  title,
  children,
  email,
  subject,
  eyebrow = 'Closed Beta',
  ctaLabel = 'Request Access',
  icon,
  secondary,
}: Props): ReactNode {
  const href = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
  return (
    <aside className={styles.root} data-animated-icon-trigger="">
      <div className={styles.inner}>
        {icon && (
          <div className={styles.iconTile} aria-hidden="true">
            {icon}
          </div>
        )}
        <div className={styles.content}>
          <span className={styles.eyebrow}>
            <span className={styles.pulse} aria-hidden="true" />
            {eyebrow}
          </span>
          <p className={styles.title}>{title}</p>
          <div className={styles.body}>{children}</div>
          <div className={styles.actions}>
            <a className={styles.primary} href={href}>
              <Mail size={16} aria-hidden="true" />
              {ctaLabel}
            </a>
            {secondary && (
              <Link className={styles.secondary} to={secondary.to}>
                {secondary.label}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
          <p className={styles.fine}>
            Or email <a href={href}>{email}</a>
          </p>
        </div>
      </div>
    </aside>
  );
}
