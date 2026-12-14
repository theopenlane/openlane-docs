import {useRef, useState, type ReactNode} from 'react';

// isCollapsed reads the Docusaurus details state, which stays set while the close animation runs
function isCollapsed(details: HTMLDetailsElement): boolean {
  return details.dataset.collapsed ? details.dataset.collapsed === 'true' : !details.open;
}

// Opens or closes every collapsible section on the page
export default function ExpandAll({defaultExpanded = false}: {defaultExpanded?: boolean}): ReactNode {
  const ref = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);

  function toggle() {
    const page = ref.current?.closest('.theme-doc-markdown');
    page?.querySelectorAll('details').forEach((details) => {
      if (isCollapsed(details) === expanded) {
        return;
      }
      details.querySelector('summary')?.click();
    });
    setExpanded(!expanded);
  }

  return (
    <button ref={ref} type="button" className="button button--sm button--secondary" onClick={toggle} aria-expanded={expanded}>
      {expanded ? 'Collapse all' : 'Expand all'}
    </button>
  );
}
