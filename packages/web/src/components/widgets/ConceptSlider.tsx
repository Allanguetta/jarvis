'use client';

import React, { useState, useMemo, useId } from 'react';
import { motion } from 'framer-motion';

export interface ConceptSliderProps {
  concept?: 'gradient_descent' | 'normal_distribution' | 'polynomial_fitting';
  title?: string;
}

// ── Math helpers ───────────────────────────────────────────────────────────────

const SVG_W = 480;
const SVG_H = 200;
const PAD = { left: 36, right: 16, top: 12, bottom: 28 };
const PLOT_W = SVG_W - PAD.left - PAD.right;
const PLOT_H = SVG_H - PAD.top - PAD.bottom;

function toSvgX(x: number, xMin: number, xMax: number) {
  return PAD.left + ((x - xMin) / (xMax - xMin)) * PLOT_W;
}
function toSvgY(y: number, yMin: number, yMax: number) {
  return PAD.top + PLOT_H - ((y - yMin) / (yMax - yMin)) * PLOT_H;
}

function buildPath(points: [number, number][], xMin: number, xMax: number, yMin: number, yMax: number) {
  return points.map(([x, y], i) => {
    const sx = toSvgX(x, xMin, xMax);
    const sy = toSvgY(Math.max(yMin, Math.min(yMax, y)), yMin, yMax);
    return `${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
  }).join(' ');
}

function linspace(min: number, max: number, n = 200) {
  return Array.from({ length: n }, (_, i) => min + (i / (n - 1)) * (max - min));
}

// ── Gradient Descent ───────────────────────────────────────────────────────────

function lossFunc(x: number) { return 0.4 * (x - 3) ** 2 + 0.4 * Math.sin(2.5 * x); }
function lossGrad(x: number) { return 0.8 * (x - 3) + 1.0 * Math.cos(2.5 * x); }

function gradientDescentPath(start: number, lr: number, steps = 18): number[] {
  const path = [start];
  let x = start;
  for (let i = 0; i < steps; i++) {
    x = x - lr * lossGrad(x);
    x = Math.max(-2, Math.min(8, x));
    path.push(x);
  }
  return path;
}

function GradientDescentViz({ lr, start }: { lr: number; start: number }) {
  const id = useId();
  const X_MIN = -2, X_MAX = 8, Y_MIN = -0.5, Y_MAX = 7;
  const xs = linspace(X_MIN, X_MAX);
  const lossCurve: [number, number][] = xs.map(x => [x, lossFunc(x)]);
  const path = gradientDescentPath(start, lr);

  const converged = Math.abs(lossGrad(path[path.length - 1]!)) < 0.05;
  const diverged = Math.abs(path[path.length - 1]!) > 7;

  return (
    <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full overflow-visible">
      <defs>
        <linearGradient id={`${id}-grad`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-sf-accent)" stopOpacity={0.15} />
          <stop offset="100%" stopColor="var(--color-sf-accent)" stopOpacity={0} />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={PAD.left} y={PAD.top} width={PLOT_W} height={PLOT_H} />
        </clipPath>
      </defs>

      {/* Axes */}
      <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={PAD.top + PLOT_H} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />
      <line x1={PAD.left} y1={PAD.top + PLOT_H} x2={PAD.left + PLOT_W} y2={PAD.top + PLOT_H} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />
      <text x={PAD.left - 4} y={PAD.top + PLOT_H / 2} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.4} transform={`rotate(-90,${PAD.left - 4},${PAD.top + PLOT_H / 2})`} fontFamily="DM Mono, monospace">Loss</text>
      <text x={PAD.left + PLOT_W / 2} y={SVG_H - 2} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.4} fontFamily="DM Mono, monospace">θ (parameter)</text>

      {/* Loss curve fill */}
      <path d={buildPath(lossCurve, X_MIN, X_MAX, Y_MIN, Y_MAX) + ` L${toSvgX(X_MAX, X_MIN, X_MAX)},${PAD.top + PLOT_H} L${toSvgX(X_MIN, X_MIN, X_MAX)},${PAD.top + PLOT_H} Z`}
        fill={`url(#${id}-grad)`} clipPath={`url(#${id}-clip)`} />

      {/* Loss curve */}
      <path d={buildPath(lossCurve, X_MIN, X_MAX, Y_MIN, Y_MAX)}
        fill="none" stroke="var(--color-sf-accent)" strokeWidth={2} strokeLinecap="round" clipPath={`url(#${id}-clip)`} />

      {/* Descent path */}
      <g clipPath={`url(#${id}-clip)`}>
        {path.slice(0, -1).map((x, i) => {
          const x2 = path[i + 1]!;
          const y1 = lossFunc(x), y2 = lossFunc(x2);
          const sx1 = toSvgX(x, X_MIN, X_MAX), sy1 = toSvgY(Math.max(Y_MIN, Math.min(Y_MAX, y1)), Y_MIN, Y_MAX);
          const sx2 = toSvgX(x2, X_MIN, X_MAX), sy2 = toSvgY(Math.max(Y_MIN, Math.min(Y_MAX, y2)), Y_MIN, Y_MAX);
          const colour = diverged ? 'var(--color-sf-coral)' : converged ? 'var(--color-sf-success)' : 'var(--color-sf-teal)';
          return <line key={i} x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke={colour} strokeWidth={1.5} strokeOpacity={0.4 + (i / path.length) * 0.6} />;
        })}

        {/* Current position dot */}
        {(() => {
          const x = path[path.length - 1]!;
          const y = lossFunc(x);
          const sx = toSvgX(x, X_MIN, X_MAX);
          const sy = toSvgY(Math.max(Y_MIN, Math.min(Y_MAX, y)), Y_MIN, Y_MAX);
          return (
            <g>
              <circle cx={sx} cy={sy} r={6} fill={diverged ? 'var(--color-sf-coral)' : 'var(--color-sf-teal)'} opacity={0.3} />
              <circle cx={sx} cy={sy} r={3.5} fill={diverged ? 'var(--color-sf-coral)' : 'var(--color-sf-teal)'} />
            </g>
          );
        })()}
      </g>

      {/* Status */}
      <text x={PAD.left + PLOT_W - 4} y={PAD.top + 12} textAnchor="end" fontSize={9} fontFamily="DM Mono, monospace"
        fill={diverged ? 'var(--color-sf-coral)' : converged ? 'var(--color-sf-success)' : 'var(--color-sf-teal)'}>
        {diverged ? 'Diverging ↗' : converged ? 'Converged ✓' : 'Descending...'}
      </text>
    </svg>
  );
}

// ── Normal Distribution ────────────────────────────────────────────────────────

function normalPdf(x: number, mu: number, sigma: number) {
  return (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mu) / sigma) ** 2);
}

