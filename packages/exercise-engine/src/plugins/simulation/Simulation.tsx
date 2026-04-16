'use client';

import React, { useCallback, useRef, useState } from 'react';
import type { RendererProps } from '../../types/plugin.js';
import type { SimulationConfig, SimulationAnswer } from '../../schemas/plugins/simulation.schema.js';

type SimState = Record<string, number>;

/** Simple built-in simulators keyed by type */
function stepSimulation(
  simType: string,
  state: SimState,
  params: Record<string, number | boolean | string>,
): SimState {
  switch (simType) {
    case 'ecology': {
      // Lotka-Volterra predator-prey
      const prey = (state['prey'] ?? 100) as number;
      const predator = (state['predator'] ?? 20) as number;
      const alpha = Number(params['birthRate'] ?? 0.1);
      const beta = Number(params['predationRate'] ?? 0.02);
      const gamma = Number(params['predatorDeath'] ?? 0.3);
      const delta = Number(params['conversionRate'] ?? 0.01);
      const dt = 0.1;
      return {
        prey: Math.max(0, prey + dt * (alpha * prey - beta * prey * predator)),
        predator: Math.max(0, predator + dt * (delta * prey * predator - gamma * predator)),
        step: (state['step'] ?? 0) + 1,
      };
    }
    case 'physics': {
      // Projectile motion
      const x = (state['x'] ?? 0) as number;
      const y = (state['y'] ?? 0) as number;
      const vx = (state['vx'] ?? Number(params['initialVelocity'] ?? 10)) as number;
      const vy = (state['vy'] ?? 0) as number;
      const angle = Number(params['angle'] ?? 45) * (Math.PI / 180);
      const speed = Number(params['initialVelocity'] ?? 10);
      if ((state['step'] ?? 0) === 0) {
        return {
          x: 0, y: 0,
          vx: speed * Math.cos(angle),
          vy: speed * Math.sin(angle),
          step: 1,
        };
      }
      const g = 9.81;
      const dt = 0.1;
      const newY = y + vy * dt - 0.5 * g * dt * dt;
      return {
        x: x + vx * dt,
        y: Math.max(0, newY),
        vx,
        vy: newY <= 0 ? 0 : vy - g * dt,
        step: (state['step'] ?? 0) + 1,
      };
    }
    default:
      return { ...state, step: (state['step'] ?? 0) + 1 };
  }
}

