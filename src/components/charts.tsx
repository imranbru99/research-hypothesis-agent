export function BarChart({
  title,
  description,
  points,
}: {
  title: string;
  description: string;
  points: { label: string; value: number }[];
}) {
  const max = Math.max(1, ...points.map((point) => point.value));
  const width = Math.max(points.length * 84, 240);
  return (
    <figure className="card">
      <figcaption>
        <h2 className="text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </figcaption>
      <svg viewBox={`0 0 ${width} 210`} role="img" aria-label={title} className="mt-4 w-full text-accent">
        {points.map((point, index) => {
          const bar = Math.round((point.value / max) * 120);
          const x = index * 84 + 16;
          const height = point.value > 0 ? Math.max(bar, 4) : 0;
          return (
            <g key={`${point.label}-${index}`}>
              <rect x={x} y={140 - height} width={36} height={height} rx={5} fill="currentColor" />
              <text x={x + 18} y={132 - height} textAnchor="middle" fontSize="12" fill="currentColor">
                {point.value}
              </text>
              <text x={x + 18} y={172} textAnchor="middle" fontSize="11" fill="currentColor">
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
