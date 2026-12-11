import {type ReactNode, useEffect, useRef, useState} from 'react';
import clsx from 'clsx';
import {RotateCcw} from 'lucide-react';
import TerminalWindow from '@site/src/components/TerminalWindow';
import styles from './styles.module.css';

// Animated terminal showing Claude Code adding the Openlane MCP server, signing in, and calling a tool.
// The transcript is illustrative: tool output uses sample records, not real data.
type Link = 'idle' | 'auth' | 'connected' | 'call';

type Line = {
  kind: 'cmd' | 'prompt' | 'out' | 'ok' | 'tool' | 'dim' | 'gap';
  text?: string;
  // Connection state the diagram moves to when this line appears
  link?: Link;
  // Pause before the next line, in ms
  wait?: number;
};

const SERVER_URL = 'https://mcp.theopenlane.io/mcp';

const SCRIPT: Line[] = [
  {kind: 'cmd', text: `claude mcp add --transport http openlane ${SERVER_URL}`, wait: 350},
  {kind: 'ok', text: 'Added HTTP MCP server openlane', wait: 900},
  {kind: 'gap'},
  {kind: 'cmd', text: 'claude', wait: 500},
  {kind: 'prompt', text: '/mcp', wait: 400},
  {kind: 'dim', text: 'openlane · needs authentication', wait: 700},
  {kind: 'out', text: 'Opening browser to sign in to Openlane…', link: 'auth', wait: 1800},
  {kind: 'ok', text: 'Authenticated · openlane connected', link: 'connected', wait: 1100},
  {kind: 'gap'},
  {kind: 'prompt', text: 'Which evidence is due for renewal in the next 30 days?', wait: 500},
  {kind: 'tool', text: 'openlane · Evidence renewals (days: 30)', link: 'call', wait: 1600},
  {kind: 'out', text: '3 items are due, soonest first:', link: 'connected', wait: 250},
  {kind: 'dim', text: '  Quarterly access review     Dec 18   CC6.2', wait: 200},
  {kind: 'dim', text: '  Backup restore test         Dec 29   A1.3', wait: 200},
  {kind: 'dim', text: '  Security awareness roster   Jan 07   CC1.4', wait: 4000},
];

const TYPE_MS = 28;

const STATUS: Record<Link, string> = {
  idle: 'Not connected',
  auth: 'Signing in',
  connected: 'Connected',
  call: 'Calling tool',
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

function linkAt(count: number): Link {
  let link: Link = 'idle';
  for (let i = 0; i < count; i++) {
    if (SCRIPT[i].link) link = SCRIPT[i].link;
  }
  return link;
}

function TerminalLine({line, text, typing}: {line: Line; text: string; typing: boolean}) {
  if (line.kind === 'gap') return <div className={styles.gap} />;
  const caret = typing && <span className={styles.caret} />;
  switch (line.kind) {
    case 'cmd':
      return (
        <div className={styles.line}>
          <span className={styles.shell}>$</span> {text}
          {caret}
        </div>
      );
    case 'prompt':
      return (
        <div className={clsx(styles.line, styles.promptLine)}>
          <span className={styles.chevron}>&gt;</span> {text}
          {caret}
        </div>
      );
    case 'ok':
      return (
        <div className={clsx(styles.line, styles.ok)}>
          <span aria-hidden="true">✓</span> {text}
        </div>
      );
    case 'tool':
      return (
        <div className={clsx(styles.line, styles.tool)}>
          <span className={styles.toolDot} aria-hidden="true" /> {text}
        </div>
      );
    case 'dim':
      return <div className={clsx(styles.line, styles.dim)}>{text}</div>;
    default:
      return <div className={styles.line}>{text}</div>;
  }
}

export default function McpConnectAnimation(): ReactNode {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [run, setRun] = useState(0);
  // Lines fully shown, plus characters typed on the next line when it is a command
  const [shown, setShown] = useState(0);
  const [typed, setTyped] = useState(0);

  // Start only once the terminal scrolls into view
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold: 0.35});
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) {
      setShown(SCRIPT.length);
      return;
    }
    if (!visible) return;
    let cancelled = false;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(() => !cancelled && fn(), ms));

    setShown(0);
    setTyped(0);

    const showLine = (index: number) => {
      if (index >= SCRIPT.length) {
        later(() => setRun((r) => r + 1), 0);
        return;
      }
      const line = SCRIPT[index];
      const isTyped = line.kind === 'cmd' || line.kind === 'prompt';
      if (isTyped && line.text) {
        const length = line.text.length;
        const typeChar = (count: number) => {
          setTyped(count);
          if (count < length) later(() => typeChar(count + 1), TYPE_MS + Math.random() * 30);
          else later(() => {
            setShown(index + 1);
            setTyped(0);
            later(() => showLine(index + 1), line.wait ?? 300);
          }, 250);
        };
        later(() => typeChar(1), 300);
      } else {
        setShown(index + 1);
        later(() => showLine(index + 1), line.wait ?? 150);
      }
    };
    showLine(0);

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [reduced, visible, run]);

  // Keep the newest line in view inside the terminal
  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [shown, typed]);

  const link = reduced ? 'connected' : linkAt(shown);
  const typingLine = !reduced && shown < SCRIPT.length && typed > 0 ? SCRIPT[shown] : null;

  return (
    <figure
      ref={rootRef}
      className={styles.root}
      role="img"
      aria-label="Animation: Claude Code adds the Openlane MCP server, opens a browser to sign in to Openlane, then calls the Evidence renewals tool to list evidence due in the next 30 days."
    >
      <TerminalWindow
        aria-hidden="true"
        title="Claude Code · Openlane"
        action={
          !reduced && (
            <button
              type="button"
              className={styles.replay}
              onClick={() => setRun((r) => r + 1)}
              tabIndex={-1}
              title="Replay"
            >
              <RotateCcw size={13} />
            </button>
          )
        }>

        <div className={clsx(styles.diagram, styles[link])}>
          <div className={styles.node}>
            <span className={styles.nodeGlyph}>✻</span>
            <span>
              <strong>Claude</strong>
              <small>MCP client</small>
            </span>
          </div>
          <div className={styles.wire}>
            <span className={styles.track} />
            <span className={clsx(styles.packet, styles.packetOut)} />
            <span className={clsx(styles.packet, styles.packetIn)} />
            <span className={styles.status}>{STATUS[link]}</span>
          </div>
          <div className={clsx(styles.node, styles.serverNode)}>
            <span className={styles.nodeGlyph}>◆</span>
            <span>
              <strong>Openlane</strong>
              <small>mcp.theopenlane.io</small>
            </span>
          </div>
        </div>

        <div ref={bodyRef} className={styles.body}>
          {SCRIPT.slice(0, shown).map((line, i) => (
            <TerminalLine key={`${run}-${i}`} line={line} text={line.text ?? ''} typing={false} />
          ))}
          {typingLine && <TerminalLine line={typingLine} text={(typingLine.text ?? '').slice(0, typed)} typing />}
          {!typingLine && !reduced && shown < SCRIPT.length && (
            <div className={styles.line}>
              <span className={styles.caret} />
            </div>
          )}
        </div>
      </TerminalWindow>
      <figcaption className={styles.caption}>Sample session in Claude Code. Records shown are examples.</figcaption>
    </figure>
  );
}
