'use client';

import React, { useState, useMemo, useId } from 'react';
import { motion } from 'framer-motion';

export interface DataExplorerProps {
  dataset?: 'iris' | 'housing' | 'titanic';
  title?: string;
}

// ── Sample datasets ────────────────────────────────────────────────────────────

const irisData = () => {
  const species = ['setosa', 'versicolor', 'virginica'];
  const seed: [number, number, number, number, number][] = [
    [5.1,3.5,1.4,0.2,0],[4.9,3.0,1.4,0.2,0],[4.7,3.2,1.3,0.2,0],[4.6,3.1,1.5,0.2,0],[5.0,3.6,1.4,0.2,0],
    [5.4,3.9,1.7,0.4,0],[4.6,3.4,1.4,0.3,0],[5.0,3.4,1.5,0.2,0],[4.4,2.9,1.4,0.2,0],[4.9,3.1,1.5,0.1,0],
    [7.0,3.2,4.7,1.4,1],[6.4,3.2,4.5,1.5,1],[6.9,3.1,4.9,1.5,1],[5.5,2.3,4.0,1.3,1],[6.5,2.8,4.6,1.5,1],
    [5.7,2.8,4.5,1.3,1],[6.3,3.3,4.7,1.6,1],[4.9,2.4,3.3,1.0,1],[6.6,2.9,4.6,1.3,1],[5.2,2.7,3.9,1.4,1],
    [6.3,3.3,6.0,2.5,2],[5.8,2.7,5.1,1.9,2],[7.1,3.0,5.9,2.1,2],[6.3,2.9,5.6,1.8,2],[6.5,3.0,5.8,2.2,2],
    [7.6,3.0,6.6,2.1,2],[4.9,2.5,4.5,1.7,2],[7.3,2.9,6.3,1.8,2],[6.7,2.5,5.8,1.8,2],[7.2,3.6,6.1,2.5,2],
  ];
  return seed.map(([sl, sw, pl, pw, si]) => ({
    'Sepal Length': sl, 'Sepal Width': sw, 'Petal Length': pl, 'Petal Width': pw,
    Species: species[si]!,
  }));
};

const housingData = () => [
  { Size: 750, Bedrooms: 1, Bathrooms: 1, Price: 195000 }, { Size: 900, Bedrooms: 2, Bathrooms: 1, Price: 220000 },
  { Size: 1100, Bedrooms: 2, Bathrooms: 2, Price: 265000 }, { Size: 1300, Bedrooms: 3, Bathrooms: 2, Price: 310000 },
  { Size: 1500, Bedrooms: 3, Bathrooms: 2, Price: 355000 }, { Size: 1700, Bedrooms: 4, Bathrooms: 2, Price: 395000 },
  { Size: 1850, Bedrooms: 4, Bathrooms: 3, Price: 430000 }, { Size: 2000, Bedrooms: 4, Bathrooms: 3, Price: 475000 },
  { Size: 2200, Bedrooms: 5, Bathrooms: 3, Price: 520000 }, { Size: 2400, Bedrooms: 5, Bathrooms: 4, Price: 580000 },
  { Size: 2600, Bedrooms: 5, Bathrooms: 4, Price: 620000 }, { Size: 2800, Bedrooms: 6, Bathrooms: 4, Price: 680000 },
  { Size: 1050, Bedrooms: 2, Bathrooms: 1, Price: 252000 }, { Size: 1400, Bedrooms: 3, Bathrooms: 2, Price: 332000 },
  { Size: 1650, Bedrooms: 3, Bathrooms: 2, Price: 378000 }, { Size: 1950, Bedrooms: 4, Bathrooms: 3, Price: 455000 },
  { Size: 3000, Bedrooms: 6, Bathrooms: 5, Price: 740000 }, { Size: 800, Bedrooms: 1, Bathrooms: 1, Price: 200000 },
];

