import type {ReactNode} from 'react';
import {CopyButton} from '@site/src/components/CopyText';
import TerminalWindow from '@site/src/components/TerminalWindow';
import styles from './styles.module.css';

export type McpPromptInput = {
  name: string;
  required: boolean;
  description: string;
};

// Claude Code slash command for an Openlane MCP prompt, with the inputs it asks for
export default function McpPromptCommand({name, inputs = []}: {name: string; inputs?: McpPromptInput[]}): ReactNode {
  const command = `/mcp__openlane__${name}`;

  return (
    <TerminalWindow
      className={styles.terminal}
      title="Claude Code"
      action={<CopyButton value={command} label={`Copy ${command}`} className={styles.copy} />}>
      <div className={styles.body}>
        <div className={styles.command}>
          <span className={styles.chevron}>❯</span>
          <span className={styles.slash}>{command}</span>
          <span className={styles.caret} />
          {inputs.map((input) => (
            <span key={input.name} className={styles.dim}>
              {input.required ? `<${input.name}>` : `[${input.name}]`}
            </span>
          ))}
        </div>
        {inputs.length > 0 && (
          <div className={styles.inputs}>
            {inputs.map((input) => (
              <div key={input.name} className={styles.input}>
                <span className={styles.inputName}>{input.name}</span>
                <span className={styles.dim}>{input.required ? 'required' : 'optional'}</span>
                <span className={styles.dim}>{input.description}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </TerminalWindow>
  );
}
