'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthInit } from '@/hooks/useAuthInit';
import { useChatStore } from '@/stores/chatStore';
import { useSessionStore } from '@/stores/sessionStore';
import SearchBar from '@/components/SearchBar';
import ChatMessage from '@/components/ChatMessage';

const quickActions = [
  { label: 'Create a course', icon: '📚', prompt: 'Create a course on ' },
  { label: 'Explain a concept', icon: '💡', prompt: 'Explain ' },
  { label: 'Compare topics', icon: '⚖️', prompt: 'Compare ' },
  { label: 'Help me study', icon: '🎯', prompt: 'Help me study for ' },
];

export default function ChatHome() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const router = useRouter();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, streaming, streamingContent, sendMessage } = useChatStore();
  const { sessions, fetchSessions, setActiveSession } = useSessionStore();

  useEffect(() => {
    if (isLoaded && isSignedIn) fetchSessions();
  }, [isLoaded, isSignedIn, fetchSessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const handleSubmit = async (value: string) => {
    setInput('');
    const { newSessionId } = await sendMessage(value);
    if (newSessionId) {
      setActiveSession(newSessionId);
      fetchSessions();
      router.replace(`/chat/${newSessionId}`);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-full">
      {!hasMessages ? (
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          {/* Hero */}
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="text-center mb-10">
            <h1 className="sf-display text-5xl text-sf-text mb-3">
              What shall we learn?
            </h1>
            <p className="text-[15px] text-sf-secondary max-w-md mx-auto leading-relaxed">
              Ask anything, upload textbooks to build courses, or explore a new topic from scratch.
            </p>
          </motion.div>

          {/* Search */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="w-full max-w-xl">
            <SearchBar value={input} onChange={setInput} onSubmit={handleSubmit} disabled={streaming} autoFocus />
          </motion.div>

          {/* Quick actions */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="flex flex-wrap justify-center gap-2 mt-5">
            {quickActions.map((a) => (
              <button key={a.label} onClick={() => setInput(a.prompt)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] text-sf-secondary bg-sf-surface border border-sf-border hover:border-sf-accent/30 hover:text-sf-accent transition-all">
                <span>{a.icon}</span>{a.label}
              </button>
            ))}
          </motion.div>

          {/* Recent sessions */}
          {sessions.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="w-full max-w-xl mt-12">
              <p className="sf-label mb-3 px-1">RECENT</p>
              <div className="grid grid-cols-2 gap-2">
                {sessions.slice(0, 4).map((s) => (
                  <button key={s.id} onClick={() => router.push(`/chat/${s.id}`)}
                    className="group p-3.5 rounded-xl bg-sf-surface border border-sf-border hover:border-sf-accent/20 hover:shadow-sm transition-all text-left">
                    <p className="text-[13px] truncate text-sf-text group-hover:text-sf-accent transition-colors font-medium">{s.title || 'New Chat'}</p>
                    <p className="text-[11px] text-sf-muted mt-1">{new Date(s.updated_at || s.created_at).toLocaleDateString()}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <div className="max-w-2xl mx-auto space-y-5">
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
              {streaming && streamingContent && <ChatMessage role="assistant" content={streamingContent} streaming />}
              <div ref={messagesEndRef} />
            </div>
          </div>
          <div className="sticky bottom-0 p-4 bg-gradient-to-t from-sf-bg via-sf-bg to-transparent pt-10">
            <div className="max-w-2xl mx-auto">
              <SearchBar value={input} onChange={setInput} onSubmit={handleSubmit} disabled={streaming} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