const titanicData = () => [
  { Age: 22, Fare: 7.25, Survived: 0, Class: 3, Sex: 'male' }, { Age: 38, Fare: 71.28, Survived: 1, Class: 1, Sex: 'female' },
  { Age: 26, Fare: 7.92, Survived: 1, Class: 3, Sex: 'female' }, { Age: 35, Fare: 53.1, Survived: 1, Class: 1, Sex: 'female' },
  { Age: 35, Fare: 8.05, Survived: 0, Class: 3, Sex: 'male' }, { Age: 54, Fare: 51.86, Survived: 0, Class: 1, Sex: 'male' },
  { Age: 2, Fare: 21.07, Survived: 0, Class: 3, Sex: 'male' }, { Age: 27, Fare: 11.13, Survived: 1, Class: 2, Sex: 'female' },
  { Age: 14, Fare: 30.07, Survived: 1, Class: 2, Sex: 'female' }, { Age: 4, Fare: 16.7, Survived: 1, Class: 3, Sex: 'female' },
  { Age: 58, Fare: 26.55, Survived: 1, Class: 1, Sex: 'female' }, { Age: 20, Fare: 8.05, Survived: 0, Class: 3, Sex: 'male' },
  { Age: 39, Fare: 31.27, Survived: 0, Class: 3, Sex: 'male' }, { Age: 14, Fare: 7.85, Survived: 0, Class: 3, Sex: 'female' },
  { Age: 55, Fare: 16.0, Survived: 0, Class: 2, Sex: 'female' }, { Age: 2, Fare: 29.12, Survived: 1, Class: 3, Sex: 'male' },
  { Age: 31, Fare: 18.0, Survived: 0, Class: 2, Sex: 'male' }, { Age: 35, Fare: 83.47, Survived: 1, Class: 1, Sex: 'female' },
  { Age: 34, Fare: 26.0, Survived: 0, Class: 2, Sex: 'male' }, { Age: 15, Fare: 7.22, Survived: 1, Class: 3, Sex: 'female' },
];

type Row = Record<string, string | number>;

const DATASETS: Record<string, () => Row[]> = {
  iris: irisData, housing: housingData, titanic: titanicData,
};

// ── Chart helpers ──────────────────────────────────────────────────────────────

const PALETTE = ['var(--color-sf-accent)', 'var(--color-sf-teal)', 'var(--color-sf-coral)', '#FCD34D', '#A78BFA', '#34D399'];

function isNumeric(rows: Row[], col: string): boolean {
  return rows.every(r => typeof r[col] === 'number');
}

function colStats(rows: Row[], col: string) {
  const vals = rows.map(r => Number(r[col]));
  const sorted = [...vals].sort((a, b) => a - b);
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  const variance = vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length;
  return { min: sorted[0]!, max: sorted[sorted.length - 1]!, mean, std: Math.sqrt(variance), median: sorted[Math.floor(vals.length / 2)]! };
}

function pearson(rows: Row[], cx: string, cy: string): number {
  const xs = rows.map(r => Number(r[cx]));
  const ys = rows.map(r => Number(r[cy]));
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length;
  const my = ys.reduce((s, v) => s + v, 0) / ys.length;
  const num = xs.reduce((s, v, i) => s + (v - mx) * (ys[i]! - my), 0);
  const den = Math.sqrt(xs.reduce((s, v) => s + (v - mx) ** 2, 0) * ys.reduce((s, v) => s + (v - my) ** 2, 0));
  return den === 0 ? 0 : num / den;
}

// ── SVG charts ─────────────────────────────────────────────────────────────────

const W = 440, H = 220;
const PL = 44, PR = 16, PT = 12, PB = 28;
const PW = W - PL - PR, PH = H - PT - PB;

function mapX(v: number, min: number, max: number) { return PL + ((v - min) / (max - min)) * PW; }
function mapY(v: number, min: number, max: number) { return PT + PH - ((v - min) / (max - min)) * PH; }

