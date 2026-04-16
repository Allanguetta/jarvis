'use client';

import React, { useState, useMemo, useId, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export interface MathVisualizerProps {
  equation?: 'linear' | 'quadratic' | 'normal' | 'sigmoid';
  title?: string;
}

// ── KaTeX loader (dynamic) ─────────────────────────────────────────────────────

type KaTeXLib = typeof import('katex');
let _katex: KaTeXLib | null = null;
let _loadPromise: Promise<KaTeXLib> | null = null;

function loadKaTeX(): Promise<KaTeXLib> {
  if (_katex) return Promise.resolve(_katex);
  if (_loadPromise) return _loadPromise;
  _loadPromise = import('katex').then(k => { _katex = k.default as unknown as KaTeXLib; return _katex; });
  return _loadPromise;
}

function KaTeXSpan({ tex, display = false, highlight = false }: { tex: string; display?: boolean; highlight?: boolean }) {
  const [html, setHtml] = useState('');
  useEffect(() => {
    loadKaTeX().then(k => {
      try {
        setHtml(k.renderToString(tex, { throwOnError: false, displayMode: display }));
      } catch { setHtml(tex); }
    });
  }, [tex, display]);
  if (!html) return <span className="text-sf-muted font-mono">{tex}</span>;
  return (
    <span
      className={`katex-wrapper transition-all duration-150 ${highlight ? 'bg-sf-accent/10 text-sf-accent rounded px-0.5' : ''}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// ── Chart primitives ───────────────────────────────────────────────────────────

const W = 440, H = 220;
const PL = 44, PR = 16, PT = 12, PB = 28;
const PW = W - PL - PR, PH = H - PT - PB;

function toX(v: number, min: number, max: number) { return PL + ((v - min) / (max - min)) * PW; }
function toY(v: number, min: number, max: number) { return PT + PH - ((v - min) / (max - min)) * PH; }

function linspace(min: number, max: number, n = 250) {
  return Array.from({ length: n }, (_, i) => min + (i / (n - 1)) * (max - min));
}

function buildPath(xs: number[], ys: number[], xMin: number, xMax: number, yMin: number, yMax: number) {
  return xs.map((x, i) => {
    const sy = Math.max(toY(yMax, yMin, yMax), Math.min(toY(yMin, yMin, yMax), toY(ys[i]!, yMin, yMax)));
    return `${i === 0 ? 'M' : 'L'}${toX(x, xMin, xMax).toFixed(1)},${sy.toFixed(1)}`;
  }).join(' ');
}

function Axes({ xMin, xMax, yMin, yMax, xLabel, yLabel }: { xMin: number; xMax: number; yMin: number; yMax: number; xLabel?: string; yLabel?: string }) {
  const id = useId();
  // Zero lines
  const xZero = xMin <= 0 && 0 <= xMax ? toX(0, xMin, xMax) : null;
  const yZero = yMin <= 0 && 0 <= yMax ? toY(0, yMin, yMax) : null;

  const xticks = 5, yticks = 4;
  return (
    <g>
      {/* Grid */}
      {Array.from({ length: yticks }, (_, i) => {
        const y = PT + (i / (yticks - 1)) * PH;
        return <line key={i} x1={PL} y1={y} x2={PL + PW} y2={y} stroke="currentColor" strokeOpacity={0.07} strokeWidth={1} className="text-sf-border" />;
      })}

      {/* Axes */}
      <line x1={PL} y1={PT} x2={PL} y2={PT + PH} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />
      <line x1={PL} y1={PT + PH} x2={PL + PW} y2={PT + PH} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />

      {/* Zero lines */}
      {xZero !== null && <line x1={xZero} y1={PT} x2={xZero} y2={PT + PH} stroke="currentColor" strokeOpacity={0.15} strokeWidth={1} strokeDasharray="4,3" className="text-sf-border" />}
      {yZero !== null && <line x1={PL} y1={yZero} x2={PL + PW} y2={yZero} stroke="currentColor" strokeOpacity={0.15} strokeWidth={1} strokeDasharray="4,3" className="text-sf-border" />}

      {/* Tick labels */}
      {Array.from({ length: xticks }, (_, i) => {
        const v = xMin + (i / (xticks - 1)) * (xMax - xMin);
        return <text key={i} x={toX(v, xMin, xMax)} y={H - 4} textAnchor="middle" fontSize={8} fill="currentColor" fillOpacity={0.35} fontFamily="DM Mono, monospace">{v.toFixed(1)}</text>;
      })}
      {Array.from({ length: yticks }, (_, i) => {
        const v = yMin + (i / (yticks - 1)) * (yMax - yMin);
        return <text key={i} x={PL - 4} y={toY(v, yMin, yMax) + 3} textAnchor="end" fontSize={8} fill="currentColor" fillOpacity={0.35} fontFamily="DM Mono, monospace">{v.toFixed(1)}</text>;
      })}

      {xLabel && <text x={PL + PW / 2} y={H - 2} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.4} fontFamily="DM Mono, monospace">{xLabel}</text>}
      {yLabel && <text x={10} y={PT + PH / 2 + 3} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.4} transform={`rotate(-90,10,${PT + PH / 2})`} fontFamily="DM Mono, monospace">{yLabel}</text>}
    </g>
  );
}

// ── Equation visualizers ───────────────────────────────────────────────────────

function LinearViz({ m, b, highlight }: { m: number; b: number; highlight: string | null }) {
  const id = useId();
  const xs = linspace(-4, 4);
  const ys = xs.map(x => m * x + b);
  const yMin = -6, yMax = 6;
  const path = buildPath(xs, ys, -4, 4, yMin, yMax);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
      <defs><clipPath id={`${id}-c`}><rect x={PL} y={PT} width={PW} height={PH} /></clipPath></defs>
      <Axes xMin={-4} xMax={4} yMin={yMin} yMax={yMax} xLabel="x" yLabel="y" />
      <path d={path} fill="none" stroke="var(--color-sf-accent)" strokeWidth={2.5} strokeLinecap="round" clipPath={`url(#${id}-c)`} />
      {/* Y-intercept dot */}
      <circle cx={toX(0, -4, 4)} cy={toY(b, yMin, yMax)} r={4} fill="var(--color-sf-teal)" />
    </svg>
  );
}

function QuadraticViz({ a, b, c, highlight }: { a: number; b: number; c: number; highlight: string | null }) {
  const id = useId();
  const xs = linspace(-4, 4);
  const ys = xs.map(x => a * x * x + b * x + c);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const yMin = minY - (maxY - minY) * 0.1, yMax = maxY + (maxY - minY) * 0.2;
  const path = buildPath(xs, ys, -4, 4, yMin, yMax);
  // Vertex
  const vx = -b / (2 * a || 0.001);
  const vy = a * vx * vx + b * vx + c;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
      <defs><clipPath id={`${id}-c`}><rect x={PL} y={PT} width={PW} height={PH} /></clipPath></defs>
      <Axes xMin={-4} xMax={4} yMin={yMin} yMax={yMax} xLabel="x" yLabel="y" />
      <path d={path} fill="none" stroke="var(--color-sf-accent)" strokeWidth={2.5} strokeLinecap="round" clipPath={`url(#${id}-c)`} />
      {/* Vertex */}
      {Math.abs(vx) <= 4 && (
        <circle cx={toX(vx, -4, 4)} cy={toY(vy, yMin, yMax)} r={4} fill="var(--color-sf-teal)" />
      )}
    </svg>
  );
}

function NormalViz({ mu, sigma }: { mu: number; sigma: number }) {
  const id = useId();
  const xs = linspace(-4, 4);
  const ys = xs.map(x => (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mu) / sigma) ** 2));
  const yMax = Math.max(...ys) * 1.15;
  const path = buildPath(xs, ys, -4, 4, 0, yMax);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-sf-teal)" stopOpacity={0.2} />
          <stop offset="100%" stopColor="var(--color-sf-teal)" stopOpacity={0} />
        </linearGradient>
        <clipPath id={`${id}-c`}><rect x={PL} y={PT} width={PW} height={PH} /></clipPath>
      </defs>
      <Axes xMin={-4} xMax={4} yMin={0} yMax={yMax} xLabel="x" yLabel="p(x)" />
      <path d={`${path} L${toX(4, -4, 4)},${toY(0, 0, yMax)} L${toX(-4, -4, 4)},${toY(0, 0, yMax)} Z`}
        fill={`url(#${id}-fill)`} clipPath={`url(#${id}-c)`} />
      <path d={path} fill="none" stroke="var(--color-sf-teal)" strokeWidth={2.5} strokeLinecap="round" clipPath={`url(#${id}-c)`} />
      {/* Mean line */}
      <line x1={toX(mu, -4, 4)} y1={PT} x2={toX(mu, -4, 4)} y2={PT + PH} stroke="var(--color-sf-accent)" strokeWidth={1} strokeDasharray="4,3" />
    </svg>
  );
}

