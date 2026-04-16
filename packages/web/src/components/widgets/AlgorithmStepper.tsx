'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ── Types ──────────────────────────────────────────────────────────────────────

type HighlightType = 'compare' | 'swap' | 'sorted' | 'found' | 'pivot' | 'current' | 'low' | 'high' | 'mid';

interface AlgorithmStep {
  array: number[];
  highlights: { index: number; type: HighlightType }[];
  variables: Record<string, string | number | boolean>;
  description: string;
  phase?: string;
}

export interface AlgorithmStepperProps {
  algorithm?: 'bubble_sort' | 'selection_sort' | 'insertion_sort' | 'binary_search' | 'merge_sort';
  initialArray?: number[];
  searchTarget?: number;
  title?: string;
}

// ── Colour map ─────────────────────────────────────────────────────────────────

const HL_COLOUR: Record<HighlightType, { bar: string; label: string }> = {
  compare:  { bar: 'fill-sf-accent',   label: 'Comparing' },
  swap:     { bar: 'fill-sf-coral',    label: 'Swapping' },
  sorted:   { bar: 'fill-sf-success',  label: 'Sorted' },
  found:    { bar: 'fill-sf-teal',     label: 'Found' },
  pivot:    { bar: 'fill-amber-400',   label: 'Pivot' },
  current:  { bar: 'fill-sf-accent',   label: 'Current' },
  low:      { bar: 'fill-violet-400',  label: 'Low' },
  high:     { bar: 'fill-orange-400',  label: 'High' },
  mid:      { bar: 'fill-sf-teal',     label: 'Mid' },
};

// ── Step generators ────────────────────────────────────────────────────────────

function bubbleSort(arr: number[]): AlgorithmStep[] {
  const steps: AlgorithmStep[] = [];
  const a = [...arr];
  const n = a.length;

  steps.push({ array: [...a], highlights: [], variables: { pass: 0 }, description: 'Starting Bubble Sort — we compare adjacent pairs and bubble the largest to the end each pass.' });

  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      steps.push({
        array: [...a],
        highlights: [{ index: j, type: 'compare' }, { index: j + 1, type: 'compare' }],
        variables: { pass: i + 1, j, 'a[j]': a[j], 'a[j+1]': a[j + 1] },
        description: `Pass ${i + 1}: Comparing a[${j}]=${a[j]} and a[${j + 1}]=${a[j + 1]}.`,
      });
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        steps.push({
          array: [...a],
          highlights: [{ index: j, type: 'swap' }, { index: j + 1, type: 'swap' }],
          variables: { pass: i + 1, j, swapped: true },
          description: `${a[j + 1]} > ${a[j]}, so we swap them.`,
        });
      }
    }
    const sortedHighlights = Array.from({ length: i + 1 }, (_, k) => ({ index: n - 1 - k, type: 'sorted' as HighlightType }));
    steps.push({ array: [...a], highlights: sortedHighlights, variables: { pass: i + 1, sorted: n - i - 1 }, description: `Pass ${i + 1} complete. The ${i + 1} largest value${i > 0 ? 's are' : ' is'} now in place.` });
  }
  steps.push({ array: [...a], highlights: a.map((_, i) => ({ index: i, type: 'sorted' as HighlightType })), variables: { status: 'done' }, description: 'Array is fully sorted!' });
  return steps;
}

function selectionSort(arr: number[]): AlgorithmStep[] {
  const steps: AlgorithmStep[] = [];
  const a = [...arr];
  const n = a.length;

  steps.push({ array: [...a], highlights: [], variables: {}, description: 'Starting Selection Sort — each pass finds the minimum in the unsorted portion and swaps it to the front.' });

  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;
    steps.push({ array: [...a], highlights: [{ index: i, type: 'current' }], variables: { pass: i + 1, minIdx, minVal: a[minIdx] }, description: `Pass ${i + 1}: Looking for the minimum in positions ${i}…${n - 1}.` });
    for (let j = i + 1; j < n; j++) {
      steps.push({ array: [...a], highlights: [{ index: j, type: 'compare' }, { index: minIdx, type: 'current' }], variables: { j, 'a[j]': a[j], minVal: a[minIdx] }, description: `Is a[${j}]=${a[j]} < current min ${a[minIdx]}?` });
      if (a[j] < a[minIdx]) { minIdx = j; }
    }
    if (minIdx !== i) {
      [a[i], a[minIdx]] = [a[minIdx], a[i]];
      steps.push({ array: [...a], highlights: [{ index: i, type: 'swap' }, { index: minIdx, type: 'swap' }], variables: { swapped: `${i} ↔ ${minIdx}` }, description: `Swapping minimum value to position ${i}.` });
    }
    const sortedHighlights = Array.from({ length: i + 1 }, (_, k) => ({ index: k, type: 'sorted' as HighlightType }));
    steps.push({ array: [...a], highlights: sortedHighlights, variables: { sorted: i + 1 }, description: `Positions 0…${i} are now sorted.` });
  }
  steps.push({ array: [...a], highlights: a.map((_, i) => ({ index: i, type: 'sorted' as HighlightType })), variables: { status: 'done' }, description: 'Array is fully sorted!' });
  return steps;
}