function NormalDistViz({ mu, sigma }: { mu: number; sigma: number }) {
  const id = useId();
  const X_MIN = -5, X_MAX = 5;
  const peak = normalPdf(mu, mu, sigma);
  const Y_MIN = 0, Y_MAX = peak * 1.2;
  const xs = linspace(X_MIN, X_MAX);
  const curve: [number, number][] = xs.map(x => [x, normalPdf(x, mu, sigma)]);

  return (
    <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full overflow-visible">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-sf-teal)" stopOpacity={0.2} />
          <stop offset="100%" stopColor="var(--color-sf-teal)" stopOpacity={0} />
        </linearGradient>
      </defs>
      <line x1={PAD.left} y1={PAD.top + PLOT_H} x2={PAD.left + PLOT_W} y2={PAD.top + PLOT_H} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />
      {/* Zero axis */}
      {mu >= X_MIN && mu <= X_MAX && (
        <line x1={toSvgX(mu, X_MIN, X_MAX)} y1={PAD.top} x2={toSvgX(mu, X_MIN, X_MAX)} y2={PAD.top + PLOT_H}
          stroke="var(--color-sf-teal)" strokeWidth={1} strokeDasharray="3,3" strokeOpacity={0.5} />
      )}
      {/* ±σ markers */}
      {[mu - sigma, mu + sigma].map((x, i) => (
        <g key={i}>
          <line x1={toSvgX(x, X_MIN, X_MAX)} y1={PAD.top + PLOT_H - 4} x2={toSvgX(x, X_MIN, X_MAX)} y2={PAD.top + PLOT_H + 4}
            stroke="var(--color-sf-accent)" strokeWidth={1.5} />
          <text x={toSvgX(x, X_MIN, X_MAX)} y={PAD.top + PLOT_H + 14} textAnchor="middle" fontSize={8}
            fill="var(--color-sf-accent)" fillOpacity={0.7} fontFamily="DM Mono, monospace">
            {i === 0 ? 'μ−σ' : 'μ+σ'}
          </text>
        </g>
      ))}
      <path d={buildPath(curve, X_MIN, X_MAX, Y_MIN, Y_MAX) + ` L${toSvgX(X_MAX, X_MIN, X_MAX)},${PAD.top + PLOT_H} L${toSvgX(X_MIN, X_MIN, X_MAX)},${PAD.top + PLOT_H} Z`}
        fill={`url(#${id}-fill)`} />
      <path d={buildPath(curve, X_MIN, X_MAX, Y_MIN, Y_MAX)} fill="none" stroke="var(--color-sf-teal)" strokeWidth={2.5} strokeLinecap="round" />
      <text x={PAD.left + 6} y={PAD.top + 14} fontSize={9} fill="var(--color-sf-muted)" fontFamily="DM Mono, monospace">
        μ={mu.toFixed(1)}, σ={sigma.toFixed(1)}
      </text>
    </svg>
  );
}

