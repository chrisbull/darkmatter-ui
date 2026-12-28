'use client';
import { ScrollArea } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <ScrollArea
      role="region"
      aria-label="Survey stops"
      style={{
        height: 'calc(5 * 1.75rem + 2px)',
        border: '1px solid var(--dm-line)',
        borderRadius: 'var(--dm-radius)',
        paddingInline: 'calc(3 * var(--dm-space))',
        width: 'min(100%, 320px)',
      }}
    >
      {Array.from({ length: 20 }, (_, i) => (
        <p key={i} style={{ lineHeight: '1.75rem', margin: 0 }}>
          Survey stop {i + 1}
        </p>
      ))}
    </ScrollArea>
  );
}