function insertionSort(arr: number[]): AlgorithmStep[] {
  const steps: AlgorithmStep[] = [];
  const a = [...arr];
  const n = a.length;

  steps.push({ array: [...a], highlights: [{ index: 0, type: 'sorted' }], variables: {}, description: 'Starting Insertion Sort — we build the sorted portion one element at a time.' });

  for (let i = 1; i < n; i++) {
    const key = a[i];
    let j = i - 1;
    steps.push({ array: [...a], highlights: [{ index: i, type: 'current' }, ...Array.from({ length: i }, (_, k) => ({ index: k, type: 'sorted' as HighlightType }))], variables: { key, i }, description: `Inserting key=${key} into the sorted portion.` });
    while (j >= 0 && a[j] > key) {
      steps.push({ array: [...a], highlights: [{ index: j, type: 'compare' }, { index: j + 1, type: 'swap' }], variables: { 'a[j]': a[j], key }, description: `a[${j}]=${a[j]} > ${key}, shifting right.` });
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
    steps.push({ array: [...a], highlights: [{ index: j + 1, type: 'swap' }, ...Array.from({ length: i + 1 }, (_, k) => ({ index: k, type: 'sorted' as HighlightType }))], variables: { inserted: key, at: j + 1 }, description: `Placed ${key} at position ${j + 1}.` });
  }
  steps.push({ array: [...a], highlights: a.map((_, i) => ({ index: i, type: 'sorted' as HighlightType })), variables: { status: 'done' }, description: 'Array is fully sorted!' });
  return steps;
}

function binarySearch(arr: number[], target: number): AlgorithmStep[] {
  const a = [...arr].sort((x, y) => x - y);
  const steps: AlgorithmStep[] = [];

  steps.push({ array: [...a], highlights: [], variables: { target, low: 0, high: a.length - 1 }, description: `Binary Search for ${target} in sorted array. We halve the search space each step.` });

  let low = 0, high = a.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    steps.push({
      array: [...a],
      highlights: [{ index: low, type: 'low' }, { index: high, type: 'high' }, { index: mid, type: 'mid' }],
      variables: { low, high, mid, 'a[mid]': a[mid], target },
      description: `low=${low}, high=${high} → mid=${mid}. a[${mid}]=${a[mid]}.`,
    });
    if (a[mid] === target) {
      steps.push({ array: [...a], highlights: [{ index: mid, type: 'found' }], variables: { found: true, index: mid, value: target }, description: `Found ${target} at index ${mid}!` });
      return steps;
    } else if (a[mid] < target) {
      low = mid + 1;
      steps.push({ array: [...a], highlights: [{ index: mid, type: 'compare' }], variables: { decision: `${a[mid]} < ${target}, search right half` }, description: `${a[mid]} < ${target}: search right half (low → ${low}).` });
    } else {
      high = mid - 1;
      steps.push({ array: [...a], highlights: [{ index: mid, type: 'compare' }], variables: { decision: `${a[mid]} > ${target}, search left half` }, description: `${a[mid]} > ${target}: search left half (high → ${high}).` });
    }
  }
  steps.push({ array: [...a], highlights: [], variables: { found: false, target }, description: `${target} is not in the array.` });
  return steps;
}

const ALGO_LABELS: Record<string, string> = {
  bubble_sort: 'Bubble Sort', selection_sort: 'Selection Sort',
  insertion_sort: 'Insertion Sort', binary_search: 'Binary Search',
};

const DEFAULT_ARRAY = [38, 27, 43, 14, 52, 19, 63, 8];

// ── Component ──────────────────────────────────────────────────────────────────

