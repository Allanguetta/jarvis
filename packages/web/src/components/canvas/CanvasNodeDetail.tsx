'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { CanvasNodeType } from '@jarvis/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Markdown = ReactMarkdown as any;

interface CanvasNodeDetailProps {
  node: { id: string; nodeType: CanvasNodeType; label: string; content: string };
  onClose: () => void;
}

export default function CanvasNodeDetail({ node, onClose }: CanvasNodeDetailProps) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-lg mx-4 bg-jarvis-surface border border-jarvis-border rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-jarvis-border">
          <div>
            <h2 className="text-lg font-semibold text-jarvis-text">{node.label}</h2>
            <span className="text-xs text-jarvis-muted uppercase tracking-wider">{node.nodeType}</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-jarvis-muted hover:text-jarvis-text hover:bg-jarvis-glass transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-5 py-4 max-h-[60vh] overflow-y-auto">
          <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-code:text-purple-300">
            <Markdown remarkPlugins={[remarkGfm]}>
              {node.content}
            </Markdown>
          </div>
        </div>
      </div>
    </div>
  );
}
