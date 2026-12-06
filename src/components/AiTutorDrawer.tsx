import { useState, useRef, useEffect } from 'react';
import type { AiChatMessage } from '../types/whiteboard';

interface AiTutorDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: AiChatMessage[];
  loading: boolean;
  error: string | null;
  onSendPrompt: (prompt: string) => void;
  onInsertToBoard: (type: 'equation' | 'sticky', content: string) => void;
}

const QUICK_PROMPTS = [
  'Derive the range formula',
  'Generate a 3-question quiz',
  'Summarize this board',
];

export function AiTutorDrawer({
  open,
  onClose,
  messages,
  loading,
  error,
  onSendPrompt,
  onInsertToBoard,
}: AiTutorDrawerProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setInput('');
    onSendPrompt(trimmed);
  }

  return (
    <div
      id="ai-panel"
      role="dialog"
      aria-label="AI Teaching Assistant"
      className="absolute right-4 top-4 w-80 sm:w-96 max-h-[calc(100%-2rem)] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm z-30 shadow-lg"
    >
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">
            auto_awesome
          </span>
          <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            AI Teaching Assistant
          </span>
        </div>
        <button
          id="ai-close"
          type="button"
          onClick={onClose}
          aria-label="Close AI assistant"
          className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {messages.length === 0 ? (
        <div className="flex flex-col gap-2">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Ask me to derive the range formula, generate a 3-question quiz, or summarize this board.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => onSendPrompt(q)}
                className="px-2.5 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex-1 min-h-[120px] max-h-72 overflow-y-auto flex flex-col gap-2.5 pr-1"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`p-2.5 rounded text-body-md whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-light-primary-container/15 dark:bg-dark-primary-container/25 border border-light-primary/30 dark:border-dark-primary/30 text-light-on-surface dark:text-dark-on-surface self-end max-w-[90%]'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface self-start w-full'
              }`}
            >
              <div>{msg.text}</div>
              {msg.role === 'assistant' &&
                msg.insertableType &&
                msg.insertableType !== 'none' &&
                msg.insertableContent && (
                  <button
                    type="button"
                    onClick={() =>
                      onInsertToBoard(
                        msg.insertableType as 'equation' | 'sticky',
                        msg.insertableContent!
                      )
                    }
                    className="mt-2 inline-flex items-center gap-1 px-2 py-1 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm hover:opacity-90 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-[14px]">add_box</span>
                    <span>
                      Insert {msg.insertableType === 'equation' ? 'Equation' : 'Sticky Note'} to Board
                    </span>
                  </button>
                )}
            </div>
          ))}
          {loading && (
            <div className="p-2.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Thinking through the board context...
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-2 rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-body text-body-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2 shrink-0">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about this board..."
          disabled={loading}
          className="flex-1 px-3 py-1.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send prompt"
          className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container disabled:opacity-45 hover:opacity-90 transition-opacity shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">send</span>
        </button>
      </form>
    </div>
  );
}