export default function AlgorithmStepper({
  algorithm = 'bubble_sort',
  initialArray = DEFAULT_ARRAY,
  searchTarget = 27,
  title,
}: AlgorithmStepperProps) {
  const [activeAlgo, setActiveAlgo] = useState(algorithm);
  const [steps, setSteps] = useState<AlgorithmStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(600);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const generateSteps = useCallback((algo: string) => {
    const arr = [...initialArray];
    let s: AlgorithmStep[] = [];
    if (algo === 'bubble_sort') s = bubbleSort(arr);
    else if (algo === 'selection_sort') s = selectionSort(arr);
    else if (algo === 'insertion_sort') s = insertionSort(arr);
    else if (algo === 'binary_search') s = binarySearch(arr, searchTarget);
    setSteps(s);
    setCurrentStep(0);
    setIsPlaying(false);
  }, [initialArray, searchTarget]);

  useEffect(() => { generateSteps(activeAlgo); }, [activeAlgo, generateSteps]);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentStep(prev => {
          if (prev >= steps.length - 1) { setIsPlaying(false); return prev; }
          return prev + 1;
        });
      }, speed);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPlaying, speed, steps.length]);

  const step = steps[currentStep];
  const isLast = currentStep === steps.length - 1;

  if (!step) return null;

  const maxVal = Math.max(...step.array, 1);

  return (
    <div className="bg-sf-card border border-sf-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-sf-border bg-sf-elevated">
        <div>
          <p className="sf-label text-sf-accent">Algorithm Stepper</p>
          <h3 className="text-[14px] font-semibold text-sf-text mt-0.5">{title ?? ALGO_LABELS[activeAlgo]}</h3>
        </div>
        {/* Algorithm selector */}
        <div className="flex gap-1">
          {Object.entries(ALGO_LABELS).map(([key, label]) => (
            <button key={key} onClick={() => setActiveAlgo(key as typeof activeAlgo)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${activeAlgo === key ? 'bg-sf-accent text-white' : 'text-sf-secondary hover:text-sf-text hover:bg-sf-elevated'}`}>
              {label.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Description */}
        <AnimatePresence mode="wait">
          <motion.div key={currentStep}
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
            className="min-h-[36px] px-3 py-2 rounded-lg bg-sf-elevated border border-sf-border-sub">
            <p className="text-[12px] text-sf-secondary leading-relaxed">{step.description}</p>
          </motion.div>
        </AnimatePresence>

        <div className="flex gap-4">
          {/* Array visualization */}
          <div className="flex-1">
            <svg viewBox={`0 0 ${step.array.length * 44} 140`} className="w-full overflow-visible" style={{ minHeight: 120 }}>
              {step.array.map((val, i) => {
                const highlight = step.highlights.find(h => h.index === i);
                const barH = Math.max(8, Math.round((val / maxVal) * 110));
                const x = i * 44;
                const y = 130 - barH;
                const colourClass = highlight ? HL_COLOUR[highlight.type].bar : 'fill-sf-elevated';
                return (
                  <g key={i}>
                    <motion.rect
                      x={x + 4} y={y} width={36} height={barH} rx={4}
                      className={`${colourClass} stroke-sf-border stroke-[0.5] transition-all duration-200`}
                      animate={{ y, height: barH }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                    />
                    <text x={x + 22} y={124} textAnchor="middle"
                      className="fill-sf-text text-[10px] font-mono" fontSize={10} fontFamily="DM Mono, monospace">
                      {val}
                    </text>
                    {highlight && (
                      <text x={x + 22} y={y - 4} textAnchor="middle"
                        className="fill-sf-secondary text-[8px]" fontSize={8} fontFamily="DM Mono, monospace">
                        {['low','high','mid'].includes(highlight.type) ? highlight.type : ''}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Legend */}
            <div className="flex flex-wrap gap-2 mt-1">
              {Array.from(new Set(step.highlights.map(h => h.type))).map(type => (
                <span key={type} className="flex items-center gap-1 text-[10px] text-sf-secondary">
                  <span className={`w-2 h-2 rounded-sm inline-block ${HL_COLOUR[type].bar.replace('fill-', 'bg-')}`} />
                  {HL_COLOUR[type].label}
                </span>
              ))}
            </div>
          </div>

          {/* Variables panel */}
          {Object.keys(step.variables).length > 0 && (
            <div className="w-32 shrink-0">
              <p className="sf-label mb-1.5">Variables</p>
              <div className="space-y-1">
                {Object.entries(step.variables).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-1 text-[11px]">
                    <span className="text-sf-muted font-mono">{k}</span>
                    <span className="text-sf-text font-mono font-medium truncate">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button onClick={() => { setIsPlaying(false); setCurrentStep(0); }} title="Reset"
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-sf-border text-sf-secondary hover:text-sf-text hover:bg-sf-elevated transition-colors">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.95" />
            </svg>
          </button>
          <button onClick={() => setCurrentStep(s => Math.max(0, s - 1))} disabled={currentStep === 0}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-sf-border text-sf-secondary hover:text-sf-text hover:bg-sf-elevated transition-colors disabled:opacity-30">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polygon points="19 20 9 12 19 4 19 20" /><line x1="5" y1="19" x2="5" y2="5" />
            </svg>
          </button>
          <button onClick={() => setIsPlaying(p => !p)} disabled={isLast}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-sf-accent text-white hover:opacity-90 transition-opacity disabled:opacity-40">
            {isPlaying
              ? <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
              : <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
            }
          </button>
          <button onClick={() => setCurrentStep(s => Math.min(steps.length - 1, s + 1))} disabled={isLast}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-sf-border text-sf-secondary hover:text-sf-text hover:bg-sf-elevated transition-colors disabled:opacity-30">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polygon points="5 4 15 12 5 20 5 4" /><line x1="19" y1="5" x2="19" y2="19" />
            </svg>
          </button>

          <div className="flex-1" />

          {/* Speed */}
          <div className="flex items-center gap-2">
            <span className="sf-label">Speed</span>
            <input type="range" min={100} max={1500} step={100} value={1600 - speed}
              onChange={e => setSpeed(1600 - Number(e.target.value))}
              className="w-20 accent-sf-accent h-1.5 rounded-full" />
          </div>

          {/* Progress */}
          <span className="sf-label tabular-nums">{currentStep + 1} / {steps.length}</span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1 bg-sf-elevated rounded-full overflow-hidden">
          <motion.div className="h-full bg-sf-accent rounded-full"
            animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
            transition={{ duration: 0.2 }} />
        </div>
      </div>
    </div>
  );
}
