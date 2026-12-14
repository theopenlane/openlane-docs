import type {ReactNode} from 'react';
import {Pencil, Plus, Search} from 'lucide-react';
import {
  BadgeAlertIcon,
  BriefcaseBusinessIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  FingerprintIcon,
  GaugeIcon,
  LayersIcon,
  SlidersHorizontalIcon,
} from '@theopenlane/animated-icons';
import CountBadge from '@site/src/components/CountBadge';
import ExpandAll from '@site/src/components/ExpandAll';
import styles from './styles.module.css';

// read looks only, add creates new records or files, edit changes records that already exist
export type McpToolAction = 'read' | 'add' | 'edit';

export type McpTool = {
  title: string;
  description: string;
  action: McpToolAction;
};

const actions: Record<McpToolAction, {label: string; icon: ReactNode}> = {
  read: {label: 'Read only', icon: <Search size={14} />},
  add: {label: 'Adds records or files', icon: <Plus size={14} />},
  edit: {label: 'Changes existing records', icon: <Pencil size={14} />},
};

function ActionIcon({action}: {action: McpToolAction}): ReactNode {
  return (
    <span className={styles.icon} title={actions[action].label} aria-label={actions[action].label}>
      {actions[action].icon}
    </span>
  );
}

// Console nav icon for each tool group's object type
const groupIcons: Record<string, typeof LayersIcon> = {
  'Controls and frameworks': SlidersHorizontalIcon,
  Evidence: FingerprintIcon,
  Policies: FileTextIcon,
  Risks: GaugeIcon,
  Tasks: ClipboardCheckIcon,
  Vendors: BriefcaseBusinessIcon,
  Vulnerabilities: BadgeAlertIcon,
};

// Tool group label: object icon, name, and tool count
export function McpToolGroup({title, count}: {title: string; count: number}): ReactNode {
  const Icon = groupIcons[title] ?? LayersIcon;
  return (
    <span className={styles.group}>
      <Icon size={18} trigger="summary" />
      {title}
      <CountBadge count={count} />
    </span>
  );
}

// Legend for the tool list icons
export function McpToolKey({defaultExpanded = false}: {defaultExpanded?: boolean}): ReactNode {
  return (
    <div className={styles.key}>
      {(Object.keys(actions) as McpToolAction[]).map((action) => (
        <span key={action} className={styles.keyItem}>
          <ActionIcon action={action} />
          {actions[action].label}
        </span>
      ))}
      <span className={styles.keyAction}>
        <ExpandAll defaultExpanded={defaultExpanded} />
      </span>
    </div>
  );
}

// Two-line rows of MCP tools: name, then description, with an icon for what the tool does to your data
export default function McpToolList({tools}: {tools: McpTool[]}): ReactNode {
  return (
    <div className={styles.list}>
      {tools.map((tool) => (
        <div key={tool.title} className={styles.row}>
          <ActionIcon action={tool.action} />
          <span className={styles.text}>
            <span className={styles.title}>{tool.title}</span>
            <span className={styles.description}>{tool.description}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
