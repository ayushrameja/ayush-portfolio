"use client";

import { useState, type ReactNode } from "react";
import type { ChartKind } from "@/content/cases";

/*
 * Case-study charts, drawn as plain SVG. ALL DATA HERE IS SAMPLE DATA, invented to show the shape of
 * each problem; the page labels every chart "Illustrative".
 *
 * Colour jobs (validated against the paper surface): signal orange = the thing to look at,
 * sky blue = the comparison, ink greys = everything else; a light→dark orange ramp for ordered statuses.
 */
const INK = "#15171c";
const MUTED = "#6b6d74";
const REST = "#b9b3a6"; // de-emphasised bars
const SIGNAL = "#e8492c";
const SKY = "#2f6fb0";
const RULE = "#d9d3c5";
const RAMP = ["#f4b9a6", "#ec7b5c", "#c2361c"]; // open → in progress → closed

const CAUSES = [
  ["Equipment", 31],
  ["Material", 22],
  ["Procedure", 18],
  ["Documentation", 14],
  ["Environment", 9],
  ["Other", 6],
] as const;

const STATUSES = ["Open", "In progress", "Closed"] as const;
const ACTIONS = [
  ["Equipment", [420, 610, 1890]],
  ["Process", [380, 520, 1460]],
  ["Material", [260, 340, 1120]],
  ["Documentation", [190, 260, 840]],
  ["Supplier", [110, 150, 520]],
] as const;

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
function wave(seed: number, base: number, swing: number) {
  return MONTHS.map((_, i) =>
    Math.round(
      base +
        Math.sin(i * 0.9 + seed) * swing +
        Math.cos(i * 2.1 + seed * 3) * swing * 0.5,
    ),
  );
}
const PLANTS = [
  { name: "Plant A", values: wave(1, 82, 3), range: [77, 87] },
  { name: "Plant B", values: wave(2, 79, 4), range: [73, 85] },
  { name: "Plant C", values: wave(3, 71, 11), range: [56, 86] }, // the one that varies
  { name: "Plant D", values: wave(4, 84, 2.5), range: [80, 88] },
  { name: "Plant E", values: wave(5, 76, 5), range: [69, 83] },
];
const FOCUS_PLANT = 2;

const BINS = ["fastest", "", "", "", "", "", "", "", "", "slowest"];
const BEFORE = [3, 6, 9, 12, 14, 15, 13, 12, 9, 7];
const AFTER = [14, 26, 22, 15, 9, 6, 4, 2, 1, 1];

/** hover readout, positioned in % of the chart box */
function Tip({
  x,
  y,
  children,
}: {
  x: number;
  y: number;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs text-paper shadow-lg"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {children}
    </div>
  );
}

function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2.5 rounded-[2px]"
            style={{ background: it.color }}
          />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/* ---------- 01: share of comments by root cause (horizontal bars) ---------- */