function ScatterChart({ rows, xCol, yCol, colourCol }: { rows: Row[]; xCol: string; yCol: string; colourCol?: string }) {
  const id = useId();
  const xs = rows.map(r => Number(r[xCol]));
  const ys = rows.map(r => Number(r[yCol]));
  const xMin = Math.min(...xs), xMax = Math.max(...xs);
  const yMin = Math.min(...ys), yMax = Math.max(...ys);

  const categories = colourCol ? [...new Set(rows.map(r => String(r[colourCol])))] : [];
  const catIndex = (row: Row) => colourCol != null ? categories.indexOf(String(row[colourCol])) : -1;

  const r = colourCol ? 0 : pearson(rows, xCol, yCol);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
      <defs><clipPath id={`${id}-clip`}><rect x={PL} y={PT} width={PW} height={PH} /></clipPath></defs>

      {/* Grid */}
      {[0.25, 0.5, 0.75, 1].map(t => (
        <line key={t} x1={PL} y1={PT + PH * (1 - t)} x2={PL + PW} y2={PT + PH * (1 - t)}
          stroke="currentColor" strokeOpacity={0.08} strokeWidth={1} className="text-sf-border" />
      ))}

      {/* Axes */}
      <line x1={PL} y1={PT} x2={PL} y2={PT + PH} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />
      <line x1={PL} y1={PT + PH} x2={PL + PW} y2={PT + PH} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />

      {/* Axis labels */}
      <text x={PL - 4} y={PT + PH / 2} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.4} transform={`rotate(-90,${PL - 4},${PT + PH / 2})`} fontFamily="DM Mono, monospace">{yCol}</text>
      <text x={PL + PW / 2} y={H - 2} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.4} fontFamily="DM Mono, monospace">{xCol}</text>

      {/* Data points */}
      <g clipPath={`url(#${id}-clip)`}>
        {rows.map((row, i) => {
          const cx = mapX(Number(row[xCol]), xMin, xMax);
          const cy = mapY(Number(row[yCol]), yMin, yMax);
          const colour = PALETTE[(colourCol ? catIndex(row) : 0) % PALETTE.length]!;
          return <circle key={i} cx={cx} cy={cy} r={4} fill={colour} fillOpacity={0.75} />;
        })}
      </g>

      {/* Correlation text */}
      {!colourCol && (
        <text x={PL + PW - 4} y={PT + 12} textAnchor="end" fontSize={9} fontFamily="DM Mono, monospace"
          fill={Math.abs(r) > 0.7 ? 'var(--color-sf-teal)' : Math.abs(r) > 0.4 ? 'var(--color-sf-accent)' : 'var(--color-sf-muted)'}>
          r = {r.toFixed(3)}
        </text>
      )}

      {/* Legend */}
      {categories.map((cat, i) => (
        <g key={cat} transform={`translate(${PL + 8 + i * 80}, ${PT + 8})`}>
          <circle cx={0} cy={0} r={4} fill={PALETTE[i % PALETTE.length]!} fillOpacity={0.8} />
          <text x={8} y={4} fontSize={8} fill="currentColor" fillOpacity={0.6} fontFamily="DM Mono, monospace">{cat}</text>
        </g>
      ))}
    </svg>
  );
}

