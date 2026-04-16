'use client';

import type { ContentBlock, LessonPhaseTag, KnowledgeGraphBlock as KGBlockType, IllustrationBlock, MermaidBlock, AlgorithmStepperBlock, ConceptSliderBlock, NeuralNetworkBlock, CodeSandboxBlock, DataExplorerBlock, MathVisualizerBlock, QuizWidgetBlock } from '@jarvis/shared';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import KnowledgeGraphBlockView from './KnowledgeGraphBlock';
import MermaidBlockView from './MermaidBlock';
import dynamic from 'next/dynamic';

// Dynamically import heavy widgets to avoid SSR issues
const AlgorithmStepper = dynamic(() => import('@/components/widgets/AlgorithmStepper'), { ssr: false, loading: () => <WidgetSkeleton /> });
const ConceptSlider = dynamic(() => import('@/components/widgets/ConceptSlider'), { ssr: false, loading: () => <WidgetSkeleton /> });
const NeuralNetworkPlayground = dynamic(() => import('@/components/widgets/NeuralNetworkPlayground'), { ssr: false, loading: () => <WidgetSkeleton /> });
const CodeSandbox = dynamic(() => import('@/components/widgets/CodeSandbox'), { ssr: false, loading: () => <WidgetSkeleton /> });
const DataExplorer = dynamic(() => import('@/components/widgets/DataExplorer'), { ssr: false, loading: () => <WidgetSkeleton /> });
const MathVisualizer = dynamic(() => import('@/components/widgets/MathVisualizer'), { ssr: false, loading: () => <WidgetSkeleton /> });
const QuizWidget = dynamic(() => import('@/components/widgets/QuizWidget'), { ssr: false, loading: () => <WidgetSkeleton /> });