function Causes({ compact }: { compact: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = compact ? 520 : 720;
  const rowH = compact ? 22 : 40;
  const left = compact ? 0 : 118;
  const right = compact ? 0 : 44;
  const H = CAUSES.length * rowH;
  const max = CAUSES[0][1];
  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Bar chart: share of comments by root-cause category (sample data)"
      >
        {CAUSES.map(([label, v], i) => {
          const w = ((W - left - right) * v) / max;
          const y = i * rowH + (compact ? 4 : 10);
          const h = compact ? 12 : 20;
          return (
            <g
              key={label}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
            >
              <rect
                x={0}
                y={i * rowH}
                width={W}
                height={rowH}
                fill="transparent"
              />
              {!compact && (
                <text
                  x={left - 12}
                  y={y + h / 2 + 4}
                  textAnchor="end"
                  fontSize={13}
                  fill={INK}
                >
                  {label}
                </text>
              )}
              <rect
                x={left}
                y={y}
                width={w}
                height={h}
                rx={4}
                fill={i === 0 ? SIGNAL : REST}
                opacity={hover === null || hover === i ? 1 : 0.45}
                style={{ transition: "opacity .2s" }}
              />
              {!compact && (
                <text
                  x={left + w + 8}
                  y={y + h / 2 + 4}
                  fontSize={13}
                  fill={MUTED}
                  className="tabular-nums"
                >
                  {v}%
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {!compact && hover !== null && (
        <Tip
          x={
            ((left + ((W - left - right) * CAUSES[hover][1]) / max / 2) / W) *
            100
          }
          y={((hover * rowH + 10) / H) * 100}
        >
          {CAUSES[hover][0]} · {CAUSES[hover][1]}% of comments
        </Tip>
      )}
    </div>
  );
}

/* ---------- 02: action items by source, stacked by status ---------- */
function Actions({ compact }: { compact: boolean }) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const W = compact ? 520 : 720;
  const rowH = compact ? 22 : 40;
  const left = compact ? 0 : 118;
  const H = ACTIONS.length * rowH;
  const max = Math.max(...ACTIONS.map(([, s]) => s[0] + s[1] + s[2]));
  return (
    <div>
      {!compact && (
        <Legend
          items={STATUSES.map((s, i) => ({ color: RAMP[i], label: s }))}
        />
      )}
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label="Stacked bar chart: action items by anomaly source and status (sample data)"
        >
          {ACTIONS.map(([label, counts], r) => {
            const y = r * rowH + (compact ? 4 : 10);
            const h = compact ? 12 : 20;
            const widths = counts.map((c) => ((W - left - 8) * c) / max);
            const starts = widths.map(
              (_, s) => left + widths.slice(0, s).reduce((a, b) => a + b, 0),
            );
            return (
              <g key={label}>
                {!compact && (
                  <text
                    x={left - 12}
                    y={y + h / 2 + 4}
                    textAnchor="end"
                    fontSize={13}
                    fill={INK}
                  >
                    {label}
                  </text>
                )}
                {counts.map((_, s) => (
                  <rect
                    key={s}
                    x={starts[s]}
                    y={y}
                    width={Math.max(0, widths[s] - 2)}
                    height={h}
                    rx={s === 2 ? 4 : 1}
                    fill={RAMP[s]}
                    opacity={
                      hover === null || (hover[0] === r && hover[1] === s)
                        ? 1
                        : 0.45
                    }
                    style={{ transition: "opacity .2s" }}
                    onPointerEnter={() => setHover([r, s])}
                    onPointerLeave={() => setHover(null)}
                  />
                ))}
              </g>
            );
          })}
        </svg>
        {!compact && hover !== null && (
          <Tip
            x={
              ((left +
                ((W - left - 8) *
                  (ACTIONS[hover[0]][1]
                    .slice(0, hover[1])
                    .reduce((a, b) => a + b, 0) +
                    ACTIONS[hover[0]][1][hover[1]] / 2)) /
                  max) /
                W) *
              100
            }
            y={((hover[0] * rowH + 10) / H) * 100}
          >
            {ACTIONS[hover[0]][0]} · {STATUSES[hover[1]]}:{" "}
            {ACTIONS[hover[0]][1][hover[1]].toLocaleString()}
          </Tip>
        )}
      </div>
    </div>
  );
}

/* ---------- 03: five plants, twelve months (small multiples) ---------- */
function Plants({ compact }: { compact: boolean }) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const PW = 100;
  const PH = compact ? 46 : 70;
  const lo = 50;
  const hi = 95;
  const sx = (i: number) => 4 + (i / 11) * (PW - 8);
  const sy = (v: number) => PH - 6 - ((v - lo) / (hi - lo)) * (PH - 12);
  return (
    <>
      {!compact && (
        <Legend
          items={[
            {
              color: SIGNAL,
              label: `${PLANTS[FOCUS_PLANT].name}: widest typical range`,
            },
            { color: INK, label: "Other plants" },
            { color: "#e6e1d5", label: "Shaded band: typical range" },
          ]}
        />
      )}
      <div
        className={`grid gap-2 ${compact ? "grid-cols-5" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`}
      >
        {PLANTS.map((p, pi) => {
          const focus = pi === FOCUS_PLANT;
          const color = focus ? SIGNAL : INK;
          const d = p.values
            .map((v, i) => `${i ? "L" : "M"}${sx(i)},${sy(v)}`)
            .join(" ");
          return (
            <figure key={p.name} className="relative">
              {!compact && (
                <figcaption
                  className={`label mb-1 ${focus ? "text-signal" : "text-muted"}`}
                >
                  {p.name}
                </figcaption>
              )}
              <svg
                viewBox={`0 0 ${PW} ${PH}`}
                className="w-full overflow-visible rounded-sm border border-rule bg-paper"
                role="img"
                aria-label={`${p.name}: monthly metric with its typical range (sample data)`}
                onPointerMove={(e) => {
                  if (compact) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  const i = Math.round(((e.clientX - r.left) / r.width) * 11);
                  setHover([pi, Math.max(0, Math.min(11, i))]);
                }}
                onPointerLeave={() => setHover(null)}
              >
                <rect
                  x={2}
                  y={sy(p.range[1])}
                  width={PW - 4}
                  height={sy(p.range[0]) - sy(p.range[1])}
                  fill={focus ? "#f9d6cb" : "#e6e1d5"}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={compact ? 1.5 : 2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                {hover && hover[0] === pi && (
                  <>
                    <line
                      x1={sx(hover[1])}
                      x2={sx(hover[1])}
                      y1={2}
                      y2={PH - 2}
                      stroke={RULE}
                      vectorEffect="non-scaling-stroke"
                    />
                    <circle
                      cx={sx(hover[1])}
                      cy={sy(p.values[hover[1]])}
                      r={2.6}
                      fill={color}
                      stroke="#f6f3ec"
                      strokeWidth={1}
                    />
                  </>
                )}
              </svg>
              {!compact && hover && hover[0] === pi && (
                <Tip
                  x={(sx(hover[1]) / PW) * 100}
                  y={((sy(p.values[hover[1]]) + 18) / (PH + 18)) * 100}
                >
                  {p.name} · month {hover[1] + 1}: {p.values[hover[1]]}
                </Tip>
              )}
            </figure>
          );
        })}
      </div>
    </>
  );
}

/* ---------- 04: response times before vs after (distribution) ---------- */
function Latency({ compact }: { compact: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = compact ? 520 : 720;
  const H = compact ? 90 : 220;
  const bottom = compact ? 4 : 26;
  const max = Math.max(...BEFORE, ...AFTER);
  const band = W / BINS.length;
  const bw = (band - 8) / 2;
  const sy = (v: number) => ((H - bottom - 6) * v) / max;
  return (
    <div>
      {!compact && (
        <Legend
          items={[
            { color: REST, label: "Before the refactor" },
            { color: SKY, label: "After" },
          ]}
        />
      )}
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label="Grouped bars: share of API calls by response-time band, before and after (sample data)"
        >
          <line x1={0} x2={W} y1={H - bottom} y2={H - bottom} stroke={RULE} />
          {BINS.map((_, i) => {
            const x = i * band + 4;
            const op = hover === null || hover === i ? 1 : 0.45;
            return (
              <g
                key={i}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
              >
                <rect
                  x={i * band}
                  y={0}
                  width={band}
                  height={H}
                  fill="transparent"
                />
                <rect
                  x={x}
                  y={H - bottom - sy(BEFORE[i])}
                  width={bw - 1}
                  height={sy(BEFORE[i])}
                  rx={3}
                  fill={REST}
                  opacity={op}
                />
                <rect
                  x={x + bw + 1}
                  y={H - bottom - sy(AFTER[i])}
                  width={bw - 1}
                  height={sy(AFTER[i])}
                  rx={3}
                  fill={SKY}
                  opacity={op}
                />
              </g>
            );
          })}
          {!compact && (
            <>
              <text x={0} y={H - 6} fontSize={12} fill={MUTED}>
                faster responses
              </text>
              <text x={W} y={H - 6} fontSize={12} fill={MUTED} textAnchor="end">
                slower responses
              </text>
            </>
          )}
        </svg>
        {!compact && hover !== null && (
          <Tip
            x={((hover + 0.5) * band * 100) / W}
            y={
              ((H - bottom - sy(Math.max(BEFORE[hover], AFTER[hover]))) / H) *
              100
            }
          >
            Band {hover + 1} of 10 · before {BEFORE[hover]}% · after{" "}
            {AFTER[hover]}% of calls
          </Tip>
        )}
      </div>
    </div>
  );
}

/** the same numbers as a table, for screen readers and anyone who prefers rows */
function Table({ kind }: { kind: ChartKind }) {
  const rows: (string | number)[][] =
    kind === "causes"
      ? CAUSES.map(([l, v]) => [l, `${v}%`])
      : kind === "actions"
        ? ACTIONS.map(([l, c]) => [l, ...c])
        : kind === "plants"
          ? PLANTS.map((p) => [p.name, ...p.values])
          : BINS.map((_, i) => [
              `Band ${i + 1}`,
              `${BEFORE[i]}%`,
              `${AFTER[i]}%`,
            ]);
  const head =
    kind === "causes"
      ? ["Category", "Share"]
      : kind === "actions"
        ? ["Source", ...STATUSES]
        : kind === "plants"
          ? ["Plant", ...MONTHS.map((_, i) => `M${i + 1}`)]
          : ["Response-time band", "Before", "After"];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm tabular-nums">
        <thead>
          <tr className="border-b border-rule">
            {head.map((h) => (
              <th key={h} className="label py-2 pr-4 font-normal text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={String(r[0])} className="border-b border-rule/60">
              {r.map((c, i) => (
                <td key={i} className="py-1.5 pr-4">
                  {typeof c === "number" ? c.toLocaleString() : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CaseChart({
  kind,
  compact = false,
}: {
  kind: ChartKind;
  compact?: boolean;
}) {
  const chart =
    kind === "causes" ? (
      <Causes compact={compact} />
    ) : kind === "actions" ? (
      <Actions compact={compact} />
    ) : kind === "plants" ? (
      <Plants compact={compact} />
    ) : (
      <Latency compact={compact} />
    );
  if (compact) return <div aria-hidden>{chart}</div>;
  return (
    <div>
      {chart}
      <details className="mt-5 text-sm">
        <summary className="label cursor-pointer text-muted hover:text-ink">
          View as table
        </summary>
        <div className="mt-3">
          <Table kind={kind} />
        </div>
      </details>
    </div>
  );
}
