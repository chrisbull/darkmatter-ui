'use client';
import { useId } from 'react';
import { Breadcrumb, Link } from '@darkmatter-ui/react';
export default function Example() {
  const id = useId();
  return (
    <div className="dm-ui">
      <Breadcrumb>
        <Link href={'#' + id}>Atlas</Link> / <span aria-current="page">Coast</span>
      </Breadcrumb>
      <div id={id} tabIndex={-1} style={{ marginTop: 'calc(2 * var(--dm-space))' }}>
        Other maps: Rivers · Highlands
      </div>
    </div>
  );
}
