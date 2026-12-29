import React, {type ReactNode} from 'react';
import styles from './styles.module.css';

// how a control applies to one class of the framework, e.g. a FedRAMP Certification Class
type ClassRequirement = {
  class: string;
  applicable: boolean;
  level?: string;
};

type Props = {
  refCode?: string;
  name?: string;
  description?: string;
  category?: string;
  subcategory?: string;
  associatedWith?: string;
  /** requirement keyword of the control, e.g. "MUST", "SHOULD NOT" */
  requirementLevel?: string;
  /** parties the control places an obligation on */
  affects?: string[];
  /** requirement keyword per class, for frameworks whose requirements vary by class */
  classRequirements?: ClassRequirement[];
  /** description as page content, used in place of the description prop when it holds glossary terms */
  children?: ReactNode;
};

// badge tone per requirement keyword; unknown keywords fall back to the neutral tone
const LEVEL_TONES: Record<string, string> = {
  MUST: styles.must,
  'MUST NOT': styles.must,
  SHOULD: styles.should,
  'SHOULD NOT': styles.should,
  MAY: styles.may,
};

function LevelBadge({level}: {level: string}) {
  return <span className={`${styles.badge} ${LEVEL_TONES[level] ?? styles.may}`}>{level}</span>;
}

// values may contain simple markdown links; render them in place without
// pulling in a full markdown pipeline
function renderValue(value: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(value)) !== null) {
    if (m.index > last) parts.push(value.slice(last, m.index));
    parts.push(
      <a key={m.index} href={m[2]}>
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < value.length) parts.push(value.slice(last));
  return parts.length > 0 ? parts : value;
}

type TextField = 'category' | 'subcategory' | 'associatedWith';

const FIELDS: {key: TextField; label: string}[] = [
  {key: 'category', label: 'Category'},
  {key: 'subcategory', label: 'Subcategory'},
  {key: 'associatedWith', label: 'Associated With'},
];

export default function ControlMeta(props: Props) {
  const meta = FIELDS.filter(({key}) => props[key]);
  const affects = props.affects ?? [];
  const classes = props.classRequirements ?? [];
  return (
    <div className={styles.card}>
      <div className={styles.header}>
        {props.refCode && <div className={styles.refCode}>{props.refCode}</div>}
        {props.requirementLevel && <LevelBadge level={props.requirementLevel} />}
      </div>
      {props.name && <div className={styles.name}>{props.name}</div>}
      {props.children ? (
        <div className={styles.description}>{props.children}</div>
      ) : (
        props.description && (
          <div className={styles.description}>{renderValue(props.description)}</div>
        )
      )}
      {(meta.length > 0 || affects.length > 0) && (
        <div className={styles.grid}>
          {meta.map(({key, label}) => (
            <div key={key} className={styles.item}>
              <div className={styles.label}>{label}</div>
              <div className={styles.value}>{renderValue(props[key] as string)}</div>
            </div>
          ))}
          {affects.length > 0 && (
            <div className={styles.item}>
              <div className={styles.label}>Applies To</div>
              <div className={styles.chips}>
                {affects.map((party) => (
                  <span key={party} className={styles.chip}>
                    {party}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {classes.length > 0 && (
        <div className={styles.classes}>
          <div className={styles.label}>Requirement By Class</div>
          <div className={styles.classList}>
            {classes.map((entry) => (
              <div
                key={entry.class}
                className={`${styles.classItem} ${entry.applicable ? '' : styles.notApplicable}`}
              >
                <span className={styles.className}>Class {entry.class}</span>
                {entry.applicable && entry.level ? (
                  <LevelBadge level={entry.level} />
                ) : (
                  <span className={`${styles.badge} ${styles.none}`}>
                    {entry.applicable ? 'Applies' : 'Not Applicable'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
