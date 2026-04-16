'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useAuthInit } from '@/hooks/useAuthInit';
import { useChatStore } from '@/stores/chatStore';
import { useSessionStore } from '@/stores/sessionStore';
import SearchBar from '@/components/SearchBar';
import ChatMessage from '@/components/ChatMessage';

export default function ChatSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { isSignedIn, isLoaded } = useAuthInit();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, streaming, streamingContent, error, sendMessage, loadSession } = useChatStore();
  const { setActiveSession, fetchSessions } = useSessionStore();

  useEffect(() => {
    if (isLoaded && isSignedIn && sessionId) {
      loadSession(sessionId);
      setActiveSession(sessionId);
    }
  }, [isLoaded, isSignedIn, sessionId, loadSession, setActiveSession]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const handleSubmit = async (value: string) => {
    setInput('');
    await sendMessage(value, sessionId);
    fetchSessions();
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <ChatMessage key={i} role={msg.role} content={msg.content} sources={msg.sources} canvasId={msg.canvasId} />
        ))}
        {streaming && !streamingContent && (
          <div className="flex justify-start animate-fade-in-up">
            <div className="w-7 h-7 rounded-lg bg-sf-accent flex items-center justify-center mr-3 mt-1 shrink-0">
              <span className="text-white text-[10px] font-bold">SF</span>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-sf-surface border border-sf-border shadow-sm">
              <div className="flex gap-1.5 items-center h-[18px]">
                <span className="w-1.5 h-1.5 rounded-full bg-sf-muted animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-sf-muted animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-sf-muted animate-bounce" />
              </div>
            </div>
          </div>
        )}
        {streaming && streamingContent && (
          <ChatMessage role="assistant" content={streamingContent} streaming />
        )}
        {error && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sf-error/10 border border-sf-error/20 text-sm text-sf-error">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            Failed to send message — server may be unavailable.
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="sticky bottom-0 p-4 bg-gradient-to-t from-sf-bg via-sf-bg to-transparent pt-8">
        <div className="max-w-3xl mx-auto">
          <SearchBar
            value={input}
            onChange={setInput}
            onSubmit={handleSubmit}
            disabled={streaming}
          />
        </div>
      </div>
    </div>
  );
}
