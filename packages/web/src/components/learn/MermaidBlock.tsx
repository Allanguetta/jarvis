'use client';

import { useEffect, useRef, useState } from 'react';
import type { MermaidBlock } from '@jarvis/shared';

let mermaidInitialized = false;
let mermaidModule: typeof import('mermaid') | null = null;

async function getMermaid() {
  if (!mermaidModule) {
    mermaidModule = await import('mermaid');
    if (!mermaidInitialized) {
      mermaidModule.default.initialize({
        startOnLoad: false,
        theme: 'dark',
        themeVariables: {
          primaryColor: '#6d28d9',
          primaryTextColor: '#e2e8f0',
          primaryBorderColor: '#7c3aed',
          lineColor: '#a78bfa',
          secondaryColor: '#1e1b4b',
          tertiaryColor: '#312e81',
          background: '#0f0a1e',
          mainBkg: '#1e1b4b',
          nodeBorder: '#7c3aed',
          clusterBkg: '#1e1b4b',
          clusterBorder: '#6d28d9',
          titleColor: '#e2e8f0',
          edgeLabelBackground: '#1e1b4b',
          nodeTextColor: '#e2e8f0',
        },
        flowchart: { curve: 'basis', padding: 15 },
        fontFamily: 'ui-sans-serif, system-ui, sans-serif',
      });
      mermaidInitialized = true;
    }
  }
  return mermaidModule.default;
}

let idCounter = 0;

export default function MermaidBlockView({ block }: { block: MermaidBlock }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [idRef] = useState(() => `mermaid-${Date.now()}-${idCounter++}`);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = await getMermaid();
        if (cancelled || !containerRef.current) return;

        const { svg } = await mermaid.render(idRef, block.code);
        if (cancelled || !containerRef.current) return;

        containerRef.current.innerHTML = svg;
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to render diagram');
        }
      }
    }

    render();
    return () => { cancelled = true; };
  }, [block.code, idRef]);

  if (error) {
    return (
      <div className="bg-sf-bg/60 rounded-xl p-4">
        {block.title && (
          <p className="text-[10px] font-bold tracking-widest uppercase text-sf-muted/60 mb-3">{block.title}</p>
        )}
        <pre className="text-[12px] font-mono text-sf-secondary bg-sf-elevated rounded-lg p-3 overflow-x-auto">
          {block.code}
        </pre>
        <p className="text-[10px] text-sf-coral mt-2">Diagram render error: {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-sf-bg/60 rounded-xl p-4">
      {block.title && (
        <p className="text-[10px] font-bold tracking-widest uppercase text-sf-muted/60 mb-3">{block.title}</p>
      )}
      <div
        ref={containerRef}
        className="flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
      />
    </div>
  );
}
