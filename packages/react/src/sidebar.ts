'use client';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

export const sidebarBounds = { initial: 244, min: 192, max: 330, collapse: 48 };
type Bounds = { min: number; max: number; initial: number; collapse?: number };
export function clampWidth(value: number, { min, max }: Bounds) {
  return Math.max(min, Math.min(max, Math.round(value)));
}
export type SidebarPreferences = { width: number; pinned: boolean; folded: string[] };
function preferences(value: unknown): SidebarPreferences {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const { width, pinned, folded } = value as Partial<SidebarPreferences>;
    if (
      typeof width === 'number' &&
      Number.isInteger(width) &&
      width === clampWidth(width, sidebarBounds) &&
      typeof pinned === 'boolean' &&
      Array.isArray(folded) &&
      folded.every((id) => typeof id === 'string')
    )
      return { width, pinned, folded };
  }
  return { width: sidebarBounds.initial, pinned: true, folded: [] };
}

export function readSidebar(raw: string | null): SidebarPreferences {
  try {
    return preferences(JSON.parse(raw ?? 'null'));
  } catch {
    return preferences(null);
  }
}

// A drag has no effect on committed state until pointerup. Pointer capture and
// divider focus keep rollback local to this pane, even outside its bounds.
export function usePaneResize(
  width: number,
  bounds: Bounds,
  commit: (width: number, collapse: boolean) => void,
) {
  const drag = useRef<{ id: number; x: number; width: number } | null>(null);
  const [preview, setPreview] = useState<number>();
  function cancel() {
    drag.current = null;
    setPreview(undefined);
  }
  useEffect(() => {
    window.addEventListener('blur', cancel);
    return () => window.removeEventListener('blur', cancel);
  }, []);
  function resize(event: PointerEvent<HTMLElement>, finish: boolean) {
    const start = drag.current;
    if (!start || event.pointerId !== start.id) return;
    const delta = event.clientX - start.x;
    const value = start.width + delta;
    if (!finish) {
      setPreview(Math.abs(delta) < 4 ? undefined : clampWidth(value, bounds));
      return;
    }
    cancel();
    if (Math.abs(delta) >= 4) commit(clampWidth(value, bounds), value < (bounds.collapse ?? 0));
  }
  const current = clampWidth(preview ?? width, bounds);
  return {
    width: current,
    divider: {
      role: 'separator',
      tabIndex: 0,
      'aria-orientation': 'vertical' as const,
      'aria-valuemin': bounds.min,
      'aria-valuemax': bounds.max,
      'aria-valuenow': current,
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (!e.isPrimary || e.button !== 0 || drag.current) return;
        e.preventDefault();
        e.currentTarget.focus({ preventScroll: true });
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, x: e.clientX, width: current };
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => resize(e, false),
      onPointerUp: (e: PointerEvent<HTMLElement>) => resize(e, true),
      onLostPointerCapture: cancel,
      onPointerCancel: cancel,
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (drag.current) {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            cancel();
          }
          return;
        }
        const value = (
          {
            ArrowLeft: current - 8,
            ArrowRight: current + 8,
            Home: bounds.min,
            End: bounds.max,
            Enter: bounds.initial,
          } as Record<string, number>
        )[e.key];
        if (typeof value === 'number') {
          e.preventDefault();
          commit(clampWidth(value, bounds), false);
        }
      },
      onDoubleClick: () => commit(clampWidth(bounds.initial, bounds), false),
    },
  };
}

export function useSidebarSize(storageKey?: string, initial?: SidebarPreferences | null, onChange?: (prefs:SidebarPreferences)=>void) {
  const [saved, setSaved] = useState(() => ({ key: storageKey, prefs: preferences(initial) }));
  useEffect(() => {
    if (initial !== undefined) return;
    let raw = null;
    try {
      if (storageKey) raw = localStorage.getItem(storageKey);
    } catch {
      /* storage may be blocked */
    }
    setSaved({ key: storageKey, prefs: readSidebar(raw) });
  }, [storageKey]);
  const prefs = saved.key === storageKey ? saved.prefs : preferences(initial);
  function update(patch: Partial<SidebarPreferences>) {
    const next = { ...prefs, ...patch };
    setSaved({ key: storageKey, prefs: next });
    onChange?.(next);
    try {
      if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* In-memory changes still apply. */
    }
  }
  const pane = usePaneResize(prefs.width, sidebarBounds, (width, collapse) =>
    update(collapse ? { pinned: false } : { width }),
  );
  return {
    ...prefs,
    ...pane,
    toggle: () => update({ pinned: !prefs.pinned }),
    toggleGroup: (id: string) =>
      update({
        folded: prefs.folded.includes(id) ? prefs.folded.filter((x) => x !== id) : [...prefs.folded, id],
      }),
  };
}
