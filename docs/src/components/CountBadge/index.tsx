import type {ReactNode} from 'react';
import styles from './styles.module.css';

// A number in a filled circle, such as the item count next to a heading
export default function CountBadge({count}: {count: number}): ReactNode {
  return <span className={styles.count}>{count}</span>;
}
