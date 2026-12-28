'use client';
import { useState } from 'react';
import { Button, Table } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <Table>
        <caption>Trail length</caption>
        <thead>
          <tr>
            <th scope="col">Route</th>
            <th scope="col" aria-sort={active ? 'descending' : 'ascending'}>
              <Button onClick={() => set(!active)}>Kilometers</Button>
            </th>
          </tr>
        </thead>
        <tbody>
          {(active ? [8, 3] : [3, 8]).map((n) => (
            <tr key={n}>
              <td>{n === 8 ? 'Ridge' : 'Bay'}</td>
              <td>{n}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
