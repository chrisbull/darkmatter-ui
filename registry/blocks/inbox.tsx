'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Archive, ArrowLeft, MailOpen } from 'lucide-react';
import { Button, SplitPane } from '@darkmatter-ui/react';
import './blocks.css';
export type Message = {
  id: string;
  subject: string;
  body: string;
  sender?: string;
  timestamp?: string;
  unread?: boolean;
};
type Props = {
  messages: readonly Message[];
  onRead?: (id: string) => void;
  onArchive?: (id: string) => void;
  renderReader?: (message: Message) => ReactNode;
};
export function Inbox({ messages, onRead, onArchive, renderReader }: Props) {
  const [view, setView] = useState<{ reader: string } | { row: string }>();
  const selected = view && 'reader' in view ? messages.find((m) => m.id === view.reader) : undefined;
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const reader = useRef<HTMLElement>(null);
  const empty = useRef<HTMLHeadingElement>(null);
  const pendingArchive = useRef<string | undefined>(undefined);
  // Each explicit navigation (even reopening the same row) gets one focus
  // handoff during commit, before the user can focus another control.
  useLayoutEffect(() => {
    if (!view) return;
    pendingArchive.current = undefined;
    if ('reader' in view) reader.current?.focus();
    else (buttons.current.get(view.row) ?? empty.current)?.focus();
  }, [view]);
  // A controlled host may still show the archived row after the reader closes.
  // Wait only for that last row to disappear, and never reclaim focus from a user.
  useLayoutEffect(() => {
    const id = pendingArchive.current;
    if (id === undefined) return;
    const cancel = () => {
      pendingArchive.current = undefined;
    };
    if (messages.length !== 1 || messages[0].id !== id) {
      cancel();
      if (document.activeElement === document.body) empty.current?.focus();
      return;
    }
    document.addEventListener('focusin', cancel, { capture: true, once: true });
    return () => document.removeEventListener('focusin', cancel, true);
  }, [messages, view]);
  function back(id: string) {
    setView({ row: id });
  }
  return (
    <SplitPane
      label="Resize message list"
      active={selected ? 'second' : 'first'}
      first={
        <div className="dmx-mail">
          {!messages.length && (
            <h2 tabIndex={-1} ref={empty}>
              Your inbox is empty
            </h2>
          )}
          {messages.map((message, i) => (
            <button
              type="button"
              key={message.id}
              aria-current={selected === message || undefined}
              ref={(node) => {
                if (node) buttons.current.set(message.id, node);
                else buttons.current.delete(message.id);
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
                event.preventDefault();
                const next = messages[i + (event.key === 'ArrowDown' ? 1 : -1)];
                if (next) buttons.current.get(next.id)?.focus();
              }}
              onClick={() => setView({ reader: message.id })}
            >
              <span>
                {message.sender} {message.unread && <span className="dmx-unread">Unread</span>}{' '}
                <small>{message.timestamp}</small>
              </span>
              <strong>{message.subject}</strong>
            </button>
          ))}
        </div>
      }
      second={
        selected ? (
          <article
            tabIndex={-1}
            className="dmx-reader"
            ref={reader}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !event.defaultPrevented) back(selected.id);
            }}
          >
            <div className="dmx-line">
              <Button variant="ghost" onClick={() => back(selected.id)}>
                <ArrowLeft size={15} />
                Back to messages
              </Button>
              {onRead && selected.unread && (
                <Button
                  onClick={() => {
                    onRead(selected.id);
                    reader.current?.focus();
                  }}
                >
                  <MailOpen size={14} />
                  Mark read
                </Button>
              )}
              {onArchive && (
                <Button
                  onClick={() => {
                    const remaining = messages.filter((m) => m.id !== selected.id);
                    onArchive(selected.id);
                    const next = remaining[Math.min(messages.indexOf(selected), remaining.length - 1)];
                    if (next) back(next.id);
                    else {
                      pendingArchive.current = selected.id;
                      setView(undefined);
                    }
                  }}
                >
                  <Archive size={14} />
                  Archive
                </Button>
              )}
            </div>
            {renderReader ? (
              renderReader(selected)
            ) : (
              <>
                <h2>{selected.subject}</h2>
                <small>
                  {selected.sender} · {selected.timestamp}
                </small>
                <p>{selected.body}</p>
              </>
            )}
          </article>
        ) : (
          <p className="dmx-quiet">Select a message to read it</p>
        )
      }
    />
  );
}
