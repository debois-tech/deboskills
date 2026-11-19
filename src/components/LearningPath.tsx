import { PATH_STEPS } from "@/content/pages";

/**
 * The DeboSkills signature visual: three steps of pixel blocks (Learn, Build, Become) and one lit block that climbs them.
 * It shows progress through a program, which is its only job. Decorative, so aria-hidden; the labels are also in the page copy.
 * Transform-only motion; with reduced motion the lit block rests on the top step. Block size 26, pitch 30, three steps of three columns.
 */
const SIZE = 26, PITCH = 30, TOP = 34, BASE = TOP + 150; // BASE is the y of the bottom row of blocks
const HEIGHTS = [2, 4, 6]; // rows per step
const W = 9 * PITCH - (PITCH - SIZE), H = 244;

const blocks = HEIGHTS.flatMap((rows, step) =>
  Array.from({ length: 3 }, (_, k) => step * 3 + k).flatMap((col) =>
    Array.from({ length: rows }, (_, r) => ({ col, r, x: col * PITCH, y: BASE - r * PITCH }))),
);
// Where the lit block rests on each step: the middle column, one row above the stack.
const rest = HEIGHTS.map((rows, step) => ({ x: (step * 3 + 1) * PITCH, y: BASE - rows * PITCH }));

export function LearningPath({ className = "" }: { className?: string }) {
  const vars = Object.fromEntries(rest.flatMap((p, i) => [[`--x${i}`, `${p.x}px`], [`--y${i}`, `${p.y}px`]])) as React.CSSProperties;
  return (
    <svg aria-hidden focusable="false" viewBox={`0 0 ${W} ${H}`} className={`block h-auto w-full ${className}`} shapeRendering="crispEdges" style={vars}>
      {blocks.map((b, i) => (
        <rect key={i} className="lp-block" x={b.x} y={b.y} width={SIZE} height={SIZE} style={{ fill: "var(--brand-logo)", ["--i" as string]: b.col + b.r }} />
      ))}
      <rect className="lp-walker" x="0" y="0" width={SIZE} height={SIZE} style={{ fill: "var(--brand-glow-hi)" }} />
      {PATH_STEPS.map((label, i) => (
        <text key={label} x={(i * 3 + 1) * PITCH + SIZE / 2} y={H - 8} textAnchor="middle" className="font-mono" style={{ fill: "var(--ink-muted)", fontSize: 13, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {label}
        </text>
      ))}
    </svg>
  );
}
