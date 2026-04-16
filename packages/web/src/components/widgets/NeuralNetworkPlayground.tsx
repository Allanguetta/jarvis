'use client';

import React, { useState, useMemo, useCallback, useEffect, useRef, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface NeuralNetworkPlaygroundProps {
  layers?: number[];
  dataset?: 'xor' | 'circle' | 'spiral';
  title?: string;
}

// ── Activation functions ───────────────────────────────────────────────────────

type ActivationFn = 'relu' | 'sigmoid' | 'tanh' | 'linear';

function activate(x: number, fn: ActivationFn): number {
  if (fn === 'relu') return Math.max(0, x);
  if (fn === 'sigmoid') return 1 / (1 + Math.exp(-x));
  if (fn === 'tanh') return Math.tanh(x);
  return x;
}

// ── Dataset generators ─────────────────────────────────────────────────────────

function xorData(): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const x = (Math.random() * 2 - 1) * 0.95;
    const y = (Math.random() * 2 - 1) * 0.95;
    const label = (x > 0) === (y > 0) ? 0 : 1;
    pts.push([x, y, label]);
  }
  return pts;
}

function circleData(): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const r = Math.random();
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    pts.push([x, y, r < 0.55 ? 1 : 0]);
  }
  return pts;
}

function spiralData(): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const r = t / (2 * Math.PI);
    const noise = (Math.random() - 0.5) * 0.2;
    if (i < 20) {
      pts.push([Math.cos(t) * r + noise, Math.sin(t) * r + noise, 0]);
    } else {
      pts.push([Math.cos(t + Math.PI) * r + noise, Math.sin(t + Math.PI) * r + noise, 1]);
    }
  }
  return pts;
}

// ── Network state ──────────────────────────────────────────────────────────────

interface LayerState { neurons: number; activation: ActivationFn; }

function initWeights(layers: LayerState[]): number[][][] {
  return layers.slice(0, -1).map((layer, i) => {
    const fanIn = layer.neurons;
    const fanOut = layers[i + 1]!.neurons;
    const scale = Math.sqrt(2 / fanIn);
    return Array.from({ length: fanOut }, () =>
      Array.from({ length: fanIn }, () => (Math.random() * 2 - 1) * scale)
    );
  });
}

function initBiases(layers: LayerState[]): number[][] {
  return layers.slice(1).map(l => Array.from({ length: l.neurons }, () => 0));
}

function forward(input: number[], layers: LayerState[], weights: number[][][], biases: number[][]): number[][] {
  const activations: number[][] = [input];
  for (let l = 0; l < weights.length; l++) {
    const prev = activations[activations.length - 1]!;
    const next = weights[l]!.map((row, i) => {
      const sum = row.reduce((s, w, j) => s + w * prev[j]!, 0) + biases[l]![i]!;
      return activate(sum, layers[l + 1]!.activation);
    });
    activations.push(next);
  }
  return activations;
}

// ── Decision boundary ──────────────────────────────────────────────────────────

const GRID_SIZE = 24;

function computeBoundary(layers: LayerState[], weights: number[][][], biases: number[][]): number[] {
  const grid: number[] = [];
  for (let yi = 0; yi < GRID_SIZE; yi++) {
    for (let xi = 0; xi < GRID_SIZE; xi++) {
      const x = (xi / (GRID_SIZE - 1)) * 2 - 1;
      const y = ((GRID_SIZE - 1 - yi) / (GRID_SIZE - 1)) * 2 - 1;
      const acts = forward([x, y], layers, weights, biases);
      const out = acts[acts.length - 1]![0] ?? 0;
      grid.push(activate(out, 'sigmoid'));
    }
  }
  return grid;
}

// ── SVG Network Layout ─────────────────────────────────────────────────────────

const NET_W = 320, NET_H = 220;

function neuronPositions(layers: LayerState[]): [number, number][][] {
  return layers.map((layer, li) => {
    const x = 30 + (li / (layers.length - 1)) * (NET_W - 60);
    return Array.from({ length: layer.neurons }, (_, ni) => {
      const spacing = Math.min(44, NET_H / (layer.neurons + 1));
      const totalH = (layer.neurons - 1) * spacing;
      const y = NET_H / 2 - totalH / 2 + ni * spacing;
      return [x, y] as [number, number];
    });
  });
}

const ACT_COLORS: Record<ActivationFn, string> = {
  relu: 'var(--color-sf-teal)',
  sigmoid: 'var(--color-sf-accent)',
  tanh: 'var(--color-sf-coral)',
  linear: 'var(--color-sf-muted)',
};

