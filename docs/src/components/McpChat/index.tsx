import type {ReactNode} from 'react';
import {Check, Wrench} from 'lucide-react';
import {MockupFrame, Badge} from '@site/src/components/ConsoleMockup';
import styles from './styles.module.css';

// Illustrative assistant exchanges with the Openlane MCP server. Replies use sample records, not real data
export type ChatTurn = {
  you: string;
  tool: string;
  reply: ReactNode;
  // Planned changes shown before the reader confirms, set only on turns that change data
  preview?: string[];
};

// Stack of chat cards, one per record type
export function McpChatGrid({children}: {children: ReactNode}): ReactNode {
  return <div className={styles.grid}>{children}</div>;
}

export default function McpChat({label, title, turns}: {label: string; title: string; turns: ChatTurn[]}): ReactNode {
  return (
    <div className={styles.chat}>
    <MockupFrame label={label} title={title}>
      {turns.map((turn) => (
        <div key={turn.you} className={styles.turn}>
          <span className={styles.you}>{turn.you}</span>
          <span className={styles.tool}>
            <Wrench size={12} />
            openlane · {turn.tool}
          </span>
          {turn.preview && (
            <>
              <span className={styles.confirm}>
                <span className={styles.confirmHead}>
                  Nothing has changed yet.
                  <Badge tone="info">Preview</Badge>
                </span>
                <span className={styles.previewList}>
                  {turn.preview.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </span>
              </span>
              <span className={styles.confirmed}><Check size={14} />You confirmed</span>
            </>
          )}
          <span className={styles.reply}>{turn.reply}</span>
        </div>
      ))}
    </MockupFrame>
    </div>
  );
}
