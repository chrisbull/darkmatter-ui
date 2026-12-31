'use client';
import { ThinkingSteps } from '@darkmatter-ui/react';
export default function Example() {
  return <ThinkingSteps label="Checking" items={[{ id: 'route', label: 'Route', status: 'running' }]} />;
}
