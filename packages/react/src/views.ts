'use client';
import { useState } from 'react';

export type FilterCondition = { field: string; operator: 'is' | 'is not' | 'contains'; value: string };
export type FilterGroup = { match: 'and' | 'or'; rules: (FilterCondition | FilterGroup)[] };
export type ViewQuery = {
  search: string;
  filters: FilterGroup;
  sort?: { field: string; direction: 'asc' | 'desc' };
};
export type ViewState = ViewQuery & {
  layout: 'list' | 'board' | 'table';
  group: string;
  visible: string[];
  widths?: Record<string, number>;
  order?: string[];
};
export type SavedView = { name: string; scope: 'personal' | 'workspace'; view: ViewState };
export type ViewOptions = {
  value?: ViewState;
  onChange?: (view: ViewState) => void;
  views?: readonly SavedView[];
  onViewsChange?: (views: SavedView[]) => void;
  canShare?: boolean;
};

// Only these properties cross the persistence boundary. Never spread a host
// query (which may also contain paging, selected IDs or record data) into it.
function snapshot({ search, filters, sort, layout, group, visible, widths, order }: ViewState): ViewState {
  return { search, filters, sort, layout, group, visible, widths, order };
}
export function useViewState(
  key: string,
  defaults: ViewState,
  options: ViewOptions = {},
  query?: Partial<ViewQuery>,
) {
  const fresh = {
    key,
    draft: defaults,
    original: defaults,
    name: '',
    scope: 'personal' as SavedView['scope'],
  };
  const [state, setState] = useState(fresh);
  const [memory, setMemory] = useState(new Map<string, SavedView[]>());
  // Forget the preview before painting another workspace, but keep each
  // workspace's named views available on return.
  if (state.key !== key) setState(fresh);
  const current = state.key === key ? state : fresh;
  const views = options.views ?? memory.get(key) ?? [];
  const value = { ...(options.value ?? current.draft), ...query };
  // Controlled and restored views may omit ordering, or name columns that
  // are no longer present. Keep the header and Display on the same set.
  if (defaults.layout === 'table' && defaults.order) {
    const ids = defaults.order;
    value.order = [...new Set([...(value.order ?? []), ...ids])].filter((id) => ids.includes(id));
    value.visible = value.order.filter((id) => value.visible.includes(id));
    if (!value.visible.length) value.visible = value.order.slice(0, 1);
  }
  function change(next: ViewState, base = current) {
    setState({ ...base, draft: next });
    options.onChange?.(next);
  }
  function open({ name, scope, view }: SavedView) {
    change(view, { ...current, name, scope, original: view });
  }
  function save(input: string, scope: SavedView['scope']) {
    const name = input.trim();
    if (!name || (scope === 'workspace' && !options.canShare)) return;
    const saved = { name, scope, view: snapshot(value) };
    const next = [...views.filter((v) => v.name !== name || v.scope !== scope), saved];
    if (!options.views) setMemory((prev) => new Map(prev).set(key, next));
    options.onViewsChange?.(next);
    setState({ ...current, name, scope, original: saved.view });
  }
  return {
    value,
    views,
    change,
    save,
    open,
    name: current.name,
    scope: current.scope,
    canShare: !!options.canShare,
    cancel: () => change(current.original),
    resetDisplay: () =>
      change({ ...defaults, search: value.search, filters: value.filters, layout: value.layout }),
    clear: () => change({ ...value, search: '', filters: { match: 'and', rules: [] } }),
  };
}
export type ViewController = ReturnType<typeof useViewState>;
