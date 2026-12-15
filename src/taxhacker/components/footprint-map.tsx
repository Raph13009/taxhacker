export function FootprintMap({
  berlin,
  flagged,
}: {
  berlin: boolean;
  flagged: boolean;
}) {
  return (
    <svg className="th-foot" viewBox="0 0 640 180" role="img" aria-label="Geographic footprint">
      <rect x="16" y="24" width="250" height="130" rx="12" />
      <rect x="290" y="24" width="160" height="130" rx="12" />
      <rect x="474" y="24" width="150" height="130" rx="12" data-hot={flagged} />
      <text x="36" y="48">France</text>
      <text x="310" y="48">Germany</text>
      <text x="494" y="48">Flagged</text>
      <g className="pin">
        <circle cx="120" cy="100" r="6" />
        <text x="134" y="104">Paris · headquarters</text>
      </g>
      {berlin && (
        <g className="pin is-real">
          <circle cx="360" cy="100" r="6" />
          <text x="374" y="104">Berlin · staff</text>
        </g>
      )}
      {flagged && (
        <g className="pin is-bad">
          <circle cx="540" cy="100" r="6" />
          <text x="494" y="128">No staff on file</text>
        </g>
      )}
    </svg>
  );
}
