'use client';
import { useLayoutEffect, useRef, useState } from 'react';

export type ActionResult = void | { failedIds: readonly string[] };
export type SelectionAction = {
  id: string;
  label: string;
  destructive?: boolean;
  placement?: 'row' | 'bulk';
  run: (ids: string[]) => ActionResult | Promise<ActionResult>;
};

function intersection(ids: readonly string[], eligible: readonly string[]) {
  const allowed = new Set(eligible);
  return Array.from(new Set(ids)).filter((id) => allowed.has(id));
}

// A new array of reused IDs does not acknowledge a scope reset. Wait for []
// before allowing a controlled host to re-enable commands on the new page.
export function usePageSelection(
  scope: string,
  eligible: readonly string[],
  input: readonly string[],
  onChange: (ids: string[]) => void,
) {
  const lastScope = useRef(scope);
  const awaitingClear = useRef(false);
  const changed = lastScope.current !== scope;
  const selected = changed || awaitingClear.current ? [] : intersection(input, eligible);
  useLayoutEffect(() => {
    lastScope.current = scope;
    const request = changed || !awaitingClear.current;
    awaitingClear.current = (changed || awaitingClear.current) && input.length > 0;
    if (request && input.length !== selected.length) onChange(selected);
  });
  return {
    selected,
    changed,
    checked: selected.length
      ? selected.length === eligible.length
        ? true
        : ('indeterminate' as const)
      : false,
    select: (ids: string[]) => {
      if (!awaitingClear.current) onChange(intersection(ids, eligible));
    },
  };
}

export type ActionIntent = 'row' | 'bulk' | 'retry';
type Attempt = { action: string; ids: string[]; origin: 'row' | 'bulk' };

// A single selected row is still a bulk operation. Never infer intent from
// target count. Row operations use the host's authorized record set instead.
export function useBulkActions(
  scope: string,
  eligible: readonly string[],
  selected: readonly string[],
  onChange: (ids: string[]) => void,
  actions: readonly SelectionAction[],
  rowIds: readonly string[] = eligible,
) {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Attempt>();
  const active = useRef<Attempt | undefined>(undefined);
  const latest = useRef({ scope, eligible, selected, actions, onChange, rowIds, failure });
  useLayoutEffect(() => {
    latest.current = { scope, eligible, selected, actions, onChange, rowIds, failure };
  });
  useLayoutEffect(() => {
    setFailure(undefined);
    setBusy(false);
    return () => {
      active.current = undefined;
    };
  }, [scope]);
  function remaining(attempt: Attempt, current: typeof latest.current) {
    const action = current.actions.find((a) => a.id === attempt.action);
    if (!action || (action.placement && action.placement !== attempt.origin)) return [];
    return attempt.origin === 'row'
      ? intersection(attempt.ids, current.rowIds)
      : intersection(intersection(attempt.ids, current.eligible), current.selected);
  }
  const current = { scope, eligible, selected, actions, onChange, rowIds, failure };
  const matches = failure && latest.current.scope === scope ? remaining(failure, current) : [];
  useLayoutEffect(() => {
    if (failure && matches.length !== failure.ids.length) {
      setFailure(matches.length ? { ...failure, ids: matches } : undefined);
    }
  });
  // Used both while displaying a confirmation and at dispatch. A selection
  // replacement of equal size must not inherit a destructive request.
  function resolve(actionId: string, targets: readonly string[], intent: ActionIntent, state = current) {
    if (state.scope !== scope || !targets.length) return;
    const action = state.actions.find((a) => a.id === actionId);
    const previous = state.failure;
    const origin = intent === 'retry' ? previous?.origin : intent;
    if (!action || !origin || (action.placement && origin !== action.placement)) return;
    const ids =
      intent === 'retry'
        ? previous?.action === actionId
          ? remaining(previous, state)
          : []
        : intent === 'row'
          ? targets.length === 1
            ? intersection(targets, state.rowIds)
            : []
          : intersection(state.selected, state.eligible);
    if (ids.length !== targets.length || !ids.every((id) => targets.includes(id))) return;
    return { action, request: { action: actionId, ids, origin } };
  }
  async function run(actionId: string, targets = selected, intent: ActionIntent = 'bulk') {
    const resolved = resolve(actionId, targets, intent, latest.current);
    if (!resolved || active.current) return;
    const { action, request } = resolved;
    const { ids, origin } = request;
    active.current = request;
    setBusy(true);
    setFailure(undefined);
    let failed: string[];
    try {
      const response = action.run([...ids]);
      const result =
        response && typeof response === 'object' && 'then' in response ? await response : response;
      failed = intersection(ids, result?.failedIds ?? []);
    } catch {
      failed = ids;
    }
    if (active.current !== request) return;
    active.current = undefined;
    setBusy(false);
    const now = latest.current;
    if (!now.actions.some((a) => a.id === actionId && (!a.placement || a.placement === origin))) return;
    const retryIds = remaining({ ...request, ids: failed }, now);
    if (origin === 'bulk') {
      const next = now.selected.filter((id) => !ids.includes(id) || retryIds.includes(id));
      if (next.length !== now.selected.length) now.onChange(next);
    }
    if (retryIds.length) setFailure({ ...request, ids: retryIds });
  }
  return {
    busy,
    run,
    canRun: (action: string, ids: string[], intent: ActionIntent) => !!resolve(action, ids, intent),
    retry:
      failure && matches.length
        ? {
            action: failure.action,
            origin: failure.origin,
            ids: matches,
            count: matches.length,
            run: () => run(failure.action, matches, 'retry'),
          }
        : undefined,
  };
}
