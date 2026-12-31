'use client';
import { TaskRows } from '@darkmatter-ui/react';
export default function Example() {
  return <TaskRows items={[{ id: 'route', label: 'Route', status: 'done', details: 'Saved locally' }]} />;
}
