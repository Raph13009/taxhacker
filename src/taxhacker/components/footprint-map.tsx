export function FootprintMap({
  treaty,
  andorra,
  andorraHot,
}: {
  treaty: string | null;
  andorra: boolean;
  andorraHot: boolean;
}) {
  return (
    <svg className="th-foot" viewBox="0 0 640 180" role="img" aria-label="Empreinte géographique">
      <rect x="16" y="24" width="190" height="130" rx="12" />
      <rect x="222" y="24" width="190" height="130" rx="12" />
      <rect x="428" y="24" width="196" height="130" rx="12" data-hot={andorraHot} />
      <text x="36" y="48">France</text>
      <text x="242" y="48">Activité réelle</text>
      <text x="448" y="48">Andorre</text>
      <g className="pin">
        <circle cx="90" cy="100" r="6" />
        <text x="104" y="104">Paris</text>
      </g>
      {treaty && (
        <g className="pin is-real">
          <circle cx="300" cy="100" r="6" />
          <text x="314" y="104">{treaty}</text>
        </g>
      )}
      {andorra && (
        <g className={andorraHot ? "pin is-bad" : "pin is-real"}>
          <circle cx="500" cy="100" r="6" />
          <text x="514" y="104">{andorraHot ? "Signal" : "À examiner"}</text>
        </g>
      )}
    </svg>
  );
}
