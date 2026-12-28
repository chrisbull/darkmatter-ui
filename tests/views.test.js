import { expect, test } from 'vitest';
import { localRows } from '../registry/blocks/view-query';

const rows = [
  { name: 'Ax', score: 10, tags: ['one', 'two'] },
  { name: 'Bx', score: 2, tags: ['two'] },
];
const filter = (filters, search = '') =>
  localRows(
    rows,
    { search, filters, sort: { field: 'score', direction: 'asc' } },
    (row, key) => row[key],
    (row) => row.name,
  );

test('local queries ignore unfinished OR branches, match array membership and sort the full set numerically', () => {
  const rule = { field: 'tags', operator: 'is', value: 'one' };
  const filters = { match: 'or', rules: [rule, { match: 'and', rules: [{ ...rule, value: '' }] }] };
  expect(filter(filters)).toEqual([rows[0]]);
  expect(filter({ match: 'and', rules: [{ ...rule, value: 'two' }] })).toEqual([rows[1], rows[0]]);
  expect(filter({ match: 'and', rules: [{ ...rule, operator: 'is not' }] }, 'BX')).toEqual([rows[1]]);
  expect(rows[0].score).toBe(10);
});
