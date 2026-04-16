'use client';

import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api } from '@/lib/api';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Markdown = ReactMarkdown as any;

interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  highlighted_text?: string | null;
  streaming?: boolean;
}

interface LessonChatProps {
  conceptId: string;
  lessonTitle: string;
  /** Optional pre-highlighted text for "Explain This" flow */
  explainText?: string | null;
  onClearExplain?: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

export default function LessonChat({
  conceptId,
  lessonTitle,
  explainText,
  onClearExplain,
  isOpen,
  onToggle,
}: LessonChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [mode, setMode] = useState<'direct' | 'socratic'>('direct');
  const [frustrated, setFrustrated] = useState(false);
  const [xpToast, setXpToast] = useState<{ amount: number; reason: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Load history when panel opens
  useEffect(() => {
    if (!isOpen || historyLoaded) return;
    setHistoryLoaded(true);

    api.getLessonChatHistory(conceptId).then(({ messages: msgs }) => {
      setMessages(msgs || []);
    }).catch(() => {});

    api.getLessonChatSuggestions(conceptId).then(({ suggestions: s }) => {
      setSuggestions(s || []);
    }).catch(() => {});
  }, [isOpen, conceptId, historyLoaded]);

  // Re-fetch when conceptId changes
  useEffect(() => {
    setHistoryLoaded(false);
    setMessages([]);
    setSuggestions([]);
  }, [conceptId]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // When explainText is set, auto-populate and send
  useEffect(() => {
    if (!explainText || !isOpen) return;
    const question = `Can you explain this passage to me? "${explainText.slice(0, 200)}${explainText.length > 200 ? '...' : ''}"`;
    sendMessage(question, explainText);
    onClearExplain?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [explainText, isOpen]);

  const sendMessage = async (text: string, highlight?: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setInput('');
    setLoading(true);

    // Optimistic user message
    const userMsg: ChatMessage = {
      role: 'user',
      content: trimmed,
      highlighted_text: highlight || null,
    };
    setMessages((prev) => [...prev, userMsg]);

    // Streaming assistant placeholder
    const streamingMsg: ChatMessage = { role: 'assistant', content: '', streaming: true };
    setMessages((prev) => [...prev, streamingMsg]);

    try {
      const res = await api.lessonChatStream(conceptId, trimmed, highlight, mode);
      if (!res.ok || !res.body) throw new Error('Stream failed');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.type === 'frustration') {
              setFrustrated(true);
            } else if (parsed.type === 'xp' && parsed.data?.amount) {
              setXpToast({ amount: parsed.data.amount, reason: parsed.data.reason || 'Nice!' });
              setTimeout(() => setXpToast(null), 3000);
            } else if (parsed.type === 'delta' && parsed.data?.text) {
              setMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last?.streaming) {
                  updated[updated.length - 1] = { ...last, content: last.content + parsed.data.text };
                }
                return updated;
              });
            } else if (parsed.type === 'done') {
              setMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last?.streaming) {
                  updated[updated.length - 1] = { ...last, streaming: false, id: parsed.data?.messageId };
                }
                return updated;
              });
            } else if (parsed.type === 'error') {
              throw new Error(parsed.data?.error || 'Unknown error');
            }
          } catch { /* skip malformed event */ }
        }
      }
    } catch {
      setMessages((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last?.streaming) {
          updated[updated.length - 1] = {
            role: 'assistant',
            content: 'Sorry, something went wrong. Please try again.',
            streaming: false,
          };
        }
        return updated;
      });
    }

    setLoading(false);
  };

  const handleSubmit = () => sendMessage(input);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleClear = async () => {
    await api.clearLessonChat(conceptId).catch(() => {});
    setMessages([]);
  };

  const hasMessages = messages.length > 0;

  return (
    <div
      className={`flex flex-col border-l border-sf-border bg-sf-surface transition-all duration-300 ${
        isOpen ? 'w-[380px] min-w-[320px]' : 'w-0 overflow-hidden'
      }`}
    >
      {isOpen && (
        <>
          {/* Header */}
          <div className="flex flex-col border-b border-sf-border flex-shrink-0">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-purple-500/15 flex items-center justify-center">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-purple-500">
                    <path d="M12 2a10 10 0 0110 10c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2z" />
                    <path d="M12 16v-4M12 8h.01" />
                  </svg>
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-sf-text">AI Tutor</p>
                  <p className="text-[10px] text-sf-muted/50 truncate max-w-[180px]">{lessonTitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {hasMessages && (
                  <button
                    onClick={handleClear}
                    className="p-1.5 rounded-lg text-sf-muted/40 hover:text-sf-muted hover:bg-sf-elevated transition-colors"
                    title="Clear chat"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={onToggle}
                  className="p-1.5 rounded-lg text-sf-muted/40 hover:text-sf-muted hover:bg-sf-elevated transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            {/* Mode toggle */}
            <div className="px-4 pb-2.5 flex items-center gap-1.5">
              <div className="flex bg-sf-elevated rounded-lg p-0.5 text-[10px] font-semibold">
                <button
                  onClick={() => { setMode('direct'); setFrustrated(false); }}
                  className={`px-2.5 py-1 rounded-md transition-all ${mode === 'direct' ? 'bg-purple-600/30 text-purple-500' : 'text-sf-muted/50 hover:text-sf-muted'}`}
                >
                  Direct
                </button>
                <button
                  onClick={() => { setMode('socratic'); setFrustrated(false); }}
                  className={`px-2.5 py-1 rounded-md transition-all ${mode === 'socratic' ? 'bg-teal-600/30 text-teal-500' : 'text-sf-muted/50 hover:text-sf-muted'}`}
                >
                  Socratic
                </button>
              </div>
              <span className="text-[9px] text-sf-muted/30">
                {mode === 'socratic' ? 'Guides you with questions' : 'Explains directly'}
              </span>
            </div>
          </div>

          {/* XP toast */}
          {xpToast && (
            <div className="absolute top-16 right-4 z-10 animate-fade-in-up bg-emerald-500/15 border border-emerald-500/25 text-emerald-500 px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 2v20M2 12h20" /></svg>
              +{xpToast.amount} XP — {xpToast.reason}
            </div>
          )}

          {/* Frustration banner */}
          {frustrated && mode === 'socratic' && (
            <div className="mx-3 mt-2 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center gap-2">
              <span className="text-[11px] text-amber-500/80 flex-1">This seems tricky. Want me to just explain it?</span>
              <button
                onClick={() => { setMode('direct'); setFrustrated(false); }}
                className="text-[10px] font-semibold text-amber-500 bg-amber-500/15 px-2 py-1 rounded-lg hover:bg-amber-500/25 transition-colors whitespace-nowrap"
              >
                Switch to Direct
              </button>
            </div>
          )}

          {/* Messages area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
            {/* Empty state with suggestions */}
            {!hasMessages && (
              <div className="space-y-4">
                <div className="text-center py-4">
                  <div className="w-10 h-10 rounded-2xl bg-purple-500/10 flex items-center justify-center mx-auto mb-3">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-purple-500">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" />
                    </svg>
                  </div>
                  <p className="text-[13px] font-medium text-sf-text mb-1">Ask anything about this lesson</p>
                  <p className="text-[11px] text-sf-muted/50">Highlight text in the lesson and click "Explain This" for instant explanations.</p>
                </div>

                {suggestions.length > 0 && (
                  <div>
                    <p className="text-[10px] text-sf-muted/40 uppercase tracking-wider mb-2 font-semibold">Suggested questions</p>
                    <div className="space-y-1.5">
                      {suggestions.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => sendMessage(s)}
                          className="w-full text-left text-[12px] text-sf-secondary px-3 py-2.5 rounded-xl bg-sf-elevated border border-sf-border-sub hover:border-purple-500/25 hover:bg-purple-500/5 hover:text-sf-text transition-all"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Chat messages */}
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-lg bg-purple-500/15 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-purple-500">
                      <path d="M12 2a10 10 0 0110 10c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2z" />
                      <path d="M12 16v-4M12 8h.01" />
                    </svg>
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                    msg.role === 'user'
                      ? 'bg-purple-600/20 border border-purple-500/20 text-sf-text rounded-tr-sm'
                      : 'bg-sf-elevated border border-sf-border text-sf-text/90 rounded-tl-sm'
                  }`}
                >
                  {msg.highlighted_text && (
                    <div className="text-[10px] text-purple-500/60 italic mb-1.5 border-l-2 border-purple-500/30 pl-2 leading-relaxed">
                      "{msg.highlighted_text.slice(0, 80)}{msg.highlighted_text.length > 80 ? '...' : ''}"
                    </div>
                  )}
                  {msg.role === 'assistant' ? (
                    <div className="text-[13px] leading-relaxed prose prose-invert prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-headings:text-sf-text prose-code:text-sf-teal prose-strong:text-sf-text">
                      <Markdown remarkPlugins={[remarkGfm]}>{msg.content}</Markdown>
                      {msg.streaming && (
                        <span className="inline-block w-1.5 h-3.5 bg-purple-400/70 rounded-sm animate-pulse ml-0.5" />
                      )}
                    </div>
                  ) : (
                    <p className="text-[13px] leading-relaxed">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Input area */}
          <div className="p-3 border-t border-sf-border flex-shrink-0">
            <div className="flex items-end gap-2 bg-sf-elevated border border-sf-border rounded-xl px-3 py-2 focus-within:border-sf-accent/30 transition-colors">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about this lesson..."
                rows={1}
                disabled={loading}
                className="flex-1 bg-transparent text-[13px] text-sf-text placeholder:text-sf-muted/30 outline-none resize-none leading-relaxed max-h-24 disabled:opacity-50"
                style={{ minHeight: '22px' }}
              />
              <button
                onClick={handleSubmit}
                disabled={!input.trim() || loading}
                className="w-7 h-7 rounded-lg bg-purple-600 flex items-center justify-center flex-shrink-0 hover:bg-purple-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <div className="w-3 h-3 border border-white/60 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                  </svg>
                )}
              </button>
            </div>
            <p className="text-[10px] text-sf-muted/25 text-center mt-1.5">Enter to send · Shift+Enter for new line</p>
          </div>
        </>
      )}
    </div>
  );
}