function SigmoidViz({ k }: { k: number }) {
  const id = useId();
  const xs = linspace(-5, 5);
  const ys = xs.map(x => 1 / (1 + Math.exp(-k * x)));
  const path = buildPath(xs, ys, -5, 5, 0, 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
      <defs><clipPath id={`${id}-c`}><rect x={PL} y={PT} width={PW} height={PH} /></clipPath></defs>
      <Axes xMin={-5} xMax={5} yMin={0} yMax={1} xLabel="x" yLabel="σ(x)" />
      <path d={path} fill="none" stroke="var(--color-sf-accent)" strokeWidth={2.5} strokeLinecap="round" clipPath={`url(#${id}-c)`} />
      {/* 0.5 line */}
      <line x1={PL} y1={toY(0.5, 0, 1)} x2={PL + PW} y2={toY(0.5, 0, 1)} stroke="var(--color-sf-teal)" strokeWidth={1} strokeDasharray="4,3" strokeOpacity={0.5} />
    </svg>
  );
}

// ── Param row ──────────────────────────────────────────────────────────────────

function ParamRow({ symbol, label, value, min, max, step, onChange, highlight, onHighlight }: {
  symbol: string; label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; highlight: boolean;
  onHighlight: (h: boolean) => void;
}) {
  return (
    <div
      className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${highlight ? 'bg-sf-accent/8 border border-sf-accent/20' : 'hover:bg-sf-elevated'}`}
      onMouseEnter={() => onHighlight(true)} onMouseLeave={() => onHighlight(false)}>
      <span className="w-6 text-center text-sm font-mono text-sf-accent font-semibold">{symbol}</span>
      <span className="text-[12px] text-sf-secondary w-24 shrink-0">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="flex-1 accent-sf-accent h-1.5 rounded-full" />
      <span className="w-10 text-right text-[12px] font-mono text-sf-text font-medium">{value.toFixed(step < 1 ? 2 : 0)}</span>
    </div>
  );
}

// ── Equation configs ───────────────────────────────────────────────────────────

const EQ_LABELS = { linear: 'Linear Function', quadratic: 'Quadratic', normal: 'Normal Distribution', sigmoid: 'Sigmoid' };

// ── Main component ─────────────────────────────────────────────────────────────

export default function MathVisualizer({ equation: initEq = 'linear', title }: MathVisualizerProps) {
  const [activeEq, setActiveEq] = useState(initEq);
  const [highlight, setHighlight] = useState<string | null>(null);

  // Linear: y = mx + b
  const [m, setM] = useState(1);
  const [b, setB] = useState(0);

  // Quadratic: y = ax² + bx + c
  const [qa, setQa] = useState(1);
  const [qb, setQb] = useState(0);
  const [qc, setQc] = useState(0);

  // Normal: μ, σ
  const [mu, setMu] = useState(0);
  const [sigma, setSigma] = useState(1);

  // Sigmoid: k
  const [k, setK] = useState(1);

  return (
    <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-sf-border bg-sf-elevated">
        <div>
          <p className="sf-label text-sf-coral">Math Visualizer</p>
          <h3 className="text-[14px] font-semibold text-sf-text mt-0.5">{title ?? EQ_LABELS[activeEq]}</h3>
        </div>
        <div className="flex gap-1">
          {Object.entries(EQ_LABELS).map(([key, label]) => (
            <button key={key} onClick={() => setActiveEq(key as typeof activeEq)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${activeEq === key ? 'bg-sf-coral/20 text-sf-coral border border-sf-coral/30' : 'text-sf-secondary hover:text-sf-text hover:bg-sf-elevated'}`}>
              {label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Equation display */}
        <div className="flex items-center justify-center py-3 rounded-xl bg-sf-bg border border-sf-border-sub text-[16px]">
          {activeEq === 'linear' && (
            <span className="flex items-center gap-1">
              <span className="text-sf-secondary font-mono text-sm">y =</span>
              <span onMouseEnter={() => setHighlight('m')} onMouseLeave={() => setHighlight(null)} className={`cursor-pointer transition-colors ${highlight === 'm' ? 'text-sf-accent' : 'text-sf-text'}`}>
                <KaTeXSpan tex={`${m.toFixed(2)}x`} highlight={highlight === 'm'} />
              </span>
              <span className="text-sf-secondary font-mono text-sm"> + </span>
              <span onMouseEnter={() => setHighlight('b')} onMouseLeave={() => setHighlight(null)} className={`cursor-pointer transition-colors ${highlight === 'b' ? 'text-sf-accent' : 'text-sf-text'}`}>
                <KaTeXSpan tex={`${b.toFixed(2)}`} highlight={highlight === 'b'} />
              </span>
            </span>
          )}
          {activeEq === 'quadratic' && (
            <KaTeXSpan tex={`y = ${qa.toFixed(2)}x^2 + ${qb.toFixed(2)}x + ${qc.toFixed(2)}`} display />
          )}
          {activeEq === 'normal' && (
            <KaTeXSpan tex={`p(x) = \\frac{1}{${sigma.toFixed(2)}\\sqrt{2\\pi}}e^{-\\frac{(x-${mu.toFixed(2)})^2}{2\\cdot${sigma.toFixed(2)}^2}}`} display />
          )}
          {activeEq === 'sigmoid' && (
            <KaTeXSpan tex={`\\sigma(x) = \\frac{1}{1+e^{-${k.toFixed(2)}x}}`} display />
          )}
        </div>

        {/* Chart */}
        <motion.div key={activeEq} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}
          className="rounded-xl bg-sf-bg border border-sf-border-sub p-2 overflow-hidden">
          {activeEq === 'linear' && <LinearViz m={m} b={b} highlight={highlight} />}
          {activeEq === 'quadratic' && <QuadraticViz a={qa} b={qb} c={qc} highlight={highlight} />}
          {activeEq === 'normal' && <NormalViz mu={mu} sigma={sigma} />}
          {activeEq === 'sigmoid' && <SigmoidViz k={k} />}
        </motion.div>

        {/* Parameters */}
        <div className="space-y-1">
          {activeEq === 'linear' && (
            <>
              <ParamRow symbol="m" label="Slope" value={m} min={-3} max={3} step={0.1} onChange={setM} highlight={highlight === 'm'} onHighlight={h => setHighlight(h ? 'm' : null)} />
              <ParamRow symbol="b" label="Y-intercept" value={b} min={-5} max={5} step={0.1} onChange={setB} highlight={highlight === 'b'} onHighlight={h => setHighlight(h ? 'b' : null)} />
              <p className="text-[11px] text-sf-muted px-3 pt-1">Slope controls the steepness; y-intercept is where the line crosses the y-axis.</p>
            </>
          )}
          {activeEq === 'quadratic' && (
            <>
              <ParamRow symbol="a" label="x² coefficient" value={qa} min={-3} max={3} step={0.1} onChange={setQa} highlight={highlight === 'a'} onHighlight={h => setHighlight(h ? 'a' : null)} />
              <ParamRow symbol="b" label="x coefficient" value={qb} min={-5} max={5} step={0.1} onChange={setQb} highlight={highlight === 'b'} onHighlight={h => setHighlight(h ? 'b' : null)} />
              <ParamRow symbol="c" label="constant" value={qc} min={-5} max={5} step={0.1} onChange={setQc} highlight={highlight === 'c'} onHighlight={h => setHighlight(h ? 'c' : null)} />
              <p className="text-[11px] text-sf-muted px-3 pt-1">a {'>'} 0 → opens up (minimum). a {'<'} 0 → opens down (maximum). Vertex at x = −b/2a.</p>
            </>
          )}
          {activeEq === 'normal' && (
            <>
              <ParamRow symbol="μ" label="Mean" value={mu} min={-3} max={3} step={0.1} onChange={setMu} highlight={false} onHighlight={() => {}} />
              <ParamRow symbol="σ" label="Std Dev" value={sigma} min={0.3} max={3} step={0.1} onChange={setSigma} highlight={false} onHighlight={() => {}} />
              <p className="text-[11px] text-sf-muted px-3 pt-1">μ shifts the peak left/right. σ controls the width (spread). Area under the curve is always 1.</p>
            </>
          )}
          {activeEq === 'sigmoid' && (
            <>
              <ParamRow symbol="k" label="Steepness" value={k} min={0.1} max={5} step={0.1} onChange={setK} highlight={false} onHighlight={() => {}} />
              <p className="text-[11px] text-sf-muted px-3 pt-1">k controls how sharply the function transitions. Large k → step function. Used as activation in neural networks.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