export function SimulationRenderer({
  definition,
  state,
  onAnswerChange,
  isReadOnly,
}: RendererProps<SimulationConfig, SimulationAnswer>) {
  const { config } = definition;
  const paramValues = state.currentAnswer?.parameterValues ?? {};
  const reflectionAnswers = state.currentAnswer?.reflectionAnswers ?? {};
  const stepsRun = state.currentAnswer?.stepsRun ?? 0;

  const [simState, setSimState] = useState<SimState>({ step: 0 });
  const [history, setHistory] = useState<SimState[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentParams = { ...paramValues };
  config.parameters.forEach((p) => {
    if (!(p.id in currentParams)) {
      currentParams[p.id] = p.defaultValue as number;
    }
  });

  const update = (partial: Partial<SimulationAnswer>) => {
    onAnswerChange({
      parameterValues: currentParams,
      reflectionAnswers,
      stepsRun,
      ...partial,
    });
  };

  const setParam = (id: string, value: number | boolean | string) => {
    if (isReadOnly) return;
    update({ parameterValues: { ...currentParams, [id]: value } });
  };

  const step = useCallback(() => {
    setSimState((prev) => {
      const next = stepSimulation(config.simulationType, prev, currentParams);
      setHistory((h) => [...h.slice(-49), next]);
      return next;
    });
    update({ stepsRun: (stepsRun) + 1 });
  }, [simState, currentParams, config.simulationType]);

  const handleRun = () => {
    if (isRunning) {
      if (animRef.current) clearTimeout(animRef.current);
      setIsRunning(false);
      return;
    }
    setIsRunning(true);
    const runStep = () => {
      step();
      animRef.current = setTimeout(() => {
        if (simState['step'] ?? 0 < config.stepLimit) runStep();
        else setIsRunning(false);
      }, 100);
    };
    runStep();
  };

  const handleReset = () => {
    setSimState({ step: 0 });
    setHistory([]);
    setIsRunning(false);
    if (animRef.current) clearTimeout(animRef.current);
    update({ stepsRun: 0 });
  };

  // Simple SVG visualization
  const maxPrey = Math.max(...history.map((h) => h['prey'] ?? 0), 200);
  const maxPred = Math.max(...history.map((h) => h['predator'] ?? 0), 50);

  return (
    <div className="space-y-4">
      {/* Parameters */}
      <div className="rounded-xl border border-sf-border bg-sf-surface p-4">
        <p className="sf-label mb-3">Simulation Parameters</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {config.parameters.map((param) => (
            <div key={param.id}>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-sf-secondary">{param.label}</label>
                <span className="sf-label text-sf-text">{currentParams[param.id] ?? param.defaultValue}</span>
              </div>
              {param.type === 'number' && (
                <input
                  type="range"
                  min={param.min ?? 0}
                  max={param.max ?? 100}
                  step={param.step ?? 1}
                  value={Number(currentParams[param.id] ?? param.defaultValue)}
                  onChange={(e) => setParam(param.id, Number(e.target.value))}
                  disabled={isReadOnly || isRunning}
                  className="w-full accent-sf-accent"
                />
              )}
              {param.type === 'boolean' && (
                <input
                  type="checkbox"
                  checked={Boolean(currentParams[param.id] ?? param.defaultValue)}
                  onChange={(e) => setParam(param.id, e.target.checked)}
                  disabled={isReadOnly || isRunning}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Visualization */}
      <div className="rounded-xl border border-sf-border bg-sf-bg p-3 h-48 relative overflow-hidden">
        <p className="sf-label mb-2 absolute top-3 left-3">
          {config.simulationType === 'ecology' ? 'Population Dynamics' :
           config.simulationType === 'physics' ? 'Trajectory' : 'State'}
        </p>

        {history.length > 1 && config.simulationType === 'ecology' && (
          <svg width="100%" height="100%" viewBox="0 0 400 160" preserveAspectRatio="none">
            {/* Prey line */}
            <polyline
              points={history.map((h, i) =>
                `${(i / history.length) * 400},${160 - ((h['prey'] ?? 0) / maxPrey) * 130}`
              ).join(' ')}
              fill="none" stroke="var(--color-sf-teal, #2DD4BF)" strokeWidth="2"
            />
            {/* Predator line */}
            <polyline
              points={history.map((h, i) =>
                `${(i / history.length) * 400},${160 - ((h['predator'] ?? 0) / maxPred) * 130}`
              ).join(' ')}
              fill="none" stroke="var(--color-sf-coral, #F97066)" strokeWidth="2"
            />
          </svg>
        )}

        {history.length > 1 && config.simulationType === 'physics' && (
          <svg width="100%" height="100%" viewBox="0 0 400 160" preserveAspectRatio="none">
            <polyline
              points={history.map((h, i) =>
                `${Math.min(390, (h['x'] ?? 0) * 10)},${Math.max(10, 150 - (h['y'] ?? 0) * 10)}`
              ).join(' ')}
              fill="none" stroke="var(--color-sf-accent, #4338CA)" strokeWidth="2"
            />
          </svg>
        )}

        {history.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-sm text-sf-muted">Run the simulation to see output</p>
          </div>
        )}
      </div>

      {/* State readout */}
      {Object.keys(simState).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(simState).filter(([k]) => k !== 'step').map(([k, v]) => (
            <div key={k} className="px-3 py-1.5 rounded-lg bg-sf-elevated border border-sf-border text-xs">
              <span className="text-sf-muted">{k}: </span>
              <span className="font-mono text-sf-text font-medium">{typeof v === 'number' ? v.toFixed(1) : String(v)}</span>
            </div>
          ))}
          <div className="px-3 py-1.5 rounded-lg bg-sf-elevated border border-sf-border text-xs">
            <span className="text-sf-muted">step: </span>
            <span className="font-mono text-sf-text font-medium">{simState['step'] ?? 0}/{config.stepLimit}</span>
          </div>
        </div>
      )}

      {/* Controls */}
      {!isReadOnly && (
        <div className="flex gap-2">
          <button
            onClick={handleRun}
            className={`flex items-center gap-2 h-8 px-4 rounded-lg text-sm font-medium transition-colors
              ${isRunning ? 'bg-sf-coral/10 border border-sf-coral/30 text-sf-coral hover:bg-sf-coral/20' :
              'bg-sf-accent text-white hover:opacity-90'}`}
          >
            {isRunning ? (
              <><span className="w-2 h-2 rounded-sm bg-sf-coral" />Stop</>
            ) : (
              <><svg width="10" height="12" viewBox="0 0 10 12" fill="currentColor"><polygon points="0,0 10,6 0,12" /></svg>Run</>
            )}
          </button>
          <button
            onClick={step}
            disabled={isRunning}
            className="h-8 px-3 rounded-lg border border-sf-border text-sm text-sf-secondary hover:text-sf-text hover:border-sf-accent/40 transition-colors disabled:opacity-40"
          >
            Step
          </button>
          <button
            onClick={handleReset}
            className="h-8 px-3 rounded-lg border border-sf-border text-sm text-sf-secondary hover:text-sf-text transition-colors"
          >
            Reset
          </button>
        </div>
      )}

      {/* Reflection questions */}
      <div className="space-y-3">
        <p className="sf-label">Reflection Questions</p>
        {config.reflectionQuestions.map((q) => {
          const status = state.lastResult?.breakdown?.find((b) => b.id === q.id);
          return (
            <div key={q.id} className={`rounded-xl border p-3.5
              ${status?.correct ? 'border-sf-success bg-sf-success/5' :
                status ? 'border-sf-coral bg-sf-coral/5' : 'border-sf-border bg-sf-surface'}`}>
              <p className="text-sm text-sf-text mb-2">{q.question}</p>
              <textarea
                value={reflectionAnswers[q.id] ?? ''}
                onChange={(e) => update({ reflectionAnswers: { ...reflectionAnswers, [q.id]: e.target.value } })}
                disabled={isReadOnly}
                rows={2}
                placeholder="Describe what you observed…"
                className="w-full px-3 py-2 rounded-lg border border-sf-border bg-sf-bg text-sm text-sf-text resize-none focus:outline-none focus:border-sf-accent disabled:opacity-60"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
