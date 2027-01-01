'use client';
import { Map } from 'lucide-react';
import { ListRow } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <ListRow slot={<Map size={16} />} meta="Trail map" time="9 AM" asChild>
      <a href="#bay">Bay</a>
    </ListRow>
  );
}
