import type { AxisKey, RadarPoint } from "@/lib/diagnosis/result-view";

// Five-axis radar, after the app's OnboardingRadarChart: structure at 12
// o'clock, clockwise in 72° steps, grid rings, coral fill, a dot per axis in
// its score colour. The two strongest axes get bold labels (emphasized); the
// open accordion row's axis gets a halo (highlighted).

const SIZE = 260;
const CENTER = SIZE / 2;
const RADIUS = 86;
const LABEL_RADIUS = RADIUS + 24;
const RINGS = [0.25, 0.5, 0.75, 1];

function vertex(index: number, fraction: number): [number, number] {
  const angle = -Math.PI / 2 + index * ((Math.PI * 2) / 5);
  const r = RADIUS * Math.min(1, Math.max(0, fraction));
  return [CENTER + Math.cos(angle) * r, CENTER + Math.sin(angle) * r];
}

function polygon(fractions: number[]): string {
  return fractions.map((f, i) => vertex(i, f).join(",")).join(" ");
}

export function RadarChart({
  points,
  highlighted,
}: {
  points: RadarPoint[];
  highlighted?: AxisKey | null;
}) {
  const data = points.map((p) => p.score / 100);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="mx-auto h-auto w-full max-w-[280px]"
      role="img"
      aria-label={points.map((p) => p.label).join(", ")}
    >
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          points={polygon(points.map(() => ring))}
          fill="none"
          stroke="#70737C"
          strokeOpacity={0.2}
          strokeWidth={1}
        />
      ))}
      {points.map((p, i) => {
        const [x, y] = vertex(i, 1);
        return (
          <line
            key={p.key}
            x1={CENTER}
            y1={CENTER}
            x2={x}
            y2={y}
            stroke="#70737C"
            strokeOpacity={0.2}
            strokeWidth={1}
          />
        );
      })}

      <polygon
        points={polygon(data)}
        fill="#FF7060"
        fillOpacity={0.08}
        stroke="#FFCCC2"
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {points.map((p, i) => {
        const [x, y] = vertex(i, data[i]);
        if (p.key === highlighted) {
          return (
            <g key={p.key}>
              <circle cx={x} cy={y} r={14} fill={p.color} fillOpacity={0.4} />
              <circle cx={x} cy={y} r={5.5} fill={p.color} />
            </g>
          );
        }
        return <circle key={p.key} cx={x} cy={y} r={4} fill={p.color} />;
      })}

      {points.map((p, i) => {
        const angle = -Math.PI / 2 + i * ((Math.PI * 2) / 5);
        const x = CENTER + Math.cos(angle) * LABEL_RADIUS;
        const y = CENTER + Math.sin(angle) * LABEL_RADIUS;
        const anchor = Math.abs(Math.cos(angle)) < 0.2 ? "middle" : Math.cos(angle) > 0 ? "start" : "end";
        return (
          <text
            key={p.key}
            x={x}
            y={y}
            textAnchor={anchor}
            dominantBaseline="middle"
            fontSize={13}
            fontWeight={p.emphasized ? 700 : 500}
            fill={p.emphasized ? p.color : "#848A94"}
          >
            {p.label}
          </text>
        );
      })}
    </svg>
  );
}
