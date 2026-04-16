'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';

// Lazy-load all widgets
const AlgorithmStepper = dynamic(() => import('@/components/widgets/AlgorithmStepper'), { ssr: false, loading: () => <Skeleton /> });
const ConceptSlider = dynamic(() => import('@/components/widgets/ConceptSlider'), { ssr: false, loading: () => <Skeleton /> });
const NeuralNetworkPlayground = dynamic(() => import('@/components/widgets/NeuralNetworkPlayground'), { ssr: false, loading: () => <Skeleton /> });
const CodeSandbox = dynamic(() => import('@/components/widgets/CodeSandbox'), { ssr: false, loading: () => <Skeleton /> });
const DataExplorer = dynamic(() => import('@/components/widgets/DataExplorer'), { ssr: false, loading: () => <Skeleton /> });
const MathVisualizer = dynamic(() => import('@/components/widgets/MathVisualizer'), { ssr: false, loading: () => <Skeleton /> });
const QuizWidget = dynamic(() => import('@/components/widgets/QuizWidget'), { ssr: false, loading: () => <Skeleton /> });

function Skeleton() {
  return <div className="h-64 rounded-2xl bg-sf-elevated border border-sf-border animate-pulse" />;
}

// ── Widget registry ────────────────────────────────────────────────────────────

const WIDGETS = [
  {
    id: 'algorithm',
    label: 'Algorithm Stepper',
    icon: '⟳',
    description: 'Step through sorting and search algorithms with animated bar visualizations, variable inspection, and play/pause controls.',
    accent: 'text-sf-accent border-sf-accent/30 bg-sf-accent/5',
    demo: <AlgorithmStepper algorithm="bubble_sort" title="Bubble Sort — Step by Step" />,
  },
  {
    id: 'concept',
    label: 'Concept Slider',
    icon: '⟸⟹',
    description: 'Drag sliders to change learning rate, mean, or polynomial degree and watch the visualisation update in real time.',
    accent: 'text-sf-teal border-sf-teal/30 bg-sf-teal/5',
    demo: <ConceptSlider concept="gradient_descent" title="Gradient Descent — Learning Rate Explorer" />,
  },
  {
    id: 'neural',
    label: 'Neural Network Playground',
    icon: '◉',
    description: 'Add hidden layers and neurons, change activation functions, randomise weights, and watch the decision boundary update live.',
    accent: 'text-violet-400 border-violet-400/30 bg-violet-400/5',
    demo: <NeuralNetworkPlayground layers={[2, 4, 4, 1]} dataset="circle" title="Neural Net — Decision Boundary Explorer" />,
  },
  {
    id: 'code',
    label: 'Code Sandbox',
    icon: '</>',
    description: 'Write JavaScript with live execution, automated test cases, and progressive hints to guide you towards the solution.',
    accent: 'text-sf-teal border-sf-teal/30 bg-sf-teal/5',
    demo: <CodeSandbox language="javascript" title="JavaScript Sandbox" />,
  },
  {
    id: 'data',
    label: 'Data Explorer',
    icon: '⊙',
    description: 'Pick axes, choose chart types, and discover correlations in the Iris, Housing, or Titanic datasets — no code required.',
    accent: 'text-amber-400 border-amber-400/30 bg-amber-400/5',
    demo: <DataExplorer dataset="iris" title="Iris Dataset Explorer" />,
  },
  {
    id: 'math',
    label: 'Math Visualizer',
    icon: '∫',
    description: 'Drag coefficient sliders and watch KaTeX-rendered equations and their function curves update simultaneously.',
    accent: 'text-sf-coral border-sf-coral/30 bg-sf-coral/5',
    demo: <MathVisualizer equation="quadratic" title="Interactive Function Curves" />,
  },
  {
    id: 'quiz',
    label: 'Quiz Widget',
    icon: '?',
    description: 'Multiple choice, drag-and-drop matching, fill in the blank, and sequence ordering — all in one adaptive quiz flow.',
    accent: 'text-sf-accent border-sf-accent/30 bg-sf-accent/5',
    demo: <QuizWidget title="Machine Learning Fundamentals Quiz" />,
  },
] as const;

// ── Page ───────────────────────────────────────────────────────────────────────