function HistogramChart({ rows, col }: { rows: Row[]; col: string }) {
  const vals = rows.map(r => Number(r[col]));
  const min = Math.min(...vals), max = Math.max(...vals);
  const bins = 10;
  const binW = (max - min) / bins;
  const counts = Array.from({ length: bins }, (_, i) => {
    const lo = min + i * binW, hi = lo + binW;
    return vals.filter(v => v >= lo && (i === bins - 1 ? v <= hi : v < hi)).length;
  });
  const maxCount = Math.max(...counts);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
      <line x1={PL} y1={PT} x2={PL} y2={PT + PH} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />
      <line x1={PL} y1={PT + PH} x2={PL + PW} y2={PT + PH} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />
      <text x={PL + PW / 2} y={H - 2} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.4} fontFamily="DM Mono, monospace">{col}</text>

      {counts.map((count, i) => {
        const bw = PW / bins;
        const x = PL + i * bw;
        const bh = (count / maxCount) * PH;
        return (
          <g key={i}>
            <rect x={x + 1} y={PT + PH - bh} width={bw - 2} height={bh} fill="var(--color-sf-accent)" fillOpacity={0.6} rx={2} />
            <text x={x + bw / 2} y={PT + PH + 12} textAnchor="middle" fontSize={7} fill="currentColor" fillOpacity={0.4} fontFamily="DM Mono, monospace">
              {(min + i * binW).toFixed(1)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

type ChartType = 'scatter' | 'histogram';

export default function DataExplorer({ dataset: initDataset = 'iris', title }: DataExplorerProps) {
  const [activeDataset, setActiveDataset] = useState(initDataset);
  const rows = useMemo(() => DATASETS[activeDataset]!(), [activeDataset]);
  const columns = useMemo(() => Object.keys(rows[0] ?? {}), [rows]);
  const numericCols = useMemo(() => columns.filter(c => isNumeric(rows, c)), [rows, columns]);
  const catCols = useMemo(() => columns.filter(c => !isNumeric(rows, c)), [rows, columns]);

  const [xCol, setXCol] = useState(() => numericCols[0] ?? '');
  const [yCol, setYCol] = useState(() => numericCols[1] ?? numericCols[0] ?? '');
  const [colourCol, setColourCol] = useState(() => catCols[0] ?? '');
  const [chartType, setChartType] = useState<ChartType>('scatter');
  const [selectedCol, setSelectedCol] = useState(() => numericCols[0] ?? '');

  // Reset when dataset changes
  useMemo(() => {
    const nc = columns.filter(c => isNumeric(rows, c));
    const cc = columns.filter(c => !isNumeric(rows, c));
    setXCol(nc[0] ?? '');
    setYCol(nc[1] ?? nc[0] ?? '');
    setColourCol(cc[0] ?? '');
    setSelectedCol(nc[0] ?? '');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDataset]);

  const stats = useMemo(() => selectedCol && isNumeric(rows, selectedCol) ? colStats(rows, selectedCol) : null, [rows, selectedCol]);

  return (
    <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-sf-border bg-sf-elevated">
        <div>
          <p className="sf-label text-amber-400">Data Explorer</p>
          <h3 className="text-[14px] font-semibold text-sf-text mt-0.5">{title ?? `${activeDataset.charAt(0).toUpperCase() + activeDataset.slice(1)} Dataset`}</h3>
        </div>
        <div className="flex gap-1">
          {(['iris', 'housing', 'titanic'] as const).map(ds => (
            <button key={ds} onClick={() => setActiveDataset(ds)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${activeDataset === ds ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-sf-secondary hover:text-sf-text hover:bg-sf-elevated'}`}>
              {ds}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left panel: column list */}
        <div className="lg:col-span-1 space-y-3">
          <p className="sf-label">Columns ({rows.length} rows)</p>
          <div className="space-y-1">
            {columns.map(col => (
              <button key={col} onClick={() => setSelectedCol(col)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[12px] transition-colors flex items-center gap-2 ${selectedCol === col ? 'bg-sf-accent/10 text-sf-accent border border-sf-accent/20' : 'text-sf-secondary hover:text-sf-text hover:bg-sf-elevated'}`}>
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isNumeric(rows, col) ? 'bg-sf-teal' : 'bg-amber-400'}`} />
                <span className="truncate">{col}</span>
              </button>
            ))}
          </div>
          <div className="text-[10px] text-sf-muted space-y-0.5 mt-1">
            <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-sf-teal flex-shrink-0" /> Numeric</div>
            <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" /> Categorical</div>
          </div>
        </div>

        {/* Right: chart + controls */}
        <div className="lg:col-span-3 space-y-3">
          {/* Chart type + controls */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex rounded-lg border border-sf-border overflow-hidden">
              {(['scatter', 'histogram'] as const).map(ct => (
                <button key={ct} onClick={() => setChartType(ct)}
                  className={`px-3 py-1 text-xs font-medium transition-colors ${chartType === ct ? 'bg-sf-accent text-white' : 'text-sf-secondary hover:bg-sf-elevated'}`}>
                  {ct === 'scatter' ? '⊙ Scatter' : '▦ Histogram'}
                </button>
              ))}
            </div>

            {chartType === 'scatter' && (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="sf-label">X</span>
                  <select value={xCol} onChange={e => setXCol(e.target.value)}
                    className="text-xs rounded border border-sf-border bg-sf-elevated text-sf-text px-2 py-1">
                    {numericCols.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="sf-label">Y</span>
                  <select value={yCol} onChange={e => setYCol(e.target.value)}
                    className="text-xs rounded border border-sf-border bg-sf-elevated text-sf-text px-2 py-1">
                    {numericCols.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                {catCols.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span className="sf-label">Colour</span>
                    <select value={colourCol} onChange={e => setColourCol(e.target.value)}
                      className="text-xs rounded border border-sf-border bg-sf-elevated text-sf-text px-2 py-1">
                      <option value="">none</option>
                      {catCols.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                )}
              </>
            )}

            {chartType === 'histogram' && (
              <div className="flex items-center gap-1.5">
                <span className="sf-label">Column</span>
                <select value={selectedCol} onChange={e => setSelectedCol(e.target.value)}
                  className="text-xs rounded border border-sf-border bg-sf-elevated text-sf-text px-2 py-1">
                  {numericCols.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}
          </div>

          {/* Chart */}
          <motion.div key={`${chartType}-${xCol}-${yCol}-${colourCol}-${activeDataset}`}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}
            className="rounded-xl bg-sf-bg border border-sf-border-sub p-2 overflow-hidden">
            {chartType === 'scatter' && xCol && yCol
              ? <ScatterChart rows={rows} xCol={xCol} yCol={yCol} colourCol={colourCol || undefined} />
              : <HistogramChart rows={rows} col={selectedCol} />
            }
          </motion.div>

          {/* Stats panel */}
          {stats && (
            <div className="grid grid-cols-5 gap-2">
              {[['Min', stats.min.toFixed(2)], ['Max', stats.max.toFixed(2)], ['Mean', stats.mean.toFixed(2)], ['Std Dev', stats.std.toFixed(2)], ['Median', stats.median.toFixed(2)]].map(([label, val]) => (
                <div key={label} className="text-center rounded-lg bg-sf-elevated border border-sf-border-sub px-2 py-2">
                  <p className="sf-label">{label}</p>
                  <p className="text-[13px] font-semibold text-sf-text mt-0.5 font-mono">{val}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
