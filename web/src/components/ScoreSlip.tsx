const SAMPLE_ROWS = [
  { name: "Situation", value: 92 },
  { name: "Task", value: 76 },
  { name: "Action", value: 90 },
  { name: "Result", value: 64 },
  { name: "Balance", value: 88 },
];

export function ScoreSlip() {
  return (
    <figure
      className="slip"
      aria-label="Sample scorecard. STAR framework, 84 out of 100, strong result."
    >
      <div className="slip-head">
        <span className="slip-kicker">Sample dossier</span>
        <span className="slip-meta">STAR · Intermediate</span>
      </div>

      <div className="slip-score">
        <span className="slip-figure">84</span>
        <span className="slip-out">/ 100</span>
        <span className="slip-verdict">Strong</span>
      </div>

      <ul className="slip-rows">
        {SAMPLE_ROWS.map((row) => (
          <li key={row.name}>
            <span className="slip-dim">{row.name}</span>
            <span className="slip-bar" aria-hidden="true">
              <i style={{ width: `${row.value}%` }} />
            </span>
            <span className="slip-val">{row.value}</span>
          </li>
        ))}
      </ul>

      <figcaption className="slip-note">
        <span className="slip-note-kicker">Coach&rsquo;s note</span>
        <p>&ldquo;Give the result a number and a date.&rdquo;</p>
      </figcaption>
    </figure>
  );
}