// ── Polynomial Fitting ─────────────────────────────────────────────────────────

const NOISY_POINTS: [number, number][] = [
  [-2, 4.2], [-1.5, 2.1], [-1, 1.3], [-0.5, 0.6], [0, 0.2], [0.5, 0.4], [1, 1.1],
  [1.5, 2.3], [2, 4.1], [2.5, 5.8], [-1.8, 3.1], [0.8, 0.9], [1.8, 3.4], [-0.8, 0.8],
];

function polyFit(degree: number, xs: number[]): number[] {
  // Simple polynomial y = sum(a_i * x^i) fitted to NOISY_POINTS via least squares (Vandermonde)
  const n = NOISY_POINTS.length;
  const d = degree + 1;
  // Build Vandermonde matrix
  const A: number[][] = NOISY_POINTS.map(([x]) => Array.from({ length: d }, (_, k) => Math.pow(x, k)));
  const b = NOISY_POINTS.map(([, y]) => y);
  // Normal equations: A^T A coeffs = A^T b (simple Gauss elimination)
  const ATA = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => A.reduce((s, row) => s + row[i]! * row[j]!, 0)));
  const ATb = Array.from({ length: d }, (_, i) => A.reduce((s, row, r) => s + row[i]! * b[r]!, 0));
  // Augmented matrix
  const aug = ATA.map((row, i) => [...row, ATb[i]!]);
  for (let col = 0; col < d; col++) {
    const pivot = aug.findIndex((row, r) => r >= col && Math.abs(row[col]!) > 1e-10);
    if (pivot < 0) continue;
    const tmp = aug[col]!; aug[col] = aug[pivot]!; aug[pivot] = tmp;
    const pivotVal = aug[col]![col]!;
    aug[col] = aug[col]!.map(v => v / pivotVal);
    for (let r = 0; r < d; r++) {
      if (r !== col) {
        const factor = aug[r]![col]!;
        aug[r] = aug[r]!.map((v, k) => v - factor * aug[col]![k]!);
      }
    }
  }
  const coeffs = aug.map(row => row[d]!);
  return xs.map(x => coeffs.reduce((s, c, k) => s + c * Math.pow(x, k), 0));
}

function PolynomialViz({ degree }: { degree: number }) {
  const X_MIN = -2.5, X_MAX = 3;
  const xs = linspace(X_MIN, X_MAX, 150);
  const ys = polyFit(degree, xs);
  const Y_MIN = -1, Y_MAX = 10;
  const curve: [number, number][] = xs.map((x, i) => [x, ys[i]!]);

  return (
    <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full overflow-visible">
      <line x1={PAD.left} y1={PAD.top + PLOT_H} x2={PAD.left + PLOT_W} y2={PAD.top + PLOT_H} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />
      <line x1={PAD.left} y1={PAD.top} x2={PAD.left} y2={PAD.top + PLOT_H} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} className="text-sf-border" />

      {/* Data points */}
      {NOISY_POINTS.map(([x, y], i) => (
        <circle key={i} cx={toSvgX(x, X_MIN, X_MAX)} cy={toSvgY(Math.max(Y_MIN, Math.min(Y_MAX, y)), Y_MIN, Y_MAX)}
          r={4} fill="var(--color-sf-accent)" fillOpacity={0.7} />
      ))}

      {/* Fitted curve */}
      <path d={buildPath(curve, X_MIN, X_MAX, Y_MIN, Y_MAX)} fill="none"
        stroke={degree <= 2 ? 'var(--color-sf-teal)' : degree <= 4 ? 'var(--color-sf-accent)' : 'var(--color-sf-coral)'}
        strokeWidth={2} strokeLinecap="round" />

      <text x={PAD.left + PLOT_W - 4} y={PAD.top + 14} textAnchor="end" fontSize={9} fontFamily="DM Mono, monospace"
        fill={degree <= 2 ? 'var(--color-sf-teal)' : degree <= 4 ? 'var(--color-sf-accent)' : 'var(--color-sf-coral)'}>
        {degree <= 2 ? 'Underfitting' : degree <= 5 ? 'Good fit' : 'Overfitting'}
      </text>
    </svg>
  );
}