export default function WidgetsPage() {
  const [activeId, setActiveId] = useState<string>('algorithm');
  const active = WIDGETS.find(w => w.id === activeId) ?? WIDGETS[0]!;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Page header */}
      <div className="px-6 pt-6 pb-4 border-b border-sf-border bg-sf-surface shrink-0">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="sf-label text-sf-accent mb-1">StudyForge</p>
              <h1 className="sf-display text-[28px] text-sf-text">Interactive Widgets</h1>
              <p className="text-[13px] text-sf-secondary mt-1.5 max-w-xl leading-relaxed">
                Seven embeddable learning widgets for course lessons — from algorithm visualisers to live neural networks.
                Embed them in any lesson by adding the corresponding content block type.
              </p>
            </div>
            <div className="shrink-0 rounded-xl border border-sf-border bg-sf-elevated px-3 py-2 text-center">
              <p className="sf-label">Widgets</p>
              <p className="text-xl font-bold text-sf-text">{WIDGETS.length}</p>
            </div>
          </div>

          {/* Stats bar */}
          <div className="grid grid-cols-4 gap-3 mt-4">
            {[
              { label: 'Algorithm Visualisers', value: '3', sub: 'Bubble · Selection · Binary Search' },
              { label: 'Live Visualisations', value: '4', sub: 'GD · Normal Dist · Poly Fit · Neural Net' },
              { label: 'Question Types', value: '4', sub: 'MC · Match · Fill · Order' },
              { label: 'Sample Datasets', value: '3', sub: 'Iris · Housing · Titanic' },
            ].map(stat => (
              <div key={stat.label} className="rounded-xl border border-sf-border-sub bg-sf-card px-3 py-2">
                <p className="sf-label">{stat.label}</p>
                <p className="text-lg font-bold text-sf-text">{stat.value}</p>
                <p className="text-[10px] text-sf-muted mt-0.5 leading-tight">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden max-w-5xl w-full mx-auto px-6 py-6 gap-6">
        {/* Sidebar — widget list */}
        <aside className="w-52 shrink-0 flex flex-col gap-1 overflow-y-auto">
          <p className="sf-label mb-2">Widgets</p>
          {WIDGETS.map(w => (
            <button key={w.id} onClick={() => setActiveId(w.id)}
              className={`w-full text-left px-3 py-2.5 rounded-xl border text-[13px] transition-all ${
                activeId === w.id
                  ? `${w.accent} font-medium`
                  : 'border-transparent text-sf-secondary hover:text-sf-text hover:bg-sf-elevated'
              }`}>
              <div className="flex items-center gap-2.5">
                <span className="text-base w-6 text-center shrink-0">{w.icon}</span>
                <span className="leading-tight">{w.label}</span>
              </div>
            </button>
          ))}

          {/* Usage note */}
          <div className="mt-4 rounded-xl border border-sf-border-sub bg-sf-elevated p-3">
            <p className="sf-label mb-1">Embed in lessons</p>
            <p className="text-[10px] text-sf-muted leading-relaxed">
              Add a widget block to any lesson&apos;s <code className="font-mono text-sf-accent">content_blocks</code> array using its block type.
            </p>
            <div className="mt-2 rounded-lg bg-sf-bg border border-sf-border-sub p-2 text-[9px] font-mono text-sf-secondary overflow-auto">
              {`{
  "type": "algorithm_stepper",
  "algorithm": "bubble_sort"
}`}
            </div>
          </div>
        </aside>

        {/* Main: active widget */}
        <main className="flex-1 overflow-y-auto space-y-4">
          {/* Widget info */}
          <div className={`rounded-xl border px-4 py-3 ${active.accent}`}>
            <div className="flex items-center gap-3">
              <span className="text-xl">{active.icon}</span>
              <div>
                <h2 className="text-[14px] font-semibold text-sf-text">{active.label}</h2>
                <p className="text-[12px] text-sf-secondary mt-0.5 leading-relaxed">{active.description}</p>
              </div>
            </div>
          </div>

          {/* Widget demo */}
          <AnimatePresence mode="wait">
            <motion.div key={activeId}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}>
              {active.demo}
            </motion.div>
          </AnimatePresence>

          {/* Block type snippet */}
          <div className="rounded-xl border border-sf-border bg-sf-elevated p-4">
            <p className="sf-label mb-2">Content Block Schema</p>
            <pre className="text-[11px] font-mono text-sf-secondary overflow-x-auto leading-relaxed">
              {getBlockSnippet(active.id)}
            </pre>
          </div>
        </main>
      </div>
    </div>
  );
}

// ── Code snippets per widget ───────────────────────────────────────────────────

function getBlockSnippet(id: string): string {
  const snippets: Record<string, string> = {
    algorithm: `{
  "type": "algorithm_stepper",
  "algorithm": "bubble_sort",       // bubble_sort | selection_sort | insertion_sort | binary_search
  "initialArray": [38, 27, 43, 14, 52],
  "title": "Bubble Sort Visualiser"
}`,
    concept: `{
  "type": "concept_slider",
  "concept": "gradient_descent",    // gradient_descent | normal_distribution | polynomial_fitting
  "title": "Learning Rate Explorer"
}`,
    neural: `{
  "type": "neural_network",
  "layers": [2, 4, 4, 1],           // neurons per layer
  "dataset": "circle",              // xor | circle | spiral
  "title": "Neural Net Playground"
}`,
    code: `{
  "type": "code_sandbox",
  "language": "javascript",         // javascript | python
  "starterCode": "function solution(n) {\\n  // your code\\n}",
  "title": "Code Challenge",
  "description": "Implement the function…"
}`,
    data: `{
  "type": "data_explorer",
  "dataset": "iris",                // iris | housing | titanic
  "title": "Iris Dataset Explorer"
}`,
    math: `{
  "type": "math_visualizer",
  "equation": "quadratic",         // linear | quadratic | normal | sigmoid
  "title": "Interactive Quadratic"
}`,
    quiz: `{
  "type": "quiz_widget",
  "title": "Knowledge Check",
  "questions": [
    {
      "type": "multiple_choice",   // multiple_choice | matching | fill_blank | ordering
      "question": "Which has O(n log n) complexity?",
      "options": ["Bubble Sort", "Merge Sort", "Selection Sort"],
      "answer": "Merge Sort",
      "explanation": "Merge Sort divides recursively…"
    }
  ]
}`,
  };
  return snippets[id] ?? '';
}
