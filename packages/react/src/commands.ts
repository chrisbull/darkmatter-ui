'use client';
import { useEffect, useState, type KeyboardEvent } from 'react';

export type CommandSearch<T> = (query: string, signal: AbortSignal) => Promise<readonly T[]>;
export function useCommandSearch<T>(query: string, search?: CommandSearch<T>) {
  const [attempt, retry] = useState(0);
  const [response, setResponse] = useState<{
    query: string;
    search: CommandSearch<T>;
    attempt: number;
    rows: readonly T[];
    error: boolean;
  }>();
  const text = query.trim();
  useEffect(() => {
    if (!search || !text) return;
    const controller = new AbortController();
    async function load(request: CommandSearch<T>) {
      const key = { query: text, search: request, attempt };
      try {
        const rows = await request(text, controller.signal);
        if (!controller.signal.aborted) setResponse({ ...key, rows, error: false });
      } catch {
        if (!controller.signal.aborted) setResponse({ ...key, rows: [], error: true });
      }
    }
    setResponse(undefined);
    void load(search);
    return () => controller.abort();
  }, [text, search, attempt]);
  const current =
    response?.query === text && response.search === search && response.attempt === attempt
      ? response
      : undefined;
  return {
    pending: !!(search && text && !current),
    error: !!current?.error,
    rows: current?.rows ?? [],
    retry: () => retry((n) => n + 1),
  };
}

export function useCommandSelection<T>(items: readonly T[], run: (item: T) => void) {
  const [index, setIndex] = useState(0);
  const selected = Math.min(index, items.length - 1);
  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.defaultPrevented || !items.length) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) run(items[selected]);
      return;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    setIndex((selected + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
  }
  return { selected, setIndex, onKeyDown };
}