function WidgetSkeleton() {
  return <div className="h-48 rounded-2xl bg-sf-elevated border border-sf-border animate-pulse" />;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Markdown = ReactMarkdown as any;

const calloutConfig = {
  info:    { border: 'border-sf-accent',    bg: 'bg-sf-accent/[0.04]',  label: 'bg-sf-accent/10 text-sf-accent',    icon: 'ℹ️',  labelText: 'Note' },
  warning: { border: 'border-sf-coral',     bg: 'bg-sf-coral/[0.04]',   label: 'bg-sf-coral/10 text-sf-coral',      icon: '⚠️',  labelText: 'Warning' },
  tip:     { border: 'border-sf-teal',      bg: 'bg-sf-teal/[0.04]',    label: 'bg-sf-teal/10 text-sf-teal',        icon: '💡',  labelText: 'Tip' },
  example: { border: 'border-amber-500/50', bg: 'bg-amber-500/[0.04]',  label: 'bg-amber-500/10 text-amber-500',    icon: '📝',  labelText: 'Example' },
};

function TextBlock({ block }: { block: any }) {
  return (
    <div>
      {block.label && (
        <p className="text-[10px] font-bold tracking-widest uppercase text-sf-accent/70 mb-2">{block.label}</p>
      )}
      <div className="prose prose-sm max-w-none prose-p:leading-[1.85] prose-p:text-sf-secondary prose-p:my-2 prose-strong:text-sf-text prose-headings:text-sf-text prose-headings:font-semibold prose-h3:text-[15px] prose-h3:mt-5 prose-h3:mb-2 prose-a:text-sf-accent prose-code:text-sf-teal prose-code:text-[12px] prose-code:bg-sf-elevated prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-ul:text-sf-secondary prose-li:my-1">
        <Markdown remarkPlugins={[remarkGfm]}>{block.markdown}</Markdown>
      </div>
    </div>
  );
}

function KeyTermBlock({ block }: { block: any }) {
  return (
    <div className="border-l-[3px] border-sf-accent pl-4 py-0.5">
      <span className="text-[10px] font-bold tracking-widest uppercase text-sf-accent/60">Key Term</span>
      <h4 className="text-[15px] font-semibold text-sf-text mt-0.5 mb-1">{block.term}</h4>
      <p className="text-[13px] text-sf-secondary leading-relaxed">{block.definition}</p>
      {block.example && (
        <p className="text-[12px] text-sf-muted mt-1.5 italic">e.g. {block.example}</p>
      )}
    </div>
  );
}

function CalloutBlock({ block }: { block: any }) {
  const cfg = calloutConfig[block.variant as keyof typeof calloutConfig] || calloutConfig.info;
  return (
    <div className={`border-l-[3px] ${cfg.border} ${cfg.bg} pl-4 pr-3 py-3 rounded-r-xl`}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className={`text-[10px] font-bold tracking-widest uppercase px-1.5 py-0.5 rounded ${cfg.label}`}>
          {cfg.labelText}
        </span>
        {block.title && (
          <span className="text-[13px] font-semibold text-sf-text">{block.title}</span>
        )}
      </div>
      <p className="text-[13px] text-sf-secondary leading-relaxed">{block.body}</p>
    </div>
  );
}

function ComparisonBlock({ block }: { block: any }) {
  return (
    <div>
      {block.title && (
        <h4 className="text-[13px] font-semibold text-sf-text mb-3">{block.title}</h4>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(block.items || []).map((item: any, i: number) => (
          <div key={i} className="border-l-[3px] border-sf-teal/50 pl-3 py-1">
            <h5 className="text-[12px] font-semibold text-sf-teal mb-1.5">{item.label}</h5>
            <ul className="space-y-1.5">
              {(item.points || []).map((point: string, j: number) => (
                <li key={j} className="flex items-start gap-2 text-[12px] text-sf-secondary leading-relaxed">
                  <span className="text-sf-teal/60 mt-1 flex-shrink-0">•</span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function DiagramBlock({ block }: { block: any }) {
  const nodeColors: Record<string, { dot: string; text: string }> = {
    concept: { dot: 'bg-sf-accent',      text: 'text-sf-accent' },
    example: { dot: 'bg-sf-teal',        text: 'text-sf-teal' },
    detail:  { dot: 'bg-sf-muted',       text: 'text-sf-secondary' },
    process: { dot: 'bg-amber-500',      text: 'text-amber-500' },
    warning: { dot: 'bg-sf-coral',       text: 'text-sf-coral' },
  };

  return (
    <div className="bg-sf-bg/60 rounded-xl p-4">
      <p className="text-[10px] font-bold tracking-widest uppercase text-sf-muted/60 mb-3">Visual Overview</p>
      <div className="flex flex-wrap gap-2.5">
        {(block.nodes || []).map((node: any) => {
          const c = nodeColors[node.type] || nodeColors.concept;
          return (
            <div key={node.id} className="flex items-start gap-2 bg-sf-elevated rounded-lg px-3 py-2 max-w-[200px]">
              <span className={`w-1.5 h-1.5 rounded-full ${c.dot} mt-1.5 flex-shrink-0`} />
              <div>
                <p className={`text-[11px] font-semibold ${c.text}`}>{node.label}</p>
                {node.description && (
                  <p className="text-[10px] text-sf-muted leading-relaxed mt-0.5">{node.description}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {(block.edges || []).length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {(block.edges || []).map((edge: any, i: number) => {
            const src = (block.nodes || []).find((n: any) => n.id === edge.source);
            const tgt = (block.nodes || []).find((n: any) => n.id === edge.target);
            if (!src || !tgt) return null;
            return (
              <span key={i} className="text-[10px] text-sf-muted bg-sf-elevated px-2 py-0.5 rounded-full">
                {src.label} <span className="text-sf-accent/50">→</span> {edge.label} <span className="text-sf-accent/50">→</span> {tgt.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

function IllustrationBlockView({ block }: { block: IllustrationBlock }) {
  // Strip any script/event-handler attributes from AI-generated SVG before rendering
  const safeSvg = block.svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '');

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="w-full max-w-md mx-auto [&>svg]:w-full [&>svg]:h-auto"
        dangerouslySetInnerHTML={{ __html: safeSvg }}
      />
      {block.caption && (
        <p className="text-[11px] text-sf-muted text-center italic">{block.caption}</p>
      )}
    </div>
  );
}

function TerminalBlock({ block }: { block: any }) {
  return (
    <div className="bg-sf-surface border border-sf-border rounded-xl overflow-hidden">
      <div className="flex items-center gap-1.5 px-3 py-2 bg-sf-bg">
        <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
        <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
        <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
        <span className="text-[10px] text-sf-muted font-mono ml-2 uppercase tracking-wider">{block.language || 'code'}</span>
      </div>
      <pre className="px-4 py-3 text-[12px] font-mono text-sf-text overflow-x-auto leading-relaxed">
        <code>{block.code}</code>
      </pre>
      {block.output && (
        <div className="px-4 py-2 border-t border-sf-border bg-sf-bg">
          <p className="text-[9px] text-sf-muted font-mono uppercase tracking-wider mb-1">Output</p>
          <pre className="text-[11px] font-mono text-sf-secondary">{block.output}</pre>
        </div>
      )}
    </div>
  );
}

function BlockDivider() {
  return <div className="border-t border-sf-border/20" />;
}

const phaseConfig: Record<LessonPhaseTag, { label: string; color: string; icon: string }> = {
  hook:       { label: 'WHY THIS MATTERS', color: 'text-amber-500 bg-amber-500/10 border-amber-500/15', icon: '?' },
  core:       { label: 'CORE CONCEPT',     color: 'text-blue-500 bg-blue-500/10 border-blue-500/15',    icon: '?' },
  retrieval:  { label: 'CHECK YOURSELF',   color: 'text-teal-500 bg-teal-500/10 border-teal-500/15',    icon: '?' },
  connection: { label: 'CONNECTIONS',       color: 'text-purple-500 bg-purple-500/10 border-purple-500/15', icon: '?' },
};

function PhaseHeader({ phase }: { phase: LessonPhaseTag }) {
  const config = phaseConfig[phase];
  if (!config) return null;
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border w-fit mb-3 ${config.color}`}>
      <span className="text-[10px] font-bold uppercase tracking-wider">{config.label}</span>
    </div>
  );
}

export default function ContentBlockRenderer({ blocks }: { blocks: ContentBlock[] }) {
  if (!blocks || blocks.length === 0) return null;

  // Block types that get a divider above them when they follow another block
  const dividerBefore = new Set(['key_term', 'comparison', 'diagram', 'illustration', 'knowledge_graph', 'mermaid', 'algorithm_stepper', 'concept_slider', 'neural_network', 'code_sandbox', 'data_explorer', 'math_visualizer', 'quiz_widget']);

  return (
    <div className="bg-sf-card border border-sf-border-sub rounded-2xl px-6 py-8 mb-6">
      <div className="space-y-7">
        {blocks.map((block, i) => {
          const prev = blocks[i - 1];
          const showDivider = i > 0 && (
            dividerBefore.has(block.type) ||
            (block.type === 'text' && prev && prev.type !== 'text')
          );
          // Show phase header when phase changes from previous block
          const showPhase = block.phase && (!prev || prev.phase !== block.phase);

          return (
            <div key={i} className="animate-fade-in-up" style={{ animationDelay: `${i * 50}ms` }}>
              {showPhase && block.phase && <PhaseHeader phase={block.phase} />}
              {showDivider && !showPhase && <BlockDivider />}
              <div className={showDivider && !showPhase ? 'pt-4' : ''}>
                {block.type === 'text'            && <TextBlock block={block} />}
                {block.type === 'key_term'        && <KeyTermBlock block={block} />}
                {block.type === 'callout'         && <CalloutBlock block={block} />}
                {block.type === 'comparison'      && <ComparisonBlock block={block} />}
                {block.type === 'diagram'         && <DiagramBlock block={block} />}
                {block.type === 'terminal'        && <TerminalBlock block={block} />}
                {block.type === 'illustration'    && <IllustrationBlockView block={block as IllustrationBlock} />}
                {block.type === 'knowledge_graph' && <KnowledgeGraphBlockView block={block as KGBlockType} />}
                {block.type === 'mermaid'            && <MermaidBlockView block={block as MermaidBlock} />}
                {block.type === 'algorithm_stepper' && <AlgorithmStepper {...(block as AlgorithmStepperBlock)} />}
                {block.type === 'concept_slider'    && <ConceptSlider {...(block as ConceptSliderBlock)} />}
                {block.type === 'neural_network'    && <NeuralNetworkPlayground {...(block as NeuralNetworkBlock)} />}
                {block.type === 'code_sandbox'      && <CodeSandbox {...(block as CodeSandboxBlock)} />}
                {block.type === 'data_explorer'     && <DataExplorer {...(block as DataExplorerBlock)} />}
                {block.type === 'math_visualizer'   && <MathVisualizer {...(block as MathVisualizerBlock)} />}
                {block.type === 'quiz_widget'       && <QuizWidget {...(block as QuizWidgetBlock)} />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
