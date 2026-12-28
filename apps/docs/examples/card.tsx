'use client';
import { Card, Toggle } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Card>
        <strong>Coastal paths</strong>
        <p style={{ marginBlock: 'var(--dm-space) calc(3 * var(--dm-space))' }}>12 survey points</p>
        <Toggle>Watch</Toggle>
      </Card>
    </>
  );
}
