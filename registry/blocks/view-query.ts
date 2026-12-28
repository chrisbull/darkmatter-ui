import type { FilterGroup, ViewQuery } from '@darkmatter-ui/react';

export type FieldValue = string | number | readonly string[] | undefined;
function matches(group: FilterGroup, get: (field: string) => FieldValue): boolean | undefined {
  const tests = group.rules.flatMap((rule) => {
    if ('rules' in rule) {
      const result = matches(rule, get);
      return result === undefined ? [] : [result];
    }
    if (!rule.value.trim()) return [];
    const raw = get(rule.field);
    const needle = rule.value.toLowerCase().trim();
    const found = (Array.isArray(raw) ? raw : [raw]).some((value) => {
      const text = String(value ?? '').toLowerCase();
      return rule.operator === 'contains' ? text.includes(needle) : text === needle;
    });
    return [rule.operator === 'is not' ? !found : found];
  });
  return !tests.length ? undefined : group.match === 'and' ? tests.every(Boolean) : tests.some(Boolean);
}

// Apply the whole query before slicing local pages. Never call this on a
// page the host already filtered, sorted and paginated.
export function localRows<T>(
  rows: readonly T[],
  query: ViewQuery,
  read: (row: T, field: string) => FieldValue,
  searchText: (row: T) => string,
) {
  const needle = query.search.toLowerCase().trim();
  const result = rows.filter(
    (row) =>
      (!needle || searchText(row).toLowerCase().includes(needle)) &&
      matches(query.filters, (field) => read(row, field)) !== false,
  );
  const { sort } = query;
  if (sort)
    result.sort((a, b) => {
      const left = read(a, sort.field),
        right = read(b, sort.field);
      const order =
        typeof left === 'number' && typeof right === 'number'
          ? left - right
          : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true });
      return sort.direction === 'desc' ? -order : order;
    });
  return result;
}