const LAYER_COLOURS = ['#818CF8', '#6EE7B7', '#FCD34D', '#F9A8D4', '#93C5FD'];

// ── Main component ─────────────────────────────────────────────────────────────

const ACTIVATIONS: ActivationFn[] = ['relu', 'sigmoid', 'tanh', 'linear'];
const DATASET_LABELS = { xor: 'XOR', circle: 'Circle', spiral: 'Spiral' };

export default function NeuralNetworkPlayground({
  layers: initLayerSizes = [2, 4, 4, 1],
  dataset: initDataset = 'circle',
  title,
}: NeuralNetworkPlaygroundProps) {
  const id = useId();
  const [layers, setLayers] = useState<LayerState[]>(() =>
    initLayerSizes.map((n, i) => ({
      neurons: n,
      activation: i === 0 ? 'linear' : i === initLayerSizes.length - 1 ? 'sigmoid' : 'relu',
    }))
  );
  const [weights, setWeights] = useState<number[][][]>(() => initWeights(layers));
  const [biases, setBiases] = useState<number[][]>(() => initBiases(layers));
  const [dataset, setDataset] = useState<'xor' | 'circle' | 'spiral'>(initDataset);
  const [dataPoints] = useState<[number, number, number][]>(() => circleData());
  const [activeNeuron, setActiveNeuron] = useState<[number, number] | null>(null);
  const [animStep, setAnimStep] = useState<number | null>(null);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const dataByDataset = useMemo(() => {
    if (dataset === 'xor') return xorData();
    if (dataset === 'spiral') return spiralData();
    return circleData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset]);

  const boundary = useMemo(() => computeBoundary(layers, weights, biases), [layers, weights, biases]);
  const positions = useMemo(() => neuronPositions(layers), [layers]);

  const randomizeWeights = useCallback(() => {
    setWeights(initWeights(layers));
    setBiases(initBiases(layers));
  }, [layers]);

  const addLayer = () => {
    if (layers.length >= 6) return;
    const newLayers: LayerState[] = [
      ...layers.slice(0, -1),
      { neurons: 3, activation: 'relu' },
      layers[layers.length - 1]!,
    ];
    setLayers(newLayers);
    setWeights(initWeights(newLayers));
    setBiases(initBiases(newLayers));
  };

  const removeLayer = () => {
    if (layers.length <= 2) return;
    const newLayers = [...layers.slice(0, -2), layers[layers.length - 1]!];
    setLayers(newLayers);
    setWeights(initWeights(newLayers));
    setBiases(initBiases(newLayers));
  };

  const updateNeurons = (li: number, delta: number) => {
    if (li === 0 || li === layers.length - 1) return;
    const newLayers = layers.map((l, i) => i === li ? { ...l, neurons: Math.max(1, Math.min(8, l.neurons + delta)) } : l);
    setLayers(newLayers);
    setWeights(initWeights(newLayers));
    setBiases(initBiases(newLayers));
  };

  const updateActivation = (li: number, fn: ActivationFn) => {
    setLayers(prev => prev.map((l, i) => i === li ? { ...l, activation: fn } : l));
  };

  // Forward pass animation
  const runAnimation = () => {
    if (animRef.current) clearInterval(animRef.current);
    setAnimStep(0);
    let step = 0;
    animRef.current = setInterval(() => {
      step++;
      setAnimStep(step);
      if (step >= layers.length) {
        clearInterval(animRef.current!);
        setTimeout(() => setAnimStep(null), 800);
      }
    }, 250);
  };
  useEffect(() => () => { if (animRef.current) clearInterval(animRef.current); }, []);

  // Sample point for animation
  const samplePt = dataByDataset[0] ?? [-0.5, 0.3, 1];
  const sampleActivations = useMemo(() => forward([samplePt[0], samplePt[1]], layers, weights, biases), [samplePt, layers, weights, biases]);

  const CELL = 280 / GRID_SIZE;

  return (
    <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-sf-border bg-sf-elevated">
        <div>
          <p className="sf-label text-violet-400">Neural Network Playground</p>
          <h3 className="text-[14px] font-semibold text-sf-text mt-0.5">{title ?? 'Interactive Neural Network'}</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="sf-label">Dataset</span>
          {Object.entries(DATASET_LABELS).map(([key, label]) => (
            <button key={key} onClick={() => setDataset(key as typeof dataset)}
              className={`px-2 py-0.5 rounded text-xs transition-colors ${dataset === key ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30' : 'text-sf-secondary hover:text-sf-text'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Network diagram */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="sf-label">Architecture</p>
            <div className="flex gap-1.5">
              <button onClick={removeLayer} disabled={layers.length <= 2}
                className="px-2.5 py-1 text-xs rounded border border-sf-border text-sf-secondary hover:text-sf-text hover:bg-sf-elevated transition-colors disabled:opacity-30">
                − Layer
              </button>
              <button onClick={addLayer} disabled={layers.length >= 6}
                className="px-2.5 py-1 text-xs rounded border border-sf-border text-sf-secondary hover:text-sf-text hover:bg-sf-elevated transition-colors disabled:opacity-30">
                + Layer
              </button>
              <button onClick={randomizeWeights}
                className="px-2.5 py-1 text-xs rounded border border-sf-border text-sf-secondary hover:text-sf-text hover:bg-sf-elevated transition-colors">
                ↻ Weights
              </button>
              <button onClick={runAnimation}
                className="px-2.5 py-1 text-xs rounded bg-sf-accent/10 border border-sf-accent/30 text-sf-accent hover:bg-sf-accent/20 transition-colors">
                ▶ Forward Pass
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-sf-bg border border-sf-border-sub overflow-hidden">
            <svg viewBox={`0 0 ${NET_W} ${NET_H}`} className="w-full">
              {/* Connections */}
              {positions.slice(0, -1).map((fromLayer, li) =>
                fromLayer.flatMap(([x1, y1], ni) =>
                  positions[li + 1]!.map(([x2, y2], nj) => {
                    const w = weights[li]?.[nj]?.[ni] ?? 0;
                    const opacity = Math.min(0.9, Math.abs(w) * 0.6 + 0.1);
                    const isActive = animStep !== null && animStep > li;
                    return (
                      <line key={`${li}-${ni}-${nj}`}
                        x1={x1} y1={y1} x2={x2} y2={y2}
                        stroke={w > 0 ? 'var(--color-sf-teal)' : 'var(--color-sf-coral)'}
                        strokeOpacity={isActive ? opacity * 1.5 : opacity * 0.4}
                        strokeWidth={isActive ? Math.abs(w) * 2 + 0.5 : Math.abs(w) * 1.5 + 0.3}
                      />
                    );
                  })
                )
              )}

              {/* Neurons */}
              {positions.map((layerPos, li) =>
                layerPos.map(([x, y], ni) => {
                  const isInput = li === 0, isOutput = li === layers.length - 1;
                  const activation = isInput || animStep === null ? 0.5
                    : animStep > li ? Math.max(0, Math.min(1, sampleActivations[li]?.[ni] ?? 0.5))
                    : 0.3;
                  const colour = LAYER_COLOURS[li % LAYER_COLOURS.length]!;
                  return (
                    <g key={`${li}-${ni}`} onClick={() => setActiveNeuron([li, ni])} className="cursor-pointer">
                      <circle cx={x} cy={y} r={12} fill={colour} fillOpacity={activation * 0.6 + 0.2}
                        stroke={colour} strokeWidth={activeNeuron?.[0] === li && activeNeuron?.[1] === ni ? 2 : 1}
                        strokeOpacity={0.8} />
                      {animStep !== null && animStep > li && (
                        <circle cx={x} cy={y} r={14} fill="none" stroke={colour} strokeWidth={1.5} strokeOpacity={0.3} />
                      )}
                      <text x={x} y={y + 4} textAnchor="middle" fontSize={9} fontFamily="DM Mono, monospace"
                        fill="white" fillOpacity={0.9}>
                        {isInput ? ['x', 'y'][ni] ?? `x${ni}` : activation > 0 ? activation.toFixed(1) : ''}
                      </text>
                    </g>
                  );
                })
              )}

              {/* Layer labels */}
              {layers.map((layer, li) => (
                <g key={`label-${li}`}>
                  <text x={positions[li]![0]![0]} y={NET_H - 6} textAnchor="middle" fontSize={8}
                    fill="currentColor" fillOpacity={0.4} fontFamily="DM Mono, monospace">
                    {li === 0 ? 'Input' : li === layers.length - 1 ? 'Output' : `Hidden ${li}`}
                  </text>
                  <text x={positions[li]![0]![0]} y={NET_H - 15} textAnchor="middle" fontSize={7}
                    fill={ACT_COLORS[layer.activation]} fillOpacity={0.8} fontFamily="DM Mono, monospace">
                    {li > 0 ? layer.activation : ''}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Layer controls */}
          <div className="grid grid-cols-3 gap-2">
            {layers.slice(1, -1).map((layer, i) => {
              const li = i + 1;
              return (
                <div key={li} className="rounded-lg border border-sf-border bg-sf-elevated p-2 text-center">
                  <p className="sf-label mb-1.5">Hidden {li}</p>
                  <div className="flex items-center justify-center gap-1 mb-2">
                    <button onClick={() => updateNeurons(li, -1)} className="w-5 h-5 flex items-center justify-center rounded text-sf-secondary hover:text-sf-text text-xs hover:bg-sf-card transition-colors">−</button>
                    <span className="text-sm font-semibold text-sf-text w-4 text-center">{layer.neurons}</span>
                    <button onClick={() => updateNeurons(li, 1)} className="w-5 h-5 flex items-center justify-center rounded text-sf-secondary hover:text-sf-text text-xs hover:bg-sf-card transition-colors">+</button>
                  </div>
                  <select value={layer.activation} onChange={e => updateActivation(li, e.target.value as ActivationFn)}
                    className="w-full text-[10px] rounded bg-sf-card border border-sf-border text-sf-secondary px-1 py-0.5">
                    {ACTIVATIONS.map(fn => <option key={fn} value={fn}>{fn}</option>)}
                  </select>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Decision boundary */}
        <div className="space-y-3">
          <p className="sf-label">Decision Boundary</p>
          <div className="rounded-xl bg-sf-bg border border-sf-border-sub overflow-hidden" style={{ aspectRatio: '1 / 1', position: 'relative' }}>
            <svg viewBox={`0 0 280 280`} className="w-full h-full">
              <defs>
                <clipPath id={`${id}-bound`}><rect width="280" height="280" /></clipPath>
              </defs>

              {/* Decision boundary grid */}
              {boundary.map((val, idx) => {
                const xi = idx % GRID_SIZE, yi = Math.floor(idx / GRID_SIZE);
                const v = Math.max(0, Math.min(1, val));
                return (
                  <rect key={idx} x={xi * CELL} y={yi * CELL} width={CELL + 0.5} height={CELL + 0.5}
                    fill={v > 0.5 ? `rgba(110,231,183,${(v - 0.5) * 2 * 0.6})` : `rgba(249,168,212,${(0.5 - v) * 2 * 0.6})`} />
                );
              })}

              {/* Data points */}
              {dataByDataset.map(([x, y, label], i) => {
                const sx = (x + 1) / 2 * 280;
                const sy = (1 - (y + 1) / 2) * 280;
                return (
                  <circle key={i} cx={sx} cy={sy} r={4}
                    fill={label === 1 ? 'var(--color-sf-teal)' : 'var(--color-sf-coral)'}
                    stroke="white" strokeWidth={1} fillOpacity={0.85} />
                );
              })}

              {/* Axis labels */}
              <text x={140} y={274} textAnchor="middle" fontSize={8} fill="currentColor" fillOpacity={0.4} fontFamily="DM Mono, monospace">x₁</text>
              <text x={8} y={140} textAnchor="middle" fontSize={8} fill="currentColor" fillOpacity={0.4} transform="rotate(-90,8,140)" fontFamily="DM Mono, monospace">x₂</text>
            </svg>
          </div>

          {/* Legend */}
          <div className="flex gap-4 text-[11px]">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-sf-teal inline-block" />Class 1</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-sf-coral inline-block" />Class 0</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-emerald-300/40 inline-block" />P(1) region</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-pink-300/40 inline-block" />P(0) region</span>
          </div>

          {/* Network summary */}
          <div className="rounded-lg bg-sf-elevated border border-sf-border-sub px-3 py-2">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="sf-label">Parameters</p>
                <p className="text-sm font-semibold text-sf-text">
                  {layers.slice(1).reduce((sum, l, i) => sum + l.neurons * (layers[i]?.neurons ?? 0) + l.neurons, 0)}
                </p>
              </div>
              <div>
                <p className="sf-label">Layers</p>
                <p className="text-sm font-semibold text-sf-text">{layers.length}</p>
              </div>
              <div>
                <p className="sf-label">Architecture</p>
                <p className="text-[11px] font-mono text-sf-secondary">[{layers.map(l => l.neurons).join('→')}]</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
