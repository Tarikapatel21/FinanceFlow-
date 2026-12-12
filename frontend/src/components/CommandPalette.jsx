import { useEffect, useMemo, useRef, useState } from 'react';

// Ctrl/Cmd+K launcher: jump to a page or run an action by typing.
export default function CommandPalette({ commands, onClose }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return commands.filter(c => c.label.toLowerCase().includes(q));
  }, [commands, query]);

  function run(command) {
    if (!command) return;
    command.run();
    onClose();
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowDown') { event.preventDefault(); setIndex(i => Math.min(i + 1, results.length - 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setIndex(i => Math.max(i - 1, 0)); }
    if (event.key === 'Enter') run(results[index]);
    if (event.key === 'Escape') onClose();
  }

  return (
    <div className="palette-overlay" onMouseDown={onClose}>
      <div className="palette" onMouseDown={e => e.stopPropagation()}>
        <input
          ref={inputRef}
          value={query}
          placeholder="Jump to a page or run an action…"
          onChange={e => { setQuery(e.target.value); setIndex(0); }}
          onKeyDown={onKeyDown}
        />
        <ul>
          {results.map((c, i) => (
            <li key={c.label} className={i === index ? 'sel' : ''}
                onMouseEnter={() => setIndex(i)} onClick={() => run(c)}>
              {c.label}{c.hint && <kbd>{c.hint}</kbd>}
            </li>
          ))}
          {!results.length && <li>No matches</li>}
        </ul>
      </div>
    </div>
  );
}
