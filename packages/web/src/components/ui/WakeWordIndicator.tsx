'use client';

interface WakeWordIndicatorProps {
  isListening: boolean;
  enabled: boolean;
  error: string | null;
  onToggle: () => void;
}

export function WakeWordIndicator({ isListening, enabled, error, onToggle }: WakeWordIndicatorProps) {
  const dotColor = error
    ? 'bg-red-500'
    : isListening
      ? 'bg-green-500'
      : 'bg-jarvis-muted/40';

  const label = error
    ? `Wake word error: ${error}`
    : isListening
      ? 'Listening for "Hey JARVIS"'
      : enabled
        ? 'Wake word starting...'
        : 'Wake word off';

  return (
    <button
      onClick={onToggle}
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 px-3 py-1.5 rounded-full glass border border-jarvis-border hover:border-jarvis-accent/30 transition-all group"
      title={enabled ? 'Click to disable wake word' : 'Click to enable "Hey JARVIS" wake word'}
    >
      <span className="relative flex h-2.5 w-2.5">
        {isListening && (
          <span className={`absolute inline-flex h-full w-full rounded-full ${dotColor} opacity-75 animate-ping`} />
        )}
        <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}`} />
      </span>
      <span className="text-[10px] text-jarvis-muted group-hover:text-jarvis-text transition-colors">
        {label}
      </span>
    </button>
  );
}
