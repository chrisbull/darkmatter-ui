'use client';
import { useState } from 'react';
import { SortableHeader, Table, type SortDirection } from '@darkmatter-ui/react';

const trails = [
  { route: 'Ridge', miles: 8 },
  { route: 'Bay', miles: 12 },
  { route: 'Summit', miles: 3 },
];

export default function Example() {
  const [order, sort] = useState<{ key: 'route' | 'miles'; direction: SortDirection }>({
    key: 'route', direction: 'ascending',
  });
  const rows = [...trails].sort((a, b) => {
    const diff = order.key === 'route' ? a.route.localeCompare(b.route) : a.miles - b.miles;
    return order.direction === 'ascending' ? diff : -diff;
  });
  return (
    <Table aria-label="Trail distances">
      <thead><tr>
        <SortableHeader direction={order.key === 'route' ? order.direction : undefined}
          onSort={direction => sort({ key: 'route', direction })}>Route</SortableHeader>
        <SortableHeader align="end" direction={order.key === 'miles' ? order.direction : undefined}
          onSort={direction => sort({ key: 'miles', direction })}>Miles</SortableHeader>
      </tr></thead>
      <tbody>{rows.map(({ route, miles }) => (
        <tr key={route}><td>{route}</td><td style={{ textAlign: 'end' }}>{miles}</td></tr>
      ))}</tbody>
    </Table>
  );
}
