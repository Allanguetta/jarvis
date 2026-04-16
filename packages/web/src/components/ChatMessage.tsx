'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Markdown = ReactMarkdown as any;
import type { SearchResult } from '@jarvis/shared';
import SourceTag from './SourceTag';

import { useCanvasStore } from '@/stores/canvasStore';
import { api } from '@/lib/api';

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  sources?: SearchResult[];
  streaming?: boolean;
  canvasId?: string;
}

export default function ChatMessage({ role, content, sources, streaming, canvasId }: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const isUser = role === 'user';
  const setCanvas = useCanvasStore((s) => s.setCanvas);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} group animate-fade-in-up`}>
      {/* Avatar */}
      {!isUser && (
        <div className="w-7 h-7 rounded-lg bg-sf-accent flex items-center justify-center mr-3 mt-1 flex-shrink-0">
          <span className="text-white text-[10px] font-bold">SF</span>
        </div>
      )}

      <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
        isUser
          ? 'bg-sf-accent text-white'
          : 'bg-sf-surface border border-sf-border text-sf-text shadow-sm'
      }`}>
        {isUser ? (
          <p className="text-[14px] whitespace-pre-wrap leading-relaxed">{content}</p>
        ) : (
          <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-sf-bg prose-pre:border prose-pre:border-sf-border prose-pre:rounded-xl prose-code:text-sf-accent prose-a:text-sf-accent prose-headings:font-semibold">
            <Markdown remarkPlugins={[remarkGfm]}>{content}</Markdown>
            {streaming && <span className="inline-block w-[3px] h-[18px] bg-sf-accent rounded-full animate-pulse ml-0.5 -mb-0.5" />}
          </div>
        )}

        {sources && sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-sf-border">
            {sources.slice(0, 5).map((source, i) => (<SourceTag key={i} source={source} />))}
          </div>
        )}

        {canvasId && !streaming && (
          <button
            onClick={async () => { try { const r = await api.getCanvas(canvasId); setCanvas(r.canvas); } catch {} }}
            className="flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-lg text-xs font-medium bg-sf-accent-light text-sf-accent border border-sf-accent/15 hover:bg-sf-accent/10 transition-all"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><circle cx="15.5" cy="8.5" r="1.5" /><circle cx="12" cy="15.5" r="1.5" /></svg>
            View Canvas
          </button>
        )}

        {!isUser && !streaming && content && (
          <div className="flex items-center gap-0.5 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={handleCopy} className="p-1.5 rounded-lg text-sf-muted hover:text-sf-text hover:bg-sf-elevated transition-all" title="Copy">
              {copied ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
