'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAuthInit } from '@/hooks/useAuthInit';
import { api } from '@/lib/api';
import type { Document } from '@jarvis/shared';

export default function DocumentsPage() {
  const { isSignedIn, isLoaded } = useAuthInit();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = async () => {
    try {
      const { documents } = await api.getDocuments();
      setDocuments(documents);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded && isSignedIn) fetchDocuments();
  }, [isLoaded, isSignedIn]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      await api.uploadDocument(file);
      await fetchDocuments();
    } catch {
      // ignore
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch {
      // ignore
    }
  };

  const statusColors: Record<string, string> = {
    ready: 'text-jarvis-success',
    processing: 'text-jarvis-warning',
    error: 'text-jarvis-error',
    pending: 'text-jarvis-muted',
  };

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-jarvis-muted text-sm">Upload files for JARVIS to reference</p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.csv"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-2 rounded-xl bg-jarvis-accent hover:bg-jarvis-accent/80 text-white text-sm font-medium transition-colors disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </motion.div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-jarvis-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : documents.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <svg className="w-12 h-12 mx-auto text-jarvis-muted mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          <p className="text-jarvis-muted text-sm">No documents uploaded yet</p>
        </motion.div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc, i) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between p-4 rounded-xl bg-jarvis-surface border border-jarvis-border group"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{doc.filename}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-jarvis-muted">
                  <span>{(doc.file_size_bytes / 1024).toFixed(0)} KB</span>
                  <span>{doc.chunk_count} chunks</span>
                  <span className={statusColors[doc.status] || 'text-jarvis-muted'}>
                    {doc.status}
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleDelete(doc.id)}
                className="p-2 rounded-lg text-jarvis-muted hover:text-jarvis-error hover:bg-jarvis-glass opacity-0 group-hover:opacity-100 transition-all"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