// ── Param slider ───────────────────────────────────────────────────────────────

function ParamSlider({ label, value, min, max, step, onChange, format }: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; format?: (v: number) => string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[12px] text-sf-secondary w-32 shrink-0">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="flex-1 accent-sf-accent h-1.5 rounded-full" />
      <span className="w-14 text-right text-[12px] font-mono text-sf-text font-medium">{format ? format(value) : value}</span>
    </div>
  );
}

// ── Presets ────────────────────────────────────────────────────────────────────

const GD_PRESETS = [
  { label: 'Too slow', lr: 0.02, start: -1 },
  { label: 'Just right', lr: 0.15, start: -1 },
  { label: 'Overshooting', lr: 0.85, start: -1 },
];

// ── Main Component ─────────────────────────────────────────────────────────────

const CONCEPT_LABELS = {
  gradient_descent: 'Gradient Descent',
  normal_distribution: 'Normal Distribution',
  polynomial_fitting: 'Polynomial Fitting',
};

export default function ConceptSlider({ concept = 'gradient_descent', title }: ConceptSliderProps) {
  const [activeConcept, setActiveConcept] = useState(concept);

  // GD state
  const [lr, setLr] = useState(0.15);
  const [start, setStart] = useState(-1.0);

  // Normal dist state
  const [mu, setMu] = useState(0.0);
  const [sigma, setSigma] = useState(1.0);

  // Polynomial state
  const [degree, setDegree] = useState(2);

  return (
    <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-sf-border bg-sf-elevated">
        <div>
          <p className="sf-label text-sf-teal">Concept Slider</p>
          <h3 className="text-[14px] font-semibold text-sf-text mt-0.5">{title ?? CONCEPT_LABELS[activeConcept]}</h3>
        </div>
        <div className="flex gap-1">
          {Object.entries(CONCEPT_LABELS).map(([key, label]) => (
            <button key={key} onClick={() => setActiveConcept(key as typeof activeConcept)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${activeConcept === key ? 'bg-sf-teal text-white' : 'text-sf-secondary hover:text-sf-text hover:bg-sf-elevated'}`}>
              {label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5">
        {/* Visualization */}
        <motion.div key={activeConcept} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}
          className="mb-4 rounded-xl bg-sf-bg border border-sf-border-sub p-2 overflow-hidden">
          {activeConcept === 'gradient_descent' && <GradientDescentViz lr={lr} start={start} />}
          {activeConcept === 'normal_distribution' && <NormalDistViz mu={mu} sigma={sigma} />}
          {activeConcept === 'polynomial_fitting' && <PolynomialViz degree={degree} />}
        </motion.div>

        {/* Controls */}
        <div className="space-y-3">
          {activeConcept === 'gradient_descent' && (
            <>
              <div className="flex gap-2 mb-3">
                {GD_PRESETS.map(p => (
                  <button key={p.label} onClick={() => { setLr(p.lr); setStart(p.start); }}
                    className="px-2.5 py-1 rounded-lg text-xs border border-sf-border text-sf-secondary hover:text-sf-text hover:bg-sf-elevated transition-colors">
                    {p.label}
                  </button>
                ))}
              </div>
              <ParamSlider label="Learning Rate (α)" value={lr} min={0.01} max={1.2} step={0.01} onChange={setLr} format={v => v.toFixed(2)} />
              <ParamSlider label="Starting Position" value={start} min={-2} max={7} step={0.1} onChange={setStart} format={v => v.toFixed(1)} />
              <p className="text-[11px] text-sf-muted leading-relaxed">
                Too small → very slow convergence. Too large → oscillates or diverges. The sweet spot finds the minimum efficiently.
              </p>
            </>
          )}
          {activeConcept === 'normal_distribution' && (
            <>
              <ParamSlider label="Mean (μ)" value={mu} min={-3} max={3} step={0.1} onChange={setMu} format={v => v.toFixed(1)} />
              <ParamSlider label="Std Dev (σ)" value={sigma} min={0.3} max={3} step={0.1} onChange={setSigma} format={v => v.toFixed(1)} />
              <p className="text-[11px] text-sf-muted">
                μ shifts the centre. σ controls spread — small σ = narrow peak, large σ = wide flat curve.
              </p>
            </>
          )}
          {activeConcept === 'polynomial_fitting' && (
            <>
              <ParamSlider label="Polynomial Degree" value={degree} min={1} max={9} step={1} onChange={setDegree} format={v => `degree ${v}`} />
              <p className="text-[11px] text-sf-muted">
                Degree 1–2: underfitting (misses the pattern). Degree 3–5: good fit. Degree 7+: overfitting (chases noise).
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
