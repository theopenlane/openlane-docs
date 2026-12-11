import type {ReactNode} from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

// Terminal window chrome that follows the site theme, with an optional action in the title bar
export default function TerminalWindow({
  title,
  action,
  className,
  children,
  'aria-hidden': ariaHidden,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
  'aria-hidden'?: boolean | 'true' | 'false';
}): ReactNode {
  return (
    <div className={clsx(styles.window, className)} aria-hidden={ariaHidden}>
      <div className={styles.titleBar}>
        <span className={styles.dots}>
          <i />
          <i />
          <i />
        </span>
        <span className={styles.title}>{title}</span>
        <span className={styles.action}>{action}</span>
      </div>
      {children}
    </div>
  );
}
